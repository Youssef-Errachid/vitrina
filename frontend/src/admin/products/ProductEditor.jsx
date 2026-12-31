import { useEffect, useRef, useState } from 'react'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useLocation, useNavigate } from 'react-router'
import { api } from '../../lib/api'
import { slugify } from '../../lib/format'
import { byLang, displayName, LANGS } from '../../lib/langs'
import { getTemplate } from '../../store/templates/registry'
import { defaultOptions, SECTIONS } from '../../store/templates/themes'
import { useAdminLang } from '../adminLangContext'
import {
  sectionLabel,
  templateChoiceLabel,
  templateOptionLabel,
  templateTagline,
} from '../i18n'
import { invalidateAdminQueries } from '../invalidation'
import { ErrorMessage } from '../ui'
import { findMissing, imageCount, MAX_RELATED, MAX_REVIEWS, toForm, toRequest } from './productForm'
import {
  CARD_CLASS,
  ERROR_CLASS,
  Field,
  INPUT_CLASS,
  InlineAlert,
  LangTabs,
  SELECT_CLASS,
  StatusBadge,
  UnsupportedNote,
  WizardButton,
} from './wizardUi'

// Step 2 — product information. Holds only product data and the template configuration;
// the template itself is chosen in the template step and passed in as templateId/templateCode.
export default function ProductEditor({ product, categories, templateId, templateCode, templateName, onChangeTemplate, onDirtyChange }) {
  const { lang: uiLang, t } = useAdminLang()
  const navigate = useNavigate()
  const location = useLocation()
  const queryClient = useQueryClient()
  const formRef = useRef(null)
  const [form, setForm] = useState(() => toForm(product, categories))
  const [lang, setLang] = useState('ar')
  const [slugTouched, setSlugTouched] = useState(Boolean(product))
  const [formError, setFormError] = useState(null)
  const [saved, setSaved] = useState(Boolean(location.state?.created))
  const [dirty, setDirty] = useState(false)
  const dir = LANGS.find((l) => l.code === lang).dir
  const manifest = getTemplate(templateCode).manifest
  const images = imageCount(product)
  const status = product?.status ?? 'DRAFT' // the server's status (it can also change in the publish step)

  useEffect(() => onDirtyChange?.(dirty), [dirty, onDirtyChange])

  const save = useMutation({
    mutationFn: (body) =>
      product
        ? api(`/admin/products/${product.id}`, { method: 'PUT', body })
        : api('/admin/products', { method: 'POST', body }),
    onSuccess: (data) => {
      queryClient.setQueryData(['product', String(data.id)], data)
      invalidateAdminQueries(queryClient)
      setDirty(false)
      if (product) {
        setSaved(true)
      } else {
        navigate(`/admin/products/${data.id}?step=images`, { replace: true, state: { created: true } })
      }
    },
  })

  function update(changes) {
    setSaved(false)
    setDirty(true)
    setForm((f) => ({ ...f, ...changes }))
  }

  function setText(field, value) {
    setSaved(false)
    setDirty(true)
    setForm((f) => {
      const translations = { ...f.translations, [lang]: { ...f.translations[lang], [field]: value } }
      const slug = !slugTouched && field === 'name' && lang === 'en' ? slugify(value) : f.slug
      return { ...f, translations, slug }
    })
  }

  function setFeature(index, value) {
    update({ features: form.features.map((f, i) => (i === index ? { ...f, [lang]: value } : f)) })
  }

  function setFaq(index, field, value) {
    update({
      faqs: form.faqs.map((f, i) => (i === index ? { ...f, [lang]: { ...f[lang], [field]: value } } : f)),
    })
  }

  function submit(status) {
    if (!formRef.current.reportValidity()) return // slug, price… (browser checks)
    const missing = findMissing(form, t)
    if (missing) {
      if (missing.lang) setLang(missing.lang)
      setFormError(new Error(missing.message))
      return
    }
    if (status === 'PUBLISHED' && images === 0) {
      setFormError(new Error(t('addImageBeforePublish')))
      return
    }
    setFormError(null)
    save.mutate(toRequest(form, { status, templateId }))
  }

  return (
    <form
      ref={formRef}
      className="flex flex-col gap-login-gutter-lg"
      onSubmit={(e) => {
        e.preventDefault()
        submit(status)
      }}
    >
      <section className={`${CARD_CLASS} flex flex-wrap items-center justify-between gap-login-gutter-md`}>
        <div className="flex min-w-0 flex-col gap-login-gutter-xs">
          <span className="font-login-mono text-login-mono-sm uppercase tracking-[0.08em] text-login-warm-chestnut">
            {t('templateLabel')}
          </span>
          <div className="flex flex-wrap items-baseline gap-login-gutter-sm">
            <p className="font-login-headline text-login-headline-md text-login-on-surface">{templateName}</p>
            <p className="font-login-body text-login-body-md text-login-on-surface-variant">{templateTagline(t, manifest.code)}</p>
          </div>
        </div>
        <WizardButton variant="outlined" onClick={onChangeTemplate}>
          <span className="material-symbols-outlined text-login-body-lg" aria-hidden="true">
            swap_horiz
          </span>
          <span>{t('changeTemplateButton')}</span>
        </WizardButton>
      </section>

      <section className={`${CARD_CLASS} flex flex-col gap-login-gutter-md`}>
        <div className="flex flex-wrap items-center justify-between gap-login-gutter-sm">
          <h2 className="font-login-headline text-login-headline-md text-login-on-surface">{t('details')}</h2>
          <StatusBadge status={status} />
        </div>
        <div className="grid gap-login-gutter-md sm:grid-cols-2">
          <Field label={t('category')}>
            <select
              className={SELECT_CLASS}
              value={form.categoryId}
              onChange={(e) => update({ categoryId: e.target.value })}
            >
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {displayName(c.names, uiLang)}
                </option>
              ))}
            </select>
          </Field>
          <Field label={t('slug')} hint={t('productLinkHint', { slug: form.slug || '…' })}>
            <input
              required
              maxLength={150}
              pattern="[a-z0-9]+(-[a-z0-9]+)*"
              className={INPUT_CLASS}
              value={form.slug}
              onChange={(e) => {
                setSlugTouched(true)
                update({ slug: e.target.value })
              }}
            />
          </Field>
          <Field label={t('priceMad')}>
            <input
              required
              type="number"
              min="0.01"
              step="0.01"
              className={INPUT_CLASS}
              value={form.price}
              onChange={(e) => update({ price: e.target.value })}
            />
          </Field>
          <Field label={t('oldPriceMad')} hint={t('oldPriceHint')}>
            <input
              type="number"
              min="0.01"
              step="0.01"
              className={INPUT_CLASS}
              value={form.oldPrice}
              onChange={(e) => update({ oldPrice: e.target.value })}
            />
          </Field>
        </div>
        <div className="flex flex-col gap-login-gutter-xs">
          <label className="flex items-center gap-login-gutter-sm font-login-body text-login-body-md text-login-on-surface">
            <input
              type="checkbox"
              className="h-4 w-4 rounded-login-sm accent-login-espresso"
              checked={Boolean(form.showOnHome)}
              onChange={(e) => update({ showOnHome: e.target.checked })}
            />
            {t('showOnHome')}
          </label>
          <p className="font-login-body text-login-body-md text-login-on-surface-variant">{t('showOnHomeHint')}</p>
        </div>
      </section>

      <section className={`${CARD_CLASS} flex flex-col gap-login-gutter-md`}>
        <h2 className="font-login-headline text-login-headline-md text-login-on-surface">{t('content')}</h2>
        <LangTabs langs={LANGS} active={lang} onChange={setLang} />
        <div className="flex flex-col gap-login-gutter-md" dir={dir}>
          <Field label={t('name')}>
            <input
              maxLength={200}
              className={INPUT_CLASS}
              value={form.translations[lang].name}
              onChange={(e) => setText('name', e.target.value)}
            />
          </Field>
          <Field label={t('description')} hint={t('descriptionHint')}>
            <textarea
              rows={5}
              maxLength={10000}
              className={INPUT_CLASS}
              value={form.translations[lang].description}
              onChange={(e) => setText('description', e.target.value)}
            />
          </Field>

          <div className="flex flex-col gap-login-gutter-sm">
            <p className="font-login-label text-login-label-lg text-login-on-surface">{t('features')}</p>
            {form.features.map((feature, i) => (
              <div key={i} className="flex items-center gap-login-gutter-sm">
                <input
                  maxLength={500}
                  className={INPUT_CLASS}
                  placeholder={t('featurePlaceholder', { number: i + 1 })}
                  value={feature[lang]}
                  onChange={(e) => setFeature(i, e.target.value)}
                />
                <WizardButton
                  variant="iconDanger"
                  aria-label={t('removeFeatureAria', { number: i + 1 })}
                  onClick={() => update({ features: form.features.filter((_, j) => j !== i) })}
                >
                  <span className="material-symbols-outlined text-login-body-lg" aria-hidden="true">
                    close
                  </span>
                </WizardButton>
              </div>
            ))}
            <div>
              <WizardButton
                variant="outlined"
                onClick={() => update({ features: [...form.features, byLang(() => '')] })}
              >
                <span className="material-symbols-outlined text-login-body-lg" aria-hidden="true">
                  add
                </span>
                <span>{t('addFeature')}</span>
              </WizardButton>
            </div>
          </div>

          <div className="flex flex-col gap-login-gutter-sm">
            <p className="font-login-label text-login-label-lg text-login-on-surface">{t('faq')}</p>
            {form.faqs.map((faq, i) => (
              <div
                key={i}
                className="flex flex-col gap-login-gutter-sm rounded-login-md border border-login-outline-variant bg-login-surface-container p-login-gutter-md"
              >
                <div className="flex items-center gap-login-gutter-sm">
                  <input
                    maxLength={500}
                    className={INPUT_CLASS}
                    placeholder={t('questionPlaceholder', { number: i + 1 })}
                    value={faq[lang].question}
                    onChange={(e) => setFaq(i, 'question', e.target.value)}
                  />
                  <WizardButton
                    variant="iconDanger"
                    aria-label={t('removeQuestionAria', { number: i + 1 })}
                    onClick={() => update({ faqs: form.faqs.filter((_, j) => j !== i) })}
                  >
                    <span className="material-symbols-outlined text-login-body-lg" aria-hidden="true">
                      close
                    </span>
                  </WizardButton>
                </div>
                <textarea
                  rows={2}
                  maxLength={10000}
                  className={INPUT_CLASS}
                  placeholder={t('answerPlaceholder')}
                  value={faq[lang].answer}
                  onChange={(e) => setFaq(i, 'answer', e.target.value)}
                />
              </div>
            ))}
            <div>
              <WizardButton
                variant="outlined"
                onClick={() => update({ faqs: [...form.faqs, byLang(() => ({ question: '', answer: '' }))] })}
              >
                <span className="material-symbols-outlined text-login-body-lg" aria-hidden="true">
                  add
                </span>
                <span>{t('addQuestion')}</span>
              </WizardButton>
            </div>
          </div>
        </div>
      </section>

      <ReviewsCard
        reviews={form.reviews}
        supported={manifest.sections.includes('reviews')}
        templateName={templateName}
        onChange={(reviews) => update({ reviews })}
      />

      <RelatedCard
        productId={product?.id}
        relatedIds={form.relatedIds}
        supported={manifest.sections.includes('related')}
        templateName={templateName}
        onChange={(relatedIds) => update({ relatedIds })}
      />

      <DesignCard
        manifest={manifest}
        templateName={templateName}
        theme={form.theme}
        onChange={(theme) => update({ theme })}
      />

      <ErrorMessage error={formError ?? save.error} className={ERROR_CLASS} />
      {saved && (
        <InlineAlert>
          <span className="material-symbols-outlined text-login-body-lg" aria-hidden="true">
            check
          </span>
          <span>{t('saved')}</span>
        </InlineAlert>
      )}

      <div className="sticky bottom-0 z-10 flex flex-wrap items-center gap-login-gutter-sm rounded-login-lg border border-login-outline-variant bg-login-surface/95 px-login-gutter-lg py-login-gutter-md shadow-[0_-4px_16px_rgba(52,28,12,0.08)] backdrop-blur">
        {product ? (
          <>
            <WizardButton variant="outlined" disabled={save.isPending} onClick={() => submit('DRAFT')}>
              {status === 'PUBLISHED' ? t('unpublishDraft') : t('saveDraft')}
            </WizardButton>
            <WizardButton
              variant="primary"
              disabled={save.isPending || images === 0}
              title={images === 0 ? t('addImageFirstTitle') : undefined}
              onClick={() => submit('PUBLISHED')}
            >
              {status === 'PUBLISHED' ? t('savePublished') : t('saveAndPublish')}
            </WizardButton>
            {images === 0 && (
              <span className="font-login-body text-login-body-md text-login-warm-chestnut">
                {t('publishingNeedsImage')}
              </span>
            )}
          </>
        ) : (
          <WizardButton variant="primary" disabled={save.isPending} onClick={() => submit('DRAFT')}>
            {save.isPending ? (
              t('saving')
            ) : (
              <>
                <span>{t('saveDraftAddImages')}</span>
                <span className="material-symbols-outlined text-login-body-lg" aria-hidden="true">
                  arrow_forward
                </span>
              </>
            )}
          </WizardButton>
        )}
        {dirty && (
          <span className="ms-auto inline-flex items-center gap-login-gutter-xs font-login-mono text-login-mono-sm text-login-warm-chestnut">
            <span className="h-1.5 w-1.5 rounded-login-full bg-login-accent" aria-hidden="true" />
            {t('unsavedChanges')}
          </span>
        )}
      </div>
    </form>
  )
}

const emptyReview = () => ({ author: '', city: '', rating: '5', body: '' })

// Customer reviews: product data (not translated, written as the customer said it).
function ReviewsCard({ reviews, supported, templateName, onChange }) {
  const { t } = useAdminLang()
  const set = (index, field, value) => onChange(reviews.map((r, i) => (i === index ? { ...r, [field]: value } : r)))
  return (
    <section className={`${CARD_CLASS} flex flex-col gap-login-gutter-md`}>
      <div className="flex flex-col gap-login-gutter-xs">
        <h2 className="font-login-headline text-login-headline-md text-login-on-surface">{t('customerReviews')}</h2>
        <p className="font-login-body text-login-body-md text-login-on-surface-variant">
          {t('customerReviewsDescription')}
        </p>
      </div>
      {!supported && reviews.length > 0 && <UnsupportedNote templateName={templateName} what={t('customerReviewsWhat')} />}
      {reviews.map((review, i) => (
        <div
          key={i}
          className="flex flex-col gap-login-gutter-sm rounded-login-md border border-login-outline-variant bg-login-surface-container p-login-gutter-md"
        >
          <div className="grid gap-login-gutter-sm sm:grid-cols-[1fr_1fr_120px_auto]">
            <input
              maxLength={100}
              className={INPUT_CLASS}
              placeholder={t('customerNamePlaceholder')}
              value={review.author}
              onChange={(e) => set(i, 'author', e.target.value)}
            />
            <input
              maxLength={100}
              className={INPUT_CLASS}
              placeholder={t('cityOptionalPlaceholder')}
              value={review.city}
              onChange={(e) => set(i, 'city', e.target.value)}
            />
            <select
              className={SELECT_CLASS}
              aria-label={t('ratingAria')}
              value={review.rating}
              onChange={(e) => set(i, 'rating', e.target.value)}
            >
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>
                  {'★'.repeat(n)}
                </option>
              ))}
            </select>
            <WizardButton
              variant="iconDanger"
              aria-label={t('removeReviewAria', { number: i + 1 })}
              onClick={() => onChange(reviews.filter((_, j) => j !== i))}
            >
              <span className="material-symbols-outlined text-login-body-lg" aria-hidden="true">
                close
              </span>
            </WizardButton>
          </div>
          <textarea
            rows={2}
            maxLength={1000}
            className={INPUT_CLASS}
            placeholder={t('reviewPlaceholder')}
            value={review.body}
            onChange={(e) => set(i, 'body', e.target.value)}
          />
        </div>
      ))}
      <div>
        <WizardButton
          variant="outlined"
          disabled={reviews.length >= MAX_REVIEWS}
          onClick={() => onChange([...reviews, emptyReview()])}
        >
          <span className="material-symbols-outlined text-login-body-lg" aria-hidden="true">
            add
          </span>
          <span>{t('addReview')}</span>
        </WizardButton>
      </div>
    </section>
  )
}

const RELATED_SEARCH_DELAY = 350

// Related products: chosen by the admin, in order. Empty = no related products.
function RelatedCard({ productId, relatedIds, supported, templateName, onChange }) {
  const { lang: uiLang, t } = useAdminLang()
  const [search, setSearch] = useState('')
  const [term, setTerm] = useState('')
  const full = relatedIds.length >= MAX_RELATED

  useEffect(() => {
    const timer = setTimeout(() => setTerm(search.trim()), RELATED_SEARCH_DELAY)
    return () => clearTimeout(timer)
  }, [search])

  // Selected ids are loaded explicitly (including drafts) and re-ordered from relatedIds.
  const selected = useQuery({
    queryKey: ['products', 'related-ids', productId ?? null, uiLang, relatedIds.join(',')],
    queryFn: () => {
      const query = new URLSearchParams({
        ids: relatedIds.join(','),
        size: String(Math.min(100, Math.max(20, relatedIds.length))),
        lang: uiLang,
      })
      return api(`/admin/products?${query.toString()}`)
    },
    enabled: relatedIds.length > 0,
    refetchOnWindowFocus: true,
  })

  // Server-side search with the same 20-result page size as the admin list.
  const results = useQuery({
    queryKey: ['products', 'related-search', term, productId ?? null, uiLang],
    queryFn: () => {
      const query = new URLSearchParams({
        size: '20',
        sort: 'name',
        dir: 'asc',
        lang: uiLang,
      })
      if (term) query.set('q', term)
      if (productId) query.set('excludeId', String(productId))
      return api(`/admin/products?${query.toString()}`)
    },
    enabled: !full,
    placeholderData: keepPreviousData,
    refetchOnWindowFocus: true,
  })

  const selectedById = Object.fromEntries((selected.data?.items ?? []).map((p) => [p.id, p]))
  const resultById = Object.fromEntries((results.data?.items ?? []).map((p) => [p.id, p]))
  const choices = (results.data?.items ?? []).filter(
    (p) => p.id !== productId && !relatedIds.includes(p.id),
  )

  return (
    <section className={`${CARD_CLASS} flex flex-col gap-login-gutter-md`}>
      <div className="flex flex-col gap-login-gutter-xs">
        <h2 className="font-login-headline text-login-headline-md text-login-on-surface">{t('relatedProducts')}</h2>
        <p className="font-login-body text-login-body-md text-login-on-surface-variant">
          {t('relatedProductsDescription', { max: MAX_RELATED })}
        </p>
      </div>
      {!supported && relatedIds.length > 0 && (
        <UnsupportedNote templateName={templateName} what={t('relatedProductsWhat')} />
      )}
      {relatedIds.length > 0 && (
        <ul className="flex flex-col divide-y divide-login-outline-variant overflow-hidden rounded-login-md border border-login-outline-variant bg-login-surface-container">
          {relatedIds.map((id, i) => {
            const p = selectedById[id] ?? resultById[id]
            return (
              <li key={id} className="flex items-center gap-login-gutter-sm px-login-gutter-md py-login-gutter-sm">
                {p?.imageUrl ? (
                  <img
                    src={p.imageUrl}
                    alt=""
                    className="h-10 w-10 shrink-0 rounded-login-sm border border-login-outline-variant object-cover"
                  />
                ) : (
                  <span
                    aria-hidden="true"
                    className="h-10 w-10 shrink-0 rounded-login-sm border border-login-outline-variant bg-login-surface"
                  />
                )}
                <span className="min-w-0 flex-1 truncate font-login-body text-login-body-md text-login-on-surface">
                  {p ? displayName(p.names, uiLang) : `#${id}`}
                </span>
                {p?.status === 'DRAFT' && (
                  <span className="inline-flex shrink-0 items-center rounded-login-full border border-login-muted-taupe px-login-gutter-sm py-0.5 font-login-mono text-login-mono-sm text-login-warm-chestnut">
                    {t('draftHidden')}
                  </span>
                )}
                <WizardButton
                  variant="icon"
                  className="h-8 w-8"
                  aria-label={t('moveUp')}
                  title={t('moveUp')}
                  disabled={i === 0}
                  onClick={() =>
                    onChange(relatedIds.map((x, j) => (j === i - 1 ? id : j === i ? relatedIds[i - 1] : x)))
                  }
                >
                  <span className="material-symbols-outlined text-login-body-lg" aria-hidden="true">
                    arrow_upward
                  </span>
                </WizardButton>
                <WizardButton
                  variant="iconDanger"
                  className="h-8 w-8"
                  aria-label={t('remove')}
                  title={t('remove')}
                  onClick={() => onChange(relatedIds.filter((x) => x !== id))}
                >
                  <span className="material-symbols-outlined text-login-body-lg" aria-hidden="true">
                    close
                  </span>
                </WizardButton>
              </li>
            )
          })}
        </ul>
      )}
      <ErrorMessage error={selected.error ?? results.error} className={ERROR_CLASS} />
      <div className="flex flex-col gap-login-gutter-sm">
        <input
          type="search"
          className={INPUT_CLASS}
          value={search}
          disabled={full}
          aria-label={t('searchRelatedProducts')}
          placeholder={t('searchRelatedPlaceholder')}
          onChange={(e) => setSearch(e.target.value)}
        />
        {!full && results.isPending ? (
          <p className="font-login-body text-login-body-md text-login-warm-chestnut">{t('loading')}</p>
        ) : !full && choices.length === 0 ? (
          <p className="font-login-body text-login-body-md text-login-on-surface-variant">
            {term ? t('noMatchingProducts') : t('noOtherProducts')}
          </p>
        ) : !full ? (
          <ul className="max-h-72 divide-y divide-login-outline-variant overflow-y-auto rounded-login-md border border-login-outline-variant bg-login-surface-container">
            {choices.map((p) => (
              <li key={p.id}>
                <button
                  type="button"
                  className="flex w-full items-center gap-login-gutter-sm px-login-gutter-md py-login-gutter-sm text-start transition-colors duration-login-state-change ease-login-state-change hover:bg-login-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-login-accent"
                  onClick={() => onChange([...relatedIds, p.id])}
                >
                  {p.imageUrl ? (
                    <img
                      src={p.imageUrl}
                      alt=""
                      className="h-10 w-10 shrink-0 rounded-login-sm border border-login-outline-variant object-cover"
                    />
                  ) : (
                    <span
                      aria-hidden="true"
                      className="h-10 w-10 shrink-0 rounded-login-sm border border-login-outline-variant bg-login-surface"
                    />
                  )}
                  <span className="min-w-0 flex-1 truncate font-login-body text-login-body-md text-login-on-surface">
                    {displayName(p.names, uiLang)}
                  </span>
                  {p.status === 'DRAFT' && (
                    <span className="inline-flex shrink-0 items-center rounded-login-full border border-login-muted-taupe px-login-gutter-sm py-0.5 font-login-mono text-login-mono-sm text-login-warm-chestnut">
                      {t('draftLower')}
                    </span>
                  )}
                  <span className="material-symbols-outlined text-login-body-lg text-login-on-surface-variant" aria-hidden="true">
                    add
                  </span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="font-login-body text-login-body-md text-login-on-surface-variant">
            {t('relatedProductsLimit', { max: MAX_RELATED })}
          </p>
        )}
      </div>
    </section>
  )
}

// Template configuration: colour, visible sections and the template's own options.
function DesignCard({ manifest, templateName, theme, onChange }) {
  const { t } = useAdminLang()
  const custom = theme.primaryColor !== null
  const options = { ...defaultOptions(manifest), ...(theme.options?.[manifest.code] ?? {}) }
  const setOption = (key, value) =>
    onChange({ ...theme, options: { ...theme.options, [manifest.code]: { ...options, [key]: value } } })

  return (
    <section className={`${CARD_CLASS} flex flex-col gap-login-gutter-lg`}>
      <div className="flex flex-col gap-login-gutter-xs">
        <h2 className="font-login-headline text-login-headline-md text-login-on-surface">
          {t('pageDesign', { template: templateName })}
        </h2>
        <p className="font-login-body text-login-body-md text-login-on-surface-variant">
          {t('pageDesignDescription')}
        </p>
      </div>
      <div className="grid gap-login-gutter-lg sm:grid-cols-2">
        <div className="flex flex-col gap-login-gutter-xs">
          <span className="font-login-label text-login-label-lg text-login-on-surface">{t('mainColour')}</span>
          <div className="flex flex-wrap items-center gap-login-gutter-sm">
            <input
              type="color"
              aria-label={t('mainColour')}
              className="h-10 w-14 cursor-pointer rounded-login-md border border-login-outline-variant bg-login-surface p-1 disabled:cursor-not-allowed disabled:opacity-50"
              value={theme.primaryColor ?? manifest.defaultColor}
              disabled={!custom}
              onChange={(e) => onChange({ ...theme, primaryColor: e.target.value })}
            />
            <label className="flex items-center gap-login-gutter-xs font-login-body text-login-body-md text-login-on-surface">
              <input
                type="checkbox"
                className="h-4 w-4 rounded-login-sm accent-login-espresso"
                checked={custom}
                onChange={(e) =>
                  onChange({ ...theme, primaryColor: e.target.checked ? manifest.defaultColor : null })
                }
              />
              {t('customColour')}{' '}
              {!custom && <span className="text-login-warm-chestnut">{t('templateDefault')}</span>}
            </label>
          </div>
        </div>
        <div className="flex flex-col gap-login-gutter-xs">
          <span className="font-login-label text-login-label-lg text-login-on-surface">
            {t('sectionsShown')}
          </span>
          <div className="flex flex-wrap gap-x-login-gutter-md gap-y-login-gutter-xs">
            {SECTIONS.filter((s) => manifest.sections.includes(s.key)).map((s) => (
              <label
                key={s.key}
                className="flex items-center gap-login-gutter-xs font-login-body text-login-body-md text-login-on-surface"
              >
                <input
                  type="checkbox"
                  className="h-4 w-4 rounded-login-sm accent-login-espresso"
                  checked={theme[s.flag] !== false}
                  onChange={(e) => onChange({ ...theme, [s.flag]: e.target.checked })}
                />
                {sectionLabel(t, s.key)}
              </label>
            ))}
          </div>
        </div>
        {manifest.options.map((option) => (
          <div key={option.key} className="flex flex-col gap-login-gutter-xs">
            <span className="font-login-label text-login-label-lg text-login-on-surface">{templateOptionLabel(t, option.key)}</span>
            <div
              className="flex flex-wrap gap-0.5 rounded-login-full border border-login-outline-variant bg-login-surface-container p-1"
              role="radiogroup"
              aria-label={templateOptionLabel(t, option.key)}
            >
              {option.choices.map((choice) => {
                const selected = options[option.key] === choice.value
                return (
                  <button
                    key={choice.value}
                    type="button"
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setOption(option.key, choice.value)}
                    className={`flex-1 rounded-login-full px-login-gutter-sm py-1 font-login-label text-login-label-sm transition-colors duration-login-state-change ease-login-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-login-accent ${
                      selected
                        ? 'bg-login-surface text-login-on-surface shadow-sm'
                        : 'text-login-on-surface-variant hover:text-login-on-surface'
                    }`}
                  >
                    {templateChoiceLabel(t, option.key, choice.value)}
                  </button>
                )
              })}
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
