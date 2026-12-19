export default function AuthCard({ view, brand, signIn, reset }) {
  const isReset = view === 'reset'

  return (
    <main className="login-page flex min-h-dvh flex-col items-center justify-center overflow-x-hidden px-4 py-8 sm:py-10">
      <div className="mb-5 text-center sm:mb-6">
        <p className="text-[11px] font-semibold uppercase tracking-[0.38em] text-[#c99a4b]">VITRINA</p>
        <p className="mt-1 text-[13px] tracking-[0.18em] text-[#cfe0d7]">Admin</p>
      </div>

      <div className="login-card-enter relative w-full max-w-[1000px]">
        <div className="relative grid overflow-hidden rounded-3xl bg-[#f7f1e8] shadow-[0_38px_90px_-30px_rgba(0,0,0,0.85),0_12px_36px_-18px_rgba(0,0,0,0.55)] md:min-h-[600px] md:grid-cols-2">
          <section className="relative order-2 flex min-w-0 flex-col md:order-1">
            <div className="grid flex-1">
              <div
                aria-hidden={isReset}
                inert={isReset ? true : undefined}
                className={`login-form-view col-start-1 row-start-1 flex flex-col ${
                  isReset ? 'is-left pointer-events-none' : 'is-active'
                }`}
              >
                {signIn}
              </div>
              <div
                aria-hidden={!isReset}
                inert={!isReset ? true : undefined}
                className={`login-form-view col-start-1 row-start-1 flex flex-col ${
                  isReset ? 'is-active' : 'is-right pointer-events-none'
                }`}
              >
                {reset}
              </div>
            </div>
          </section>

          {brand}

          <svg
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 z-20 hidden h-full w-1/2 md:block"
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
          >
            <line
              x1="18"
              y1="0"
              x2="0"
              y2="100"
              stroke="#c99a4b"
              strokeOpacity="0.85"
              strokeWidth="1.5"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
        </div>
      </div>
    </main>
  )
}
