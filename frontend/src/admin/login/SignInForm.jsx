import { useState } from 'react'
import SubmitButton from './SubmitButton'
import UnderlineInput from './UnderlineInput'
import { EyeIcon, EyeOffIcon, UserIcon } from './icons'

export default function SignInForm({
  email,
  onEmailChange,
  password,
  onPasswordChange,
  error,
  pending,
  onSubmit,
  onForgotPassword,
}) {
  const [showPassword, setShowPassword] = useState(false)

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        onSubmit()
      }}
      className="flex flex-1 flex-col px-7 py-9 sm:px-10 md:px-12 md:py-12"
    >
      <div>
        <h1 className="text-[26px] font-semibold leading-tight tracking-tight text-[#123d30] md:text-[28px]">
          Sign in
        </h1>
        <span aria-hidden="true" className="mt-3 block h-[3px] w-12 rounded-full bg-[#c99a4b]" />
      </div>

      <div className="mt-7 space-y-5">
        <UnderlineInput
          id="login-email"
          label="Email"
          type="email"
          value={email}
          onChange={(e) => onEmailChange(e.target.value)}
          autoComplete="username"
          required
          trailing={
            <span className="pointer-events-none flex h-9 w-9 items-center justify-center text-[#6f6254]" aria-hidden="true">
              <UserIcon />
            </span>
          }
        />
        <UnderlineInput
          id="login-password"
          label="Password"
          type={showPassword ? 'text' : 'password'}
          value={password}
          onChange={(e) => onPasswordChange(e.target.value)}
          autoComplete="current-password"
          required
          maxLength={72}
          trailing={
            <button
              type="button"
              onClick={() => setShowPassword((visible) => !visible)}
              aria-label={showPassword ? 'Hide password' : 'Show password'}
              className="-mr-2 flex h-9 w-9 items-center justify-center rounded-full text-[#6f6254] transition-colors duration-200 hover:text-[#123d30] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b07d2b] motion-reduce:transition-none"
            >
              {showPassword ? <EyeOffIcon /> : <EyeIcon />}
            </button>
          }
        />
      </div>

      <div className="mt-2 flex justify-end">
        <button
          type="button"
          onClick={onForgotPassword}
          className="rounded-sm text-sm font-medium text-[#8a641f] underline decoration-[#c99a4b] underline-offset-4 transition-colors duration-200 hover:text-[#123d30] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b07d2b] focus-visible:ring-offset-2 focus-visible:ring-offset-[#f7f1e8] motion-reduce:transition-none"
        >
          Forgot password?
        </button>
      </div>

      {error && (
        <p
          role="alert"
          className="mt-5 rounded-xl border border-red-200/70 bg-red-50 px-3.5 py-2.5 text-sm leading-relaxed text-red-800"
        >
          {error.message ?? String(error)}
        </p>
      )}

      <div className="mt-6">
        <SubmitButton pending={pending} pendingLabel="Signing in…">
          Sign in
        </SubmitButton>
      </div>

      <p className="mt-auto pt-8 text-center text-xs text-[#6f6254]">Admin access only.</p>
    </form>
  )
}
