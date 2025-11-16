import type { Metadata } from 'next'
import './globals.css'

export const metadata: Metadata = {
  title: 'Credit System',
  description: 'Credit purchase and deduction platform',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  )
}
