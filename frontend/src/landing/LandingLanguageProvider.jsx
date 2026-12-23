import { useEffect, useMemo, useState } from 'react'
import { LangContext } from '../store/langContext'
import { initialLandingLang, LANDING_LANGS } from './lang'

const CURRENCY = { ar: 'درهم', fr: 'DH', en: 'MAD' }

// Landing-only provider: keeps the store/admin translation catalog out of the
// landing entry chunk while preserving the shared language persistence rules.
export default function LandingLanguageProvider({ children }) {
  const [lang, setLangState] = useState(initialLandingLang)
  const dir = LANDING_LANGS.find((l) => l.code === lang).dir

  useEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dir = dir
    return () => {
      document.documentElement.lang = 'en'
      document.documentElement.dir = 'ltr'
    }
  }, [lang, dir])

  const value = useMemo(
    () => ({
      lang,
      dir,
      t: (key) => key,
      money: (v) => `${Number(v).toFixed(2)} ${CURRENCY[lang] ?? CURRENCY.en}`,
      setLang: (code) => {
        try {
          localStorage.setItem('vitrina.lang', code)
        } catch {
          // storage unavailable: the choice lasts for this visit only
        }
        setLangState(code)
      },
    }),
    [lang, dir],
  )

  return <LangContext.Provider value={value}>{children}</LangContext.Provider>
}
