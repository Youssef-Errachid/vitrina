import loginArch from '../../assets/login-arch.webp'
import { useLandingContent } from '../content'
import PillLink from '../components/PillLink'
import SectionEyebrow from '../components/SectionEyebrow'

export default function Hero({ showCollection = true }) {
  const { lang, content, t } = useLandingContent()
  const hero = content.hero

  return (
    <section
      id="top"
      aria-labelledby="hero-title"
      data-anim="hero-section"
      className="relative isolate overflow-hidden border-b border-login-warm-chestnut bg-login-espresso text-login-ivory-cream"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -end-40 top-1/4 -z-10 h-[32rem] w-[32rem] rounded-login-full bg-login-accent/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="landing-grain pointer-events-none absolute inset-0 -z-10 opacity-[0.06] mix-blend-soft-light"
      />

      <div className="mx-auto grid max-w-6xl grid-cols-1 items-center gap-login-gutter-xl px-login-gutter-lg py-login-section md:px-login-page-margin lg:grid-cols-12">
        <div data-anim="hero-copy" className="flex flex-col gap-login-gutter-lg lg:col-span-6">
          <SectionEyebrow data-anim="hero-eyebrow" className="text-login-warm-sand">
            {t(hero.eyebrow)}
          </SectionEyebrow>

          <h1
            key={lang}
            id="hero-title"
            data-anim="hero-title"
            className="font-login-display text-login-display-lg-mobile text-login-ivory-cream md:text-login-display-lg"
          >
            {t(hero.title)}
          </h1>

          <p
            data-anim="hero-description"
            className="max-w-xl font-login-body text-login-body-lg text-login-warm-sand"
          >
            {t(hero.description)}
          </p>

          <div
            data-anim="hero-actions"
            className="flex flex-wrap items-center gap-login-gutter-md pt-login-gutter-xs"
          >
            {showCollection && (
              <PillLink href="#collection" arrow magnetic>
                {t(hero.explore)}
              </PillLink>
            )}
            <PillLink href="#craft" variant="secondary">
              {t(hero.ourCraft)}
            </PillLink>
          </div>

          <div data-anim="hero-stats-wrap" className="relative border-t border-login-warm-chestnut pt-login-gutter-md">
            <span
              data-anim="hero-divider"
              aria-hidden="true"
              className="absolute inset-x-0 top-0 h-px origin-left bg-login-warm-chestnut rtl:origin-right"
            />
            <dl className="grid grid-cols-3 gap-login-gutter-md">
              {hero.stats.map((stat) => (
                <div key={stat.label.en} data-anim="hero-stat" className="flex flex-col gap-login-gutter-xs">
                  <dt className="order-2 font-login-label text-login-label-sm uppercase text-login-warm-sand">
                    {t(stat.label)}
                  </dt>
                  <dd className="order-1 font-login-mono text-login-mono-sm text-login-ivory-cream">
                    {t(stat.value)}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        </div>

        <div className="lg:col-span-6">
          <div
            data-anim="hero-card"
            className="overflow-hidden rounded-login-xl border border-login-warm-chestnut bg-login-roasted-umber shadow-lg"
          >
            <div
              data-anim="hero-image-frame"
              className="aspect-[4/3] overflow-hidden"
            >
              <img
                data-anim="hero-image"
                src={loginArch}
                alt={t(hero.imageAlt)}
                width={896}
                height={1200}
                loading="eager"
                fetchPriority="high"
                decoding="async"
                className="h-[112%] w-full object-cover"
              />
            </div>
            <div
              data-anim="hero-caption"
              className="flex flex-wrap items-center justify-between gap-login-gutter-md border-t border-login-warm-chestnut bg-login-roasted-umber px-login-gutter-lg py-login-gutter-md"
            >
              <span className="font-login-label text-login-label-sm uppercase text-login-warm-sand">
                {t(hero.captionPlace)}
              </span>
              <span className="font-login-mono text-login-mono-sm text-login-ivory-cream">
                {t(hero.captionSeason)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
