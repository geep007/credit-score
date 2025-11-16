'use client'

import Link from 'next/link'

export default function TransactionsPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <h1 className="text-xl font-bold">Transaction History</h1>
            <Link href="/dashboard" className="text-sm text-blue-600 hover:underline">
              Back to Dashboard
            </Link>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="bg-white rounded-lg shadow">
          <div className="p-6 border-b border-gray-200">
            <h2 className="text-2xl font-bold">Your Transactions</h2>
          </div>

          <div className="p-6">
            <p className="text-gray-600 text-center py-8">
              No transactions yet. Purchase credits to get started!
            </p>
            {/* TODO: Fetch and display transactions from API */}
          </div>
        </div>
      </main>
    </div>
  )
}
