import type { Metadata } from 'next'
import './globals.css'
import { Toaster } from 'react-hot-toast'

export const metadata: Metadata = {
  title: 'Luminar AI — Multi-Agent Research Platform',
  description: 'Autonomous AI agents collaborate to research, analyze, and present any topic',
  icons: { icon: '/favicon.ico' },
}

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body>
        {children}
        <Toaster
          position="top-right"
          toastOptions={{
            style: {
              background: '#0d1520',
              color: '#e2e8f0',
              border: '1px solid #1a2535',
              fontFamily: 'Space Grotesk, sans-serif',
            },
            success: { iconTheme: { primary: '#00ff87', secondary: '#020408' } },
            error: { iconTheme: { primary: '#ff4757', secondary: '#020408' } },
          }}
        />
      </body>
    </html>
  )
}
