import { useLandingContent } from '../content'
import PillLink from '../components/PillLink'
import SectionEyebrow from '../components/SectionEyebrow'

export default function ClosingBanner({ showCollection = true }) {
  const { lang, content, t } = useLandingContent()
  const banner = content.banner

  return (
    <section
      id="atelier"
      data-section="atelier"
      aria-labelledby="atelier-title"
      className="mx-auto max-w-6xl px-login-gutter-lg py-login-section md:px-login-page-margin"
    >
      <div
        data-anim="closing-banner"
        className="flex flex-col items-center gap-login-gutter-lg rounded-login-xl border border-login-warm-chestnut bg-login-espresso p-login-gutter-xl text-center text-login-ivory-cream shadow-lg md:p-login-section"
      >
        <div data-anim="banner-content" className="flex flex-col items-center gap-login-gutter-lg">
          <SectionEyebrow data-anim="banner-eyebrow" className="text-login-warm-sand">
            {t(banner.eyebrow)}
          </SectionEyebrow>
          <h2
            key={lang}
            id="atelier-title"
            data-anim="banner-title"
            className="max-w-2xl font-login-headline text-login-headline-lg text-login-ivory-cream"
          >
            {t(banner.title)}
          </h2>
          {banner.body && (
            <p
              data-anim="banner-body"
              className="max-w-xl font-login-body text-login-body-md text-login-warm-sand"
            >
              {t(banner.body)}
            </p>
          )}
          {showCollection && (
            <PillLink href="#collection" arrow magnetic>
              {t(banner.cta)}
            </PillLink>
          )}
        </div>
      </div>
    </section>
  )
}
