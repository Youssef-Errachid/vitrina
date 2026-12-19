import { useState } from 'react'
import SubmitButton from './SubmitButton'
import UnderlineInput from './UnderlineInput'
import { UserIcon } from './icons'

export default function ResetPasswordForm({ email, onEmailChange, onBack }) {
  const [submitted, setSubmitted] = useState(false)

  function handleSubmit(e) {
    e.preventDefault()
    // TODO: connect this form to the backend password-reset endpoint once it exists.
    // Until then, do not fake success: show a neutral notice.
    setSubmitted(true)
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-1 flex-col px-7 py-9 sm:px-10 md:px-12 md:py-12"
    >
      <div>
        <h1 className="text-[26px] font-semibold leading-tight tracking-tight text-[#123d30] md:text-[28px]">
          Reset password
        </h1>
        <span aria-hidden="true" className="mt-3 block h-[3px] w-12 rounded-full bg-[#c99a4b]" />
      </div>

      <div className="mt-7">
        <UnderlineInput
          id="reset-email"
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
      </div>

      {submitted && (
        <p
          role="status"
          className="mt-5 rounded-xl border border-[#d8c9b4] bg-[#efe7db] px-3.5 py-2.5 text-sm leading-relaxed text-[#4d5a52]"
        >
          Password reset is not available yet. Contact the store owner.
        </p>
      )}

      <div className="mt-6">
        <SubmitButton>Send reset link</SubmitButton>
      </div>

      <button
        type="button"
        onClick={onBack}
        className="mt-auto inline-flex w-fit items-center gap-1.5 rounded-sm pt-8 text-sm font-medium text-[#123d30] transition-colors duration-200 hover:text-[#8a641f] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b07d2b] focus-visible:ring-offset-2 focus-visible:ring-offset-[#f7f1e8] motion-reduce:transition-none"
      >
        <span aria-hidden="true">←</span> Back to sign in
      </button>
    </form>
  )
}
