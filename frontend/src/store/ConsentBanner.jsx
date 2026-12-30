import { useEffect, useState } from 'react'
import {
  CONSENT_DENIED,
  CONSENT_GRANTED,
  getConsent,
  setConsent,
  subscribeConsent,
} from '../lib/consent'
import { useLang } from './useLang'

// Shown only inside /p/* until the visitor accepts or refuses tracking.
// Rendered in the normal flow (not fixed) so it never covers mobile buy bars
// or order controls and does not cause a late layout shift.
export default function ConsentBanner() {
  const { lang, t } = useLang()
  const [choice, setChoice] = useState(getConsent)

  useEffect(() => subscribeConsent(setChoice), [])

  if (choice) return null

  const choose = (value) => {
    setChoice(setConsent(value))
  }

  return (
    <section
      aria-label={t('consentLabel')}
      className="border-b border-slate-200 bg-slate-50 px-4 py-3 text-slate-900"
    >
      <div className="mx-auto flex max-w-5xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1 text-sm">
          <p>{t('consentText')}</p>
          <a
            href={`/privacy?lang=${lang}`}
            className="inline-block font-semibold text-slate-700 underline underline-offset-2 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900"
          >
            {t('consentPrivacyLink')}
          </a>
        </div>
        <div className="flex shrink-0 gap-2">
          <button
            type="button"
            onClick={() => choose(CONSENT_GRANTED)}
            className="min-h-10 flex-1 rounded-lg border border-slate-900 bg-slate-900 px-4 py-2 text-sm font-semibold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2"
          >
            {t('consentAccept')}
          </button>
          <button
            type="button"
            onClick={() => choose(CONSENT_DENIED)}
            className="min-h-10 flex-1 rounded-lg border border-slate-900 bg-white px-4 py-2 text-sm font-semibold text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2"
          >
            {t('consentRefuse')}
          </button>
        </div>
      </div>
    </section>
  )
}
