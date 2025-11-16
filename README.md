# Credit Purchase & Deduction System

A production-ready credit-based payment system built with Next.js 14, Stripe, and PostgreSQL. Features secure authentication, idempotent credit deduction, and webhook-based credit assignment.

## Features

- **Stripe Integration**: Secure payment processing with Stripe Checkout
- **Idempotent Operations**: Guaranteed once-only processing for webhooks and deductions
- **JWT Authentication**: Secure user sessions with JSON Web Tokens
- **Credit Management**: Purchase, track, and deduct credits atomically
- **Transaction History**: Complete audit trail of all credit operations
- **PostgreSQL Database**: Transactional guarantees with Prisma ORM

## Tech Stack

- **Frontend**: Next.js 14 (App Router), React, TypeScript, Tailwind CSS
- **Backend**: Next.js API Routes (serverless)
- **Database**: PostgreSQL with Prisma ORM
- **Payments**: Stripe Checkout + Webhooks
- **Auth**: JWT with bcrypt password hashing
- **Deployment**: Vercel (recommended)

## Project Structure

```
credit-system/
├── app/
│   ├── api/
│   │   ├── auth/
│   │   │   ├── register/route.ts    # User registration
│   │   │   ├── login/route.ts       # User login
│   │   │   └── me/route.ts          # Get current user
│   │   ├── webhook/
│   │   │   └── stripe/route.ts      # Stripe webhook handler
│   │   ├── create-checkout-session/route.ts  # Create Stripe session
│   │   └── deduct-credit/route.ts   # Deduct credit (idempotent)
│   ├── dashboard/
│   │   ├── page.tsx                 # Dashboard home
│   │   ├── jobs/page.tsx            # Jobs listing
│   │   └── transactions/page.tsx    # Transaction history
│   ├── login/page.tsx               # Login page
│   ├── register/page.tsx            # Registration page
│   └── page.tsx                     # Landing page
├── lib/
│   ├── db.ts                        # Prisma client
│   └── auth.ts                      # Auth utilities
├── prisma/
│   └── schema.prisma                # Database schema
└── .env.example                     # Environment variables template
```

## Database Schema

### Users
- `id`: Unique identifier
- `email`: User email (unique)
- `passwordHash`: Bcrypt hashed password
- `credits`: Available credit balance
- `totalSpent`: Total amount spent
- `stripeCustomerId`: Stripe customer ID

### Transactions
- `id`: Unique identifier
- `userId`: Reference to user
- `actionId`: Unique action identifier (for idempotency)
- `type`: 'purchase' or 'deduction'
- `amount`: Payment amount (for purchases)
- `creditsDelta`: Change in credits (+/-)
- `stripePaymentId`: Stripe session/payment ID
- `jobId`: Related job (for deductions)
- `metadata`: Additional data (JSON)

### Jobs & Messages
- Basic job listing and messaging functionality
- Used to demonstrate credit deduction

## Setup Instructions

### 1. Prerequisites

- Node.js 18+ and npm
- PostgreSQL database (local or hosted - Supabase, Railway, Neon, etc.)
- Stripe account

### 2. Install Dependencies

```bash
cd "/Users/geetparmar/Desktop/Claude code"
npm install
```

### 3. Configure Environment Variables

Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

Update the variables:

```env
# Database - Get from your PostgreSQL provider
DATABASE_URL="postgresql://user:password@host:5432/dbname"

# Stripe - Get from https://dashboard.stripe.com/test/apikeys
STRIPE_SECRET_KEY="sk_test_..."
STRIPE_WEBHOOK_SECRET="whsec_..."  # Get after setting up webhook
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY="pk_test_..."

# JWT - Generate a random secret
JWT_SECRET="your-random-secret-key"

# App URL
NEXT_PUBLIC_APP_URL="http://localhost:3000"

# Stripe Price IDs (create products in Stripe first)
PRICE_ID_10_CREDITS="price_xxx"
PRICE_ID_50_CREDITS="price_xxx"
PRICE_ID_100_CREDITS="price_xxx"
```

### 4. Set Up Database

```bash
# Generate Prisma client
npm run db:generate

# Push schema to database (for development)
npm run db:push

# OR run migrations (for production)
npm run db:migrate
```

### 5. Run Development Server

```bash
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000)

## Stripe Setup Guide

### 1. Create Products & Prices

In [Stripe Dashboard](https://dashboard.stripe.com/test/products):

1. Create products (e.g., "10 Credits", "50 Credits", "100 Credits")
2. Set one-time payment prices
3. Copy the Price IDs to your `.env` file

### 2. Configure Webhook

1. Go to [Webhooks](https://dashboard.stripe.com/test/webhooks)
2. Click "Add endpoint"
3. URL: `https://your-domain.com/api/webhook/stripe`
4. Events: Select `checkout.session.completed`
5. Copy the webhook signing secret to `STRIPE_WEBHOOK_SECRET`

## API Endpoints

### Authentication

**POST /api/auth/register**
```json
{
  "email": "user@example.com",
  "password": "password123"
}
```

**POST /api/auth/login**
```json
{
  "email": "user@example.com",
  "password": "password123"
}
```

**GET /api/auth/me**
Headers: `Authorization: Bearer <token>`

### Payments

**POST /api/create-checkout-session**
```json
{
  "priceId": "price_xxx",
  "credits": 10
}
```

**POST /api/webhook/stripe**
Stripe webhook endpoint (auto-called by Stripe)

### Credits

**POST /api/deduct-credit**
```json
{
  "actionId": "view_job_123_unique_id",
  "jobId": "job_123",
  "source": "view_job"
}
```

## Key Implementation Details

### Idempotency

All credit operations are idempotent using unique `actionId`:

- **Webhooks**: Use `checkout.session.id` as `actionId`
- **Deductions**: Client generates unique ID (e.g., `view_job_{id}_{timestamp}_{random}`)
- Database enforces uniqueness with `UNIQUE` constraint on `Transaction.actionId`

### Atomic Operations

Credit deductions use Prisma transactions:

```typescript
await prisma.$transaction(async (tx) => {
  // 1. Check if already processed
  // 2. Verify sufficient credits
  // 3. Insert transaction record
  // 4. Update user credits
})
```

### Security

- Passwords hashed with bcrypt (10 rounds)
- JWT tokens expire after 7 days
- Stripe webhook signatures verified
- Authorization required for protected routes
- SQL injection prevented by Prisma ORM

## Testing

### Test Credit Deduction

```bash
# Register user
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"email":"test@example.com","password":"password123"}'

# Response includes token
TOKEN="<your_jwt_token>"

# Deduct credit (idempotent)
curl -X POST http://localhost:3000/api/deduct-credit \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "actionId": "test_action_1",
    "jobId": "job_1",
    "source": "test"
  }'

# Try again with same actionId (should return already processed)
curl -X POST http://localhost:3000/api/deduct-credit \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer $TOKEN" \
  -d '{
    "actionId": "test_action_1",
    "jobId": "job_1",
    "source": "test"
  }'
```

### Test Webhook (Local)

Use [Stripe CLI](https://stripe.com/docs/stripe-cli):

```bash
# Install Stripe CLI
# Forward webhooks to local
stripe listen --forward-to localhost:3000/api/webhook/stripe

# Trigger test event
stripe trigger checkout.session.completed
```

## Deployment (Vercel)

### 1. Push to GitHub

```bash
git init
git add .
git commit -m "Initial commit"
git remote add origin <your-repo-url>
git push -u origin main
```

### 2. Deploy to Vercel

1. Go to [Vercel](https://vercel.com)
2. Import your repository
3. Add environment variables from `.env`
4. Deploy

### 3. Update Stripe Webhook

Update webhook URL to production domain:
`https://your-app.vercel.app/api/webhook/stripe`

## TODO / Enhancement Ideas

- [ ] Implement full Stripe checkout flow in Buy Credits modal
- [ ] Add transaction history API and display
- [ ] Email notifications for purchases
- [ ] Admin panel for credit adjustments
- [ ] Rate limiting on deduction endpoint
- [ ] Input validation with Zod
- [ ] Add refresh tokens for JWT
- [ ] Implement credit packages configuration
- [ ] Add analytics/reporting dashboard
- [ ] Support for subscription-based credits

## Troubleshooting

**Database connection fails**
- Verify `DATABASE_URL` is correct
- Ensure database is accessible from your network
- Check database user has proper permissions

**Webhook signature verification fails**
- Ensure `STRIPE_WEBHOOK_SECRET` matches webhook endpoint
- Use raw body for signature verification (Next.js handles this)

**JWT token invalid**
- Check `JWT_SECRET` is set and consistent
- Verify token hasn't expired (7 day default)

## License

MIT

## Support

For issues and questions, refer to the TODO comments in the code or create an issue in the repository.
