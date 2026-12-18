import { useContext } from 'react'
import { LangContext } from './langContext'

// { lang, dir, setLang, t(key, vars), money(value) }
export function useLang() {
  return useContext(LangContext)
}
