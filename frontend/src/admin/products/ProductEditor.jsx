import { useRef, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Link, useLocation, useNavigate } from 'react-router'
import { api } from '../../lib/api'
import { slugify } from '../../lib/format'
import { byLang, displayName, LANGS } from '../../lib/langs'
import { DEFAULT_THEME, TEMPLATE_COLORS } from '../../store/templates/themes'
import { Button, Card, ErrorMessage, Field, inputClass, LangTabs, Notice } from '../ui'

function toForm(product, categories, templates) {
  if (!product) {
    return {
      categoryId: String(categories[0]?.id ?? ''),
      templateId: String(templates[0]?.id ?? ''),
      slug: '',
      price: '',
      oldPrice: '',
      status: 'DRAFT',
      translations: byLang(() => ({ name: '', description: '' })),
      features: [],
      faqs: [],
      theme: DEFAULT_THEME,
    }
  }
  return {
    categoryId: String(product.categoryId),
    templateId: String(product.templateId),
    slug: product.slug,
    price: String(product.price),
    oldPrice: product.oldPrice == null ? '' : String(product.oldPrice),
    status: product.status,
    translations: byLang((l) => ({
      name: product.translations[l]?.name ?? '',
      description: product.translations[l]?.description ?? '',
    })),
    features: product.features.map((f) => byLang((l) => f.texts[l] ?? '')),
    faqs: product.faqs.map((f) =>
      byLang((l) => ({ question: f.texts[l]?.question ?? '', answer: f.texts[l]?.answer ?? '' })),
    ),
    theme: { ...DEFAULT_THEME, ...product.theme },
  }
}

function toRequest(form, status) {
  return {
    categoryId: Number(form.categoryId),
    templateId: Number(form.templateId),
    slug: form.slug,
    price: Number(form.price),
    oldPrice: form.oldPrice === '' ? null : Number(form.oldPrice),
    status,
    translations: byLang((l) => ({
      name: form.translations[l].name.trim(),
      description: form.translations[l].description.trim() || null,
    })),
    features: form.features,
    faqs: form.faqs,
    theme: form.theme,
  }
}

// Every text must exist in all three languages (the backend rejects the product otherwise).
function findMissing(form) {
  for (const lang of LANGS) {
    const l = lang.code
    if (!form.translations[l].name.trim()) return { lang: l, message: `The name is missing in ${lang.label}.` }
    const f = form.features.findIndex((feature) => !feature[l].trim())
    if (f >= 0) return { lang: l, message: `Feature ${f + 1} is missing in ${lang.label}.` }
    const q = form.faqs.findIndex((faq) => !faq[l].question.trim() || !faq[l].answer.trim())
    if (q >= 0) return { lang: l, message: `FAQ ${q + 1} is incomplete in ${lang.label}.` }
  }
  return null
}

export default function ProductEditor({ product, categories, templates }) {
  const navigate = useNavigate()
  const location = useLocation()
  const queryClient = useQueryClient()
  const formRef = useRef(null)
  const [form, setForm] = useState(() => toForm(product, categories, templates))
  const [lang, setLang] = useState('ar')
  const [slugTouched, setSlugTouched] = useState(Boolean(product))
  const [formError, setFormError] = useState(null)
  const [saved, setSaved] = useState(Boolean(location.state?.created))
  const dir = LANGS.find((l) => l.code === lang).dir
  const templateCode = templates.find((t) => String(t.id) === form.templateId)?.code

  const save = useMutation({
    mutationFn: (body) =>
      product
        ? api(`/admin/products/${product.id}`, { method: 'PUT', body })
        : api('/admin/products', { method: 'POST', body }),
    onSuccess: (data) => {
      queryClient.setQueryData(['product', String(data.id)], data)
      queryClient.invalidateQueries({ queryKey: ['products'] })
      setForm((f) => ({ ...f, status: data.status }))
      if (product) {
        setSaved(true)
      } else {
        navigate(`/admin/products/${data.id}`, { replace: true, state: { created: true } })
      }
    },
  })

  const remove = useMutation({
    mutationFn: () => api(`/admin/products/${product.id}`, { method: 'DELETE' }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['products'] })
      navigate('/admin/products', { replace: true })
    },
  })

  const removeError =
    remove.error?.status === 409
      ? new Error('This product has orders, so it cannot be deleted. Save it as a draft to hide it instead.')
      : remove.error

  function update(changes) {
    setSaved(false)
    setForm((f) => ({ ...f, ...changes }))
  }

  function setText(field, value) {
    setSaved(false)
    setForm((f) => {
      const translations = { ...f.translations, [lang]: { ...f.translations[lang], [field]: value } }
      const slug = !slugTouched && field === 'name' && lang === 'en' ? slugify(value) : f.slug
      return { ...f, translations, slug }
    })
  }

  function setTheme(changes) {
    update({ theme: { ...form.theme, ...changes } })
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
      setLang(missing.lang)
      setFormError(new Error(missing.message))
      return
    }
    setFormError(null)
    save.mutate(toRequest(form, status))
  }

  return (
    <form
      ref={formRef}
      className="space-y-6"
      onSubmit={(e) => {
        e.preventDefault()
        submit(form.status)
      }}
    >
      <Card className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="font-medium text-slate-900">Details</h2>
          <span
            className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
              form.status === 'PUBLISHED' ? 'bg-green-100 text-green-800' : 'bg-slate-200 text-slate-700'
            }`}
          >
            {form.status === 'PUBLISHED' ? 'Published' : 'Draft'}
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
            <input
              required
              maxLength={150}
              pattern="[a-z0-9]+(-[a-z0-9]+)*"
              className={inputClass}
              value={form.slug}
              onChange={(e) => {
                setSlugTouched(true)
                update({ slug: e.target.value })
              }}
            />
          </Field>
          <Field label="Price (MAD)">
            <input required type="number" min="0.01" step="0.01" className={inputClass}
                   value={form.price} onChange={(e) => update({ price: e.target.value })} />
          </Field>
          <Field label="Old price (MAD)" hint="Optional, shown crossed out.">
            <input type="number" min="0.01" step="0.01" className={inputClass}
                   value={form.oldPrice} onChange={(e) => update({ oldPrice: e.target.value })} />
          </Field>
          <Field label="Template">
            <select className={inputClass} value={form.templateId} onChange={(e) => update({ templateId: e.target.value })}>
              {templates.map((t) => (
                <option key={t.id} value={t.id}>{t.name}</option>
              ))}
            </select>
          </Field>
        </div>
        <ThemeControls theme={form.theme} templateCode={templateCode} onChange={setTheme} />
      </Card>

      <Card className="space-y-4">
        <h2 className="font-medium text-slate-900">Content</h2>
        <LangTabs langs={LANGS} active={lang} onChange={setLang} />

        <div className="space-y-4" dir={dir}>
          <Field label="Name">
            <input maxLength={200} className={inputClass} value={form.translations[lang].name}
                   onChange={(e) => setText('name', e.target.value)} />
          </Field>
          <Field label="Description">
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
                        onClick={() => update({ features: form.features.filter((_, j) => j !== i) })}>
                  ✕
                </Button>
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
                          onClick={() => update({ faqs: form.faqs.filter((_, j) => j !== i) })}>
                    ✕
                  </Button>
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

      <ErrorMessage error={formError ?? save.error ?? removeError} />
      {saved && <Notice>Saved.{product?.media?.length === 0 ? ' Now add photos and videos below.' : ''}</Notice>}

      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" disabled={save.isPending} onClick={() => submit('DRAFT')}>
          Save as draft
        </Button>
        <Button variant="success" disabled={save.isPending} onClick={() => submit('PUBLISHED')}>
          {form.status === 'PUBLISHED' ? 'Save (published)' : 'Save & publish'}
        </Button>
        {product && (
          <Link
            to={`/admin/products/${product.id}/preview`}
            target="_blank"
            className="inline-flex items-center rounded-lg bg-white px-4 py-2 text-sm font-medium text-slate-900 ring-1 ring-slate-300 hover:bg-slate-50"
          >
            Preview
          </Link>
        )}
        {product && (
          <Button
            variant="danger"
            className="ml-auto"
            disabled={remove.isPending}
            onClick={() => {
              if (confirm('Delete this product and all its photos? This cannot be undone.')) remove.mutate()
            }}
          >
            Delete product
          </Button>
        )}
      </div>
    </form>
  )
}

// Template colour and visible sections (stored in theme_config).
function ThemeControls({ theme, templateCode, onChange }) {
  const templateColor = TEMPLATE_COLORS[templateCode] ?? TEMPLATE_COLORS.classic
  const custom = theme.primaryColor !== null
  const toggles = [
    ['showDescription', 'Description'],
    ['showFeatures', 'Features'],
    ['showFaq', 'FAQ'],
  ]
  return (
    <div className="grid gap-4 border-t border-slate-200 pt-4 sm:grid-cols-2">
      <div>
        <span className="mb-1 block text-sm font-medium text-slate-700">Main colour</span>
        <div className="flex items-center gap-3">
          <input
            type="color"
            aria-label="Main colour"
            className="h-10 w-14 cursor-pointer rounded border border-slate-300 disabled:cursor-not-allowed disabled:opacity-50"
            value={theme.primaryColor ?? templateColor}
            disabled={!custom}
            onChange={(e) => onChange({ primaryColor: e.target.value })}
          />
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input
              type="checkbox"
              checked={custom}
              onChange={(e) => onChange({ primaryColor: e.target.checked ? templateColor : null })}
            />
            Custom colour {!custom && <span className="text-slate-400">(template default)</span>}
          </label>
        </div>
      </div>
      <div>
        <span className="mb-1 block text-sm font-medium text-slate-700">Sections shown on the page</span>
        <div className="flex flex-wrap gap-x-4 gap-y-1">
          {toggles.map(([key, label]) => (
            <label key={key} className="flex items-center gap-2 text-sm text-slate-700">
              <input type="checkbox" checked={theme[key]} onChange={(e) => onChange({ [key]: e.target.checked })} />
              {label}
            </label>
          ))}
        </div>
      </div>
    </div>
  )
}
