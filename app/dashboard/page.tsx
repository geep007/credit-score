'use client'

import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'

interface User {
  id: string
  email: string
  credits: number
  totalSpent: number
}

export default function DashboardPage() {
  const router = useRouter()
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [showBuyModal, setShowBuyModal] = useState(false)

  useEffect(() => {
    fetchUser()
  }, [])

  const fetchUser = async () => {
    const token = localStorage.getItem('token')
    if (!token) {
      router.push('/login')
      return
    }

    try {
      const res = await fetch('/api/auth/me', {
        headers: { Authorization: `Bearer ${token}` }
      })

      if (!res.ok) {
        localStorage.removeItem('token')
        router.push('/login')
        return
      }

      const data = await res.json()
      setUser(data.user)
    } catch (err) {
      console.error('Failed to fetch user', err)
    } finally {
      setLoading(false)
    }
  }

  const handleLogout = () => {
    localStorage.removeItem('token')
    router.push('/')
  }

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <h1 className="text-xl font-bold">Credit System</h1>
            <div className="flex items-center gap-4">
              <span className="text-sm text-gray-600">{user?.email}</span>
              <button
                onClick={handleLogout}
                className="text-sm text-gray-600 hover:text-gray-900"
              >
                Logout
              </button>
            </div>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white p-6 rounded-lg shadow">
            <h3 className="text-sm font-medium text-gray-600">Available Credits</h3>
            <p className="text-3xl font-bold text-blue-600 mt-2">{user?.credits || 0}</p>
          </div>

          <div className="bg-white p-6 rounded-lg shadow">
            <h3 className="text-sm font-medium text-gray-600">Total Spent</h3>
            <p className="text-3xl font-bold text-gray-900 mt-2">
              ${user?.totalSpent?.toFixed(2) || '0.00'}
            </p>
          </div>

          <div className="bg-white p-6 rounded-lg shadow flex items-center justify-center">
            <button
              onClick={() => setShowBuyModal(true)}
              className="px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition font-medium"
            >
              Buy Credits
            </button>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <h2 className="text-xl font-bold mb-4">Quick Links</h2>
          <div className="space-y-2">
            <Link
              href="/dashboard/jobs"
              className="block p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition"
            >
              <h3 className="font-medium">View Jobs</h3>
              <p className="text-sm text-gray-600">Browse available jobs (costs 1 credit per view)</p>
            </Link>
            <Link
              href="/dashboard/transactions"
              className="block p-4 border border-gray-200 rounded-lg hover:bg-gray-50 transition"
            >
              <h3 className="font-medium">Transaction History</h3>
              <p className="text-sm text-gray-600">View your credit purchases and usage</p>
            </Link>
          </div>
        </div>
      </main>

      {showBuyModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-lg p-6 max-w-md w-full">
            <h2 className="text-2xl font-bold mb-4">Buy Credits</h2>
            <p className="text-gray-600 mb-6">Select a credit package:</p>

            <div className="space-y-3">
              <button className="w-full p-4 border-2 border-gray-200 rounded-lg hover:border-blue-500 text-left">
                <div className="flex justify-between items-center">
                  <div>
                    <p className="font-medium">10 Credits</p>
                    <p className="text-sm text-gray-600">Perfect for trying out</p>
                  </div>
                  <p className="text-xl font-bold">$5</p>
                </div>
              </button>

              <button className="w-full p-4 border-2 border-gray-200 rounded-lg hover:border-blue-500 text-left">
                <div className="flex justify-between items-center">
                  <div>
                    <p className="font-medium">50 Credits</p>
                    <p className="text-sm text-gray-600">Most popular</p>
                  </div>
                  <p className="text-xl font-bold">$20</p>
                </div>
              </button>

              <button className="w-full p-4 border-2 border-gray-200 rounded-lg hover:border-blue-500 text-left">
                <div className="flex justify-between items-center">
                  <div>
                    <p className="font-medium">100 Credits</p>
                    <p className="text-sm text-gray-600">Best value</p>
                  </div>
                  <p className="text-xl font-bold">$35</p>
                </div>
              </button>
            </div>

            <button
              onClick={() => setShowBuyModal(false)}
              className="w-full mt-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              Cancel
            </button>

            <p className="text-xs text-gray-500 text-center mt-4">
              Payment processing via Stripe (setup required)
            </p>
          </div>
        </div>
      )}
    </div>
  )
}
