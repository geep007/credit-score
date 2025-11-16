// POST /api/webhook/stripe - Handle Stripe webhooks
import { NextRequest, NextResponse } from 'next/server'
import Stripe from 'stripe'
import { prisma } from '@/lib/db'

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2024-11-20.acacia'
})

const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET!

/**
 * Map price ID to credit amount from environment variables
 * Checks PRICE_ID_X_CREDITS environment variables
 */
function getPriceIdToCreditsMap(): Record<string, number> {
  const map: Record<string, number> = {}

  // Check environment variables for PRICE_ID_*_CREDITS patterns
  Object.keys(process.env).forEach(key => {
    if (key.startsWith('PRICE_ID_') && key.endsWith('_CREDITS')) {
      const priceId = process.env[key]
      // Extract credit amount from key (e.g., PRICE_ID_10_CREDITS -> 10)
      const match = key.match(/PRICE_ID_(\d+)_CREDITS/)
      if (match && priceId) {
        const credits = parseInt(match[1], 10)
        map[priceId] = credits
      }
    }
  })

  return map
}

/**
 * Handle completed checkout session
 * Implements idempotent credit assignment with atomic updates
 */
async function handleCheckoutCompleted(session: Stripe.Checkout.Session) {
  // 1. Look up user by stripeCustomerId or email
  let user = null

  if (session.customer) {
    // First try to find by Stripe customer ID
    user = await prisma.user.findUnique({
      where: { stripeCustomerId: session.customer as string }
    })
  }

  // Fallback to email if customer ID lookup failed
  if (!user && session.customer_email) {
    user = await prisma.user.findUnique({
      where: { email: session.customer_email }
    })

    // Update stripeCustomerId if we found user by email
    if (user && session.customer) {
      await prisma.user.update({
        where: { id: user.id },
        data: { stripeCustomerId: session.customer as string }
      })
    }
  }

  // Try metadata.userId as last resort
  if (!user && session.metadata?.userId) {
    user = await prisma.user.findUnique({
      where: { id: session.metadata.userId }
    })
  }

  if (!user) {
    throw new Error(`User not found for session ${session.id}`)
  }

  // 2. Extract credits from session metadata or price_id mapping
  let credits = 0

  if (session.metadata?.credits) {
    credits = parseInt(session.metadata.credits, 10)
  } else if (session.line_items?.data?.[0]?.price?.id) {
    // Fallback to price ID mapping
    const priceId = session.line_items.data[0].price.id
    const priceMap = getPriceIdToCreditsMap()
    credits = priceMap[priceId] || 0
  }

  if (credits <= 0) {
    throw new Error(`Invalid credits amount for session ${session.id}`)
  }

  // Get payment amount
  const amount = session.amount_total ? session.amount_total / 100 : 0

  // 3-5. Atomic transaction: Create Transaction record and update user
  // Using session.id as actionId ensures idempotency (handles duplicate webhooks)
  try {
    await prisma.$transaction(async (tx) => {
      // Check if transaction already exists (duplicate webhook)
      const existingTransaction = await tx.transaction.findUnique({
        where: { actionId: session.id }
      })

      if (existingTransaction) {
        console.log(`Transaction already processed for session ${session.id}`)
        return // Idempotent: skip duplicate webhook
      }

      // Create transaction record
      await tx.transaction.create({
        data: {
          userId: user.id,
          actionId: session.id, // Idempotent key
          type: 'purchase',
          amount,
          creditsDelta: credits,
          stripePaymentId: session.id,
          metadata: {
            customerEmail: session.customer_email,
            customerId: session.customer,
            paymentStatus: session.payment_status
          }
        }
      })

      // Atomically update user credits and totalSpent
      await tx.user.update({
        where: { id: user.id },
        data: {
          credits: { increment: credits },
          totalSpent: { increment: amount }
        }
      })
    })

    console.log(`Successfully assigned ${credits} credits to user ${user.id} for session ${session.id}`)
  } catch (error: any) {
    // Check if error is due to unique constraint violation (race condition)
    if (error.code === 'P2002' && error.meta?.target?.includes('actionId')) {
      console.log(`Duplicate webhook detected for session ${session.id} - skipping`)
      return // Idempotent: another webhook already processed this
    }
    throw error
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.text()
    const signature = req.headers.get('stripe-signature')!

    // Verify webhook signature
    let event: Stripe.Event
    try {
      event = stripe.webhooks.constructEvent(body, signature, webhookSecret)
    } catch (err) {
      console.error('Webhook signature verification failed:', err)
      return NextResponse.json({ error: 'Invalid signature' }, { status: 400 })
    }

    // Handle checkout.session.completed event
    if (event.type === 'checkout.session.completed') {
      let session = event.data.object as Stripe.Checkout.Session

      try {
        // Retrieve full session with line_items expanded for price_id fallback
        if (!session.line_items) {
          session = await stripe.checkout.sessions.retrieve(session.id, {
            expand: ['line_items.data.price']
          })
        }

        await handleCheckoutCompleted(session)
      } catch (error) {
        console.error('Failed to process checkout:', error)
        // Return 200 to acknowledge receipt, but log error
        // Stripe will retry if we return non-200
        throw error
      }
    }

    return NextResponse.json({ received: true })
  } catch (error) {
    console.error('Webhook error:', error)
    return NextResponse.json({ error: 'Webhook processing failed' }, { status: 500 })
  }
}
