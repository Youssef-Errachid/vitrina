import loginArch from '../../assets/login-arch.webp'
import vitrenaLogo from '../../assets/landing/vitrenaLogo.webp'
import { useAdminLang } from '../adminLangContext'

export default function LoginShowcase() {
  const { t } = useAdminLang()
  const year = new Date().getFullYear()

  return (
    <aside
      data-anim="showcase"
      className="lg:col-span-6 relative overflow-hidden bg-login-espresso text-login-ivory-cream border-t lg:border-t-0 lg:border-l border-login-accent min-h-96 flex"
    >
      {/* Atmospheric Boutique Arch Backdrop */}
      <img
        src={loginArch}
        alt={t('loginImageAlt')}
        data-anim="arch"
        className="absolute inset-0 w-full h-full object-cover object-center"
      />
      {/* Warm Espresso Scrim for Crisp Editorial Contrast */}
      <div
        data-anim="scrim"
        className="absolute inset-0 bg-linear-to-t/srgb from-login-espresso via-login-espresso/80 to-login-espresso/45"
        aria-hidden="true"
      ></div>

      <div
        data-anim="showcase-content"
        className="relative z-10 flex flex-1 flex-col justify-between gap-login-gutter-xl p-login-gutter-xl md:p-login-section"
      >
        {/* Top Monogram Seal */}
        <div data-anim="showcase-top" className="flex items-center justify-between gap-login-gutter-sm">
          <img
            src={vitrenaLogo}
            alt="Vitrina"
            width={480}
            height={160}
            className="h-8 w-auto mix-blend-screen"
          />
          <span className="w-10 h-px bg-login-accent" aria-hidden="true"></span>
        </div>

        {/* Editorial Headline & Copy */}
        <div
          data-anim="showcase-headline-block"
          className="flex flex-col gap-login-gutter-md mt-auto pt-login-section"
        >
          <h2
            data-anim="showcase-heading"
            className="w-fit font-login-display text-login-display-lg-mobile lg:text-login-display-lg text-login-ivory-cream text-balance"
          >
            {t('welcome')} <em className="italic font-medium text-login-warm-sand">{t('welcomeAccent')}</em>
          </h2>
          <div
            data-anim="showcase-gold-bar"
            className="w-10 h-0.5 rounded-login-full bg-login-accent"
            aria-hidden="true"
          ></div>
          <div className="grid">
            <p
              data-anim="showcase-paragraph"
              className="col-start-1 row-start-1 font-login-body text-login-body-lg text-login-warm-sand text-pretty max-w-prose"
            >
              {t('welcomeBackMessage')}
            </p>
            <p
              data-anim="showcase-opening"
              className="col-start-1 row-start-1 self-start font-login-mono text-login-mono-sm text-login-warm-sand opacity-0"
            >
              {t('openingStore')}
            </p>
          </div>
        </div>

        {/* Bottom Status Strip */}
        <div
          data-anim="showcase-strip"
          className="pt-login-gutter-lg border-t border-login-warm-chestnut flex items-center justify-between gap-login-gutter-sm"
        >
          <div className="flex items-center gap-login-gutter-sm">
            <span className="w-2 h-2 rounded-login-full bg-login-warm-sand" aria-hidden="true"></span>
            <span className="font-login-mono text-login-mono-sm text-login-warm-sand">{t('storeAdmin')}</span>
          </div>
          <span className="font-login-mono text-login-mono-sm text-login-warm-sand">© {year}</span>
        </div>
      </div>
    </aside>
  )
}
