import { useId } from 'react'

// Line-art arch doorway, pedestal and vase drawn with Vitrina palette tokens.
// The 404 sits inside the opening as real text; the SVG itself is decorative.
export default function ArchIllustration({ variant = 'page' }) {
  const uid = useId().replace(/:/g, '')
  const compact = variant === 'admin'

  return (
    <div
      className={`relative mx-auto shrink-0 ${
        compact
          ? 'h-[160px] w-[128px] sm:h-[180px] sm:w-[144px]'
          : 'h-[180px] w-[144px] sm:h-[280px] sm:w-[224px] lg:h-[320px] lg:w-[256px]'
      }`}
    >
      <div data-nf="arch" className="h-full w-full">
        <svg
          viewBox="0 0 240 300"
          fill="none"
          aria-hidden="true"
          className="h-full w-full overflow-visible"
        >
          <defs>
            <clipPath id={`${uid}-opening`}>
              <path d="M 48 272 V 132 A 72 72 0 0 1 192 132 V 272 Z" fill="#000" />
            </clipPath>
            <linearGradient id={`${uid}-sweep`} x1="0" y1="0" x2="1" y2="0">
              <stop offset="0%" stopColor="var(--color-login-warm-sand)" stopOpacity="0" />
              <stop offset="50%" stopColor="var(--color-login-warm-sand)" stopOpacity="0.9" />
              <stop offset="100%" stopColor="var(--color-login-warm-sand)" stopOpacity="0" />
            </linearGradient>
          </defs>

          <g clipPath={`url(#${uid}-opening)`}>
            <rect
              data-nf="sweep"
              x="0"
              y="30"
              width="28"
              height="250"
              fill={`url(#${uid}-sweep)`}
            />
          </g>

          {/* Arch doorway: outer accent line, inner muted-taupe line */}
          <path
            data-nf="arch-outer"
            d="M 30 272 V 132 A 90 90 0 0 1 210 132 V 272"
            stroke="var(--color-login-accent)"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            data-nf="arch-inner"
            d="M 48 272 V 132 A 72 72 0 0 1 192 132 V 272"
            stroke="var(--color-login-muted-taupe)"
            strokeWidth="1"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Floor line, split at the centre so it can draw outward */}
          <path
            data-nf="arch-floor"
            d="M 120 272 H 18"
            stroke="var(--color-login-accent)"
            strokeWidth="1"
            strokeLinecap="round"
          />
          <path
            data-nf="arch-floor"
            d="M 120 272 H 222"
            stroke="var(--color-login-accent)"
            strokeWidth="1"
            strokeLinecap="round"
          />

          {/* Pedestal */}
          <path
            data-nf="arch-pedestal"
            d="M 98 272 V 240 H 142 V 272"
            stroke="var(--color-login-warm-chestnut)"
            strokeWidth="1.25"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {/* Vase silhouette on the pedestal */}
          <g data-nf="vase-breathe">
            <path
              data-nf="vase"
              d="M 114 198 C 114 206 104 212 104 225 C 104 235 111 240 120 240 C 129 240 136 235 136 225 C 136 212 126 206 126 198"
              stroke="var(--color-login-warm-chestnut)"
              strokeWidth="1.25"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              data-nf="vase"
              d="M 114 198 H 126"
              stroke="var(--color-login-warm-chestnut)"
              strokeWidth="1.25"
              strokeLinecap="round"
            />
          </g>
        </svg>
      </div>

      <div className="pointer-events-none absolute inset-x-0 top-[38%] -translate-y-1/2 text-center">
        <div data-nf="code-parallax">
          <div
            data-nf="code"
            dir="ltr"
            className={`font-login-display font-semibold leading-none tracking-[-0.04em] text-login-espresso ${
              compact
                ? 'text-[clamp(2.75rem,5vw,3.5rem)]'
                : 'text-[clamp(4rem,8vw,7rem)]'
            }`}
          >
            404
          </div>
        </div>
      </div>
    </div>
  )
}
