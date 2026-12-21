import { useState } from 'react'

export default function LoginForm({
  email,
  onEmailChange,
  password,
  onPasswordChange,
  error,
  pending,
  onSubmit,
  onClearError,
}) {
  const [showPassword, setShowPassword] = useState(false)
  const [notice, setNotice] = useState(null)

  function handleSubmit(e) {
    e.preventDefault()
    onClearError()

    const trimmedEmail = email.trim()
    if (!trimmedEmail || !password) {
      setNotice('Enter both your admin email and password to sign in.')
      return
    }

    setNotice(null)
    onSubmit()
  }

  function handleForgotPassword(e) {
    e.preventDefault()
    onClearError()
    // TODO: connect "Forgot password?" to the password-reset flow once the backend endpoint exists.
    setNotice('Contact your workspace owner to reset administrator credentials.')
  }

  return (
    <section className="lg:col-span-6 bg-login-surface p-login-gutter-xl md:p-login-section flex flex-col justify-between gap-login-gutter-xl">
      <div className="flex flex-col gap-login-gutter-lg">
        {/* Brand Header */}
        <header className="flex items-center justify-between gap-login-gutter-md">
          <div className="flex items-center gap-login-gutter-sm">
            <span
              className="inline-flex items-center justify-center w-9 h-9 rounded-login-full bg-login-espresso text-login-ivory-cream font-login-display text-login-title-lg shadow-sm"
              aria-hidden="true"
            >
              V
            </span>
            <div className="flex flex-col">
              <span className="font-login-label text-login-label-sm uppercase text-login-on-surface">Vitrina</span>
            </div>
          </div>
          <span className="font-login-mono text-login-mono-sm px-login-gutter-md py-login-gutter-xs rounded-login-full bg-login-surface-container border border-login-outline-variant text-login-on-surface-variant">
            Admin Portal
          </span>
        </header>

        {/* Page Heading */}
        <div className="flex flex-col gap-login-gutter-xs pt-login-gutter-sm">
          <h1 className="font-login-headline text-login-headline-lg text-login-on-surface">Sign in</h1>
          <p className="font-login-body text-login-body-md text-login-on-surface-variant">
            Enter your administrator credentials to manage your storefront.
          </p>
          <div className="w-12 h-0.5 rounded-login-full bg-login-accent mt-login-gutter-xs" aria-hidden="true"></div>
        </div>

        {/* Form */}
        <form className="flex flex-col gap-login-gutter-lg pt-login-gutter-xs" noValidate onSubmit={handleSubmit}>
          {/* Email Field */}
          <label className="flex flex-col gap-login-gutter-xs w-full">
            <span className="font-login-label text-login-label-lg text-login-on-surface">Email</span>
            <div className="relative flex items-center">
              <span
                className="material-symbols-outlined absolute left-login-gutter-md text-login-warm-chestnut pointer-events-none text-login-title-lg"
                aria-hidden="true"
              >
                mail
              </span>
              <input
                id="email-input"
                type="email"
                name="email"
                autoComplete="email"
                inputMode="email"
                placeholder="admin@vitrinastore.com"
                required
                value={email}
                onChange={(e) => onEmailChange(e.target.value)}
                className="w-full rounded-login-md bg-login-surface-container border border-login-outline-variant pl-login-section pr-login-gutter-md py-login-gutter-md font-login-body text-login-body-md text-login-on-surface placeholder:text-login-warm-chestnut focus:border-login-accent focus:ring-1 focus:ring-login-accent focus:outline-none transition-colors duration-login-state-change ease-login-state-change"
              />
            </div>
          </label>

          {/* Password Field */}
          <div className="flex flex-col gap-login-gutter-xs w-full">
            <div className="flex items-center justify-between gap-login-gutter-sm">
              <label htmlFor="password-input" className="font-login-label text-login-label-lg text-login-on-surface">
                Password
              </label>
              <a
                href="#forgot-password"
                onClick={handleForgotPassword}
                className="font-login-body text-login-body-md text-login-roasted-umber hover:text-login-espresso underline underline-offset-4 decoration-login-accent transition-colors duration-login-state-change ease-login-state-change"
              >
                Forgot password?
              </a>
            </div>
            <div className="relative flex items-center">
              <span
                className="material-symbols-outlined absolute left-login-gutter-md text-login-warm-chestnut pointer-events-none text-login-title-lg"
                aria-hidden="true"
              >
                lock
              </span>
              <input
                id="password-input"
                type={showPassword ? 'text' : 'password'}
                name="password"
                autoComplete="current-password"
                placeholder="Enter your password"
                required
                value={password}
                onChange={(e) => onPasswordChange(e.target.value)}
                className="w-full rounded-login-md bg-login-surface-container border border-login-outline-variant pl-login-section pr-login-section py-login-gutter-md font-login-body text-login-body-md text-login-on-surface placeholder:text-login-warm-chestnut focus:border-login-accent focus:ring-1 focus:ring-login-accent focus:outline-none transition-colors duration-login-state-change ease-login-state-change"
              />
              <button
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                aria-pressed={showPassword}
                className="absolute right-login-gutter-sm inline-flex items-center justify-center w-9 h-9 rounded-login-full text-login-on-surface-variant hover:bg-login-surface-container-high hover:text-login-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-login-accent transition-colors duration-login-state-change ease-login-state-change cursor-pointer"
              >
                <span className="material-symbols-outlined text-login-title-lg" aria-hidden="true">
                  {showPassword ? 'visibility_off' : 'visibility'}
                </span>
              </button>
            </div>
          </div>

          {/* Status / Validation Feedback */}
          {error ? (
            <p
              role="alert"
              className="rounded-login-md bg-login-surface-container border border-login-error px-login-gutter-md py-login-gutter-sm font-login-body text-login-body-md text-login-error"
            >
              {error.message ?? String(error)}
            </p>
          ) : notice ? (
            <p
              role="status"
              aria-live="polite"
              className="rounded-login-md bg-login-surface-container border border-login-outline-variant px-login-gutter-md py-login-gutter-sm font-login-body text-login-body-md text-login-on-surface"
            >
              {notice}
            </p>
          ) : null}

          {/* Primary Submit Button */}
          <div className="pt-login-gutter-sm">
            <button
              type="submit"
              disabled={pending}
              aria-busy={pending || undefined}
              className="w-full inline-flex items-center justify-center gap-login-gutter-sm px-login-gutter-xl py-login-gutter-md rounded-login-full bg-login-primary text-login-on-primary font-login-label text-login-label-lg hover:bg-login-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-login-accent focus-visible:ring-offset-2 focus-visible:ring-offset-login-surface active:scale-[0.99] transition-colors duration-login-state-change ease-login-state-change shadow-md hover:shadow-lg cursor-pointer disabled:cursor-not-allowed disabled:opacity-70"
            >
              <span>{pending ? 'Signing in…' : 'Sign in'}</span>
              <span className="material-symbols-outlined text-login-title-lg" aria-hidden="true">
                arrow_forward
              </span>
            </button>
          </div>
        </form>
      </div>

      {/* Footer Note */}
      <footer className="pt-login-gutter-md border-t border-login-outline-variant flex items-center justify-between gap-login-gutter-md">
        <div className="flex items-center gap-login-gutter-xs text-login-warm-chestnut">
          <span className="material-symbols-outlined text-login-body-lg" aria-hidden="true">
            verified_user
          </span>
          <span className="font-login-body text-login-body-md">Admin access only.</span>
        </div>
        <span className="font-login-mono text-login-mono-sm text-login-warm-chestnut">Vitrina Commerce</span>
      </footer>
    </section>
  )
}
