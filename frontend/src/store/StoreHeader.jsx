import { Link } from 'react-router'
import { Languages } from 'lucide-react'
import vitrenaLogo from '../assets/landing/vitrenaLogo.webp'
import { STORE_LANGS } from './i18n'
import { useLang } from './useLang'

function langButtonClass(active) {
  return `inline-flex shrink-0 cursor-pointer items-center gap-1.5 rounded-login-full px-3 py-1.5 font-login-label text-login-label-lg transition-all duration-login-state-change ease-login-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-login-accent focus-visible:ring-offset-2 focus-visible:ring-offset-login-espresso ${
    active
      ? 'bg-login-warm-sand text-login-espresso shadow-sm ring-1 ring-login-accent'
      : 'text-login-warm-sand hover:bg-login-roasted-umber hover:text-login-ivory-cream'
  }`
}

export default function StoreHeader({ linkHome = false }) {
  const { lang, setLang } = useLang()
  const logo = (
    <img
      src={vitrenaLogo}
      alt="Vitrina"
      width={480}
      height={160}
      className="h-8 w-auto mix-blend-screen"
    />
  )
  return (
    <header className="sticky top-0 z-30 border-b border-login-warm-chestnut bg-login-espresso text-login-ivory-cream">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-login-gutter-md px-login-gutter-lg md:px-login-page-margin">
        {linkHome ? (
          <Link
            to="/"
            className="flex items-center gap-login-gutter-sm rounded-login-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-login-accent"
          >
            {logo}
          </Link>
        ) : (
          logo
        )}

        <div
          className="inline-flex items-center gap-1 rounded-login-full border border-login-warm-chestnut bg-login-espresso/70 p-1 shadow-sm"
          role="group"
          aria-label="Select language"
        >
          <span
            className="hidden h-7 w-7 place-items-center rounded-login-full bg-login-roasted-umber text-login-warm-sand sm:grid"
            aria-hidden="true"
          >
            <Languages size={16} aria-hidden="true" />
          </span>
          {STORE_LANGS.map((l) => {
            const active = lang === l.code
            return (
              <button
                key={l.code}
                type="button"
                onClick={() => setLang(l.code)}
                aria-pressed={active}
                aria-label={`Switch language to ${l.label}`}
                title={l.label}
                className={langButtonClass(active)}
              >
                <span className="font-login-mono text-login-mono-sm font-semibold tracking-[0.08em]">
                  {l.code.toUpperCase()}
                </span>
                <span className="hidden sm:inline" dir={l.dir}>
                  {l.label}
                </span>
              </button>
            )
          })}
        </div>
      </div>
    </header>
  )
}
