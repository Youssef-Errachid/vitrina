import { StrictMode } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import LanguageProvider from '../store/LanguageProvider.jsx'
import LandingPage from './LandingPage.jsx'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: (count, error) => count < 2 && !(error?.status >= 400 && error?.status < 500),
    },
  },
})

export default function LandingRoot() {
  return (
    <StrictMode>
      <QueryClientProvider client={queryClient}>
        <LanguageProvider>
          <LandingPage />
        </LanguageProvider>
      </QueryClientProvider>
    </StrictMode>
  )
}
