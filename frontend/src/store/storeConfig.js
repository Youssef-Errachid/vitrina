import { whatsappNumber as normalizeWhatsapp } from '../lib/whatsapp'
import { loadSettings, whatsappNumber } from '../lib/settings'
import { useStoreSettings } from './useStoreSettings'

// Store WhatsApp number shown to customers (e.g. 0780769587 or +212780769587).
// Reads from the store settings (database, editable in /admin/settings), injected
// into pages as <script id="vitrina-settings">. Falls back to fetching
// GET /api/public/settings in Vite dev. Empty hides the WhatsApp buttons.
export function storeWhatsapp(settings) {
  return normalizeWhatsapp(whatsappNumber(settings))
}

// Kick off loading when the script tag is missing (Vite dev).
loadSettings()

export function useStoreWhatsapp() {
  const settings = useStoreSettings()
  return storeWhatsapp(settings)
}
