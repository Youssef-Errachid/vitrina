import { useEffect, useSyncExternalStore } from 'react'
import { getSettingsSnapshot, loadSettings, subscribeSettings } from '../lib/settings'

// Reactive store settings. Synchronous from the server-injected script tag on
// first render; in Vite dev (no script tag) it fetches /api/public/settings and
// notifies subscribers. Returns null until settings are available.
export function useStoreSettings() {
  const settings = useSyncExternalStore(subscribeSettings, getSettingsSnapshot, () => null)

  useEffect(() => {
    if (settings === null) loadSettings()
  }, [settings])

  return settings
}
