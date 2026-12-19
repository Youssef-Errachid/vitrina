import OrderForm from '../OrderForm'
import { Description, ExploreLink, Faq, Features, MediaCarousel, OrderNowButton, Price, SectionTitle } from '../sections'
import StoreHeader from '../StoreHeader'
import { useLang } from '../useLang'

// Classic: light, friendly, two columns on large screens.
export default function ClassicTemplate({ product, text, preview, show }) {
  const { t } = useLang()
  return (
    <div className="min-h-screen bg-white text-slate-900">
      <StoreHeader />
      <main className="mx-auto max-w-5xl px-4 py-6">
        <div className="grid gap-8 md:grid-cols-2">
          <MediaCarousel media={product.media} name={text.name} className="text-slate-900 md:sticky md:top-6 md:self-start" />
          <div className="space-y-6">
            <div className="space-y-3">
              <h1 className="text-2xl font-bold sm:text-3xl">{text.name}</h1>
              <Price price={product.price} oldPrice={product.oldPrice} className="text-2xl text-[var(--accent)]" />
              <OrderNowButton className="bg-[var(--accent)] text-[var(--on-accent)] hover:brightness-110" />
            </div>
            {show.description && text.description && (
              <section>
                <SectionTitle>{t('description')}</SectionTitle>
                <Description text={text.description} className="text-slate-700" />
              </section>
            )}
            {show.features && product.features.length > 0 && (
              <section>
                <SectionTitle>{t('features')}</SectionTitle>
                <Features features={product.features} markerClassName="text-[var(--accent)]" />
              </section>
            )}
            {show.faq && product.faqs.length > 0 && (
              <section>
                <SectionTitle>{t('faq')}</SectionTitle>
                <Faq faqs={product.faqs} />
              </section>
            )}
            <section id="order" className="scroll-mt-6">
              <OrderForm
                product={product}
                preview={preview}
                styles={{
                  card: 'rounded-2xl bg-slate-50 p-5 ring-1 ring-slate-200',
                  input: 'w-full rounded-xl border border-slate-300 bg-white px-3 py-2.5 focus:border-[var(--accent)] focus:outline-none',
                  button: 'bg-[var(--accent)] text-[var(--on-accent)] hover:brightness-110',
                }}
              />
            </section>
            <ExploreLink className="bg-slate-100 text-slate-900 hover:bg-slate-200" />
          </div>
        </div>
      </main>
    </div>
  )
}
