import { QueryClientProvider } from '@tanstack/react-query'
import { type ErrorComponentProps, Outlet } from '@tanstack/react-router'
import { useAuthStateSync } from '@/features/auth/api/session'
import { ErrorBoundary } from '@/shared/components/ErrorBoundary'
import { TrialBanner } from '@/shared/components/TrialMark'
import { Button } from '@/shared/components/ui/button'
import { Toaster } from '@/shared/components/ui/sonner'
import { queryClient } from '@/shared/lib/query-client'

export function RootLayout() {
  useAuthStateSync()

  return (
    <QueryClientProvider client={queryClient}>
      <TrialBanner />
      <ErrorBoundary
        fallback={(error, reset) => (
          <div className="flex min-h-dvh flex-col items-center justify-center gap-4 p-8 text-center">
            <h1 className="font-semibold text-2xl text-destructive">Terjadi kesalahan</h1>
            <p className="text-muted-foreground">{error.message}</p>
            <Button type="button" onClick={reset}>
              Coba lagi
            </Button>
          </div>
        )}
      >
        <Outlet />
      </ErrorBoundary>
      <Toaster position="top-right" />
    </QueryClientProvider>
  )
}

export function MissingPage() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-2 p-8 text-center">
      <h1 className="font-semibold text-2xl text-foreground">Halaman tidak ditemukan</h1>
      <p className="text-muted-foreground">Halaman yang Anda cari tidak ada.</p>
    </div>
  )
}

export function FailedPage({ error }: ErrorComponentProps) {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-2 p-8 text-center">
      <h1 className="font-semibold text-2xl text-destructive">Terjadi kesalahan</h1>
      <p className="text-muted-foreground">
        {error instanceof Error ? error.message : 'Coba muat ulang halaman.'}
      </p>
    </div>
  )
}
