import { ADMIN_LANGS } from './i18n'
import { useAdminLang } from './adminLangContext'

export default function AdminLanguageSwitcher({ variant = 'header' }) {
  const { lang, setLang, t } = useAdminLang()
  const activeClass =
    variant === 'login'
      ? 'bg-login-surface text-login-on-surface shadow-sm ring-1 ring-login-accent'
      : 'bg-login-warm-sand text-login-espresso shadow-sm ring-1 ring-login-accent'
  const idleClass =
    variant === 'login'
      ? 'text-login-on-surface-variant hover:bg-login-surface-container-high hover:text-login-on-surface'
      : 'text-login-warm-sand hover:bg-login-roasted-umber hover:text-login-ivory-cream'

  return (
    <div
      className={`inline-flex shrink-0 items-center gap-0.5 rounded-login-full border p-1 ${
        variant === 'login'
          ? 'border-login-outline-variant bg-login-surface-container'
          : 'border-login-warm-chestnut bg-login-espresso/70'
      }`}
      role="group"
      aria-label={t('selectLanguage')}
    >
      {ADMIN_LANGS.map((l) => {
        const active = lang === l.code
        return (
          <button
            key={l.code}
            type="button"
            onClick={() => setLang(l.code)}
            aria-pressed={active}
            aria-label={l.label}
            title={l.label}
            className={`cursor-pointer rounded-login-full px-2.5 py-1 font-login-mono text-login-mono-sm font-semibold tracking-[0.08em] transition-colors duration-login-state-change ease-login-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-login-accent ${
              active ? activeClass : idleClass
            }`}
          >
            {l.code.toUpperCase()}
          </button>
        )
      })}
    </div>
  )
}
