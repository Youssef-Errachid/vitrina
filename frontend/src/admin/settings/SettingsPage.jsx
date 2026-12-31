import { useCallback, useEffect, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useBlocker } from 'react-router'
import { api } from '../../lib/api'
import { byLang, LANGS } from '../../lib/langs'
import { useAdminLang } from '../adminLangContext'
import { invalidateAdminQueries } from '../invalidation'
import {
  Button,
  Card,
  ErrorMessage,
  Field,
  inputClass,
  LangTabs,
  Loading,
  PageHeader,
} from '../ui'

const MULTILINGUAL_FIELDS = [
  'legalName', 'legalAddress', 'retentionPeriod', 'heroEyebrow', 'heroTitle', 'heroDescription',
  'heroStat1Value', 'heroStat1Label', 'heroStat2Value', 'heroStat2Label', 'heroStat3Value',
  'heroStat3Label', 'craftTitle', 'craftBody', 'closingTitle', 'closingBody',
]

// Admin settings page. Edits the single store settings row (WhatsApp number,
// Meta Pixel ID, legal information, home page texts). Nothing secret is stored.
export default function SettingsPage() {
  const { lang: uiLang, t } = useAdminLang()
  const queryClient = useQueryClient()
  const [activeLang, setActiveLang] = useState(uiLang)
  const [form, setForm] = useState(null)
  const [savedForm, setSavedForm] = useState(null)

  const query = useQuery({
    queryKey: ['settings'],
    queryFn: () => api('/api/admin/settings'),
    // Background refetches must not overwrite unsaved edits.
    refetchOnWindowFocus: false,
    staleTime: Infinity,
  })

  const save = useMutation({
    mutationFn: (body) => api('/api/admin/settings', { method: 'PUT', body }),
    onSuccess: (data) => {
      const next = clean(data)
      setForm(next)
      setSavedForm(next)
      queryClient.setQueryData(['settings'], next)
      invalidateAdminQueries(queryClient)
    },
  })

  // Populate the form once from the server. Later refetches never overwrite edits.
  useEffect(() => {
    if (query.data && form === null) {
      const next = clean(query.data)
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setForm(next)
      setSavedForm(next)
    }
  }, [query.data, form])

  const isDirty = form !== null && savedForm !== null && !shallowEqual(form, savedForm)

  // Warn before leaving the tab or refreshing with unsaved changes.
  useEffect(() => {
    if (!isDirty) return undefined
    const handler = (event) => {
      event.preventDefault()
      event.returnValue = ''
    }
    window.addEventListener('beforeunload', handler)
    return () => window.removeEventListener('beforeunload', handler)
  }, [isDirty])

  // Warn before navigating to another admin page with unsaved changes.
  const shouldBlock = useCallback(
    ({ currentLocation, nextLocation }) =>
      isDirty && currentLocation.pathname !== nextLocation.pathname,
    [isDirty],
  )
  const blocker = useBlocker(shouldBlock)
  useEffect(() => {
    if (blocker.state !== 'blocked') return
    if (window.confirm(t('settingsLeaveUnsaved'))) blocker.proceed()
    else blocker.reset()
  }, [blocker, t])

  if (query.isPending) return <Loading />
  if (query.error) return <ErrorMessage error={query.error} />
  if (form === null) return <Loading />

  const values = {
    whatsappNumber: form.whatsappNumber ?? '',
    metaPixelId: form.metaPixelId ?? '',
    contactEmail: form.contactEmail ?? '',
    cndpNumber: form.cndpNumber ?? '',
    legalName: form.legalName ?? emptyByLang(),
    legalAddress: form.legalAddress ?? emptyByLang(),
    retentionPeriod: form.retentionPeriod ?? emptyByLang(),
    heroEyebrow: form.heroEyebrow ?? emptyByLang(),
    heroTitle: form.heroTitle ?? emptyByLang(),
    heroDescription: form.heroDescription ?? emptyByLang(),
    heroStat1Value: form.heroStat1Value ?? emptyByLang(),
    heroStat1Label: form.heroStat1Label ?? emptyByLang(),
    heroStat2Value: form.heroStat2Value ?? emptyByLang(),
    heroStat2Label: form.heroStat2Label ?? emptyByLang(),
    heroStat3Value: form.heroStat3Value ?? emptyByLang(),
    heroStat3Label: form.heroStat3Label ?? emptyByLang(),
    craftTitle: form.craftTitle ?? emptyByLang(),
    craftBody: form.craftBody ?? emptyByLang(),
    closingTitle: form.closingTitle ?? emptyByLang(),
    closingBody: form.closingBody ?? emptyByLang(),
  }

  const set = (key, value) => {
    setForm((current) => ({ ...current, [key]: value }))
  }
  const setLangField = (key, value) => {
    setForm((current) => ({
      ...current,
      [key]: { ...current[key], [activeLang]: value },
    }))
  }

  const incomplete =
    !values.whatsappNumber.trim() ||
    !Object.values(values.legalName).some((value) => String(value ?? '').trim()) ||
    !values.contactEmail.trim()

  const saveDisabled = save.isPending || !isDirty

  return (
    <div className="flex flex-col gap-login-gutter-lg">
      <PageHeader
        title={t('settingsTitle')}
        description={t('settingsDescription')}
        className="mb-6"
      >
        {incomplete && (
          <div
            role="status"
            className="rounded-md border border-login-error/30 bg-login-error/10 px-login-gutter-md py-login-gutter-sm font-login-body text-login-body-md text-login-error"
          >
            {t('settingsWarningIncomplete')}
          </div>
        )}
        <Button
          variant="primary"
          disabled={saveDisabled}
          onClick={() => save.mutate(values)}
        >
          {save.isPending ? t('saving') : t('settingsSave')}
        </Button>
        {isDirty && (
          <Button
            variant="secondary"
            onClick={() => setForm(JSON.parse(JSON.stringify(savedForm)))}
          >
            {t('settingsReset')}
          </Button>
        )}
        {save.isSuccess && !isDirty && (
          <span role="status" className="font-login-body text-login-body-md text-login-espresso">
            {t('settingsSaved')}
          </span>
        )}
      </PageHeader>

      <section className="flex flex-col gap-login-gutter-lg">
        {/* Contact and ads */}
        <Card className="p-login-gutter-lg">
          <h2 className="font-login-headline text-login-headline-md text-login-on-surface mb-login-gutter-md">
            {t('settingsContactAndAds')}
          </h2>
          <div className="grid gap-login-gutter-md sm:grid-cols-2">
            <Field label={t('settingsWhatsapp')} hint={t('settingsWhatsappHint')}>
              <input
                maxLength={50}
                type="tel"
                dir="ltr"
                className={inputClass}
                value={values.whatsappNumber}
                onChange={(e) => set('whatsappNumber', e.target.value)}
              />
            </Field>
            <Field label={t('settingsPixel')} hint={t('settingsPixelHint')}>
              <input
                maxLength={100}
                inputMode="numeric"
                dir="ltr"
                className={inputClass}
                value={values.metaPixelId}
                onChange={(e) => set('metaPixelId', e.target.value.replace(/\D/g, ''))}
              />
            </Field>
          </div>
        </Card>

        {/* Legal information */}
        <Card className="p-login-gutter-lg">
          <div className="flex flex-col gap-login-gutter-md">
            <h2 className="font-login-headline text-login-headline-md text-login-on-surface mb-login-gutter-md">
              {t('settingsLegalInformation')}
            </h2>
            <LangTabs langs={LANGS} active={activeLang} onChange={setActiveLang} />
          </div>
          <div className="grid gap-login-gutter-md sm:grid-cols-2" dir={langDir(activeLang)}>
            <Field label={t('settingsLegalName')}>
              <input
                maxLength={500}
                className={inputClass}
                dir={activeLang === 'ar' ? 'rtl' : 'ltr'}
                value={values.legalName[activeLang] ?? ''}
                onChange={(e) => setLangField('legalName', e.target.value)}
              />
            </Field>
            <Field label={t('settingsLegalAddress')}>
              <textarea
                rows={3}
                maxLength={1000}
                className={inputClass}
                dir={activeLang === 'ar' ? 'rtl' : 'ltr'}
                value={values.legalAddress[activeLang] ?? ''}
                onChange={(e) => setLangField('legalAddress', e.target.value)}
              />
            </Field>
            <Field label={t('settingsRetentionPeriod')}>
              <input
                maxLength={500}
                className={inputClass}
                dir={activeLang === 'ar' ? 'rtl' : 'ltr'}
                value={values.retentionPeriod[activeLang] ?? ''}
                onChange={(e) => setLangField('retentionPeriod', e.target.value)}
              />
            </Field>
            <Field label={t('settingsContactEmail')}>
              <input
                type="email"
                maxLength={255}
                dir="ltr"
                className={inputClass}
                value={values.contactEmail}
                onChange={(e) => set('contactEmail', e.target.value)}
              />
            </Field>
            <Field label={t('settingsCndpNumber')}>
              <input
                maxLength={50}
                dir="ltr"
                className={inputClass}
                value={values.cndpNumber}
                onChange={(e) => set('cndpNumber', e.target.value)}
              />
            </Field>
          </div>
        </Card>

        {/* Home page texts */}
        <Card className="p-login-gutter-lg">
          <div className="flex flex-col gap-login-gutter-md">
            <h2 className="font-login-headline text-login-headline-md text-login-on-surface mb-login-gutter-md">
              {t('settingsHomePageTexts')}
            </h2>
            <LangTabs langs={LANGS} active={activeLang} onChange={setActiveLang} />
          </div>
          <div className="grid gap-login-gutter-md sm:grid-cols-2" dir={langDir(activeLang)}>
            <Field label={t('settingsHeroEyebrow')}>
              <input
                maxLength={300}
                className={inputClass}
                dir={langDirection(activeLang, 'ltr')}
                value={values.heroEyebrow[activeLang] ?? ''}
                onChange={(e) => setLangField('heroEyebrow', e.target.value)}
              />
            </Field>
            <Field label={t('settingsHeroTitle')}>
              <input
                maxLength={300}
                className={inputClass}
                dir={langDirection(activeLang, 'ltr')}
                value={values.heroTitle[activeLang] ?? ''}
                onChange={(e) => setLangField('heroTitle', e.target.value)}
              />
            </Field>
            <Field label={t('settingsHeroDescription')}>
              <textarea
                rows={4}
                maxLength={2000}
                className={inputClass}
                dir={langDirection(activeLang, 'ltr')}
                value={values.heroDescription[activeLang] ?? ''}
                onChange={(e) => setLangField('heroDescription', e.target.value)}
              />
            </Field>
            {[1, 2, 3].map((n) => (
              <div key={n} className="flex flex-col gap-login-gutter-sm">
                <Field label={t('settingsStatValue')}>
                  <input
                    maxLength={100}
                    className={inputClass}
                    dir={langDirection(activeLang, 'ltr')}
                    value={values[`heroStat${n}Value`][activeLang] ?? ''}
                    onChange={(e) => setLangField(`heroStat${n}Value`, e.target.value)}
                  />
                </Field>
                <Field label={t('settingsStatLabel')}>
                  <input
                    maxLength={300}
                    className={inputClass}
                    dir={langDirection(activeLang, 'ltr')}
                    value={values[`heroStat${n}Label`][activeLang] ?? ''}
                    onChange={(e) => setLangField(`heroStat${n}Label`, e.target.value)}
                  />
                </Field>
              </div>
            ))}
            <Field label={t('settingsCraftTitle')}>
              <input
                maxLength={300}
                className={inputClass}
                dir={langDirection(activeLang, 'ltr')}
                value={values.craftTitle[activeLang] ?? ''}
                onChange={(e) => setLangField('craftTitle', e.target.value)}
              />
            </Field>
            <Field label={t('settingsCraftBody')}>
              <textarea
                rows={5}
                maxLength={4000}
                className={inputClass}
                dir={langDirection(activeLang, 'ltr')}
                value={values.craftBody[activeLang] ?? ''}
                onChange={(e) => setLangField('craftBody', e.target.value)}
              />
            </Field>
            <Field label={t('settingsClosingTitle')}>
              <input
                maxLength={300}
                className={inputClass}
                dir={langDirection(activeLang, 'ltr')}
                value={values.closingTitle[activeLang] ?? ''}
                onChange={(e) => setLangField('closingTitle', e.target.value)}
              />
            </Field>
            <Field label={t('settingsClosingBody')}>
              <textarea
                rows={5}
                maxLength={4000}
                className={inputClass}
                dir={langDirection(activeLang, 'ltr')}
                value={values.closingBody[activeLang] ?? ''}
                onChange={(e) => setLangField('closingBody', e.target.value)}
              />
            </Field>
          </div>
        </Card>
      </section>

      <ErrorMessage error={save.error} />
    </div>
  )
}

function emptyByLang() {
  return byLang(() => '')
}

function initialForm() {
  return {
    whatsappNumber: '',
    metaPixelId: '',
    contactEmail: '',
    cndpNumber: '',
    legalName: emptyByLang(),
    legalAddress: emptyByLang(),
    retentionPeriod: emptyByLang(),
    heroEyebrow: emptyByLang(),
    heroTitle: emptyByLang(),
    heroDescription: emptyByLang(),
    heroStat1Value: emptyByLang(),
    heroStat1Label: emptyByLang(),
    heroStat2Value: emptyByLang(),
    heroStat2Label: emptyByLang(),
    heroStat3Value: emptyByLang(),
    heroStat3Label: emptyByLang(),
    craftTitle: emptyByLang(),
    craftBody: emptyByLang(),
    closingTitle: emptyByLang(),
    closingBody: emptyByLang(),
  }
}

// Strips undefined/null and normalizes language maps so the request matches the DTO.
function clean(data) {
  const out = { ...initialForm(), ...data }
  for (const key of Object.keys(out)) {
    if (out[key] === null || out[key] === undefined) out[key] = ''
  }
  for (const field of MULTILINGUAL_FIELDS) {
    const map = out[field]
    if (map && typeof map === 'object') {
      out[field] = { ar: map.ar ?? '', fr: map.fr ?? '', en: map.en ?? '' }
    } else {
      out[field] = emptyByLang()
    }
  }
  return out
}

function langDir(code) {
  return LANGS.find((l) => l.code === code)?.dir ?? 'ltr'
}

function langDirection(code, fallback) {
  return code === 'ar' ? 'rtl' : fallback
}

function shallowEqual(a, b) {
  if (a === b) return true
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false
  const ka = Object.keys(a)
  const kb = Object.keys(b)
  if (ka.length !== kb.length) return false
  for (const k of ka) {
    const va = a[k]
    const vb = b[k]
    if (va && typeof va === 'object' && vb && typeof vb === 'object') {
      if (!shallowEqual(va, vb)) return false
    } else if (va !== vb) {
      return false
    }
  }
  return true
}
