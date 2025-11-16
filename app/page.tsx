import Link from 'next/link'

export default function Home() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-24">
      <div className="text-center space-y-8">
        <h1 className="text-4xl font-bold">Credit System</h1>
        <p className="text-xl text-gray-600">
          Secure credit purchase and deduction platform
        </p>

        <div className="flex gap-4 justify-center">
          <Link
            href="/login"
            className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition"
          >
            Login
          </Link>
          <Link
            href="/register"
            className="px-6 py-3 bg-gray-200 text-gray-800 rounded-lg hover:bg-gray-300 transition"
          >
            Register
          </Link>
        </div>

        <div className="mt-12 text-sm text-gray-500 space-y-2">
          <p><strong>Features:</strong></p>
          <ul className="list-disc list-inside">
            <li>Stripe payment integration</li>
            <li>Idempotent credit deduction</li>
            <li>Secure authentication with JWT</li>
            <li>Transaction history</li>
          </ul>
        </div>
      </div>
    </main>
  )
}
