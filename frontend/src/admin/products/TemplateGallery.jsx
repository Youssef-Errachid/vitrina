import { useEffect, useState } from 'react'
import { getTemplate, hasTemplate } from '../../store/templates/registry'
import { SECTIONS } from '../../store/templates/themes'
import { Button } from '../ui'
import { DevicePreview, ScaledFrame } from './DevicePreview'

// Template library: every template from the API (template table) that has a React component.
// selectedCode: the product's current/selected template. onSelect(template) picks one.
export default function TemplateGallery({ templates, selectedCode, onSelect, busy = false, selectLabel = 'Use this template' }) {
  const [previewing, setPreviewing] = useState(null)

  return (
    <>
      <ul className="grid gap-5 md:grid-cols-2">
        {templates.map((template) => {
          const available = hasTemplate(template.code)
          const manifest = available ? getTemplate(template.code).manifest : null
          const selected = template.code === selectedCode
          return (
            <li
              key={template.id}
              className={`flex flex-col overflow-hidden rounded-2xl bg-white shadow-sm ring-1 transition ${
                selected ? 'ring-2 ring-slate-900' : 'ring-slate-200 hover:ring-slate-400'
              }`}
            >
              <div className="relative bg-slate-100">
                {template.previewUrl ? (
                  <img src={template.previewUrl} alt="" className="aspect-[16/10] w-full object-cover object-top" />
                ) : available ? (
                  <ScaledFrame
                    src={`/admin/templates/${template.code}/demo?lang=en`}
                    width={1280}
                    height={800}
                    title={`${template.name} thumbnail`}
                    interactive={false}
                    className="aspect-[16/10] overflow-hidden"
                  />
                ) : (
                  <div className="grid aspect-[16/10] place-items-center text-sm text-slate-400">No preview</div>
                )}
                {selected && (
                  <span className="absolute start-3 top-3 rounded-full bg-slate-900 px-3 py-1 text-xs font-semibold text-white">
                    ✓ Selected
                  </span>
                )}
              </div>
              <div className="flex flex-1 flex-col gap-3 p-5">
                <div>
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="text-lg font-semibold text-slate-900">{template.name}</h3>
                    <span className="font-mono text-xs text-slate-400">{template.code}</span>
                  </div>
                  {manifest && <p className="text-sm font-medium text-slate-500">{manifest.tagline}</p>}
                </div>
                <p className="text-sm leading-relaxed text-slate-600">{template.description ?? manifest?.description}</p>
                {manifest && (
                  <ul className="flex flex-wrap gap-1.5" aria-label="Sections">
                    {SECTIONS.map((s) => {
                      const supported = manifest.sections.includes(s.key)
                      return (
                        <li key={s.key}
                            className={`rounded-full px-2.5 py-0.5 text-xs ${
                              supported ? 'bg-emerald-50 text-emerald-800' : 'bg-slate-100 text-slate-400 line-through'
                            }`}>
                          {s.label}
                        </li>
                      )
                    })}
                  </ul>
                )}
                <div className="mt-auto flex flex-wrap gap-2 pt-2">
                  <Button variant="secondary" disabled={!available} onClick={() => setPreviewing(template)}>
                    Preview
                  </Button>
                  <Button disabled={!available || selected || busy} onClick={() => onSelect(template)}>
                    {selected ? 'Selected' : selectLabel}
                  </Button>
                </div>
                {!available && <p className="text-xs text-amber-700">This template has no component in this version.</p>}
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
  useEffect(() => {
    const onKey = (e) => e.key === 'Escape' && onClose()
    window.addEventListener('keydown', onKey)
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = overflow
    }
  }, [onClose])

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/70 p-3 sm:p-6" role="dialog" aria-modal="true"
         aria-label={`${template.name} preview`} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div className="mx-auto max-w-6xl space-y-4 rounded-2xl bg-white p-4 shadow-xl sm:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">{template.name}</h2>
            <p className="text-sm text-slate-500">Sample content. Your product’s own text and images will be used.</p>
          </div>
          <div className="flex gap-2">
            <Button disabled={selected || busy} onClick={onSelect}>{selected ? 'Selected' : selectLabel}</Button>
            <Button variant="secondary" onClick={onClose} aria-label="Close preview">✕</Button>
          </div>
        </div>
        <DevicePreview path={`/admin/templates/${template.code}/demo`} title={`${template.name} preview`} />
      </div>
    </div>
  )
}
