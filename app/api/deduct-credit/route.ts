// POST /api/deduct-credit - Deduct credit (idempotent)
import { NextRequest, NextResponse } from 'next/server'
import { prisma } from '@/lib/db'
import { getUserFromRequest } from '@/lib/auth'

export async function POST(req: NextRequest) {
  try {
    const authUser = getUserFromRequest(req.headers.get('authorization'))
    if (!authUser) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { actionId, jobId, source } = await req.json()

    if (!actionId) {
      return NextResponse.json({ error: 'actionId is required' }, { status: 400 })
    }

    // TODO: Implement atomic, idempotent deduction
    // 1. Start transaction
    // 2. Try to INSERT transaction with actionId (unique constraint)
    // 3. If conflict, return success (already processed)
    // 4. If inserted, check user.credits >= 1
    // 5. If insufficient, rollback and return 402
    // 6. UPDATE user SET credits = credits - 1
    // 7. Commit and return new balance

    const result = await prisma.$transaction(async (tx) => {
      // Check if already processed (idempotency)
      const existing = await tx.transaction.findUnique({ where: { actionId } })
      if (existing) {
        const user = await tx.user.findUnique({ where: { id: authUser.userId } })
        return { alreadyProcessed: true, credits: user!.credits }
      }

      // Get user with lock
      const user = await tx.user.findUnique({ where: { id: authUser.userId } })
      if (!user || user.credits < 1) {
        throw new Error('INSUFFICIENT_CREDITS')
      }

      // Create transaction record
      await tx.transaction.create({
        data: {
          userId: authUser.userId,
          actionId,
          type: 'deduction',
          creditsDelta: -1,
          jobId,
          metadata: { source }
        }
      })

      // Deduct credit
      const updated = await tx.user.update({
        where: { id: authUser.userId },
        data: { credits: { decrement: 1 } }
      })

      return { alreadyProcessed: false, credits: updated.credits }
    })

    return NextResponse.json({
      success: true,
      credits: result.credits,
      alreadyProcessed: result.alreadyProcessed
    })

  } catch (error: any) {
    if (error.message === 'INSUFFICIENT_CREDITS') {
      return NextResponse.json({ error: 'Insufficient credits' }, { status: 402 })
    }
    console.error('Deduct credit error:', error)
    return NextResponse.json({ error: 'Failed to deduct credit' }, { status: 500 })
  }
}
