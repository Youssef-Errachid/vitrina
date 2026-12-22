import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router'
import { api } from '../../lib/api'
import { LANGS } from '../../lib/langs'
import { ErrorMessage } from '../ui'
import { DevicePreview } from './DevicePreview'
import { imageCount, requestFromProduct } from './productForm'
import {
  CARD_CLASS,
  ERROR_CLASS,
  PRIMARY_PILL_CLASS,
  StatusBadge,
  WizardButton,
} from './wizardUi'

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
    <div className="grid items-start gap-login-gutter-lg lg:grid-cols-[minmax(0,1fr)_320px]">
      <section className={CARD_CLASS}>
        <DevicePreview
          path={`/admin/products/${product.id}/preview`}
          title="Product preview"
          reloadKey={reloadKey}
          toolbarExtra={
            <Link
              to={`/admin/products/${product.id}/preview`}
              target="_blank"
              className="ms-auto inline-flex items-center gap-login-gutter-xs rounded-login-sm font-login-label text-login-label-lg text-login-on-surface-variant underline underline-offset-4 decoration-login-accent transition-colors duration-login-state-change ease-login-state-change hover:text-login-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-login-accent"
            >
              <span className="material-symbols-outlined text-login-body-lg" aria-hidden="true">
                open_in_new
              </span>
              <span>Open in a new tab</span>
            </Link>
          }
        />
      </section>

      <div className="flex flex-col gap-login-gutter-md lg:sticky lg:top-20">
        <section className={`${CARD_CLASS} flex flex-col gap-login-gutter-md`}>
          <h2 className="font-login-headline text-login-headline-md text-login-on-surface">Before publishing</h2>
          <ul className="flex flex-col gap-login-gutter-sm">
            {checks.map((c) => (
              <li key={c.label} className="flex items-start gap-login-gutter-sm">
                <span
                  aria-hidden="true"
                  className={`mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-login-full ${
                    c.ok ? 'bg-login-espresso text-login-ivory-cream' : 'bg-login-accent text-login-ivory-cream'
                  }`}
                >
                  {c.ok ? (
                    <span className="material-symbols-outlined text-login-label-sm" aria-hidden="true">
                      check
                    </span>
                  ) : (
                    <span className="font-login-label text-login-label-sm" aria-hidden="true">!</span>
                  )}
                </span>
                <span className="flex-1 font-login-body text-login-body-md text-login-on-surface">{c.label}</span>
                {!c.ok && (
                  <button
                    type="button"
                    className="shrink-0 rounded-login-sm font-login-label text-login-label-sm text-login-roasted-umber underline underline-offset-4 decoration-login-accent hover:text-login-espresso focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-login-accent"
                    onClick={() => onGoTo(c.step)}
                  >
                    Fix
                  </button>
                )}
              </li>
            ))}
          </ul>
          {dirty && (
            <p className="rounded-login-md border-l-4 border-login-accent bg-login-warm-sand px-login-gutter-md py-login-gutter-sm font-login-body text-login-body-md text-login-espresso">
              The information step has unsaved changes. Save them first; the preview shows the saved version.{' '}
              <button
                type="button"
                className="rounded-login-sm font-semibold underline underline-offset-4 decoration-login-accent hover:text-login-roasted-umber focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-login-accent"
                onClick={() => onGoTo('info')}
              >
                Go to information
              </button>
            </p>
          )}
        </section>

        <section className={`${CARD_CLASS} flex flex-col gap-login-gutter-md`}>
          <div className="flex flex-wrap items-center justify-between gap-login-gutter-sm">
            <h2 className="font-login-headline text-login-headline-md text-login-on-surface">Publishing</h2>
            <StatusBadge status={product.status} />
          </div>
          <ErrorMessage error={save.error} className={ERROR_CLASS} />
          {published ? (
            <>
              <a
                href={`/p/${product.slug}`}
                target="_blank"
                rel="noreferrer"
                className={`${PRIMARY_PILL_CLASS} w-full`}
              >
                <span className="material-symbols-outlined text-login-body-lg" aria-hidden="true">
                  open_in_new
                </span>
                <span>View live page /p/{product.slug}</span>
              </a>
              <WizardButton
                variant="outlined"
                className="w-full"
                disabled={save.isPending || dirty}
                onClick={() => save.mutate('DRAFT')}
              >
                Unpublish (back to draft)
              </WizardButton>
            </>
          ) : (
            <>
              <WizardButton
                variant="primary"
                className="w-full"
                disabled={!ready || save.isPending}
                onClick={() => save.mutate('PUBLISHED')}
              >
                {save.isPending ? (
                  'Publishing…'
                ) : (
                  <>
                    <span>Publish</span>
                    <span className="material-symbols-outlined text-login-body-lg" aria-hidden="true">
                      arrow_forward
                    </span>
                  </>
                )}
              </WizardButton>
              <p className="font-login-body text-login-body-md text-login-warm-chestnut">
                The product stays a draft until you publish. Drafts are only visible here.
              </p>
            </>
          )}
        </section>
      </div>
    </div>
  )
}
