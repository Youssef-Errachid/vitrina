export default function Marquee({ items, label }) {
  if (!items || items.length === 0) return null
  const sequence = (
    <>
      {items.map((item, index) => (
        <span key={`${item}-${index}`} className="flex shrink-0 items-center gap-login-gutter-md">
          <span>{item}</span>
          <span aria-hidden="true" className="text-login-accent">
            ·
          </span>
        </span>
      ))}
    </>
  )

  return (
    <div
      role="region"
      className="landing-marquee overflow-hidden border-y border-login-outline-variant py-login-gutter-sm"
      aria-label={label}
    >
      <div className="landing-marquee-track flex w-max items-center font-login-mono text-login-mono-sm uppercase text-login-warm-chestnut">
        <div className="flex shrink-0 items-center gap-login-gutter-md pe-login-gutter-md">
          {sequence}
        </div>
        <div
          className="landing-marquee-clone flex shrink-0 items-center gap-login-gutter-md pe-login-gutter-md"
          aria-hidden="true"
        >
          {sequence}
        </div>
      </div>
    </div>
  )
}
