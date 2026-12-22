import { useEffect, useRef, useState } from 'react'
import { getTemplate, hasTemplate } from '../../store/templates/registry'
import { SECTIONS } from '../../store/templates/themes'
import { DevicePreview, ScaledFrame } from './DevicePreview'

const OUTLINED_PILL_CLASS =
  'inline-flex items-center justify-center gap-login-gutter-xs rounded-login-full border border-login-muted-taupe px-login-gutter-md py-login-gutter-sm font-login-label text-login-label-lg text-login-on-surface transition-colors duration-login-state-change ease-login-state-change hover:bg-login-surface-container-high focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-login-accent focus-visible:ring-offset-2 focus-visible:ring-offset-login-surface disabled:cursor-not-allowed disabled:opacity-50'

const PRIMARY_PILL_CLASS =
  'inline-flex items-center justify-center gap-login-gutter-xs rounded-login-full px-login-gutter-md py-login-gutter-sm font-login-label text-login-label-lg transition-colors duration-login-state-change ease-login-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-login-accent focus-visible:ring-offset-2 focus-visible:ring-offset-login-surface'

// Template library: every template from the API (template table) that has a React component.
// selectedCode: the product's current/selected template. onSelect(template) picks one.
export default function TemplateGallery({ templates, selectedCode, onSelect, busy = false, selectLabel = 'Use this template' }) {
  const [previewing, setPreviewing] = useState(null)

  return (
    <>
      <ul className="grid grid-cols-1 gap-login-gutter-lg md:grid-cols-2">
        {templates.map((template) => {
          const available = hasTemplate(template.code)
          const manifest = available ? getTemplate(template.code).manifest : null
          const selected = template.code === selectedCode
          const isDarkFrame = manifest?.frame === 'dark'
          const frameOuterClass = isDarkFrame
            ? 'border-login-espresso bg-login-espresso'
            : 'border-login-outline-variant bg-login-surface-container'
          const frameInnerClass = isDarkFrame
            ? 'border-login-roasted-umber'
            : 'border-login-outline-variant'
          const supportedSections = manifest
            ? SECTIONS.filter((s) => manifest.sections.includes(s.key))
            : []
          return (
            <li
              key={template.id}
              className={`flex flex-col rounded-login-xl border bg-login-surface p-5 shadow-sm transition-colors duration-login-state-change ease-login-state-change ${
                selected
                  ? 'border-2 border-login-espresso'
                  : 'border-login-outline-variant hover:border-login-accent'
              }`}
            >
              <div className="relative">
                <div className={`rounded-login-lg border p-3.5 ${frameOuterClass}`}>
                  {template.previewUrl ? (
                    <img
                      src={template.previewUrl}
                      alt=""
                      className={`aspect-[16/10] w-full rounded-login-md border object-cover object-top ${frameInnerClass}`}
                    />
                  ) : available ? (
                    <ScaledFrame
                      src={`/admin/templates/${template.code}/demo?lang=en`}
                      width={1280}
                      height={800}
                      title={`${template.name} thumbnail`}
                      interactive={false}
                      className="aspect-[16/10] overflow-hidden"
                      frameClassName={`rounded-login-md border ${frameInnerClass}`}
                    />
                  ) : (
                    <div
                      className={`grid aspect-[16/10] place-items-center rounded-login-md border font-login-body text-login-body-md ${frameInnerClass} ${
                        isDarkFrame ? 'text-login-warm-sand' : 'text-login-warm-chestnut'
                      }`}
                    >
                      No preview
                    </div>
                  )}
                </div>
                {selected && (
                  <span className="absolute start-4 top-4 z-10 rounded-login-full bg-login-espresso px-login-gutter-sm py-login-gutter-xs font-login-label text-login-label-sm text-login-ivory-cream shadow-sm">
                    ✓ Selected
                  </span>
                )}
              </div>

              <div className="flex flex-1 flex-col gap-login-gutter-sm pt-login-gutter-md">
                <div className="flex flex-wrap items-center gap-login-gutter-sm">
                  <h3 className="font-login-headline text-login-headline-md text-login-on-surface">
                    {template.name}
                  </h3>
                  <span className="rounded-login-sm border border-login-outline-variant bg-login-surface-container px-login-gutter-sm py-0.5 font-login-mono text-login-mono-sm text-login-warm-chestnut">
                    {template.code}
                  </span>
                  {manifest?.badge && (
                    <span className="ms-auto rounded-login-full border border-login-muted-taupe bg-login-warm-sand px-login-gutter-sm py-0.5 font-login-mono text-login-mono-sm uppercase tracking-wider text-login-espresso">
                      {manifest.badge}
                    </span>
                  )}
                </div>

                <p className="font-login-body text-login-body-md text-login-on-surface-variant text-pretty">
                  {manifest?.description ?? template.description}
                </p>

                {manifest && supportedSections.length > 0 && (
                  <ul className="flex flex-wrap gap-login-gutter-xs" aria-label="Sections">
                    {supportedSections.map((s) => (
                      <li
                        key={s.key}
                        className="rounded-login-full border border-login-outline-variant bg-login-surface-container px-login-gutter-sm py-0.5 font-login-label text-login-label-sm text-login-on-surface-variant"
                      >
                        {s.label}
                      </li>
                    ))}
                  </ul>
                )}

                {!available && (
                  <p className="font-login-body text-login-body-md text-login-error">
                    This template has no component in this version.
                  </p>
                )}

                <div className="mt-auto flex flex-wrap items-center gap-login-gutter-sm border-t border-login-outline-variant pt-login-gutter-md">
                  <button
                    type="button"
                    disabled={!available}
                    onClick={() => setPreviewing(template)}
                    className={OUTLINED_PILL_CLASS}
                  >
                    <span className="material-symbols-outlined text-login-body-lg" aria-hidden="true">
                      visibility
                    </span>
                    <span>Preview</span>
                  </button>
                  <button
                    type="button"
                    disabled={!available || selected || busy}
                    onClick={() => onSelect(template)}
                    className={`ms-auto ${PRIMARY_PILL_CLASS} ${
                      selected
                        ? 'cursor-default bg-login-surface-container-high text-login-warm-chestnut'
                        : 'bg-login-primary text-login-on-primary hover:bg-login-primary-container disabled:cursor-not-allowed disabled:opacity-60'
                    }`}
                  >
                    {selected ? (
                      '✓ Selected'
                    ) : (
                      <>
                        <span>{selectLabel}</span>
                        <span className="material-symbols-outlined text-login-body-lg" aria-hidden="true">
                          arrow_forward
                        </span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </li>
          )
        })}
      </ul>

      {previewing && (
        <PreviewModal
          template={previewing}
          selected={previewing.code === selectedCode}
          busy={busy}
          selectLabel={selectLabel}
          onClose={() => setPreviewing(null)}
          onSelect={() => {
            setPreviewing(null)
            onSelect(previewing)
          }}
        />
      )}
    </>
  )
}

function PreviewModal({ template, selected, busy, selectLabel, onClose, onSelect }) {
  const panelRef = useRef(null)

  useEffect(() => {
    const previous = document.activeElement
    panelRef.current?.focus()
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = overflow
      if (previous instanceof HTMLElement && previous.isConnected) previous.focus()
    }
  }, [onClose])

  return (
    <div
      className="fixed inset-0 z-50 overflow-y-auto bg-login-espresso/70 p-3 backdrop-blur-sm sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-label={`${template.name} preview`}
      onClick={(e) => e.target === e.currentTarget && onClose()}
    >
      <div
        ref={panelRef}
        tabIndex={-1}
        className="mx-auto max-w-6xl space-y-login-gutter-md rounded-login-xl bg-login-surface p-login-gutter-md shadow-xl outline-none sm:p-login-gutter-lg"
      >
        <div className="flex flex-wrap items-center justify-between gap-login-gutter-md">
          <div className="flex min-w-0 flex-col gap-login-gutter-xs">
            <h2 className="font-login-headline text-login-headline-md text-login-on-surface">
              {template.name}
            </h2>
            <p className="font-login-body text-login-body-md text-login-on-surface-variant">
              Sample content. Your product’s own text and images will be used.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-login-gutter-sm">
            <button type="button" onClick={onClose} aria-label="Close preview" className={OUTLINED_PILL_CLASS}>
              <span className="material-symbols-outlined text-login-body-lg" aria-hidden="true">
                close
              </span>
              <span>Close</span>
            </button>
            <button
              type="button"
              disabled={selected || busy}
              onClick={onSelect}
              className={`${PRIMARY_PILL_CLASS} ${
                selected
                  ? 'cursor-default bg-login-surface-container-high text-login-warm-chestnut'
                  : 'bg-login-primary text-login-on-primary hover:bg-login-primary-container disabled:cursor-not-allowed disabled:opacity-60'
              }`}
            >
              {selected ? (
                '✓ Selected'
              ) : (
                <>
                  <span>{selectLabel}</span>
                  <span className="material-symbols-outlined text-login-body-lg" aria-hidden="true">
                    arrow_forward
                  </span>
                </>
              )}
            </button>
          </div>
        </div>
        <DevicePreview path={`/admin/templates/${template.code}/demo`} title={`${template.name} preview`} />
      </div>
    </div>
  )
}
