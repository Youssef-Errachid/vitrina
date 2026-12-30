import vitrenaLogo from '../../assets/landing/vitrenaLogo.webp'
import { useLandingContent } from '../content'

export default function LandingFooter({ showCollection = true }) {
  const { lang, content, t } = useLandingContent()
  const footer = content.footer
  const year = new Date().getFullYear()

  return (
    <footer className="border-t border-login-outline-variant bg-login-surface">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-login-gutter-md px-login-gutter-lg py-login-gutter-lg sm:flex-row md:px-login-page-margin">
        <div className="flex flex-wrap items-center justify-center gap-login-gutter-sm">
          <a
            href="/"
            className="group inline-flex items-center rounded-login-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-login-accent"
          >
            <span className="inline-flex items-center rounded-login-md bg-login-espresso px-2.5 py-1.5 shadow-sm transition-shadow duration-300 group-hover:shadow-md">
              <img
                src={vitrenaLogo}
                alt={t(content.brandName)}
                width={480}
                height={160}
                className="h-6 w-auto mix-blend-screen"
              />
            </span>
          </a>
          <span className="font-login-label text-login-label-sm uppercase text-login-on-surface">
            {t(footer.brand)}
          </span>
          <span className="font-login-mono text-login-mono-sm text-login-warm-chestnut">
            {t(footer.copyright, { year })}
          </span>
        </div>

        <div className="flex items-center gap-login-gutter-lg">
          {showCollection && (
            <a
              href="#collection"
              className="inline-flex min-h-6 items-center font-login-label text-login-label-sm uppercase text-login-warm-chestnut transition-colors duration-login-state-change ease-login-state-change hover:text-login-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-login-accent"
            >
              {t(footer.catalog)}
            </a>
          )}
          <a
            href={`/privacy?lang=${lang}`}
            className="inline-flex min-h-6 items-center font-login-label text-login-label-sm uppercase text-login-warm-chestnut transition-colors duration-login-state-change ease-login-state-change hover:text-login-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-login-accent"
          >
            {t(footer.privacy)}
          </a>
          <a
            href="/admin/login"
            className="inline-flex min-h-6 items-center font-login-label text-login-label-sm uppercase text-login-warm-chestnut transition-colors duration-login-state-change ease-login-state-change hover:text-login-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-login-accent"
          >
            {t(footer.admin)}
          </a>
        </div>
      </div>
    </footer>
  )
}
