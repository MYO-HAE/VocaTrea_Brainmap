import type { Metadata } from 'next'
import '../styles/globals.css'
import { ToastContainer } from '@/components/ui/toast'
import { AuthProvider } from '@/lib/auth/context'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import '@/lib/env-validation' // Validate environment variables on startup

export const metadata: Metadata = {
  title: 'Vocab BrainMap - Big 3 Academy Vocabulary Learning',
  description: 'Scientifically-backed vocabulary learning platform for elite elementary students preparing for Daechi-dong Big 3 academy entrance',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="ko">
      <body>
        <ErrorBoundary>
          <AuthProvider>
            {children}
            <ToastContainer />
          </AuthProvider>
        </ErrorBoundary>
      </body>
    </html>
  )
}

