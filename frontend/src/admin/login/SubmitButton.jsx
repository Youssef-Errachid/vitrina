export default function SubmitButton({
  pending = false,
  pendingLabel,
  children,
  className = '',
  disabled = false,
  ...props
}) {
  return (
    <button
      type="submit"
      disabled={pending || disabled}
      aria-busy={pending || undefined}
      className={`inline-flex w-full items-center justify-center gap-2.5 rounded-full bg-linear-to-r from-[#123d30] to-[#0f3326] px-6 py-3.5 text-sm font-semibold tracking-wide text-white shadow-[0_12px_26px_-10px_rgba(18,61,48,0.75)] transition-[transform,translate,box-shadow] duration-200 ease-out hover:-translate-y-0.5 hover:shadow-[0_16px_30px_-10px_rgba(18,61,48,0.8)] active:translate-y-0 active:shadow-[0_6px_16px_-8px_rgba(18,61,48,0.75)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#b07d2b] focus-visible:ring-offset-2 focus-visible:ring-offset-[#f7f1e8] disabled:pointer-events-none disabled:opacity-70 disabled:shadow-none motion-reduce:transition-none motion-reduce:hover:translate-y-0 motion-reduce:active:translate-y-0 ${className}`}
      {...props}
    >
      {pending && (
        <span
          aria-hidden="true"
          className="h-4 w-4 animate-spin rounded-full border-2 border-white/35 border-t-white motion-reduce:animate-none"
        />
      )}
      <span>{pending ? pendingLabel : children}</span>
    </button>
  )
}
