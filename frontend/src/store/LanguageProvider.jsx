import { useEffect, useMemo, useState } from 'react'
import { LangContext } from './langContext'
import { rememberLang, syncLangParam } from '../lib/langParam'
import { initialLang, STORE_LANGS, translate } from './i18n'

export default function LanguageProvider({ children }) {
  const [lang, setLangState] = useState(initialLang)
  const dir = STORE_LANGS.find((l) => l.code === lang).dir

  // Arabic flips the whole page to right-to-left.
  useEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dir = dir
    rememberLang(lang)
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
        rememberLang(code)
        syncLangParam(code)
        setLangState(code)
      },
    }
  }, [lang, dir])

  return <LangContext.Provider value={value}>{children}</LangContext.Provider>
}
