import { redirect } from '@tanstack/react-router'
import { getCurrentSession } from '@/features/auth/api/session'

export async function requireSession() {
  if (!(await getCurrentSession())) throw redirect({ to: '/login' })
}

export async function requireVisitor() {
  if (await getCurrentSession()) throw redirect({ to: '/' })
}
