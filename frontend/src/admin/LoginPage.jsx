import { useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Navigate, useLocation, useNavigate, useSearchParams } from 'react-router'
import { api } from '../lib/api'
import { getToken, setToken } from '../lib/auth'
import AuthCard from './login/AuthCard'
import BrandPanel from './login/BrandPanel'
import ResetPasswordForm from './login/ResetPasswordForm'
import SignInForm from './login/SignInForm'

export default function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams, setSearchParams] = useSearchParams()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const target = location.state?.from ?? '/admin/orders'
  const view = searchParams.get('view') === 'reset' ? 'reset' : 'signin'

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

  function changeView(next) {
    setSearchParams(next === 'reset' ? { view: 'reset' } : {}, { state: location.state })
  }

  return (
    <AuthCard
      view={view}
      brand={<BrandPanel view={view} />}
      signIn={
        <SignInForm
          email={email}
          onEmailChange={setEmail}
          password={password}
          onPasswordChange={setPassword}
          error={error}
          pending={login.isPending}
          onSubmit={() => login.mutate()}
          onForgotPassword={() => changeView('reset')}
        />
      }
      reset={
        <ResetPasswordForm
          email={email}
          onEmailChange={setEmail}
          onBack={() => changeView('signin')}
        />
      }
    />
  )
}
