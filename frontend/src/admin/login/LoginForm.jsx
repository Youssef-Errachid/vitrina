import { useState } from 'react'
import vitrenaLogo from '../../assets/landing/vitrenaLogo.webp'
import AdminLanguageSwitcher from '../AdminLanguageSwitcher'
import { useAdminLang } from '../adminLangContext'

export default function LoginForm({
  email,
  onEmailChange,
  password,
  onPasswordChange,
  error,
  pending,
  onSubmit,
  onClearError,
  success = false,
}) {
  const { t } = useAdminLang()
  const [showPassword, setShowPassword] = useState(false)
  const [notice, setNotice] = useState(null)

  function handleSubmit(e) {
    e.preventDefault()
    if (pending || success) return
    onClearError()

    const trimmedEmail = email.trim()
    if (!trimmedEmail || !password) {
      setNotice(t('missingCredentials'))
      return
    }

    setNotice(null)
    onSubmit()
  }

  function handleForgotPassword(e) {
    e.preventDefault()
    onClearError()
    // TODO: connect "Forgot password?" to the password-reset flow once the backend endpoint exists.
    setNotice(t('forgotPasswordNotice'))
  }

  return (
    <section data-anim="form" className="lg:col-span-6 bg-login-surface p-login-gutter-xl md:p-login-section flex flex-col justify-between gap-login-gutter-xl">
      <div className="flex flex-col gap-login-gutter-lg">
        {/* Brand Header */}
        <header data-anim="form-header" className="flex flex-wrap items-center justify-between gap-login-gutter-sm">
          <span className="inline-flex items-center justify-center rounded-login-md bg-login-espresso px-login-gutter-sm py-login-gutter-xs shadow-sm">
            <img
              src={vitrenaLogo}
              alt="Vitrina"
              width={480}
              height={160}
              className="h-7 w-auto mix-blend-screen"
            />
          </span>
          <div className="flex flex-wrap items-center justify-end gap-login-gutter-sm">
            <AdminLanguageSwitcher variant="login" />
            <span className="font-login-mono text-login-mono-sm px-login-gutter-md py-login-gutter-xs rounded-login-full bg-login-surface-container border border-login-outline-variant text-login-on-surface-variant">
              {t('adminPortal')}
            </span>
          </div>
        </header>

        {/* Page Heading */}
        <div data-anim="form-heading" className="flex flex-col gap-login-gutter-xs pt-login-gutter-sm">
          <h1 data-anim="form-heading-title" className="font-login-headline text-login-headline-lg text-login-on-surface">{t('signIn')}</h1>
          <p data-anim="form-heading-subtitle" className="font-login-body text-login-body-md text-login-on-surface-variant">
            {t('loginSubtitle')}
          </p>
          <div data-anim="form-heading-bar" className="w-12 h-0.5 rounded-login-full bg-login-accent mt-login-gutter-xs" aria-hidden="true"></div>
        </div>

        {/* Form */}
        <form className="flex flex-col gap-login-gutter-lg pt-login-gutter-xs" noValidate onSubmit={handleSubmit}>
          {/* Email Field */}
          <label data-anim="field-email" className="flex flex-col gap-login-gutter-xs w-full">
            <span className="font-login-label text-login-label-lg text-login-on-surface">{t('email')}</span>
            <div className="relative flex items-center">
              <span
                className="material-symbols-outlined absolute start-login-gutter-md text-login-warm-chestnut pointer-events-none text-login-title-lg"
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
                disabled={pending || success}
                onChange={(e) => onEmailChange(e.target.value)}
                className="w-full rounded-login-md bg-login-surface-container border border-login-outline-variant ps-login-section pe-login-gutter-md py-login-gutter-md font-login-body text-login-body-md text-login-on-surface placeholder:text-login-warm-chestnut focus:border-login-accent focus:ring-1 focus:ring-login-accent focus:outline-none transition-colors duration-login-state-change ease-login-state-change"
              />
            </div>
          </label>

          {/* Password Field */}
          <div className="flex flex-col gap-login-gutter-xs w-full">
            <div
              data-anim="field-password-label"
              className="flex items-center justify-between gap-login-gutter-sm"
            >
              <label htmlFor="password-input" className="font-login-label text-login-label-lg text-login-on-surface">
                {t('password')}
              </label>
              <a
                href="#forgot-password"
                data-anim="forgot-password"
                onClick={handleForgotPassword}
                className="font-login-body text-login-body-md text-login-roasted-umber hover:text-login-espresso underline underline-offset-4 decoration-login-accent transition-colors duration-login-state-change ease-login-state-change"
              >
                {t('forgotPassword')}
              </a>
            </div>
            <div data-anim="field-password" className="relative flex items-center">
              <span
                className="material-symbols-outlined absolute start-login-gutter-md text-login-warm-chestnut pointer-events-none text-login-title-lg"
                aria-hidden="true"
              >
                lock
              </span>
              <input
                id="password-input"
                type={showPassword ? 'text' : 'password'}
                name="password"
                autoComplete="current-password"
                placeholder={t('enterPassword')}
                required
                value={password}
                disabled={pending || success}
                onChange={(e) => onPasswordChange(e.target.value)}
                className="w-full rounded-login-md bg-login-surface-container border border-login-outline-variant ps-login-section pe-login-section py-login-gutter-md font-login-body text-login-body-md text-login-on-surface placeholder:text-login-warm-chestnut focus:border-login-accent focus:ring-1 focus:ring-login-accent focus:outline-none transition-colors duration-login-state-change ease-login-state-change"
              />
              <button
                type="button"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? t('hidePassword') : t('showPassword')}
                aria-pressed={showPassword}
                className="absolute end-login-gutter-sm inline-flex items-center justify-center w-9 h-9 rounded-login-full text-login-on-surface-variant hover:bg-login-surface-container-high hover:text-login-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-login-accent transition-colors duration-login-state-change ease-login-state-change cursor-pointer"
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
            <div className="relative">
              <span
                data-anim="button-ring"
                className="pointer-events-none absolute inset-0 z-10 rounded-login-full border-2 border-login-accent opacity-0"
                aria-hidden="true"
              ></span>
              <button
                type="submit"
                data-anim="submit-button"
                disabled={pending || success}
                aria-busy={pending || success || undefined}
                className={`w-full inline-flex items-center justify-center gap-login-gutter-sm px-login-gutter-xl py-login-gutter-md rounded-login-full bg-login-primary text-login-on-primary font-login-label text-login-label-lg hover:bg-login-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-login-accent focus-visible:ring-offset-2 focus-visible:ring-offset-login-surface active:scale-[0.99] transition-colors duration-login-state-change ease-login-state-change shadow-md hover:shadow-lg cursor-pointer disabled:cursor-not-allowed ${
                  success ? 'disabled:opacity-100' : 'disabled:opacity-70'
                }`}
              >
                <span data-anim="button-label" className="inline-grid place-items-center">
                  {success ? (
                    <>
                      <span data-anim="button-label-pending" className="col-start-1 row-start-1">
                        {t('signingIn')}
                      </span>
                      <span
                        data-anim="button-label-welcome"
                        className="col-start-1 row-start-1 opacity-0"
                      >
                        {t('welcome')}
                      </span>
                    </>
                  ) : (
                    <span className="col-start-1 row-start-1">{pending ? t('signingIn') : t('signIn')}</span>
                  )}
                </span>
                {success ? (
                  <span data-anim="button-icon" className="relative inline-grid place-items-center">
                    <span
                      data-anim="button-icon-arrow"
                      className="material-symbols-outlined col-start-1 row-start-1 text-login-title-lg"
                      aria-hidden="true"
                    >
                      arrow_forward
                    </span>
                    <span
                      data-anim="button-icon-check"
                      className="material-symbols-outlined col-start-1 row-start-1 text-login-title-lg opacity-0"
                      aria-hidden="true"
                    >
                      check
                    </span>
                  </span>
                ) : (
                  <span
                    data-anim="button-icon"
                    className="material-symbols-outlined text-login-title-lg"
                    aria-hidden="true"
                  >
                    arrow_forward
                  </span>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>

      {/* Footer Note */}
      <footer data-anim="form-footer" className="pt-login-gutter-md border-t border-login-outline-variant flex items-center justify-between gap-login-gutter-md">
        <div className="flex items-center gap-login-gutter-xs text-login-warm-chestnut">
          <span className="material-symbols-outlined text-login-body-lg" aria-hidden="true">
            verified_user
          </span>
          <span className="font-login-body text-login-body-md">{t('adminOnly')}</span>
        </div>
        <span className="font-login-mono text-login-mono-sm text-login-warm-chestnut">Vitrina Commerce</span>
      </footer>
    </section>
  )
}
