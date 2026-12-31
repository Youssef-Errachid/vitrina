import { cloudinaryImage } from '../../../lib/cloudinary'
import { pick } from '../../i18n'
import OrderForm from '../../OrderForm'
import StoreHeader from '../../StoreHeader'
import { useLang } from '../../useLang'
import { discountPercent, excerpt, splitMedia, useCategoryName } from '../productData'
import { ProductCard, Stars, WhatsAppOrderLink } from '../shared'

// Template 02 — Editorial: the product told as a magazine story.
// Serif display type (drop cap in Latin scripts only: it would break Arabic letter joining), a hero image, alternating image/text bands that pair the gallery
// images with the features, testimonials as pull quotes, and a full-width order section.
const TONES = {
  cream: { '--ed-bg': '#FAF3EC', '--ed-panel': '#F6ECE2', '--ed-ink': '#341C0C', '--ed-muted': '#79543B', '--ed-line': '#EAD7C6' },
  dark: { '--ed-bg': '#24130A', '--ed-panel': '#341C0C', '--ed-ink': '#FAF3EC', '--ed-muted': '#C0A890', '--ed-line': '#623B27' },
}

const serif = 'font-serif'

export default function EditorialTemplate({ product, text, preview, show, options }) {
  const { lang, t } = useLang()
  const { main, images, videos } = splitMedia(product.media ?? [])
  const categoryName = useCategoryName(product.categoryNames, lang)
  const features = show.features ? (product.features ?? []).map((f) => pick(f.texts, lang)) : []
  const reviews = show.reviews ? product.reviews ?? [] : []
  const faqs = show.faq ? product.faqs ?? [] : []
  const related = show.related ? product.related ?? [] : []
  const description = show.description ? text.description : null

  // Gallery images 2-5 are paired with the features in alternating bands; extra features follow as a list.
  const bandImages = images.slice(1)
  const bands = bandImages.map((image, i) => ({ image, feature: features[i] ?? null, number: i + 1 }))
  const moreFeatures = features.slice(bandImages.length)

  return (
    <div style={TONES[options.tone] ?? TONES.cream} className="min-h-screen bg-[var(--ed-bg)] pb-20 text-[var(--ed-ink)] md:pb-0">
      <Hero
        layout={options.hero}
        main={main}
        name={text.name}
        categoryName={categoryName}
        summary={excerpt(description, 160)}
        price={product.price}
        oldPrice={product.oldPrice}
      />

      {description && (
        <section className="mx-auto max-w-3xl px-6 py-16 sm:py-24">
          <Eyebrow>{t('theStory')}</Eyebrow>
          <p className={`${serif} whitespace-pre-line text-xl leading-relaxed sm:text-2xl sm:leading-relaxed ltr:first-letter:float-start ltr:first-letter:me-3 ltr:first-letter:text-7xl ltr:first-letter:leading-[0.8] ltr:first-letter:text-[var(--accent)]`}>
            {description}
          </p>
        </section>
      )}

      {bands.length > 0 && (
        <section className="space-y-px">
          {bands.map((band, i) => (
            <div key={band.image.id} className={`grid items-center ${band.feature ? 'md:grid-cols-2' : ''}`}>
              <div className={`${i % 2 === 1 ? 'md:order-2' : ''} ${band.feature ? 'aspect-[4/5] md:aspect-auto md:h-[80vh]' : 'aspect-[16/9] max-h-[85vh] w-full'} overflow-hidden`}>
                <img
                  {...cloudinaryImage(band.image.url, {
                    width: 1200,
                    sizes: '(min-width: 768px) 50vw, 100vw',
                  })}
                  alt=""
                  width={1200}
                  height={1200}
                  loading="lazy"
                  decoding="async"
                  className="h-full w-full object-cover"
                />
              </div>
              {band.feature && (
                <div className="px-6 py-12 sm:px-12 lg:px-20">
                  <span className={`${serif} block text-6xl text-[var(--accent)] sm:text-7xl`}>
                    {String(band.number).padStart(2, '0')}
                  </span>
                  <p className={`${serif} mt-4 text-2xl leading-snug sm:text-3xl`}>{band.feature}</p>
                </div>
              )}
            </div>
          ))}
        </section>
      )}

      {moreFeatures.length > 0 && (
        <section className="mx-auto max-w-5xl px-6 py-16 sm:py-24">
          <Eyebrow>{t('whyLove')}</Eyebrow>
          <ol className="grid gap-x-12 gap-y-8 sm:grid-cols-2">
            {moreFeatures.map((feature, i) => (
              <li key={i} className="flex gap-5 border-t border-[var(--ed-line)] pt-5">
                <span className={`${serif} text-3xl text-[var(--accent)]`}>{String(bandImages.length + i + 1).padStart(2, '0')}</span>
                <p className="pt-1.5 text-lg leading-relaxed">{feature}</p>
              </li>
            ))}
          </ol>
        </section>
      )}

      {videos.length > 0 && (
        <section className="bg-[#24130A]">
          {videos.map((v) => (
            <video key={v.id} src={v.url} className="mx-auto max-h-[85vh] w-full" controls playsInline muted preload="metadata" />
          ))}
        </section>
      )}

      {reviews.length > 0 && (
        <section className="border-y border-[var(--ed-line)] bg-[var(--ed-panel)] px-6 py-16 sm:py-24">
          <div className="mx-auto max-w-5xl">
            <Eyebrow>{t('customersSay')}</Eyebrow>
            <Quote review={reviews[0]} large />
            {reviews.length > 1 && (
              <div className="mt-14 grid gap-10 sm:grid-cols-2">
                {reviews.slice(1).map((r) => <Quote key={r.id ?? r.position} review={r} />)}
              </div>
            )}
          </div>
        </section>
      )}

      {faqs.length > 0 && (
        <section className="mx-auto grid max-w-5xl gap-8 px-6 py-16 sm:py-24 md:grid-cols-[1fr_2fr]">
          <h2 className={`${serif} text-4xl leading-tight`}>{t('goodToKnow')}</h2>
          <div className="border-t border-[var(--ed-line)]">
            {faqs.map((f) => {
              const qa = pick(f.texts, lang)
              return (
                <details key={f.id} className="group border-b border-[var(--ed-line)] py-5">
                  <summary className="flex cursor-pointer list-none items-start justify-between gap-6 text-lg">
                    {qa.question}
                    <span aria-hidden="true" className="mt-1 text-[var(--accent)] transition-transform group-open:rotate-45">+</span>
                  </summary>
                  <p className="mt-3 whitespace-pre-line leading-relaxed text-[var(--ed-muted)]">{qa.answer}</p>
                </details>
              )
            })}
          </div>
        </section>
      )}

      <section id="order" className="scroll-mt-0 bg-[var(--ed-ink)] text-[var(--ed-bg)]">
        <div className="mx-auto grid max-w-5xl gap-10 px-6 py-16 sm:py-24 md:grid-cols-2">
          <div className="space-y-5">
            <Eyebrow light>{t('getYours')}</Eyebrow>
            <h2 className={`${serif} text-4xl leading-tight sm:text-5xl`}>{text.name}</h2>
            <EditorialPrice price={product.price} oldPrice={product.oldPrice} />
            {main && (
              <img
                {...cloudinaryImage(main.url, {
                  width: 800,
                  sizes: '(min-width: 768px) 420px, 100vw',
                })}
                alt=""
                width={800}
                height={600}
                loading="lazy"
                decoding="async"
                className="hidden aspect-[4/3] w-full object-cover md:block"
              />
            )}
            <WhatsAppOrderLink productName={text.name} price={product.price}
                               className="border-b border-current pb-1 text-sm font-medium opacity-80 hover:opacity-100" />
          </div>
          <OrderForm
            product={product}
            preview={preview}
            styles={{
              card: '',
              input: 'w-full border-0 border-b border-current/40 bg-transparent px-0 py-2.5 text-lg focus:border-[var(--accent)] focus:outline-none',
              button: 'rounded-none bg-[var(--accent)] text-[var(--on-accent)] tracking-wide hover:brightness-110',
            }}
          />
        </div>
      </section>

      {related.length > 0 && (
        <section className="mx-auto max-w-5xl px-6 py-16 sm:py-24">
          <Eyebrow>{t('related')}</Eyebrow>
          <ul className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            {related.map((p) => (
              <li key={p.id} className="rounded-2xl border border-[var(--ed-line)] bg-[var(--ed-panel)] p-3">
                <ProductCard product={p} priceClassName="text-[var(--accent)]" />
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Phones: a slim bar with the price and the buy button. */}
      <div className="fixed inset-x-0 bottom-0 z-10 flex items-center gap-3 bg-[var(--ed-ink)] px-4 py-3 text-[var(--ed-bg)] md:hidden">
        <div className="min-w-0 flex-1">
          <p className="truncate text-xs opacity-70">{text.name}</p>
          <p className={`${serif} text-lg`}><Money value={product.price} /></p>
        </div>
        <a href="#order" className="bg-[var(--accent)] px-5 py-2.5 text-sm font-semibold uppercase tracking-widest text-[var(--on-accent)]">
          {t('orderNow')}
        </a>
      </div>
    </div>
  )
}

function Money({ value }) {
  const { money } = useLang()
  return money(value)
}

function Eyebrow({ children, light = false }) {
  return (
    <p className={`mb-6 flex items-center gap-3 text-xs font-semibold uppercase tracking-[0.25em] ${light ? 'opacity-70' : 'text-[var(--ed-muted)]'}`}>
      <span className="h-px w-10 bg-[var(--accent)]" aria-hidden="true" />
      {children}
    </p>
  )
}

function EditorialPrice({ price, oldPrice, className = '' }) {
  const { money } = useLang()
  const off = discountPercent(price, oldPrice)
  return (
    <p className={`flex flex-wrap items-baseline gap-x-4 gap-y-1 ${className}`}>
      <span className={`${serif} text-3xl`}>{money(price)}</span>
      {off > 0 && (
        <>
          <span className="line-through opacity-60">{money(oldPrice)}</span>
          <span dir="ltr" className="border border-current px-2 py-0.5 text-xs font-semibold tracking-widest">-{off}%</span>
        </>
      )}
    </p>
  )
}

function Hero({ layout, main, name, categoryName, summary, price, oldPrice }) {
  const { t } = useLang()
  const cta = (
    <a href="#order" className="inline-block bg-[var(--accent)] px-8 py-4 text-sm font-semibold uppercase tracking-[0.2em] text-[var(--on-accent)] hover:brightness-110">
      {t('orderNow')}
    </a>
  )

  if (layout === 'split' || !main) {
    return (
      <header>
        <StoreHeader />
        <div className={`grid md:min-h-[80vh] ${main ? 'md:grid-cols-2' : ''}`}>
          <div className={`flex flex-col justify-center gap-6 px-6 py-14 sm:px-12 lg:px-16 ${main ? '' : 'mx-auto max-w-3xl text-center'}`}>
            {categoryName && <p className="text-xs font-semibold uppercase tracking-[0.3em] text-[var(--accent)]">{categoryName}</p>}
            <h1 className={`${serif} text-5xl leading-[0.95] sm:text-6xl lg:text-7xl`}>{name}</h1>
            {summary && <p className="max-w-md text-lg leading-relaxed text-[var(--ed-muted)]">{summary}</p>}
            <EditorialPrice price={price} oldPrice={oldPrice} className={main ? '' : 'justify-center'} />
            <div>{cta}</div>
          </div>
          {main && (
            <div className="aspect-[4/5] overflow-hidden md:aspect-auto">
              <img
                {...cloudinaryImage(main.url, {
                  width: 1200,
                  sizes: '(min-width: 768px) 50vw, 100vw',
                })}
                alt={name}
                width={1200}
                height={1500}
                loading="eager"
                fetchPriority="high"
                decoding="async"
                className="h-full w-full object-cover"
              />
            </div>
          )}
        </div>
      </header>
    )
  }

  return (
    <header className="relative isolate flex min-h-[88svh] flex-col overflow-hidden text-white">
      <img
        {...cloudinaryImage(main.url, { width: 1600, sizes: '100vw' })}
        alt={name}
        width={1600}
        height={1200}
        loading="eager"
        fetchPriority="high"
        decoding="async"
        className="absolute inset-0 -z-10 h-full w-full object-cover"
      />
      <div className="absolute inset-0 -z-10 bg-gradient-to-t from-[#341C0C]/85 via-[#341C0C]/30 to-[#FAF3EC]/45" aria-hidden="true" />
      <StoreHeader />
      <div className="mx-auto mt-auto w-full max-w-6xl space-y-6 px-6 pb-14 pt-24 sm:pb-20">
        {categoryName && <p className="text-xs font-semibold uppercase tracking-[0.3em] text-white/80">{categoryName}</p>}
        <h1 className={`${serif} max-w-4xl text-5xl leading-[0.95] sm:text-7xl lg:text-8xl`}>{name}</h1>
        <div className="flex flex-wrap items-center gap-x-8 gap-y-4">
          <EditorialPrice price={price} oldPrice={oldPrice} />
          {cta}
        </div>
      </div>
    </header>
  )
}

function Quote({ review, large = false }) {
  return (
    <figure>
      <Stars rating={review.rating} className={large ? 'h-5 w-5' : 'h-4 w-4'} emptyClassName="text-[var(--ed-line)]" />
      <blockquote dir="auto" className={`${serif} mt-4 italic ${large ? 'text-3xl leading-snug sm:text-4xl' : 'text-xl leading-relaxed'}`}>
        “{review.body}”
      </blockquote>
      <figcaption className="mt-4 text-sm uppercase tracking-[0.2em] text-[var(--ed-muted)]">
        {review.author}{review.city ? ` — ${review.city}` : ''}
      </figcaption>
    </figure>
  )
}
