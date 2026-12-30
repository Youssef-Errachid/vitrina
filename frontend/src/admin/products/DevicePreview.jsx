import { useLayoutEffect, useRef, useState } from 'react'
import { STORE_LANGS } from '../../store/i18n'
import { useAdminLang } from '../adminLangContext'

const DEVICES = [
  { key: 'mobile', labelKey: 'deviceMobile', width: 390, height: 780 },
  { key: 'tablet', labelKey: 'deviceTablet', width: 820, height: 900 },
  { key: 'desktop', labelKey: 'deviceDesktop', width: 1280, height: 860 },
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
export function ScaledFrame({ src, width, height, title, interactive = true, className = '', frameClassName = '' }) {
  const box = useRef(null)
  const available = useWidth(box)
  const scale = available ? Math.min(1, available / width) : 0
  return (
    <div ref={box} className={className}>
      <div className={`mx-auto overflow-hidden ${frameClassName}`} style={{ width: width * scale, height: height * scale }}>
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

const SEGMENTED_GROUP_CLASS =
  'inline-flex items-center gap-0.5 rounded-login-full border border-login-outline-variant bg-login-surface-container p-1'
const SEGMENTED_BUTTON_CLASS =
  'rounded-login-full px-login-gutter-sm py-1 font-login-label text-login-label-sm transition-colors duration-login-state-change ease-login-state-change focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-login-accent'

// Device and language switcher around a ScaledFrame. `path` must not contain a query string.
export function DevicePreview({ path, title, reloadKey, toolbarExtra }) {
  const { t } = useAdminLang()
  const [device, setDevice] = useState('mobile')
  const [lang, setLang] = useState('fr')
  const current = DEVICES.find((d) => d.key === device)
  return (
    <div className="space-y-login-gutter-md">
      <div className="flex flex-wrap items-center gap-login-gutter-sm">
        <div className={SEGMENTED_GROUP_CLASS} role="group" aria-label={t('device')}>
          {DEVICES.map((d) => (
            <button key={d.key} type="button" aria-pressed={device === d.key} onClick={() => setDevice(d.key)}
                    className={`${SEGMENTED_BUTTON_CLASS} ${device === d.key ? 'bg-login-surface text-login-on-surface shadow-sm' : 'text-login-on-surface-variant hover:text-login-on-surface'}`}>
              {t(d.labelKey)}
            </button>
          ))}
        </div>
        <div className={SEGMENTED_GROUP_CLASS} role="group" aria-label={t('language')}>
          {STORE_LANGS.map((l) => (
            <button key={l.code} type="button" aria-pressed={lang === l.code} onClick={() => setLang(l.code)}
                    className={`${SEGMENTED_BUTTON_CLASS} ${lang === l.code ? 'bg-login-surface text-login-on-surface shadow-sm' : 'text-login-on-surface-variant hover:text-login-on-surface'}`}>
              {l.code.toUpperCase()}
            </button>
          ))}
        </div>
        {toolbarExtra}
      </div>
      <div className={`rounded-login-xl bg-login-surface-container-high ${device === 'mobile' ? 'p-4' : 'p-2'}`}>
        <ScaledFrame
          key={`${device}-${lang}-${reloadKey ?? ''}`}
          src={`${path}?lang=${lang}`}
          width={current.width}
          height={current.height}
          title={title}
          className={device === 'mobile' ? 'mx-auto max-w-[390px] overflow-hidden rounded-[2rem] ring-8 ring-login-espresso' : 'overflow-hidden rounded-login-lg'}
        />
      </div>
    </div>
  )
}
