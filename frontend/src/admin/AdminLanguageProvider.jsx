import { useEffect, useMemo, useState } from 'react'
import { AdminLangContext } from './adminLangContext'
import { ADMIN_LANGS, initialAdminLang, translateAdmin } from './i18n'

export default function AdminLanguageProvider({ children }) {
  const [lang, setLangState] = useState(initialAdminLang)
  const dir = ADMIN_LANGS.find((l) => l.code === lang)?.dir ?? 'ltr'

  useEffect(() => {
    document.documentElement.lang = lang
    document.documentElement.dir = dir
    try {
      localStorage.setItem('vitrina.admin.lang', lang)
    } catch {
      // storage unavailable
    }
    return () => {
      document.documentElement.lang = 'en'
      document.documentElement.dir = 'ltr'
    }
  }, [lang, dir])

  const value = useMemo(
    () => ({
      lang,
      dir,
      t: (key, vars) => translateAdmin(lang, key, vars),
      setLang: setLangState,
    }),
    [lang, dir],
  )

  return <AdminLangContext.Provider value={value}>{children}</AdminLangContext.Provider>
}
