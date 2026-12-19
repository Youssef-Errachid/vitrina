import { useEffect, useRef, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useLocation, useNavigate } from 'react-router'
import { api } from '../../lib/api'
import { slugify } from '../../lib/format'
import { byLang, displayName, LANGS } from '../../lib/langs'
import { getTemplate } from '../../store/templates/registry'
import { defaultOptions, SECTIONS } from '../../store/templates/themes'
import { Button, Card, ErrorMessage, Field, inputClass, LangTabs, Notice } from '../ui'
import { findMissing, imageCount, MAX_RELATED, MAX_REVIEWS, toForm, toRequest } from './productForm'

// Step 2 — product information. Holds only product data and the template configuration;
// the template itself is chosen in the template step and passed in as templateId/templateCode.
export default function ProductEditor({ product, categories, templateId, templateCode, templateName, onChangeTemplate, onDirtyChange }) {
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
      queryClient.invalidateQueries({ queryKey: ['products'] })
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
    const missing = findMissing(form)
    if (missing) {
      if (missing.lang) setLang(missing.lang)
      setFormError(new Error(missing.message))
      return
    }
    if (status === 'PUBLISHED' && images === 0) {
      setFormError(new Error('Add at least one image before publishing.'))
      return
    }
    setFormError(null)
    save.mutate(toRequest(form, { status, templateId }))
  }

  return (
    <form
      ref={formRef}
      className="space-y-6"
      onSubmit={(e) => {
        e.preventDefault()
        submit(status)
      }}
    >
      <Card className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-slate-500">Template</p>
          <p className="font-semibold text-slate-900">{templateName}</p>
          <p className="text-sm text-slate-500">{manifest.tagline}</p>
        </div>
        <Button variant="secondary" onClick={onChangeTemplate}>Change template</Button>
      </Card>

      <Card className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-medium text-slate-900">Details</h2>
          <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
            status === 'PUBLISHED' ? 'bg-green-100 text-green-800' : 'bg-slate-200 text-slate-700'
          }`}>
            {status === 'PUBLISHED' ? 'Published' : 'Draft'}
          </span>
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Category">
            <select className={inputClass} value={form.categoryId} onChange={(e) => update({ categoryId: e.target.value })}>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{displayName(c.names)}</option>
              ))}
            </select>
          </Field>
          <Field label="Slug" hint={`Product link: /p/${form.slug || '…'}`}>
            <input required maxLength={150} pattern="[a-z0-9]+(-[a-z0-9]+)*" className={inputClass} value={form.slug}
                   onChange={(e) => {
                     setSlugTouched(true)
                     update({ slug: e.target.value })
                   }} />
          </Field>
          <Field label="Price (MAD)">
            <input required type="number" min="0.01" step="0.01" className={inputClass}
                   value={form.price} onChange={(e) => update({ price: e.target.value })} />
          </Field>
          <Field label="Old price (MAD)" hint="Optional, shown crossed out with the discount.">
            <input type="number" min="0.01" step="0.01" className={inputClass}
                   value={form.oldPrice} onChange={(e) => update({ oldPrice: e.target.value })} />
          </Field>
        </div>
      </Card>

      <Card className="space-y-4">
        <h2 className="font-medium text-slate-900">Content</h2>
        <LangTabs langs={LANGS} active={lang} onChange={setLang} />
        <div className="space-y-4" dir={dir}>
          <Field label="Name">
            <input maxLength={200} className={inputClass} value={form.translations[lang].name}
                   onChange={(e) => setText('name', e.target.value)} />
          </Field>
          <Field label="Description" hint="Leave an empty line between paragraphs. The first paragraph is used as the summary.">
            <textarea rows={5} maxLength={10000} className={inputClass} value={form.translations[lang].description}
                      onChange={(e) => setText('description', e.target.value)} />
          </Field>

          <div className="space-y-2">
            <p className="text-sm font-medium text-slate-700">Features</p>
            {form.features.map((feature, i) => (
              <div key={i} className="flex gap-2">
                <input maxLength={500} className={inputClass} placeholder={`Feature ${i + 1}`}
                       value={feature[lang]} onChange={(e) => setFeature(i, e.target.value)} />
                <Button variant="danger" aria-label={`Remove feature ${i + 1}`}
                        onClick={() => update({ features: form.features.filter((_, j) => j !== i) })}>✕</Button>
              </div>
            ))}
            <Button variant="secondary" onClick={() => update({ features: [...form.features, byLang(() => '')] })}>
              + Add feature
            </Button>
          </div>

          <div className="space-y-2">
            <p className="text-sm font-medium text-slate-700">FAQ</p>
            {form.faqs.map((faq, i) => (
              <div key={i} className="space-y-2 rounded-lg border border-slate-200 p-3">
                <div className="flex gap-2">
                  <input maxLength={500} className={inputClass} placeholder={`Question ${i + 1}`}
                         value={faq[lang].question} onChange={(e) => setFaq(i, 'question', e.target.value)} />
                  <Button variant="danger" aria-label={`Remove question ${i + 1}`}
                          onClick={() => update({ faqs: form.faqs.filter((_, j) => j !== i) })}>✕</Button>
                </div>
                <textarea rows={2} maxLength={10000} className={inputClass} placeholder="Answer"
                          value={faq[lang].answer} onChange={(e) => setFaq(i, 'answer', e.target.value)} />
              </div>
            ))}
            <Button variant="secondary"
                    onClick={() => update({ faqs: [...form.faqs, byLang(() => ({ question: '', answer: '' }))] })}>
              + Add question
            </Button>
          </div>
        </div>
      </Card>

      <ReviewsCard reviews={form.reviews} supported={manifest.sections.includes('reviews')} templateName={templateName}
                   onChange={(reviews) => update({ reviews })} />

      <RelatedCard productId={product?.id} relatedIds={form.relatedIds} supported={manifest.sections.includes('related')}
                   templateName={templateName} onChange={(relatedIds) => update({ relatedIds })} />

      <DesignCard manifest={manifest} templateName={templateName} theme={form.theme}
                  onChange={(theme) => update({ theme })} />

      <ErrorMessage error={formError ?? save.error} />
      {saved && <Notice>Saved.</Notice>}

      <div className="sticky bottom-0 z-10 -mx-4 flex flex-wrap gap-2 border-t border-slate-200 bg-slate-100/95 px-4 py-3 backdrop-blur">
        {product ? (
          <>
            <Button variant="secondary" disabled={save.isPending} onClick={() => submit('DRAFT')}>
              {status === 'PUBLISHED' ? 'Unpublish (save as draft)' : 'Save draft'}
            </Button>
            <Button variant="success" disabled={save.isPending || images === 0}
                    title={images === 0 ? 'Add at least one image first' : undefined}
                    onClick={() => submit('PUBLISHED')}>
              {status === 'PUBLISHED' ? 'Save (published)' : 'Save & publish'}
            </Button>
            {images === 0 && <span className="self-center text-xs text-slate-500">Publishing needs at least one image.</span>}
          </>
        ) : (
          <Button disabled={save.isPending} onClick={() => submit('DRAFT')}>
            {save.isPending ? 'Saving…' : 'Save draft & add images →'}
          </Button>
        )}
        {dirty && <span className="ms-auto self-center text-xs font-medium text-amber-700">Unsaved changes</span>}
      </div>
    </form>
  )
}

function UnsupportedNote({ templateName, what }) {
  return (
    <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
      {templateName} does not show {what}. They are kept with the product and appear again with a template that does.
    </p>
  )
}

const emptyReview = () => ({ author: '', city: '', rating: '5', body: '' })

// Customer reviews: product data (not translated, written as the customer said it).
function ReviewsCard({ reviews, supported, templateName, onChange }) {
  const set = (index, field, value) => onChange(reviews.map((r, i) => (i === index ? { ...r, [field]: value } : r)))
  return (
    <Card className="space-y-3">
      <div>
        <h2 className="font-medium text-slate-900">Customer reviews</h2>
        <p className="text-xs text-slate-500">Real feedback from your customers, shown as written. Optional.</p>
      </div>
      {!supported && reviews.length > 0 && <UnsupportedNote templateName={templateName} what="customer reviews" />}
      {reviews.map((review, i) => (
        <div key={i} className="space-y-2 rounded-lg border border-slate-200 p-3">
          <div className="grid gap-2 sm:grid-cols-[1fr_1fr_120px_auto]">
            <input maxLength={100} className={inputClass} placeholder="Customer name"
                   value={review.author} onChange={(e) => set(i, 'author', e.target.value)} />
            <input maxLength={100} className={inputClass} placeholder="City (optional)"
                   value={review.city} onChange={(e) => set(i, 'city', e.target.value)} />
            <select className={inputClass} aria-label="Rating" value={review.rating} onChange={(e) => set(i, 'rating', e.target.value)}>
              {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{'★'.repeat(n)}</option>)}
            </select>
            <Button variant="danger" aria-label={`Remove review ${i + 1}`}
                    onClick={() => onChange(reviews.filter((_, j) => j !== i))}>✕</Button>
          </div>
          <textarea rows={2} maxLength={1000} className={inputClass} placeholder="What the customer said"
                    value={review.body} onChange={(e) => set(i, 'body', e.target.value)} />
        </div>
      ))}
      <Button variant="secondary" disabled={reviews.length >= MAX_REVIEWS}
              onClick={() => onChange([...reviews, emptyReview()])}>
        + Add review
      </Button>
    </Card>
  )
}

// Related products: chosen by the admin, in order. Empty = other products of the same category.
function RelatedCard({ productId, relatedIds, supported, templateName, onChange }) {
  const all = useQuery({ queryKey: ['products'], queryFn: () => api('/admin/products') })
  const byId = Object.fromEntries((all.data ?? []).map((p) => [p.id, p]))
  const choices = (all.data ?? []).filter((p) => p.id !== productId && !relatedIds.includes(p.id))
  return (
    <Card className="space-y-3">
      <div>
        <h2 className="font-medium text-slate-900">Related products</h2>
        <p className="text-xs text-slate-500">
          Up to {MAX_RELATED}. Leave empty to show other published products of the same category. Drafts are never shown.
        </p>
      </div>
      {!supported && relatedIds.length > 0 && <UnsupportedNote templateName={templateName} what="related products" />}
      {relatedIds.length > 0 && (
        <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200">
          {relatedIds.map((id, i) => {
            const p = byId[id]
            return (
              <li key={id} className="flex items-center gap-3 p-2">
                {p?.imageUrl ? <img src={p.imageUrl} alt="" className="h-10 w-10 rounded object-cover" />
                  : <span className="h-10 w-10 rounded bg-slate-100" />}
                <span className="min-w-0 flex-1 truncate text-sm">{p ? displayName(p.names) : `#${id}`}</span>
                {p?.status === 'DRAFT' && <span className="rounded-full bg-slate-200 px-2 py-0.5 text-xs">Draft · hidden</span>}
                <Button variant="secondary" className="px-2 py-1" aria-label="Move up" disabled={i === 0}
                        onClick={() => onChange(relatedIds.map((x, j) => (j === i - 1 ? id : j === i ? relatedIds[i - 1] : x)))}>↑</Button>
                <Button variant="danger" className="px-2 py-1" aria-label="Remove"
                        onClick={() => onChange(relatedIds.filter((x) => x !== id))}>✕</Button>
              </li>
            )
          })}
        </ul>
      )}
      <select
        className={inputClass}
        value=""
        disabled={relatedIds.length >= MAX_RELATED || choices.length === 0}
        onChange={(e) => e.target.value && onChange([...relatedIds, Number(e.target.value)])}
        aria-label="Add a related product"
      >
        <option value="">{choices.length === 0 ? 'No other products' : '+ Add a related product…'}</option>
        {choices.map((p) => (
          <option key={p.id} value={p.id}>{displayName(p.names)}{p.status === 'DRAFT' ? ' (draft)' : ''}</option>
        ))}
      </select>
    </Card>
  )
}

// Template configuration: colour, visible sections and the template's own options.
function DesignCard({ manifest, templateName, theme, onChange }) {
  const custom = theme.primaryColor !== null
  const options = { ...defaultOptions(manifest), ...(theme.options?.[manifest.code] ?? {}) }
  const setOption = (key, value) =>
    onChange({ ...theme, options: { ...theme.options, [manifest.code]: { ...options, [key]: value } } })

  return (
    <Card className="space-y-5">
      <div>
        <h2 className="font-medium text-slate-900">Page design · {templateName}</h2>
        <p className="text-xs text-slate-500">These settings change how the page looks, never the product data.</p>
      </div>
      <div className="grid gap-5 sm:grid-cols-2">
        <div>
          <span className="mb-1 block text-sm font-medium text-slate-700">Main colour</span>
          <div className="flex items-center gap-3">
            <input type="color" aria-label="Main colour"
                   className="h-10 w-14 cursor-pointer rounded border border-slate-300 disabled:cursor-not-allowed disabled:opacity-50"
                   value={theme.primaryColor ?? manifest.defaultColor} disabled={!custom}
                   onChange={(e) => onChange({ ...theme, primaryColor: e.target.value })} />
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input type="checkbox" checked={custom}
                     onChange={(e) => onChange({ ...theme, primaryColor: e.target.checked ? manifest.defaultColor : null })} />
              Custom colour {!custom && <span className="text-slate-400">(template default)</span>}
            </label>
          </div>
        </div>
        <div>
          <span className="mb-1 block text-sm font-medium text-slate-700">Sections shown on the page</span>
          <div className="flex flex-wrap gap-x-4 gap-y-1">
            {SECTIONS.filter((s) => manifest.sections.includes(s.key)).map((s) => (
              <label key={s.key} className="flex items-center gap-2 text-sm text-slate-700">
                <input type="checkbox" checked={theme[s.flag] !== false}
                       onChange={(e) => onChange({ ...theme, [s.flag]: e.target.checked })} />
                {s.label}
              </label>
            ))}
          </div>
        </div>
        {manifest.options.map((option) => (
          <div key={option.key}>
            <span className="mb-1 block text-sm font-medium text-slate-700">{option.label}</span>
            <div className="flex flex-wrap gap-1 rounded-lg bg-slate-100 p-1" role="radiogroup" aria-label={option.label}>
              {option.choices.map((choice) => (
                <button key={choice.value} type="button" role="radio" aria-checked={options[option.key] === choice.value}
                        onClick={() => setOption(option.key, choice.value)}
                        className={`flex-1 rounded-md px-3 py-1.5 text-sm font-medium ${
                          options[option.key] === choice.value ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600 hover:text-slate-900'
                        }`}>
                  {choice.label}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    </Card>
  )
}
