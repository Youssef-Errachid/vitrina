import { Outlet } from 'react-router'
import LanguageProvider from './LanguageProvider'

// Store pages (and the admin preview) get the visitor language and RTL; admin pages stay LTR.
export default function StoreLayout() {
  return (
    <LanguageProvider>
      <Outlet />
    </LanguageProvider>
  )
}
