import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Navigate, useLocation, useNavigate } from 'react-router'
import { api } from '../lib/api'
import { getToken, setToken } from '../lib/auth'
import { Button, ErrorMessage, Field, inputClass } from './ui'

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
    <main className="grid min-h-screen place-items-center bg-slate-100 px-4">
      <form
        className="w-full max-w-sm space-y-4 rounded-2xl bg-white p-6 shadow-sm ring-1 ring-slate-200"
        onSubmit={(e) => {
          e.preventDefault()
          login.mutate()
        }}
      >
        <div>
          <h1 className="text-xl font-semibold text-slate-900">Vitrina admin</h1>
          <p className="text-sm text-slate-500">Log in to manage your store.</p>
        </div>
        <Field label="Email">
          <input type="email" required autoComplete="username" className={inputClass}
                 value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <Field label="Password">
          <input type="password" required autoComplete="current-password" maxLength={72} className={inputClass}
                 value={password} onChange={(e) => setPassword(e.target.value)} />
        </Field>
        <ErrorMessage error={error} />
        <Button type="submit" className="w-full" disabled={login.isPending}>
          {login.isPending ? 'Logging in…' : 'Log in'}
        </Button>
      </form>
    </main>
  )
}
