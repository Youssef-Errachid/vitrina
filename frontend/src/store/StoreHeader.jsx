import { Link } from 'react-router'
import vitrenaLogo from '../assets/vitrenaLogo.png'
import { STORE_LANGS } from './i18n'
import { useLang } from './useLang'

function langButtonClass(active) {
  return `shrink-0 rounded-login-full border px-login-gutter-md py-login-gutter-sm font-login-label text-login-label-lg transition-colors duration-login-state-change ease-login-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-login-accent ${
    active
      ? 'border-login-accent bg-login-roasted-umber text-login-ivory-cream'
      : 'border-transparent text-login-warm-sand hover:bg-login-roasted-umber hover:text-login-ivory-cream'
  }`
}

export default function StoreHeader() {
  const { lang, setLang } = useLang()
  return (
    <header className="sticky top-0 z-30 border-b border-login-warm-chestnut bg-login-espresso text-login-ivory-cream">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-login-gutter-md px-login-gutter-lg md:px-login-page-margin">
        <Link
          to="/"
          className="flex items-center gap-login-gutter-sm rounded-login-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-login-accent"
        >
          <img src={vitrenaLogo} alt="Vitrina" className="h-8 w-auto mix-blend-screen" />
        </Link>
        <div className="flex items-center gap-login-gutter-xs" role="group" aria-label="Language">
          {STORE_LANGS.map((l) => (
            <button
              key={l.code}
              type="button"
              onClick={() => setLang(l.code)}
              aria-pressed={lang === l.code}
              className={langButtonClass(lang === l.code)}
            >
              {l.code.toUpperCase()}
            </button>
          ))}
        </div>
      </div>
    </header>
  )
}
