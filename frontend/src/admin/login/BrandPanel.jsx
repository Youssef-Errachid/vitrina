const COPY = {
  signin: {
    heading: 'Welcome',
    accent: 'back.',
    sentence: 'Your products, orders and store are exactly where you left them.',
  },
  reset: {
    heading: 'Forgot it?',
    accent: 'It happens.',
    sentence: "Enter your admin email and we'll help you get back in.",
  },
}

const VIEWS = ['signin', 'reset']

export default function BrandPanel({ view }) {
  return (
    <section className="login-brand-surface relative order-1 flex min-w-0 items-center overflow-hidden px-7 pb-12 pt-7 text-[#f7f1e8] md:order-2 md:min-h-[600px] md:px-8 md:py-16 md:pl-16 lg:pl-24 lg:pr-12">
      <div className="relative z-10 grid w-full max-w-sm md:max-w-md">
        {VIEWS.map((key) => {
          const active = view === key
          const copy = COPY[key]
          return (
            <div
              key={key}
              aria-hidden={!active}
              className={`login-brand-copy col-start-1 row-start-1 ${active ? 'opacity-100' : 'pointer-events-none opacity-0'}`}
            >
              <p
                className="login-stagger text-[10px] font-semibold uppercase tracking-[0.38em] text-[#d9b36c] md:text-[11px]"
                style={{ animationDelay: '120ms' }}
              >
                VITRINA
              </p>
              <h2
                className="login-stagger login-serif mt-3 text-[2rem] leading-[1.08] tracking-tight text-[#f7f1e8] md:mt-4 md:text-4xl lg:text-[3.4rem]"
                style={{ animationDelay: '200ms' }}
              >
                <span className="block">{copy.heading}</span>
                <span className="block italic text-[#d9b36c]">{copy.accent}</span>
              </h2>
              <p
                className="login-stagger mt-4 max-w-[19rem] text-[13px] leading-relaxed text-[#d7e3dc] md:mt-5 md:max-w-xs md:text-[15px]"
                style={{ animationDelay: '320ms' }}
              >
                {copy.sentence}
              </p>
            </div>
          )
        })}
      </div>

      <svg
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-20 h-full w-full md:hidden"
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
      >
        <line
          x1="0"
          y1="99.5"
          x2="100"
          y2="83.5"
          stroke="#c99a4b"
          strokeOpacity="0.85"
          strokeWidth="1.5"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    </section>
  )
}
