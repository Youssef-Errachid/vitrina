import { useLayoutEffect, useRef, useState } from 'react'
import { STORE_LANGS } from '../../store/i18n'

const DEVICES = [
  { key: 'mobile', label: 'Mobile', width: 390, height: 780 },
  { key: 'tablet', label: 'Tablet', width: 820, height: 900 },
  { key: 'desktop', label: 'Desktop', width: 1280, height: 860 },
]

function useWidth(ref) {
  const [width, setWidth] = useState(0)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    observer.observe(el)
    return () => observer.disconnect()
  }, [ref])
  return width
}

// An iframe rendered at a real device width, scaled down to fit its container.
// Using a real page (not a component) means media queries, fixed bars and RTL behave exactly as for customers.
export function ScaledFrame({ src, width, height, title, interactive = true, className = '' }) {
  const box = useRef(null)
  const available = useWidth(box)
  const scale = available ? Math.min(1, available / width) : 0
  return (
    <div ref={box} className={className}>
      <div className="mx-auto overflow-hidden" style={{ width: width * scale, height: height * scale }}>
        {scale > 0 && (
          <iframe
            src={src}
            title={title}
            loading="lazy"
            tabIndex={interactive ? 0 : -1}
            aria-hidden={!interactive}
            className={`origin-top-left border-0 bg-white ${interactive ? '' : 'pointer-events-none'}`}
            style={{ width, height, transform: `scale(${scale})` }}
          />
        )}
      </div>
    </div>
  )
}

// Device and language switcher around a ScaledFrame. `path` must not contain a query string.
export function DevicePreview({ path, title, reloadKey, toolbarExtra }) {
  const [device, setDevice] = useState('mobile')
  const [lang, setLang] = useState('fr')
  const current = DEVICES.find((d) => d.key === device)
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex gap-1 rounded-lg bg-slate-100 p-1" role="group" aria-label="Device">
          {DEVICES.map((d) => (
            <button key={d.key} type="button" aria-pressed={device === d.key} onClick={() => setDevice(d.key)}
                    className={`rounded-md px-3 py-1.5 text-sm font-medium ${device === d.key ? 'bg-white shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}>
              {d.label}
            </button>
          ))}
        </div>
        <div className="flex gap-1 rounded-lg bg-slate-100 p-1" role="group" aria-label="Language">
          {STORE_LANGS.map((l) => (
            <button key={l.code} type="button" aria-pressed={lang === l.code} onClick={() => setLang(l.code)}
                    className={`rounded-md px-3 py-1.5 text-sm font-medium ${lang === l.code ? 'bg-white shadow-sm' : 'text-slate-600 hover:text-slate-900'}`}>
              {l.code.toUpperCase()}
            </button>
          ))}
        </div>
        {toolbarExtra}
      </div>
      <div className={`rounded-2xl bg-slate-200/70 ${device === 'mobile' ? 'p-4' : 'p-2'}`}>
        <ScaledFrame
          key={`${device}-${lang}-${reloadKey ?? ''}`}
          src={`${path}?lang=${lang}`}
          width={current.width}
          height={current.height}
          title={title}
          className={device === 'mobile' ? 'mx-auto max-w-[390px] overflow-hidden rounded-[2rem] ring-8 ring-slate-900' : 'overflow-hidden rounded-xl'}
        />
      </div>
    </div>
  )
}
