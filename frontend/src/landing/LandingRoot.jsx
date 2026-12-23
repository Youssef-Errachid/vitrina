import { StrictMode } from 'react'
import LandingLanguageProvider from './LandingLanguageProvider.jsx'
import LandingPage from './LandingPage.jsx'

export default function LandingRoot() {
  return (
    <StrictMode>
      <LandingLanguageProvider>
        <LandingPage />
      </LandingLanguageProvider>
    </StrictMode>
  )
}
