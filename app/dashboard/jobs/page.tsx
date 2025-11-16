'use client'

import { useState } from 'react'
import Link from 'next/link'

// Mock jobs data - replace with API call
const mockJobs = [
  { id: '1', title: 'Senior Developer Position', description: 'Looking for an experienced developer...' },
  { id: '2', title: 'UI/UX Designer Needed', description: 'Design modern interfaces...' },
  { id: '3', title: 'Full Stack Engineer', description: 'Build scalable applications...' },
]

export default function JobsPage() {
  const [jobs] = useState(mockJobs)
  const [viewingJob, setViewingJob] = useState<string | null>(null)
  const [error, setError] = useState('')

  const handleViewJob = async (jobId: string) => {
    const token = localStorage.getItem('token')
    if (!token) return

    // Generate unique action ID
    const actionId = `view_job_${jobId}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`

    try {
      const res = await fetch('/api/deduct-credit', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
          actionId,
          jobId,
          source: 'view_job'
        })
      })

      const data = await res.json()

      if (res.status === 402) {
        setError('Insufficient credits. Please purchase more credits.')
        return
      }

      if (!res.ok) {
        setError(data.error || 'Failed to view job')
        return
      }

      // Successfully deducted credit
      setViewingJob(jobId)
      setError('')
    } catch (err) {
      setError('An error occurred')
    }
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <nav className="bg-white shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between h-16 items-center">
            <h1 className="text-xl font-bold">Jobs</h1>
            <Link href="/dashboard" className="text-sm text-blue-600 hover:underline">
              Back to Dashboard
            </Link>
          </div>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {error && (
          <div className="mb-4 bg-red-50 text-red-600 p-4 rounded-lg">
            {error}
          </div>
        )}

        <div className="bg-white rounded-lg shadow">
          <div className="p-6 border-b border-gray-200">
            <h2 className="text-2xl font-bold">Available Jobs</h2>
            <p className="text-sm text-gray-600 mt-1">
              Viewing a job costs 1 credit
            </p>
          </div>

          <div className="divide-y divide-gray-200">
            {jobs.map((job) => (
              <div key={job.id} className="p-6">
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <h3 className="text-lg font-medium">{job.title}</h3>
                    {viewingJob === job.id ? (
                      <p className="text-gray-600 mt-2">{job.description}</p>
                    ) : (
                      <p className="text-gray-400 mt-2 italic">
                        Click "View Details" to see full description
                      </p>
                    )}
                  </div>

                  {viewingJob !== job.id && (
                    <button
                      onClick={() => handleViewJob(job.id)}
                      className="ml-4 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm"
                    >
                      View Details (1 credit)
                    </button>
                  )}
                </div>

                {viewingJob === job.id && (
                  <div className="mt-4 p-4 bg-green-50 rounded-lg">
                    <p className="text-sm text-green-800">
                      ✓ Credit deducted. Full job details now visible.
                    </p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </main>
    </div>
  )
}
