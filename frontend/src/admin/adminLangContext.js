import { createContext, useContext } from 'react'
import { ADMIN_FALLBACK, translateAdmin } from './i18n'

export const AdminLangContext = createContext({
  lang: ADMIN_FALLBACK,
  dir: 'ltr',
  t: (key, vars) => translateAdmin(ADMIN_FALLBACK, key, vars),
  setLang: () => {},
})

export function useAdminLang() {
  return useContext(AdminLangContext)
}
