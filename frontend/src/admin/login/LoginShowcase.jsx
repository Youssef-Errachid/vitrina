import loginArch from '../../assets/login-arch.webp'

export default function LoginShowcase() {
  const year = new Date().getFullYear()

  return (
    <aside className="lg:col-span-6 relative overflow-hidden bg-login-espresso text-login-ivory-cream p-login-gutter-xl md:p-login-section flex flex-col justify-between gap-login-gutter-xl border-t lg:border-t-0 lg:border-l border-login-accent min-h-96">
      {/* Atmospheric Boutique Arch Backdrop */}
      <img
        src={loginArch}
        alt="Minimalist luxury boutique archway in warm walnut and travertine"
        className="absolute inset-0 w-full h-full object-cover object-center"
      />
      {/* Warm Espresso Scrim for Crisp Editorial Contrast */}
      <div
        className="absolute inset-0 bg-linear-to-t/srgb from-login-espresso via-login-espresso/80 to-login-espresso/45"
        aria-hidden="true"
      ></div>

      {/* Top Monogram Seal */}
      <div className="relative z-10 flex items-center justify-between gap-login-gutter-sm">
        <span className="font-login-label text-login-label-sm uppercase text-login-warm-sand">Vitrina</span>
        <span className="w-10 h-px bg-login-accent" aria-hidden="true"></span>
      </div>

      {/* Editorial Headline & Copy */}
      <div className="relative z-10 flex flex-col gap-login-gutter-md mt-auto pt-login-section">
        <h2 className="font-login-display text-login-display-lg-mobile lg:text-login-display-lg text-login-ivory-cream text-balance">
          Welcome <em className="italic font-medium text-login-warm-sand">back.</em>
        </h2>
        <div className="w-10 h-0.5 rounded-login-full bg-login-accent" aria-hidden="true"></div>
        <p className="font-login-body text-login-body-lg text-login-warm-sand text-pretty max-w-prose">
          Your products, orders and store are exactly where you left them.
        </p>
      </div>

      {/* Bottom Status Strip */}
      <div className="relative z-10 pt-login-gutter-lg border-t border-login-warm-chestnut flex items-center justify-between gap-login-gutter-sm">
        <div className="flex items-center gap-login-gutter-sm">
          <span className="w-2 h-2 rounded-login-full bg-login-warm-sand" aria-hidden="true"></span>
          <span className="font-login-mono text-login-mono-sm text-login-warm-sand">Store admin</span>
        </div>
        <span className="font-login-mono text-login-mono-sm text-login-warm-sand">© {year}</span>
      </div>
    </aside>
  )
}
