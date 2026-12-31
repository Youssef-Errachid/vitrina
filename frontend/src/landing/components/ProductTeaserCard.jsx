import { ArrowUpRight } from 'lucide-react'
import { cloudinaryImage } from '../../lib/cloudinary'
import { pick } from '../lang'
import { useLang } from '../../store/useLang'

export default function ProductTeaserCard({ product, categoryName }) {
  const { lang, money } = useLang()
  const name = pick(product.names, lang) ?? product.slug
  const initial = name.trim().charAt(0).toUpperCase() || '?'
  const hasOldPrice =
    product.oldPrice !== null &&
    product.oldPrice !== undefined &&
    Number(product.oldPrice) > Number(product.price)
  const image = cloudinaryImage(product.imageUrl, {
    width: 800,
    sizes: '(min-width: 768px) 33vw, 100vw',
  })

  return (
    <a
      href={`/p/${product.slug}`}
      className="group flex h-full flex-col justify-between overflow-hidden rounded-login-xl border border-login-outline-variant bg-login-surface shadow-sm transition-colors duration-login-state-change ease-login-state-change hover:border-login-espresso focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-login-accent focus-visible:ring-offset-2 focus-visible:ring-offset-login-surface-container"
      data-anim="product-card"
    >
      <div className="aspect-[4/3] w-full overflow-hidden bg-login-surface-container">
        {product.imageUrl ? (
          <img
            {...image}
            alt={name}
            width={800}
            height={600}
            loading="lazy"
            decoding="async"
            className="h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100"
          />
        ) : (
          <div
            aria-hidden="true"
            className="flex h-full w-full items-center justify-center font-login-display text-login-display-lg text-login-warm-chestnut"
          >
            {initial}
          </div>
        )}
      </div>

      <div className="flex flex-1 flex-col gap-login-gutter-xs p-login-gutter-lg">
        {categoryName && (
          <span className="font-login-label text-login-label-sm uppercase text-login-warm-chestnut">
            {categoryName}
          </span>
        )}
        <h3 className="font-login-headline text-login-headline-md text-login-on-surface line-clamp-2">
          {name}
        </h3>
        <div className="mt-auto flex items-center justify-between gap-login-gutter-sm border-t border-login-outline-variant pt-login-gutter-sm">
          <span className="flex flex-wrap items-baseline gap-2">
            <span dir="ltr" className="font-login-mono text-login-mono-sm text-login-on-surface tabular-nums">
              {money(product.price)}
            </span>
            {hasOldPrice && (
              <span
                dir="ltr"
                className="font-login-mono text-login-mono-sm text-login-warm-chestnut line-through tabular-nums"
              >
                {money(product.oldPrice)}
              </span>
            )}
          </span>
          <ArrowUpRight
            size={18}
            aria-hidden="true"
            className="shrink-0 text-login-warm-chestnut transition-all duration-login-state-change ease-login-state-change group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-login-on-surface rtl:-scale-x-100 rtl:group-hover:-translate-x-0.5 motion-reduce:transition-none motion-reduce:group-hover:translate-x-0 motion-reduce:group-hover:-translate-y-0"
          />
        </div>
      </div>
    </a>
  )
}
