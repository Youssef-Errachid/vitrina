import { useRef, useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { Navigate, useLocation, useNavigate } from 'react-router'
import { api } from '../lib/api'
import { getToken, setToken } from '../lib/auth'
import AdminLanguageProvider from './AdminLanguageProvider'
import { useAdminLang } from './adminLangContext'
import LoginForm from './login/LoginForm'
import LoginShowcase from './login/LoginShowcase'
import { useLoginSuccessAnimation } from './login/useLoginSuccessAnimation'

function withWelcomeParam(target) {
  if (typeof target !== 'string') return target
  const hashIndex = target.indexOf('#')
  const path = hashIndex === -1 ? target : target.slice(0, hashIndex)
  const hash = hashIndex === -1 ? '' : target.slice(hashIndex)
  const separator = path.includes('?') ? '&' : '?'
  return `${path}${separator}welcome=1${hash}`
}

export default function LoginPage() {
  return (
    <AdminLanguageProvider>
      <LoginPageContent />
    </AdminLanguageProvider>
  )
}

function LoginPageContent() {
  const { t } = useAdminLang()
  const navigate = useNavigate()
  const location = useLocation()
  const scopeRef = useRef(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errorVisible, setErrorVisible] = useState(false)
  const target = location.state?.from ?? '/admin/orders'
  const { playSuccess, playError, successAnimating } = useLoginSuccessAnimation(scopeRef)

  const login = useMutation({
    mutationFn: () => api('/public/auth/login', { method: 'POST', body: { email, password } }),
    onSuccess: (data) => {
      setToken(data.token)
      playSuccess(() => navigate(withWelcomeParam(target), { replace: true }))
    },
    onError: () => {
      playError(() => setErrorVisible(true))
    },
  })

  if (getToken() && !successAnimating && !login.isSuccess) {
    return <Navigate to={target} replace />
  }

  const error =
    login.error?.status === 401
      ? new Error(t('wrongCredentials'))
      : login.error?.status === 429
        ? new Error(t('tooManyAttempts'))
        : login.error

  function handleSubmit() {
    if (login.isPending || login.isSuccess || successAnimating) return
    login.mutate()
  }

  return (
    <main
      ref={scopeRef}
      className="min-h-screen w-full bg-linear-to-br/srgb from-login-espresso via-login-espresso to-login-roasted-umber flex items-center justify-center p-login-gutter-lg md:p-login-page-margin font-login-body text-login-on-surface antialiased"
    >
      <div className="w-full max-w-5xl">
        {/* Split Authentication Card */}
        <article
          data-anim="card"
          className="relative rounded-login-xl overflow-hidden bg-login-surface border border-login-warm-chestnut shadow-2xl grid grid-cols-1 lg:grid-cols-12"
        >
          {/* Left Panel: Sign In Form */}
          <LoginForm
            email={email}
            onEmailChange={setEmail}
            password={password}
            onPasswordChange={setPassword}
            error={errorVisible ? error : null}
            pending={login.isPending}
            success={successAnimating}
            onSubmit={handleSubmit}
            onClearError={() => {
              setErrorVisible(false)
              login.reset()
            }}
          />

          {/* Right Panel: Editorial Boutique Showcase */}
          <LoginShowcase />

          {/* Full-card fade used by the success/reduced-motion exit */}
          <div
            data-anim="fade-overlay"
            className="pointer-events-none absolute inset-0 z-50 bg-login-espresso opacity-0"
            aria-hidden="true"
          ></div>
        </article>
      </div>
    </main>
  )
}
