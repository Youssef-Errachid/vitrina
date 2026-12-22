import { useCallback, useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router'
import { api } from '../../lib/api'
import { hasTemplate } from '../../store/templates/registry'
import { ErrorMessage } from '../ui'
import MediaManager from './MediaManager'
import ProductEditor from './ProductEditor'
import PublishStep from './PublishStep'
import TemplateGallery from './TemplateGallery'

const STEPS = [
  { key: 'template', label: 'Template', sub: 'CHOOSE LAYOUT' },
  { key: 'info', label: 'Information', sub: 'COPY & PRICING' },
  { key: 'images', label: 'Images', sub: 'STUDIO MEDIA' },
  { key: 'preview', label: 'Preview & publish', sub: 'GO LIVE' },
]

const ERROR_CLASS =
  'rounded-login-md border border-login-error/30 bg-login-error/10 px-login-gutter-md py-login-gutter-sm font-login-body text-login-body-md text-login-error'

const OUTLINED_PILL_CLASS =
  'inline-flex items-center justify-center gap-login-gutter-xs rounded-login-full border border-login-muted-taupe px-login-gutter-md py-login-gutter-sm font-login-label text-login-label-lg text-login-on-surface transition-colors duration-login-state-change ease-login-state-change hover:bg-login-surface-container-high focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-login-accent focus-visible:ring-offset-2 focus-visible:ring-offset-login-surface-container'

const DANGER_PILL_CLASS =
  'inline-flex items-center justify-center gap-login-gutter-xs rounded-login-full border border-login-error/40 bg-login-surface px-login-gutter-md py-login-gutter-sm font-login-label text-login-label-lg text-login-error transition-colors duration-login-state-change ease-login-state-change hover:bg-login-error/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-login-accent focus-visible:ring-offset-2 focus-visible:ring-offset-login-surface-container disabled:cursor-not-allowed disabled:opacity-50'

// New product:  template -> information (saved as a draft) -> images -> preview & publish.
// Existing product: any step, any time; the template can be switched without touching product data.
// The current step is in ?step= (and the chosen template of a new product in ?template=), so reloads keep it.
export default function ProductFormPage() {
  const { id } = useParams()
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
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

  const remove = useMutation({
    mutationFn: () => api(`/admin/products/${id}`, { method: 'DELETE' }),
    onSuccess: () => {
      queryClient.removeQueries({ queryKey: ['product', id] })
      queryClient.invalidateQueries({ queryKey: ['products'] })
      navigate('/admin/products', { replace: true })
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

  function deleteProduct() {
    const name =
      product.data?.translations?.en?.name ||
      product.data?.translations?.fr?.name ||
      product.data?.translations?.ar?.name ||
      product.data?.slug
    if (!confirm(`Delete the product "${name}"? This cannot be undone.`)) return
    remove.mutate()
  }

  return (
    <div className="flex flex-col gap-login-gutter-lg">
      <section className="flex flex-col justify-between gap-login-gutter-md border-b border-login-outline-variant pb-login-gutter-md sm:flex-row sm:items-end">
        <div className="flex flex-col gap-login-gutter-xs">
          <h1 className="font-login-headline text-login-headline-lg text-login-on-surface">
            {id ? 'Edit product' : 'New product'}
          </h1>
          <p className="font-login-body text-login-body-md text-login-on-surface-variant">
            {id
              ? 'Update your product listing; switching template keeps all product data.'
              : 'Select a storefront layout and configure your product listing step by step.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-login-gutter-md">
          <Link
            to="/admin/products"
            className={OUTLINED_PILL_CLASS}
            onClick={(e) => dirty && !confirm('Leave without saving your changes?') && e.preventDefault()}
          >
            <span className="material-symbols-outlined text-login-title-lg" aria-hidden="true">
              arrow_back
            </span>
            <span>All products</span>
          </Link>
          {id && product.data && (
            <button
              type="button"
              onClick={deleteProduct}
              disabled={remove.isPending || switchTemplate.isPending}
              className={DANGER_PILL_CLASS}
            >
              <span className="material-symbols-outlined text-login-title-lg" aria-hidden="true">
                delete
              </span>
              <span>{remove.isPending ? 'Deleting…' : 'Delete product'}</span>
            </button>
          )}
        </div>
      </section>

      <ErrorMessage error={error} className={ERROR_CLASS} />
      <ErrorMessage error={remove.error} className={ERROR_CLASS} />
      {!error && loading && (
        <p role="status" className="py-login-section text-center font-login-body text-login-body-md text-login-warm-chestnut">
          Loading…
        </p>
      )}
      {!error && !loading && categories.data.length === 0 && (
        <p className="font-login-body text-login-body-md text-login-on-surface-variant">
          Create a category first:{' '}
          <Link
            className="rounded-login-sm font-semibold text-login-roasted-umber underline underline-offset-4 decoration-login-accent hover:text-login-espresso focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-login-accent"
            to="/admin/categories"
          >
            Categories
          </Link>
          .
        </p>
      )}
      {!error && !loading && categories.data.length > 0 && (
        <div className="flex flex-col gap-login-gutter-lg">
          <Stepper current={step} reachable={reachable} onSelect={goTo} />

          {step === 'template' && (
            <section className="flex flex-col gap-login-gutter-lg">
              <div className="flex flex-col justify-between gap-login-gutter-md sm:flex-row sm:items-end">
                <div className="flex flex-col gap-login-gutter-xs">
                  <h2 className="font-login-headline text-login-headline-md text-login-on-surface">
                    {id ? 'Change template' : 'Choose a template'}
                  </h2>
                  <p className="font-login-body text-login-body-md text-login-on-surface-variant">
                    Each template is a complete page design. {id
                      ? 'Switching keeps all product data: texts, translations, prices, images, features, FAQ and reviews.'
                      : 'You can change it at any time, even after publishing.'}
                  </p>
                </div>
                <span className="inline-flex shrink-0 items-center gap-login-gutter-xs self-start rounded-login-full border border-login-outline-variant bg-login-surface px-login-gutter-md py-login-gutter-xs font-login-mono text-login-mono-sm text-login-warm-chestnut tabular-nums sm:self-auto">
                  <span className="h-1.5 w-1.5 rounded-login-full bg-login-accent" aria-hidden="true"></span>
                  {available.length} {available.length === 1 ? 'template' : 'templates'} available
                </span>
              </div>
              <ErrorMessage error={switchTemplate.error} className={ERROR_CLASS} />
              {switched && (
                <div
                  role="status"
                  className="rounded-login-md border-l-4 border-login-accent bg-login-warm-sand px-login-gutter-md py-login-gutter-sm font-login-body text-login-body-md text-login-espresso"
                >
                  Template changed to {switched}. All product data was kept.{' '}
                  <button
                    type="button"
                    className="rounded-login-sm font-semibold underline underline-offset-4 decoration-login-accent hover:text-login-roasted-umber focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-login-accent"
                    onClick={() => goTo('preview')}
                  >
                    See the preview
                  </button>
                </div>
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
                        className="rounded-lg bg-login-primary px-login-gutter-md py-login-gutter-sm font-login-label text-login-label-lg text-login-on-primary transition-colors duration-login-state-change ease-login-state-change hover:bg-login-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-login-accent">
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
    </div>
  )
}

function Stepper({ current, reachable, onSelect }) {
  const index = STEPS.findIndex((s) => s.key === current)
  return (
    <ol className="grid grid-cols-2 gap-login-gutter-md rounded-login-lg border border-login-outline-variant bg-login-surface px-login-gutter-lg py-5 shadow-sm md:grid-cols-4">
      {STEPS.map((s, i) => {
        const active = s.key === current
        const enabled = reachable(s.key)
        const done = i < index
        return (
          <li key={s.key} className="min-w-0">
            <button
              type="button"
              disabled={!enabled}
              aria-current={active ? 'step' : undefined}
              onClick={() => onSelect(s.key)}
              className={`flex w-full items-center gap-login-gutter-sm rounded-login-md px-login-gutter-sm py-login-gutter-xs text-start transition-colors duration-login-state-change ease-login-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-login-accent focus-visible:ring-offset-2 focus-visible:ring-offset-login-surface ${
                enabled ? 'cursor-pointer hover:bg-login-surface-container' : 'cursor-not-allowed opacity-50'
              }`}
            >
              <span
                className={`grid h-7 w-7 shrink-0 place-items-center rounded-login-full ${
                  active
                    ? 'bg-login-espresso text-login-ivory-cream'
                    : done
                      ? 'bg-login-warm-sand text-login-espresso'
                      : 'border border-login-muted-taupe bg-login-surface-container-high text-login-warm-chestnut'
                }`}
              >
                {done ? (
                  <span className="material-symbols-outlined text-login-body-lg" aria-hidden="true">
                    check
                  </span>
                ) : (
                  <span className="font-login-label text-login-label-sm tabular-nums">{i + 1}</span>
                )}
              </span>
              <span className="flex min-w-0 flex-col">
                <span className="font-login-label text-login-label-lg text-login-on-surface">{s.label}</span>
                <span className="font-login-mono text-login-mono-sm uppercase tracking-[0.08em] text-login-warm-chestnut">
                  {active ? 'ACTIVE STEP' : s.sub}
                </span>
              </span>
            </button>
          </li>
        )
      })}
    </ol>
  )
}
