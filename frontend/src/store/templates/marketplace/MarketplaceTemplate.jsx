import { useRef, useState } from 'react'
import { cloudinaryImage } from '../../../lib/cloudinary'
import { pick } from '../../i18n'
import OrderForm from '../../OrderForm'
import { Description, Faq } from '../../sections'
import StoreHeader from '../../StoreHeader'
import { useLang } from '../../useLang'
import { averageRating, discountPercent, excerpt, ratingBreakdown, splitMedia, useCategoryName } from '../productData'
import { ProductCard, Stars, WhatsAppOrderLink } from '../shared'

// Template 01 — Marketplace: a complete e-commerce product page.
// Light grey canvas, white cards, gallery with thumbnails, buy box, trust badges,
// reviews with a rating summary, FAQ, sticky order form on desktop and related products.
export default function MarketplaceTemplate({ product, text, preview, show, options }) {
  const { lang, t } = useLang()
  const { main, gallery } = splitMedia(product.media ?? [])
  const categoryName = useCategoryName(product.categoryNames, lang)
  const reviews = show.reviews ? product.reviews ?? [] : []
  const related = show.related ? product.related ?? [] : []
  const features = show.features ? product.features ?? [] : []
  const faqs = show.faq ? product.faqs ?? [] : []
  const description = show.description ? text.description : null

  return (
    <div className="min-h-screen bg-[#F6ECE2] pb-24 text-[#341C0C] lg:pb-0">
      <StoreHeader />
      <main className="mx-auto max-w-6xl px-3 py-4 sm:px-4 lg:py-8">
        <nav aria-label="Breadcrumb" className="mb-3 flex flex-wrap items-center gap-1.5 px-1 text-sm text-[#79543B]">
          {categoryName && (
            <>
              <span>{categoryName}</span>
              <Chevron />
            </>
          )}
          <span className="truncate text-[#341C0C]">{text.name}</span>
        </nav>

        <section className="grid gap-6 rounded-3xl bg-[#FAF3EC] p-3 shadow-sm ring-1 ring-[#EAD7C6]/70 sm:p-5 lg:grid-cols-[1.15fr_1fr] lg:gap-10 lg:p-8">
          <Gallery items={gallery} name={text.name} layout={options.gallery} fallbackLetter={text.name?.[0]} />
          <BuyBox
            product={product}
            text={text}
            categoryName={categoryName}
            reviews={reviews}
            description={description}
            showBadges={options.badges === 'show'}
          />
        </section>

        <div className="mt-6 grid items-start gap-6 lg:grid-cols-[1fr_380px]">
          <div className="space-y-6">
            {description && (
              <Panel title={t('description')}>
                <Description text={description} className="text-[#623B27]" />
              </Panel>
            )}
            {features.length > 0 && (
              <Panel title={t('features')}>
                <ul className="grid gap-3 sm:grid-cols-2">
                  {features.map((f) => (
                    <li key={f.id} className="flex items-start gap-3 rounded-2xl bg-[#EAD7C6] p-4">
                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[var(--accent)] text-[var(--on-accent)]">
                        <svg viewBox="0 0 20 20" className="h-4 w-4" aria-hidden="true">
                          <path fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" d="M4.5 10.5l3.5 3.5 7.5-8" />
                        </svg>
                      </span>
                      <span className="pt-1 text-[#623B27]">{pick(f.texts, lang)}</span>
                    </li>
                  ))}
                </ul>
              </Panel>
            )}
            {reviews.length > 0 && <Reviews reviews={reviews} />}
            {faqs.length > 0 && (
              <Panel title={t('faq')}>
                <Faq faqs={faqs} itemClassName="border-b border-[#EAD7C6] last:border-b-0" />
              </Panel>
            )}
          </div>

          <aside id="order" className="scroll-mt-4 lg:sticky lg:top-6">
            <div className="rounded-3xl bg-[#FAF3EC] p-5 shadow-sm ring-1 ring-[#EAD7C6]/70">
              {main && (
                <div className="mb-4 flex items-center gap-3 border-b border-[#EAD7C6] pb-4">
                  <img
                    {...cloudinaryImage(main.url, { width: 320, sizes: '56px' })}
                    alt=""
                    width={56}
                    height={56}
                    loading="lazy"
                    decoding="async"
                    className="h-14 w-14 rounded-xl object-cover"
                  />
                  <p className="line-clamp-2 text-sm font-medium">{text.name}</p>
                </div>
              )}
              <OrderForm
                product={product}
                preview={preview}
                styles={{
                  card: '',
                  input: 'w-full rounded-xl border border-[#EAD7C6] bg-[#FAF3EC] px-3 py-2.5 focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/20',
                  button: 'bg-[var(--accent)] text-[var(--on-accent)] shadow-sm hover:brightness-110',
                }}
              />
            </div>
          </aside>
        </div>

        {related.length > 0 && (
          <section className="mt-10">
            <h2 className="mb-4 px-1 text-xl font-bold">{t('related')}</h2>
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {related.map((p) => (
                <li key={p.id} className="rounded-2xl bg-[#FAF3EC] p-2.5 shadow-sm ring-1 ring-[#EAD7C6]/70">
                  <ProductCard product={p} priceClassName="text-[var(--accent)]" />
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>

      {/* Phones: price and buy button always reachable. */}
      <div className="fixed inset-x-0 bottom-0 z-10 border-t border-[#EAD7C6] bg-[#FAF3EC]/95 px-3 py-2.5 backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-6xl items-center gap-3">
          <div className="min-w-0 flex-1">
            <PriceTag price={product.price} oldPrice={product.oldPrice} compact />
          </div>
          <a href="#order" className="rounded-xl bg-[var(--accent)] px-6 py-3 font-bold text-[var(--on-accent)] hover:brightness-110">
            {t('buyNow')}
          </a>
        </div>
      </div>
    </div>
  )
}

function Chevron() {
  return (
    <svg viewBox="0 0 20 20" className="h-3.5 w-3.5 rtl:rotate-180" aria-hidden="true">
      <path fill="none" stroke="currentColor" strokeWidth="2" d="M7.5 4.5L13 10l-5.5 5.5" />
    </svg>
  )
}

function Panel({ title, id, children }) {
  return (
    <section id={id} className="scroll-mt-4 rounded-3xl bg-[#FAF3EC] p-5 shadow-sm ring-1 ring-[#EAD7C6]/70 sm:p-6">
      <h2 className="mb-4 text-lg font-bold">{title}</h2>
      {children}
    </section>
  )
}

function MediaItem({ item, name, eager = false, className = '' }) {
  if (item.type === 'VIDEO') {
    return <video src={item.url} className={`bg-black object-contain ${className}`} controls playsInline muted preload="metadata" />
  }
  const image = cloudinaryImage(item.url, {
    width: eager ? 1200 : 800,
    sizes: eager ? '(min-width: 1024px) 640px, 100vw' : '(min-width: 1024px) 640px, 50vw',
  })
  return (
    <img
      {...image}
      alt={name}
      width={1200}
      height={1200}
      loading={eager ? 'eager' : 'lazy'}
      fetchPriority={eager ? 'high' : undefined}
      decoding="async"
      className={`object-cover ${className}`}
    />
  )
}

// Swipeable stage + thumbnails. With one item there are no thumbnails or arrows.
// layout "grid": on large screens every item is shown in a 2-column grid instead.
function Gallery({ items, name, layout, fallbackLetter }) {
  const stageRef = useRef(null)
  const [index, setIndex] = useState(0)

  if (items.length === 0) {
    return (
      <div className="grid aspect-square place-items-center rounded-2xl bg-gradient-to-br from-[#EAD7C6] to-[#C0A890] text-7xl font-black text-[#341C0C]">
        {fallbackLetter}
      </div>
    )
  }

  const go = (i) => {
    const next = (i + items.length) % items.length
    stageRef.current?.children[next]?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'start' })
    setIndex(next)
  }
  const many = items.length > 1

  return (
    <div className="min-w-0">
      {layout === 'grid' && many && (
        <div className="hidden gap-3 lg:grid lg:grid-cols-2">
          {items.map((item, i) => (
            <div key={item.id} className={`overflow-hidden rounded-2xl bg-[#EAD7C6] ${i === 0 ? 'col-span-2 aspect-[4/3]' : 'aspect-square'}`}>
              <MediaItem item={item} name={i === 0 ? name : ''} eager={i === 0} className="h-full w-full" />
            </div>
          ))}
        </div>
      )}

      <div className={`flex gap-3 ${layout === 'grid' && many ? 'lg:hidden' : ''} lg:flex-row-reverse`}>
        <div className="relative min-w-0 flex-1">
          <div
            ref={stageRef}
            className="flex aspect-square snap-x snap-mandatory overflow-x-auto overflow-y-hidden rounded-2xl bg-[#EAD7C6] [scrollbar-width:none]"
            onScroll={(e) => {
              const el = e.currentTarget
              setIndex(Math.round(Math.abs(el.scrollLeft) / el.clientWidth))
            }}
          >
            {items.map((item, i) => (
              <div key={item.id} className="h-full w-full shrink-0 snap-center">
                <MediaItem item={item} name={i === 0 ? name : ''} eager={i === 0} className="h-full w-full" />
              </div>
            ))}
          </div>
          {many && (
            <>
              <ArrowButton side="start" onClick={() => go(index - 1)} />
              <ArrowButton side="end" onClick={() => go(index + 1)} />
              <span dir="ltr" className="absolute bottom-3 end-3 rounded-full bg-black/60 px-2.5 py-1 text-xs font-medium text-white">
                {index + 1} / {items.length}
              </span>
            </>
          )}
        </div>

        {many && (
          <ul className="hidden w-20 shrink-0 flex-col gap-2 lg:flex">
            {items.map((item, i) => (
              <li key={item.id}>
                <Thumb item={item} active={i === index} onClick={() => go(i)} />
              </li>
            ))}
          </ul>
        )}
      </div>

      {many && (
        <ul className="mt-3 flex gap-2 overflow-x-auto pb-1 lg:hidden">
          {items.map((item, i) => (
            <li key={item.id} className="w-16 shrink-0">
              <Thumb item={item} active={i === index} onClick={() => go(i)} />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function Thumb({ item, active, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-current={active}
      className={`relative block aspect-square w-full overflow-hidden rounded-xl bg-[#EAD7C6] ring-2 transition ${
        active ? 'ring-[var(--accent)]' : 'ring-transparent opacity-70 hover:opacity-100'
      }`}
    >
      {item.type === 'VIDEO' ? (
        <span className="grid h-full w-full place-items-center bg-[#341C0C] text-white">
          <svg viewBox="0 0 20 20" className="h-6 w-6" aria-hidden="true"><path fill="currentColor" d="M6 4l10 6-10 6z" /></svg>
        </span>
      ) : (
        <img
          {...cloudinaryImage(item.url, { width: 320, sizes: '80px' })}
          alt=""
          width={80}
          height={80}
          loading="lazy"
          decoding="async"
          className="h-full w-full object-cover"
        />
      )}
    </button>
  )
}

function ArrowButton({ side, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={side === 'start' ? 'Previous' : 'Next'}
      className={`absolute top-1/2 hidden h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-[#FAF3EC]/90 text-[#341C0C] shadow-md hover:bg-[#FAF3EC] sm:grid ${
        side === 'start' ? 'start-3' : 'end-3'
      }`}
    >
      <svg viewBox="0 0 20 20" className={`h-5 w-5 ${side === 'start' ? 'rotate-180 rtl:rotate-0' : 'rtl:rotate-180'}`} aria-hidden="true">
        <path fill="none" stroke="currentColor" strokeWidth="2" d="M7.5 4.5L13 10l-5.5 5.5" />
      </svg>
    </button>
  )
}

function PriceTag({ price, oldPrice, compact = false }) {
  const { t, money } = useLang()
  const off = discountPercent(price, oldPrice)
  return (
    <div className={compact ? 'leading-tight' : 'space-y-1'}>
      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
        <span className={`font-extrabold text-[var(--accent)] ${compact ? 'text-xl' : 'text-3xl sm:text-4xl'}`}>{money(price)}</span>
        {off > 0 && (
          <>
            <span className={`text-[#79543B]/70 line-through ${compact ? 'text-sm' : 'text-lg'}`}>{money(oldPrice)}</span>
            {!compact && <span dir="ltr" className="rounded-md bg-[#341C0C] px-2 py-0.5 text-sm font-bold text-[#FAF3EC]">-{off}%</span>}
          </>
        )}
      </div>
      {off > 0 && !compact && (
        <p className="text-sm font-medium text-[#79543B]">{t('youSave', { amount: money(Number(oldPrice) - Number(price)) })}</p>
      )}
    </div>
  )
}

function BuyBox({ product, text, categoryName, reviews, description, showBadges }) {
  const { t } = useLang()
  const avg = averageRating(reviews)
  const summary = excerpt(description, 200)
  return (
    <div className="flex min-w-0 flex-col gap-5 lg:py-2">
      <div className="space-y-3">
        {categoryName && (
          <span className="inline-block rounded-full bg-[var(--accent)]/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-[var(--accent)]">
            {categoryName}
          </span>
        )}
        <h1 className="text-2xl font-bold leading-tight sm:text-3xl lg:text-4xl">{text.name}</h1>
        {avg !== null && (
          <a href="#reviews" className="inline-flex items-center gap-2 text-sm text-[#79543B] hover:text-[#341C0C]">
            <Stars rating={avg} />
            <span className="font-semibold text-[#341C0C]">{avg}</span>
            <span>({t('reviewsCount', { count: reviews.length })})</span>
          </a>
        )}
      </div>

      <div className="rounded-2xl bg-[#EAD7C6] p-4">
        <PriceTag price={product.price} oldPrice={product.oldPrice} />
      </div>

      {summary && <p className="leading-relaxed text-[#79543B]">{summary}</p>}

      <div className="flex flex-col gap-2 xl:flex-row">
        <a href="#order" className="flex-1 rounded-xl bg-[var(--accent)] px-6 py-3.5 text-center text-lg font-bold text-[var(--on-accent)] shadow-sm hover:brightness-110">
          {t('buyNow')}
        </a>
        <WhatsAppOrderLink
          productName={text.name}
          price={product.price}
          className="flex-1 rounded-xl border-2 border-[#341C0C] px-4 py-3 font-semibold text-[#341C0C] hover:bg-[#EAD7C6]"
        />
      </div>

      {showBadges && (
        <ul className="grid grid-cols-3 gap-2 border-t border-[#EAD7C6] pt-5 text-center text-xs font-medium text-[#79543B]">
          <Badge label={t('badgeCod')} path="M3 6.5h14v9H3zM3 9.5h14M6 13h3" />
          <Badge label={t('badgeNoAccount')} path="M10 10.5a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM4.5 16.5c.8-2.6 3-4 5.5-4s4.7 1.4 5.5 4" />
          <Badge label={t('badgeWhatsApp')} path="M4 15.5l1-3.2A6 6 0 1 1 7.6 15zM7.5 10l2 2 3.5-4" />
        </ul>
      )}
    </div>
  )
}

function Badge({ label, path }) {
  return (
    <li className="flex flex-col items-center gap-2">
      <span className="grid h-10 w-10 place-items-center rounded-full bg-[var(--accent)]/10 text-[var(--accent)]">
        <svg viewBox="0 0 20 20" className="h-5 w-5" aria-hidden="true">
          <path fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" d={path} />
        </svg>
      </span>
      {label}
    </li>
  )
}

function Reviews({ reviews }) {
  const { t } = useLang()
  const avg = averageRating(reviews)
  const breakdown = ratingBreakdown(reviews)
  return (
    <Panel title={t('reviews')} id="reviews">
      <div className="grid gap-6 md:grid-cols-[200px_1fr]">
        <div className="space-y-3">
          <div className="flex items-end gap-2">
            <span className="text-5xl font-extrabold leading-none">{avg}</span>
            <span className="pb-1 text-sm text-[#79543B]">/ 5</span>
          </div>
          <Stars rating={avg} className="h-5 w-5" />
          <p className="text-sm text-[#79543B]">{t('reviewsCount', { count: reviews.length })}</p>
          <ul className="space-y-1.5">
            {breakdown.map((row) => (
              <li key={row.stars} className="flex items-center gap-2 text-xs text-[#79543B]">
                <span dir="ltr" className="w-6">{row.stars}★</span>
                <span className="h-2 flex-1 overflow-hidden rounded-full bg-[#EAD7C6]">
                  <span className="block h-full rounded-full bg-[var(--accent)]"
                        style={{ width: `${(row.count / reviews.length) * 100}%` }} />
                </span>
                <span className="w-5 text-end">{row.count}</span>
              </li>
            ))}
          </ul>
        </div>
        <ul className="space-y-3">
          {reviews.map((r) => (
            <li key={r.id ?? `${r.author}-${r.position}`} className="rounded-2xl bg-[#EAD7C6] p-4">
              <div className="flex items-center gap-3">
                <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[var(--accent)] text-sm font-bold uppercase text-[var(--on-accent)]">
                  {r.author[0]}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-semibold">{r.author}</p>
                  {r.city && <p className="text-xs text-[#79543B]">{r.city}</p>}
                </div>
                <Stars rating={r.rating} className="h-3.5 w-3.5" />
              </div>
              <p dir="auto" className="mt-3 whitespace-pre-line text-start text-[#623B27]">{r.body}</p>
            </li>
          ))}
        </ul>
      </div>
    </Panel>
  )
}
