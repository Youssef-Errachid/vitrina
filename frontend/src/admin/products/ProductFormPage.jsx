import { useCallback, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useParams, useSearchParams } from 'react-router'
import { api } from '../../lib/api'
import { hasTemplate } from '../../store/templates/registry'
import { ErrorMessage, Loading, Notice, PageHeader } from '../ui'
import MediaManager from './MediaManager'
import ProductEditor from './ProductEditor'
import PublishStep from './PublishStep'
import TemplateGallery from './TemplateGallery'

const STEPS = [
  { key: 'template', label: 'Template' },
  { key: 'info', label: 'Information' },
  { key: 'images', label: 'Images' },
  { key: 'preview', label: 'Preview & publish' },
]

// New product:  template -> information (saved as a draft) -> images -> preview & publish.
// Existing product: any step, any time; the template can be switched without touching product data.
// The current step is in ?step= (and the chosen template of a new product in ?template=), so reloads keep it.
export default function ProductFormPage() {
  const { id } = useParams()
  const [params, setParams] = useSearchParams()
  const queryClient = useQueryClient()
  const [dirty, setDirty] = useState(false)
  const [switched, setSwitched] = useState(null)

  const categories = useQuery({ queryKey: ['categories'], queryFn: () => api('/public/categories') })
  const templates = useQuery({ queryKey: ['templates'], queryFn: () => api('/admin/templates') })
  const product = useQuery({
    queryKey: ['product', id],
    queryFn: () => api(`/admin/products/${id}`),
    enabled: Boolean(id),
  })

  const switchTemplate = useMutation({
    mutationFn: (template) => api(`/admin/products/${id}/template`, { method: 'PUT', body: { templateId: template.id } }),
    onSuccess: (data, template) => {
      queryClient.setQueryData(['product', id], data)
      queryClient.invalidateQueries({ queryKey: ['products'] })
      setSwitched(template.name)
    },
  })

  const onDirtyChange = useCallback((value) => setDirty(value), [])

  const error = categories.error ?? templates.error ?? product.error
  const loading = categories.isPending || templates.isPending || (id && product.isPending)

  const available = templates.data?.filter((t) => hasTemplate(t.code)) ?? []
  const templateCode = id ? product.data?.templateCode : params.get('template')
  const template = templates.data?.find((t) => t.code === templateCode)
  const reachable = (key) => key === 'template' || (key === 'info' ? Boolean(template) : Boolean(id))
  const requested = params.get('step')
  const step = requested && STEPS.some((s) => s.key === requested) && reachable(requested)
    ? requested
    : template ? 'info' : 'template'

  function goTo(key) {
    if (!reachable(key)) return
    setSwitched(null)
    setParams((p) => {
      const next = new URLSearchParams(p)
      next.set('step', key)
      return next
    }, { replace: false })
    window.scrollTo({ top: 0 })
  }

  function selectTemplate(next) {
    if (!id) {
      setParams({ template: next.code, step: 'info' })
      return
    }
    const live = product.data.status === 'PUBLISHED'
    if (live && !confirm(`This product is published. Switch the live page to "${next.name}" now? All product data is kept.`)) return
    switchTemplate.mutate(next)
  }

  return (
    <>
      <PageHeader title={id ? (product.data ? 'Edit product' : 'Product') : 'New product'}>
        <Link to="/admin/products" className="text-sm text-slate-600 hover:text-slate-900"
              onClick={(e) => dirty && !confirm('Leave without saving your changes?') && e.preventDefault()}>
          ← All products
        </Link>
      </PageHeader>
      <ErrorMessage error={error} />
      {!error && loading && <Loading />}
      {!error && !loading && categories.data.length === 0 && (
        <p className="text-sm text-slate-600">
          Create a category first: <Link className="underline" to="/admin/categories">Categories</Link>.
        </p>
      )}
      {!error && !loading && categories.data.length > 0 && (
        <div className="space-y-6">
          <Stepper current={step} reachable={reachable} onSelect={goTo} />

          {step === 'template' && (
            <section className="space-y-4">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">{id ? 'Change template' : 'Choose a template'}</h2>
                <p className="text-sm text-slate-600">
                  Each template is a complete page design. {id
                    ? 'Switching keeps all product data: texts, translations, prices, images, features, FAQ and reviews.'
                    : 'You can change it at any time, even after publishing.'}
                </p>
              </div>
              <ErrorMessage error={switchTemplate.error} />
              {switched && (
                <Notice>
                  Template changed to {switched}. All product data was kept.{' '}
                  <button type="button" className="underline" onClick={() => goTo('preview')}>See the preview</button>
                </Notice>
              )}
              <TemplateGallery
                templates={available}
                selectedCode={templateCode}
                busy={switchTemplate.isPending}
                selectLabel={id ? 'Switch to this template' : 'Use this template'}
                onSelect={selectTemplate}
              />
            </section>
          )}

          {/* Kept mounted (hidden) on the other steps so unsaved edits survive moving between steps. */}
          {template && (
            <div hidden={step !== 'info'}>
              <ProductEditor
                key={id ?? 'new'}
                product={product.data}
                categories={categories.data}
                templateId={template.id}
                templateCode={template.code}
                templateName={template.name}
                onChangeTemplate={() => goTo('template')}
                onDirtyChange={onDirtyChange}
              />
            </div>
          )}

          {step === 'images' && id && (
            <>
              <MediaManager productId={id} media={product.data.media} />
              <div className="flex justify-end">
                <button type="button" onClick={() => goTo('preview')}
                        className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700">
                  Continue to preview →
                </button>
              </div>
            </>
          )}

          {step === 'preview' && id && (
            <PublishStep product={product.data} templateName={template?.name ?? product.data.templateCode}
                         dirty={dirty} onGoTo={goTo} reloadKey={product.dataUpdatedAt} />
          )}
        </div>
      )}
    </>
  )
}

function Stepper({ current, reachable, onSelect }) {
  const index = STEPS.findIndex((s) => s.key === current)
  return (
    <ol className="grid grid-cols-2 gap-2 sm:grid-cols-4">
      {STEPS.map((s, i) => {
        const active = s.key === current
        const enabled = reachable(s.key)
        return (
          <li key={s.key}>
            <button
              type="button"
              disabled={!enabled}
              aria-current={active ? 'step' : undefined}
              onClick={() => onSelect(s.key)}
              className={`flex w-full items-center gap-2 rounded-xl px-3 py-2.5 text-start text-sm font-medium ring-1 transition ${
                active
                  ? 'bg-slate-900 text-white ring-slate-900'
                  : enabled
                    ? 'bg-white text-slate-700 ring-slate-200 hover:ring-slate-400'
                    : 'cursor-not-allowed bg-slate-50 text-slate-400 ring-slate-200'
              }`}
            >
              <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs ${
                active ? 'bg-white text-slate-900' : i < index ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-100'
              }`}>
                {i + 1}
              </span>
              {s.label}
            </button>
          </li>
        )
      })}
    </ol>
  )
}
