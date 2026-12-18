import { useState } from 'react'
import { Link } from 'react-router'
import { pick } from './i18n'
import { useLang } from './useLang'

// Building blocks shared by the three templates; each template arranges and styles them.

export function MediaCarousel({ media, name, className = '', rounded = 'rounded-2xl' }) {
  const [index, setIndex] = useState(0)
  if (media.length === 0) {
    return <div className={`aspect-square w-full bg-slate-200 ${rounded} ${className}`} />
  }
  return (
    <div className={className}>
      <div
        className={`flex aspect-square snap-x snap-mandatory overflow-x-auto overflow-y-hidden ${rounded} [scrollbar-width:none]`}
        onScroll={(e) => {
          const el = e.currentTarget
          setIndex(Math.round(Math.abs(el.scrollLeft) / el.clientWidth))
        }}
      >
        {media.map((m, i) => (
          <div key={m.id} className="w-full shrink-0 snap-center">
            {m.type === 'VIDEO' ? (
              <video src={m.url} className="h-full w-full bg-black object-cover" controls playsInline muted preload="metadata" />
            ) : (
              <img src={m.url} alt={i === 0 ? name : ''} loading={i === 0 ? 'eager' : 'lazy'} className="h-full w-full object-cover" />
            )}
          </div>
        ))}
      </div>
      {media.length > 1 && (
        <div className="mt-3 flex justify-center gap-1.5">
          {media.map((m, i) => (
            <span key={m.id} className={`h-1.5 rounded-full transition-all ${i === index ? 'w-5 bg-current' : 'w-1.5 bg-current/30'}`} />
          ))}
        </div>
      )}
    </div>
  )
}

export function Price({ price, oldPrice, className = '', oldClassName = 'opacity-50', badgeClassName = 'bg-red-600 text-white' }) {
  const { money } = useLang()
  const discount = oldPrice && Number(oldPrice) > Number(price)
    ? Math.round((1 - Number(price) / Number(oldPrice)) * 100)
    : 0
  return (
    <div className={`flex flex-wrap items-baseline gap-3 ${className}`}>
      <span className="font-bold">{money(price)}</span>
      {discount > 0 && (
        <>
          <span className={`text-base line-through ${oldClassName}`}>{money(oldPrice)}</span>
          <span dir="ltr" className={`rounded-full px-2 py-0.5 text-xs font-bold ${badgeClassName}`}>-{discount}%</span>
        </>
      )}
    </div>
  )
}

export function Description({ text, className = '' }) {
  if (!text) return null
  return <p className={`whitespace-pre-line leading-relaxed ${className}`}>{text}</p>
}

export function Features({ features, className = '', markerClassName = 'text-emerald-600' }) {
  const { lang } = useLang()
  if (features.length === 0) return null
  return (
    <ul className={`space-y-2 ${className}`}>
      {features.map((f) => (
        <li key={f.id} className="flex gap-3">
          <span aria-hidden="true" className={markerClassName}>✓</span>
          <span>{pick(f.texts, lang)}</span>
        </li>
      ))}
    </ul>
  )
}

export function Faq({ faqs, className = '', itemClassName = 'border-b border-slate-200' }) {
  const { lang } = useLang()
  if (faqs.length === 0) return null
  return (
    <div className={className}>
      {faqs.map((f) => {
        const text = pick(f.texts, lang)
        return (
          <details key={f.id} className={`group py-3 ${itemClassName}`}>
            <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-medium">
              {text.question}
              <span aria-hidden="true" className="transition-transform group-open:rotate-45">+</span>
            </summary>
            <p className="mt-2 whitespace-pre-line opacity-80">{text.answer}</p>
          </details>
        )
      })}
    </div>
  )
}

export function ExploreLink({ className }) {
  const { t } = useLang()
  return (
    <Link to="/" className={`block w-full rounded-xl px-6 py-3 text-center font-semibold ${className}`}>
      {t('explore')}
    </Link>
  )
}

export function OrderNowButton({ className }) {
  const { t } = useLang()
  return (
    <a href="#order" className={`block w-full rounded-xl px-6 py-3.5 text-center text-lg font-bold ${className}`}>
      {t('orderNow')}
    </a>
  )
}

export function SectionTitle({ children, className = '' }) {
  return <h2 className={`mb-3 text-lg font-bold ${className}`}>{children}</h2>
}
