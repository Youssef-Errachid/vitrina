import { useRef } from 'react'
import { cloudinaryImage } from '../../../lib/cloudinary'
import { pick } from '../../i18n'
import OrderForm from '../../OrderForm'
import { Description, Faq } from '../../sections'
import StoreHeader from '../../StoreHeader'
import { useLang } from '../../useLang'
import { averageRating, discountPercent, excerpt, splitMedia, useCategoryName } from '../productData'
import { ProductCard, Stars, WhatsAppOrderLink } from '../shared'

// Template 03 — Spotlight: high-conversion sales page for ads and social media.
// Product on stage, the order form right under the hero (or at the bottom), benefits as
// icon cards, a swipeable reviews rail and FAQ.
const STAGES = {
  dark: {
    '--sp-bg': '#24130A',
    '--sp-panel': '#341C0C',
    '--sp-ink': '#FAF3EC',
    '--sp-muted': '#C0A890',
    '--sp-line': '#623B27',
  },
  light: {
    '--sp-bg': '#FAF3EC',
    '--sp-panel': '#F6ECE2',
    '--sp-ink': '#341C0C',
    '--sp-muted': '#79543B',
    '--sp-line': '#EAD7C6',
  },
}

export default function SpotlightTemplate({ product, text, preview, show, options = {} }) {
  const { lang, t, dir, money } = useLang()
  const stage = options.stage === 'light' ? 'light' : 'dark'
  const orderEarly = (options.orderPlacement ?? 'early') === 'early'
  const { main, gallery } = splitMedia(product.media ?? [])
  const hero = main ?? gallery[0] ?? null
  const categoryName = useCategoryName(product.categoryNames, lang)
  const features = show.features ? product.features ?? [] : []
  const faqs = show.faq ? product.faqs ?? [] : []
  const reviews = show.reviews ? product.reviews ?? [] : []
  const related = show.related ? product.related ?? [] : []
  const description = show.description ? text.description : null
  const summary = excerpt(description, 190)
  const off = discountPercent(product.price, product.oldPrice)

  const reviewsRef = useRef(null)
  const scrollReviews = (direction) => {
    const rail = reviewsRef.current
    if (!rail) return
    const card = rail.querySelector('[data-review-card]')
    const amount = card ? card.getBoundingClientRect().width + 16 : 320
    rail.scrollBy({ left: direction * (dir === 'rtl' ? -1 : 1) * amount, behavior: 'smooth' })
  }

  const orderSection = (
    <section
      id="order"
      className="mt-8 scroll-mt-4 rounded-3xl border border-[var(--sp-line)] bg-[var(--sp-panel)] p-5 shadow-sm sm:p-8"
    >
      <div className="grid gap-8 lg:grid-cols-[1fr_420px]">
        <div className="flex flex-col gap-4">
          <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[var(--accent)]">
            {t('orderTitle')}
          </p>
          <h2 className="text-2xl font-bold leading-tight sm:text-3xl">{text.name}</h2>
          {hero &&
            (hero.type === 'VIDEO' ? (
              <video
                src={hero.url}
                className="aspect-[4/3] w-full rounded-2xl bg-[#24130A] object-cover"
                controls
                playsInline
                muted
                preload="metadata"
              />
            ) : (
              <img
                {...cloudinaryImage(hero.url, {
                  width: 800,
                  sizes: '(min-width: 1024px) 420px, 100vw',
                })}
                alt=""
                width={800}
                height={600}
                loading="lazy"
                decoding="async"
                className="aspect-[4/3] w-full rounded-2xl object-cover"
              />
            ))}
          {summary && <p className="leading-relaxed text-[var(--sp-muted)]">{summary}</p>}
          <div className="flex flex-wrap items-baseline gap-3">
            <span className="text-2xl font-extrabold text-[var(--accent)]">{money(product.price)}</span>
            {off > 0 && (
              <>
                <span className="text-[var(--sp-muted)] line-through">{money(product.oldPrice)}</span>
                <span
                  dir="ltr"
                  className="rounded-md bg-[var(--accent)] px-2 py-0.5 text-xs font-bold text-[var(--on-accent)]"
                >
                  -{off}%
                </span>
              </>
            )}
          </div>
          <WhatsAppOrderLink
            productName={text.name}
            price={product.price}
            className="w-fit rounded-xl border border-[var(--sp-line)] px-4 py-2.5 text-sm font-semibold text-[var(--sp-ink)] transition-colors hover:bg-[var(--sp-bg)]"
          />
        </div>
        <OrderForm
          product={product}
          preview={preview}
          styles={{
            card: '',
            input:
              'w-full rounded-xl border border-[var(--sp-line)] bg-[var(--sp-bg)] px-3 py-2.5 text-[var(--sp-ink)] focus:border-[var(--accent)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]/20',
            button:
              'rounded-xl bg-[var(--accent)] px-6 py-3.5 text-lg font-bold text-[var(--on-accent)] shadow-sm hover:brightness-110',
          }}
        />
      </div>
    </section>
  )

  return (
    <div
      style={STAGES[stage]}
      className="min-h-screen bg-[var(--sp-bg)] pb-24 text-[var(--sp-ink)] lg:pb-0"
    >
      <StoreHeader />
      <main className="mx-auto max-w-6xl px-4 py-5 sm:px-6 lg:py-10">
        <nav
          aria-label="Breadcrumb"
          className="mb-4 flex flex-wrap items-center gap-1.5 text-sm text-[var(--sp-muted)]"
        >
          {categoryName && (
            <>
              <span>{categoryName}</span>
              <Chevron />
            </>
          )}
          <span className="truncate text-[var(--sp-ink)]">{text.name}</span>
        </nav>

        <section className="overflow-hidden rounded-3xl border border-[var(--sp-line)] bg-[var(--sp-panel)] shadow-sm">
          <div className="grid lg:grid-cols-[1.05fr_0.95fr]">
            <div className="relative min-h-[300px] overflow-hidden bg-[#24130A] sm:min-h-[440px]">
              {hero ? (
                hero.type === 'VIDEO' ? (
                  <video
                    src={hero.url}
                    className="absolute inset-0 h-full w-full object-cover"
                    controls
                    playsInline
                    muted
                    preload="metadata"
                  />
                ) : (
                  <img
                    {...cloudinaryImage(hero.url, {
                      width: 1200,
                      sizes: '(min-width: 1024px) 620px, 100vw',
                    })}
                    alt={text.name}
                    width={1200}
                    height={1200}
                    loading="eager"
                    fetchPriority="high"
                    decoding="async"
                    className="absolute inset-0 h-full w-full object-cover"
                  />
                )
              ) : (
                <div className="grid h-full min-h-[300px] place-items-center bg-gradient-to-br from-[#EAD7C6] to-[#C0A890] text-7xl font-black text-[#341C0C] sm:min-h-[440px]">
                  {text.name?.[0]}
                </div>
              )}
            </div>

            <div className="flex flex-col justify-center gap-5 p-6 sm:p-8 lg:p-10">
              {categoryName && (
                <p className="text-xs font-semibold uppercase tracking-[0.25em] text-[var(--accent)]">
                  {categoryName}
                </p>
              )}
              <h1 className="text-3xl font-bold leading-tight sm:text-4xl lg:text-5xl">{text.name}</h1>
              {summary && <p className="leading-relaxed text-[var(--sp-muted)]">{summary}</p>}

              <div className="space-y-1.5">
                <div className="flex flex-wrap items-baseline gap-3">
                  <span className="text-3xl font-extrabold text-[var(--accent)] sm:text-4xl">
                    {money(product.price)}
                  </span>
                  {off > 0 && (
                    <>
                      <span className="text-lg text-[var(--sp-muted)] line-through">
                        {money(product.oldPrice)}
                      </span>
                      <span
                        dir="ltr"
                        className="rounded-md bg-[var(--accent)] px-2 py-0.5 text-sm font-bold text-[var(--on-accent)]"
                      >
                        -{off}%
                      </span>
                    </>
                  )}
                </div>
                {off > 0 && (
                  <p className="text-sm font-medium text-[var(--sp-muted)]">
                    {t('youSave', {
                      amount: money(Number(product.oldPrice) - Number(product.price)),
                    })}
                  </p>
                )}
              </div>

              <div className="flex flex-col gap-2 sm:flex-row">
                <a
                  href="#order"
                  className="inline-flex flex-1 items-center justify-center rounded-xl bg-[var(--accent)] px-6 py-3.5 text-center text-lg font-bold text-[var(--on-accent)] shadow-sm hover:brightness-110"
                >
                  {t('orderNow')}
                </a>
                <WhatsAppOrderLink
                  productName={text.name}
                  price={product.price}
                  className="flex-1 rounded-xl border-2 border-[var(--sp-line)] px-4 py-3 font-semibold text-[var(--sp-ink)] transition-colors hover:bg-[var(--sp-bg)]"
                />
              </div>

              {reviews.length > 0 && (
                <a
                  href="#reviews"
                  className="inline-flex items-center gap-2 text-sm text-[var(--sp-muted)] hover:text-[var(--sp-ink)]"
                >
                  <Stars rating={averageRating(reviews)} />
                  <span className="font-semibold text-[var(--sp-ink)]">{averageRating(reviews)}</span>
                  <span>({t('reviewsCount', { count: reviews.length })})</span>
                </a>
              )}
            </div>
          </div>
        </section>

        {orderEarly && orderSection}

        {description && (
          <Panel title={t('description')}>
            <Description text={description} className="text-[var(--sp-muted)]" />
          </Panel>
        )}

        {features.length > 0 && (
          <Panel title={t('features')}>
            <ul className="grid gap-3 sm:grid-cols-2">
              {features.map((feature) => (
                <li
                  key={feature.id}
                  className="flex items-start gap-3 rounded-2xl border border-[var(--sp-line)] bg-[var(--sp-bg)] p-4"
                >
                  <span className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[var(--accent)] text-[var(--on-accent)]">
                    <CheckIcon />
                  </span>
                  <span className="pt-1 leading-relaxed">{pick(feature.texts, lang)}</span>
                </li>
              ))}
            </ul>
          </Panel>
        )}

        {reviews.length > 0 && (
          <Panel id="reviews" title={t('reviews')}>
            <div className="mb-5 flex flex-wrap items-end justify-between gap-4">
              <div className="flex flex-wrap items-center gap-2 text-sm text-[var(--sp-muted)]">
                <Stars rating={averageRating(reviews)} className="h-4 w-4" />
                <span className="font-semibold text-[var(--sp-ink)]">{averageRating(reviews)}</span>
                <span>({t('reviewsCount', { count: reviews.length })})</span>
              </div>
              {reviews.length > 1 && (
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => scrollReviews(-1)}
                    aria-label="Previous reviews"
                    className="grid h-9 w-9 place-items-center rounded-full border border-[var(--sp-line)] text-[var(--sp-ink)] transition-colors hover:bg-[var(--sp-bg)]"
                  >
                    <Chevron flip />
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollReviews(1)}
                    aria-label="Next reviews"
                    className="grid h-9 w-9 place-items-center rounded-full border border-[var(--sp-line)] text-[var(--sp-ink)] transition-colors hover:bg-[var(--sp-bg)]"
                  >
                    <Chevron />
                  </button>
                </div>
              )}
            </div>
            <ul
              ref={reviewsRef}
              className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 [scrollbar-width:none]"
            >
              {reviews.map((review) => (
                <li
                  key={review.id ?? `${review.author}-${review.position}`}
                  data-review-card
                  className="w-[85%] shrink-0 snap-start rounded-2xl border border-[var(--sp-line)] bg-[var(--sp-bg)] p-5 sm:w-[340px]"
                >
                  <div className="flex items-center gap-3">
                    <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-[var(--accent)] text-sm font-bold uppercase text-[var(--on-accent)]">
                      {review.author?.[0]}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold">{review.author}</p>
                      {review.city && <p className="text-xs text-[var(--sp-muted)]">{review.city}</p>}
                    </div>
                    <Stars rating={review.rating} className="h-3.5 w-3.5" />
                  </div>
                  <p dir="auto" className="mt-3 whitespace-pre-line leading-relaxed text-[var(--sp-muted)]">
                    {review.body}
                  </p>
                </li>
              ))}
            </ul>
          </Panel>
        )}

        {faqs.length > 0 && (
          <Panel title={t('faq')}>
            <Faq faqs={faqs} itemClassName="border-b border-[var(--sp-line)] last:border-b-0" />
          </Panel>
        )}

        {!orderEarly && orderSection}

        {related.length > 0 && (
          <section className="mt-10">
            <h2 className="mb-4 px-1 text-xl font-bold">{t('related')}</h2>
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
              {related.map((p) => (
                <li
                  key={p.id}
                  className="rounded-2xl border border-[var(--sp-line)] bg-[var(--sp-panel)] p-2.5 shadow-sm"
                >
                  <ProductCard product={p} priceClassName="text-[var(--accent)]" />
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>

      {/* Phones: price and order button always within reach. */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-[var(--sp-line)] bg-[var(--sp-panel)]/95 px-4 py-3 backdrop-blur lg:hidden">
        <div className="mx-auto flex max-w-6xl items-center gap-3">
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs text-[var(--sp-muted)]">{text.name}</p>
            <p className="font-bold text-[var(--accent)]">{money(product.price)}</p>
          </div>
          <a
            href="#order"
            className="rounded-xl bg-[var(--accent)] px-6 py-3 text-sm font-bold text-[var(--on-accent)] hover:brightness-110"
          >
            {t('buyNow')}
          </a>
        </div>
      </div>
    </div>
  )
}

function Panel({ id, title, children }) {
  return (
    <section
      id={id}
      className="mt-6 scroll-mt-4 rounded-3xl border border-[var(--sp-line)] bg-[var(--sp-panel)] p-5 shadow-sm sm:p-8"
    >
      <h2 className="mb-4 text-xl font-bold">{title}</h2>
      {children}
    </section>
  )
}

function Chevron({ flip = false }) {
  return (
    <svg
      viewBox="0 0 20 20"
      className={`h-3.5 w-3.5 ${flip ? 'rotate-180 rtl:rotate-0' : 'rtl:rotate-180'}`}
      aria-hidden="true"
    >
      <path fill="none" stroke="currentColor" strokeWidth="2" d="M7.5 4.5L13 10l-5.5 5.5" />
    </svg>
  )
}

function CheckIcon() {
  return (
    <svg viewBox="0 0 20 20" className="h-4 w-4" aria-hidden="true">
      <path
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M4.5 10.5l3.5 3.5 7.5-8"
      />
    </svg>
  )
}
