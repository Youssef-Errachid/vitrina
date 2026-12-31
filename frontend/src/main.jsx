import { createRoot } from 'react-dom/client'
import './index.css'
import LandingRoot from './landing/LandingRoot.jsx'

// The landing page stays self-contained (no router/store/admin code) so its
// first render is not delayed by the rest of the application's bundle.
if (window.location.pathname === '/') {
  createRoot(document.getElementById('root')).render(<LandingRoot />)
} else {
  // Material Symbols is only used by the admin pages.
  if (window.location.pathname === '/admin' || window.location.pathname.startsWith('/admin/')) {
    const icons = document.createElement('link')
    icons.rel = 'stylesheet'
    icons.href =
      'https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=block'
    document.head.appendChild(icons)
  }

  import('./AppRoot.jsx').then(({ default: AppRoot }) => {
    createRoot(document.getElementById('root')).render(<AppRoot />)
  })
}
