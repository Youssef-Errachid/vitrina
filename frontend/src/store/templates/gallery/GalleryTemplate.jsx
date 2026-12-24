import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import OrderForm from '../../OrderForm'
import { Description, ExploreLink, Faq, Features } from '../../sections'
import StoreHeader from '../../StoreHeader'
import { useLang } from '../../useLang'
import { discountPercent, excerpt, splitMedia, useCategoryName } from '../productData'
import { ProductCard, WhatsAppOrderLink } from '../shared'

// Template 04 — Gallery: minimal, image-first luxury layout.
// Large images stacked (or in a mosaic) on one side, with the product information and
// order button fixed on the other.
export default function GalleryTemplate({ product, text, preview, show, options = {} }) {
  const { lang, t, money } = useLang()
  const { main, gallery } = splitMedia(product.media ?? [])
  const hero = main ?? gallery[0] ?? null
  const categoryName = useCategoryName(product.categoryId, lang)
  const features = show.features ? product.features ?? [] : []
  const faqs = show.faq ? product.faqs ?? [] : []
  const related = show.related ? product.related ?? [] : []
  const description = show.description ? text.description : null
  const summary = excerpt(description, 200)
  const off = discountPercent(product.price, product.oldPrice)
  const imageLayout = options.imageLayout === 'grid' ? 'grid' : 'stack'
  const infoSide = options.infoSide === 'start' ? 'start' : 'end'

  const [orderOpen, setOrderOpen] = useState(false)

  useEffect(() => {
    if (!orderOpen) return
    const onKey = (e) => {
      if (e.key === 'Escape') setOrderOpen(false)
    }
    window.addEventListener('keydown', onKey)
    const overflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      window.removeEventListener('keydown', onKey)
      document.body.style.overflow = overflow
    }
  }, [orderOpen])

  const mediaColumnOrder = infoSide === 'start' ? 'lg:order-2' : ''
  const infoColumnOrder = infoSide === 'start' ? 'lg:order-1' : ''

  return (
    <div className="min-h-screen bg-[#F6ECE2] pb-24 text-[#341C0C] lg:pb-0">
      <StoreHeader />
      <main className="mx-auto max-w-7xl px-4 py-5 sm:px-6 lg:px-8 lg:py-10">
        <nav
          aria-label="Breadcrumb"
          className="mb-4 flex flex-wrap items-center gap-1.5 text-sm text-[#79543B]"
        >
          <Link to="/shop" className="transition-colors hover:text-[#341C0C]">
            {t('home')}
          </Link>
          {categoryName && (
            <>
              <Chevron />
              <span>{categoryName}</span>
            </>
          )}
          <Chevron />
          <span className="truncate text-[#341C0C]">{text.name}</span>
        </nav>

        <section
          className={`grid gap-8 lg:items-start ${
            infoSide === 'start'
              ? 'lg:grid-cols-[420px_minmax(0,1fr)]'
              : 'lg:grid-cols-[minmax(0,1fr)_420px]'
          }`}
        >
          {gallery.length === 0 ? (
            <div
              className={`grid aspect-square place-items-center rounded-3xl bg-gradient-to-br from-[#EAD7C6] to-[#C0A890] text-7xl font-black text-[#341C0C] ${mediaColumnOrder}`}
            >
              {text.name?.[0]}
            </div>
          ) : imageLayout === 'grid' ? (
            <div className={`grid grid-cols-2 gap-3 sm:gap-5 ${mediaColumnOrder}`}>
              {gallery.map((item, i) => (
                <div
                  key={item.id}
                  className={`overflow-hidden rounded-2xl bg-[#FAF3EC] shadow-sm ${
                    i === 0 ? 'col-span-2' : ''
                  }`}
                >
                  <MediaTile
                    item={item}
                    name={i === 0 ? text.name : ''}
                    eager={i === 0}
                    className={`w-full ${i === 0 ? 'aspect-[16/10]' : 'aspect-square'}`}
                  />
                </div>
              ))}
            </div>
          ) : (
            <div className={`space-y-5 sm:space-y-6 ${mediaColumnOrder}`}>
              {gallery.map((item, i) => (
                <div key={item.id} className="overflow-hidden rounded-3xl bg-[#FAF3EC] shadow-sm">
                  <MediaTile
                    item={item}
                    name={i === 0 ? text.name : ''}
                    eager={i === 0}
                    className={`w-full ${i === 0 ? 'aspect-[4/5]' : 'aspect-[4/3]'}`}
                  />
                </div>
              ))}
            </div>
          )}

          <div className={`flex flex-col gap-5 lg:sticky lg:top-24 ${infoColumnOrder}`}>
            <div className="space-y-3">
              {categoryName && (
                <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[#79543B]">
                  {categoryName}
                </p>
              )}
              <h1 className="font-login-headline text-3xl font-bold leading-tight sm:text-4xl lg:text-5xl">
                {text.name}
              </h1>
            </div>

            <div className="flex flex-wrap items-baseline gap-3">
              <span className="text-2xl font-semibold text-[var(--accent)] sm:text-3xl">
                {money(product.price)}
              </span>
              {off > 0 && (
                <>
                  <span className="text-[#79543B] line-through">{money(product.oldPrice)}</span>
                  <span
                    dir="ltr"
                    className="rounded-md bg-[#341C0C] px-2 py-0.5 text-xs font-bold text-[#FAF3EC]"
                  >
                    -{off}%
                  </span>
                </>
              )}
            </div>

            {summary && <p className="leading-relaxed text-[#79543B]">{summary}</p>}

            <div className="flex flex-col gap-2 sm:flex-row lg:flex-col">
              <button
                type="button"
                onClick={() => setOrderOpen(true)}
                className="rounded-xl bg-[#341C0C] px-6 py-3.5 text-base font-bold text-[#FAF3EC] shadow-sm transition hover:brightness-110"
              >
                {t('orderNow')}
              </button>
              <WhatsAppOrderLink
                productName={text.name}
                price={product.price}
                className="rounded-xl border-2 border-[#341C0C] px-5 py-3 text-sm font-semibold text-[#341C0C] transition-colors hover:bg-[#EAD7C6]"
              />
            </div>

            {description && (
              <div className="border-t border-[#EAD7C6] pt-5">
                <h2 className="mb-2 text-sm font-semibold uppercase tracking-[0.2em]">
                  {t('details')}
                </h2>
                <Description text={description} className="text-[#79543B]" />
              </div>
            )}

            {features.length > 0 && (
              <div className="border-t border-[#EAD7C6] pt-5">
                <h2 className="mb-3 text-sm font-semibold uppercase tracking-[0.2em]">
                  {t('features')}
                </h2>
                <Features
                  features={features}
                  className="text-[#79543B]"
                  markerClassName="text-[#341C0C]"
                />
              </div>
            )}

            {faqs.length > 0 && (
              <div className="border-t border-[#EAD7C6] pt-5">
                <h2 className="mb-1 text-sm font-semibold uppercase tracking-[0.2em]">
                  {t('faq')}
                </h2>
                <Faq faqs={faqs} itemClassName="border-b border-[#EAD7C6] last:border-b-0" />
              </div>
            )}
          </div>
        </section>

        {related.length > 0 && (
          <section className="mt-14">
            <h2 className="mb-4 text-xl font-bold">{t('related')}</h2>
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {related.map((p) => (
                <li key={p.id} className="rounded-2xl bg-[#FAF3EC] p-3 shadow-sm">
                  <ProductCard product={p} priceClassName="text-[#341C0C]" />
                </li>
              ))}
            </ul>
          </section>
        )}

        <ExploreLink className="mt-8 border border-[#EAD7C6] bg-[#FAF3EC] text-[#341C0C] transition-colors hover:bg-[#EAD7C6]" />
      </main>

      {/* Phones: price and order button always within reach. */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-[#EAD7C6] bg-[#FAF3EC]/95 px-4 py-3 backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-6xl items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs text-[#79543B]">{text.name}</p>
            <p className="font-semibold text-[#341C0C]">{money(product.price)}</p>
          </div>
          <button
            type="button"
            onClick={() => setOrderOpen(true)}
            className="rounded-xl bg-[#341C0C] px-5 py-2.5 text-sm font-bold text-[#FAF3EC]"
          >
            {t('orderNow')}
          </button>
        </div>
      </div>

      {orderOpen && (
        <div
          className="fixed inset-0 z-50 flex bg-black/60 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
          aria-label={t('orderTitle')}
          onClick={(e) => {
            if (e.target === e.currentTarget) setOrderOpen(false)
          }}
        >
          <div
            className={`relative flex h-full w-full max-w-md flex-col overflow-y-auto bg-[#FAF3EC] p-5 shadow-2xl sm:p-7 ${
              infoSide === 'start' ? 'me-auto' : 'ms-auto'
            }`}
          >
            <div className="mb-4 flex items-center justify-between gap-4">
              <h2 className="text-xl font-bold">{t('orderTitle')}</h2>
              <button
                type="button"
                onClick={() => setOrderOpen(false)}
                aria-label="Close order panel"
                className="grid h-9 w-9 place-items-center rounded-full border border-[#EAD7C6] text-xl leading-none transition-colors hover:bg-[#EAD7C6]"
              >
                ×
              </button>
            </div>

            {hero && (
              <div className="mb-5 flex items-center gap-3 rounded-2xl border border-[#EAD7C6] bg-[#F6ECE2] p-3">
                <MediaTile item={hero} name="" className="h-14 w-14 shrink-0 rounded-xl" />
                <div className="min-w-0">
                  <p className="line-clamp-2 text-sm font-semibold">{text.name}</p>
                  <p className="text-sm text-[#79543B]">{money(product.price)}</p>
                </div>
              </div>
            )}

            <OrderForm
              product={product}
              preview={preview}
              styles={{
                card: '',
                input:
                  'w-full rounded-xl border border-[#EAD7C6] bg-[#FAF3EC] px-3 py-2.5 focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/20',
                button:
                  'rounded-xl bg-[var(--accent)] px-6 py-3.5 text-lg font-bold text-[var(--on-accent)] shadow-sm hover:brightness-110',
              }}
            />
          </div>
        </div>
      )}
    </div>
  )
}

function MediaTile({ item, name, eager = false, className = '' }) {
  if (item.type === 'VIDEO') {
    return (
      <video
        src={item.url}
        className={`bg-[#24130A] object-cover ${className}`}
        controls
        playsInline
        muted
        preload="metadata"
      />
    )
  }
  return (
    <img
      src={item.url}
      alt={name}
      loading={eager ? 'eager' : 'lazy'}
      className={`object-cover ${className}`}
    />
  )
}

function Chevron() {
  return (
    <svg viewBox="0 0 20 20" className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true">
      <path fill="none" stroke="currentColor" strokeWidth="2" d="M7.5 4.5L13 10l-5.5 5.5" />
    </svg>
  )
}
