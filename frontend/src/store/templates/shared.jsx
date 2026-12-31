import { Link } from 'react-router'
import { cloudinaryImage } from '../../lib/cloudinary'
import { pick } from '../i18n'
import { useStoreWhatsapp } from '../storeConfig'
import { useLang } from '../useLang'

// Small pieces used by several templates. Layout and styling stay in each template.

export function Stars({ rating, className = 'h-4 w-4', filledClassName = 'text-[var(--accent)]', emptyClassName = 'text-[#C0A890]' }) {
  const { t } = useLang()
  return (
    <span className="inline-flex items-center gap-0.5" role="img" aria-label={t('outOf5', { rating })}>
      {[1, 2, 3, 4, 5].map((i) => (
        <svg key={i} viewBox="0 0 20 20" aria-hidden="true"
             className={`${className} ${i <= Math.round(rating) ? filledClassName : emptyClassName}`}>
          <path fill="currentColor" d="M10 1.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L10 14.9l-5.2 2.7 1-5.8L1.5 7.7l5.9-.9z" />
        </svg>
      ))}
    </span>
  )
}

// Opens WhatsApp with the product prefilled; hidden when the store number is not configured.
export function WhatsAppOrderLink({ productName, price, className = '' }) {
  const { t, money } = useLang()
  const storeWhatsapp = useStoreWhatsapp()
  if (!storeWhatsapp) return null
  const text = t('waProductMessage', { product: productName, price: money(price) })
  return (
    <a href={`https://wa.me/${storeWhatsapp}?text=${encodeURIComponent(text)}`} target="_blank" rel="noreferrer"
       className={`inline-flex items-center justify-center gap-2 ${className}`}>
      <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true">
        <path fill="#25D366" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8s-.4-.1-.6.1-.7.8-.8 1-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6a2.7 2.7 0 0 0 1.8-1.3 2.2 2.2 0 0 0 .1-1.3c0-.1-.2-.2-.5-.3Z" />
      </svg>
      {t('orderWhatsApp')}
    </a>
  )
}

// Card for a related product (summary from the API: names, price, imageUrl, slug).
export function ProductCard({ product, className = '', imageClassName = 'rounded-xl', priceClassName = '' }) {
  const { lang, money } = useLang()
  const name = pick(product.names, lang)
  const image = cloudinaryImage(product.imageUrl, {
    width: 480,
    sizes: '(min-width: 1024px) 280px, (min-width: 640px) 33vw, 50vw',
  })
  return (
    <Link to={`/p/${product.slug}`} className={`group block ${className}`}>
      <div className={`aspect-square overflow-hidden bg-[#EAD7C6] ${imageClassName}`}>
        {product.imageUrl && (
          <img {...image} width={480} height={480} alt="" loading="lazy"
               className="h-full w-full object-cover transition duration-300 group-hover:scale-105" />
        )}
      </div>
      <p className="mt-2 line-clamp-2 text-sm font-medium">{name}</p>
      <p className={`text-sm ${priceClassName}`}>
        <span className="font-semibold">{money(product.price)}</span>
        {product.oldPrice && Number(product.oldPrice) > Number(product.price) && (
          <span className="ms-2 text-xs line-through opacity-50">{money(product.oldPrice)}</span>
        )}
      </p>
    </Link>
  )
}
