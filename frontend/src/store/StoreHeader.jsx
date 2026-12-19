import { Link } from 'react-router'
import { STORE_LANGS } from './i18n'
import { useLang } from './useLang'

export default function StoreHeader({ className = 'bg-white text-slate-900 border-slate-200', containerClassName = 'max-w-5xl' }) {
  const { lang, setLang } = useLang()
  return (
    <header className={`border-b ${className}`}>
      <div className={`mx-auto flex items-center justify-between gap-4 px-4 py-3 ${containerClassName}`}>
        <Link to="/" className="text-lg font-bold tracking-tight">Vitrina</Link>
        <div className="flex gap-1 text-sm" role="group" aria-label="Language">
          {STORE_LANGS.map((l) => (
            <button
              key={l.code}
              type="button"
              onClick={() => setLang(l.code)}
              aria-pressed={lang === l.code}
              className={`rounded-md px-2 py-1 font-medium ${lang === l.code ? 'bg-current/10' : 'opacity-60 hover:opacity-100'}`}
            >
              {l.code.toUpperCase()}
            </button>
          ))}
        </div>
      </div>
    </header>
  )
}

