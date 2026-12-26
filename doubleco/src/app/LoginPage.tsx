import { AuthLayout } from '@/features/auth/components/AuthLayout'
import { LoginForm } from '@/features/auth/components/LoginForm'

export function LoginPage() {
  return (
    <AuthLayout
      title="Selamat datang"
      description="Masuk dengan username dan password akun Maryam."
      credit="Created and designed by Denny Angesti Pratama"
      footer={
        <span className="text-muted-foreground">
          Belum punya akun atau lupa password? Urus di aplikasi Maryam.
        </span>
      }
    >
      <LoginForm />
    </AuthLayout>
  )
}
