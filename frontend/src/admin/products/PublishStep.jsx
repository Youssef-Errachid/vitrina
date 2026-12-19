import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router'
import { api } from '../../lib/api'
import { LANGS } from '../../lib/langs'
import { Button, Card, ErrorMessage } from '../ui'
import { DevicePreview } from './DevicePreview'
import { imageCount, requestFromProduct } from './productForm'

// Step 4 — the saved product (draft or published) rendered with its real template, then publish.
export default function PublishStep({ product, templateName, dirty, onGoTo, reloadKey }) {
  const queryClient = useQueryClient()
  const images = imageCount(product)
  const missingNames = LANGS.filter((l) => !product.translations[l.code]?.name)
  const checks = [
    { ok: true, label: `Template: ${templateName}`, step: 'template' },
    { ok: missingNames.length === 0, label: missingNames.length ? `Name missing in ${missingNames.map((l) => l.label).join(', ')}` : 'Name in Arabic, French and English', step: 'info' },
    { ok: images > 0, label: images > 0 ? `${images} image${images > 1 ? 's' : ''}` : 'At least one image is required', step: 'images' },
  ]
  const ready = checks.every((c) => c.ok) && !dirty
  const published = product.status === 'PUBLISHED'

  const save = useMutation({
    mutationFn: (status) => api(`/admin/products/${product.id}`, { method: 'PUT', body: requestFromProduct(product, status) }),
    onSuccess: (data) => {
      queryClient.setQueryData(['product', String(data.id)], data)
      queryClient.invalidateQueries({ queryKey: ['products'] })
    },
  })

  return (
    <div className="grid items-start gap-6 lg:grid-cols-[1fr_300px]">
      <Card>
        <DevicePreview
          path={`/admin/products/${product.id}/preview`}
          title="Product preview"
          reloadKey={reloadKey}
          toolbarExtra={
            <Link to={`/admin/products/${product.id}/preview`} target="_blank" className="ms-auto text-sm text-slate-600 underline hover:text-slate-900">
              Open in a new tab
            </Link>
          }
        />
      </Card>

      <div className="space-y-4 lg:sticky lg:top-20">
        <Card className="space-y-3">
          <h2 className="font-medium text-slate-900">Before publishing</h2>
          <ul className="space-y-2 text-sm">
            {checks.map((c) => (
              <li key={c.label} className="flex items-start gap-2">
                <span aria-hidden="true" className={c.ok ? 'text-green-600' : 'text-amber-600'}>{c.ok ? '✓' : '!'}</span>
                <span className="flex-1">{c.label}</span>
                {!c.ok && <button type="button" className="text-xs underline" onClick={() => onGoTo(c.step)}>Fix</button>}
              </li>
            ))}
          </ul>
          {dirty && (
            <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
              The information step has unsaved changes. Save them first; the preview shows the saved version.{' '}
              <button type="button" className="underline" onClick={() => onGoTo('info')}>Go to information</button>
            </p>
          )}
        </Card>

        <Card className="space-y-3">
          <p className="text-sm">
            Status:{' '}
            <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${published ? 'bg-green-100 text-green-800' : 'bg-slate-200 text-slate-700'}`}>
              {published ? 'Published' : 'Draft'}
            </span>
          </p>
          <ErrorMessage error={save.error} />
          {published ? (
            <>
              <a href={`/p/${product.slug}`} target="_blank" rel="noreferrer"
                 className="block rounded-lg bg-slate-900 px-4 py-2 text-center text-sm font-medium text-white hover:bg-slate-700">
                View live page /p/{product.slug}
              </a>
              <Button variant="secondary" className="w-full" disabled={save.isPending || dirty} onClick={() => save.mutate('DRAFT')}>
                Unpublish (back to draft)
              </Button>
            </>
          ) : (
            <>
              <Button variant="success" className="w-full" disabled={!ready || save.isPending} onClick={() => save.mutate('PUBLISHED')}>
                {save.isPending ? 'Publishing…' : 'Publish'}
              </Button>
              <p className="text-xs text-slate-500">The product stays a draft until you publish. Drafts are only visible here.</p>
            </>
          )}
        </Card>
      </div>
    </div>
  )
}
