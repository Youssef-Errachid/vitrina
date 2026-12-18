import { useEffect, useMemo, useState } from 'react'
import { LangContext } from './langContext'
import { initialLang, STORE_LANGS, translate } from './i18n'

export default function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(initialLang)
  const dir = STORE_LANGS.find((l) => l.code === lang).dir

  // Arabic flips the whole page to right-to-left.
  useEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dir = dir
    return () => {
      document.documentElement.lang = 'en'
      document.documentElement.dir = 'ltr'
    }
  }, [lang, dir])

  const value = useMemo(() => {
    const t = (key, vars) => translate(lang, key, vars)
    return {
      lang,
      dir,
      t,
      money: (v) => `${Number(v).toFixed(2)} ${t('currency')}`,
      setLang: (code) => {
        try {
          localStorage.setItem('vitrina.lang', code)
        } catch {
          // storage unavailable: the choice lasts for this visit only
        }
        setLangState(code)
      },
    }
  }, [lang, dir])

  return <LangContext.Provider value={value}>{children}</LangContext.Provider>
}
