import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Navigate, useLocation, useNavigate } from 'react-router'
import { api } from '../lib/api'
import { getToken, setToken } from '../lib/auth'
import LoginForm from './login/LoginForm'
import LoginShowcase from './login/LoginShowcase'

export default function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const target = location.state?.from ?? '/admin/orders'

  const login = useMutation({
    mutationFn: () => api('/public/auth/login', { method: 'POST', body: { email, password } }),
    onSuccess: (data) => {
      setToken(data.token)
      navigate(target, { replace: true })
    },
  })

  if (getToken()) return <Navigate to={target} replace />

  const error =
    login.error?.status === 401 ? new Error('Wrong email or password.') : login.error

  return (
    <main className="min-h-screen w-full bg-linear-to-br/srgb from-login-espresso via-login-espresso to-login-roasted-umber flex items-center justify-center p-login-gutter-lg md:p-login-page-margin font-login-body text-login-on-surface antialiased">
      <div className="w-full max-w-5xl">
        {/* Split Authentication Card */}
        <article className="rounded-login-xl overflow-hidden bg-login-surface border border-login-warm-chestnut shadow-2xl grid grid-cols-1 lg:grid-cols-12">
          {/* Left Panel: Sign In Form */}
          <LoginForm
            email={email}
            onEmailChange={setEmail}
            password={password}
            onPasswordChange={setPassword}
            error={error}
            pending={login.isPending}
            onSubmit={() => login.mutate()}
            onClearError={() => login.reset()}
          />

          {/* Right Panel: Editorial Boutique Showcase */}
          <LoginShowcase />
        </article>
      </div>
    </main>
  )
}
