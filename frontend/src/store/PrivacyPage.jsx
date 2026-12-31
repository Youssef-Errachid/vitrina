import { useEffect, useState } from 'react'
import {
  CONSENT_DENIED,
  CONSENT_GRANTED,
  getConsent,
  setConsent,
  subscribeConsent,
} from '../lib/consent'
import { renderPlaceholderLines } from '../lib/settings'
import { useLang } from './useLang'
import { useStoreSettings } from './useStoreSettings'

function Section({ title, children }) {
  return (
    <section className="space-y-2">
      <h2 className="text-xl font-bold">{title}</h2>
      <p className="space-y-1 leading-relaxed text-slate-700">{children}</p>
    </section>
  )
}

function PlaceholderLines({ lines }) {
  return lines.map((line) => (
    <span key={line} className="block">{line}</span>
  ))
}

// Public privacy policy (ar/fr/en) with a live control to change or withdraw consent.
// Legal name, address, email, retention period and CNDP number come from the store
// settings; a line whose value is empty is hidden (no brackets shown to visitors).
export default function PrivacyPage() {
  const { lang, t } = useLang()
  const [choice, setChoice] = useState(getConsent)
  const settings = useStoreSettings()

  useEffect(() => subscribeConsent(setChoice), [])

  useEffect(() => {
    document.title = `${t('privacyTitle')} · Vitrina`
  }, [t])

  const status = choice === CONSENT_GRANTED
    ? t('privacyStatusGranted')
    : choice === CONSENT_DENIED
      ? t('privacyStatusDenied')
      : t('privacyStatusUnset')

  const retentionLines = renderPlaceholderLines(t('privacyRetentionBody'), settings, lang)
  const rightsLines = renderPlaceholderLines(t('privacyRightsBody'), settings, lang)
  const contactLines = renderPlaceholderLines(t('privacyContactBody'), settings, lang)

  return (
    <main className="min-h-screen bg-white px-4 py-10 text-slate-900">
      <div className="mx-auto max-w-3xl space-y-8">
        <header className="space-y-2">
          <a
            href={`/?lang=${lang}`}
            className="text-sm font-semibold text-slate-600 underline underline-offset-2 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900"
          >
            {t('privacyBack')}
          </a>
          <h1 className="text-3xl font-bold">{t('privacyTitle')}</h1>
          <p className="leading-relaxed text-slate-700">{t('privacyIntro')}</p>
        </header>

        <Section title={t('privacyDataTitle')}>{t('privacyDataBody')}</Section>
        <Section title={t('privacyAttributionTitle')}>{t('privacyAttributionBody')}</Section>
        <Section title={t('privacyMetaTitle')}>{t('privacyMetaBody')}</Section>
        <Section title={t('privacySharingTitle')}>{t('privacySharingBody')}</Section>
        <Section title={t('privacyRetentionTitle')}>
          <PlaceholderLines lines={retentionLines} />
        </Section>
        <Section title={t('privacyRightsTitle')}>
          <PlaceholderLines lines={rightsLines} />
        </Section>
        {contactLines.length > 0 && (
          <Section title={t('privacyContactTitle')}>
            <PlaceholderLines lines={contactLines} />
          </Section>
        )}

        <section className="space-y-3 rounded-xl border border-slate-200 bg-slate-50 p-4">
          <h2 className="text-xl font-bold">{t('privacyConsentTitle')}</h2>
          <p role="status">{t('privacyConsentStatus', { status })}</p>
          <p className="text-sm text-slate-600">{t('privacyConsentNote')}</p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setConsent(CONSENT_GRANTED)}
              disabled={choice === CONSENT_GRANTED}
              className="min-h-10 rounded-lg border border-slate-900 bg-slate-900 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2"
            >
              {t('privacyAllow')}
            </button>
            <button
              type="button"
              onClick={() => setConsent(CONSENT_DENIED)}
              disabled={choice !== CONSENT_GRANTED}
              className="min-h-10 rounded-lg border border-slate-900 bg-white px-4 py-2 text-sm font-semibold text-slate-900 disabled:opacity-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2"
            >
              {t('privacyWithdraw')}
            </button>
            {choice !== CONSENT_GRANTED && choice !== CONSENT_DENIED && (
              <button
                type="button"
                onClick={() => setConsent(CONSENT_DENIED)}
                className="min-h-10 rounded-lg border border-slate-400 bg-white px-4 py-2 text-sm font-semibold text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-900 focus-visible:ring-offset-2"
              >
                {t('privacyRefuse')}
              </button>
            )}
          </div>
        </section>
      </div>
    </main>
  )
}
