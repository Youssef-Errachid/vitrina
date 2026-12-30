import { useEffect } from 'react'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import SignaturePieces from './SignaturePieces'
import Craft from './Craft'
import ClosingBanner from './ClosingBanner'

// Same query defaults as the store route so cached responses behave alike.
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: (count, error) => count < 2 && !(error?.status >= 400 && error?.status < 500),
    },
  },
})

// Loaded after first paint. Keeping React Query and the below-the-fold
// sections out of the entry chunk shortens the initial main-thread task.
export default function LandingBelowFold({ onReady, onMounted, onCollectionChange, showCollection }) {
  useEffect(() => {
    onMounted?.()
  }, [onMounted])

  return (
    <QueryClientProvider client={queryClient}>
      <SignaturePieces onReady={onReady} onCollectionChange={onCollectionChange} />
      <Craft />
      <ClosingBanner showCollection={showCollection} />
    </QueryClientProvider>
  )
}
