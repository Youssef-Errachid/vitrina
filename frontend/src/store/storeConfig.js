import { whatsappNumber } from '../lib/whatsapp'

// Store WhatsApp number from frontend/.env (VITE_STORE_WHATSAPP), e.g. 0780769587 or +212780769587.
export const STORE_WHATSAPP = whatsappNumber(import.meta.env.VITE_STORE_WHATSAPP ?? '')
