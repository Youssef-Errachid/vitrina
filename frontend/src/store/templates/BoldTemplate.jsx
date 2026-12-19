import OrderForm from '../OrderForm'
import { Description, ExploreLink, Faq, Features, MediaCarousel, OrderNowButton, Price, SectionTitle } from '../sections'
import StoreHeader from '../StoreHeader'
import { useLang } from '../useLang'

// Bold: dark, full-width media, big type and a sticky "Order now" bar on phones.
export default function BoldTemplate({ product, text, preview, show }) {
  const { t } = useLang()
  return (
    <div className="min-h-screen bg-slate-950 pb-24 text-white md:pb-0">
      <StoreHeader className="border-white/10 bg-slate-950 text-white" />
      <main className="mx-auto max-w-3xl">
        <MediaCarousel media={product.media} name={text.name} rounded="rounded-none md:rounded-3xl" className="text-[var(--accent)] md:mt-6 md:px-4" />
        <div className="space-y-10 px-4 py-8">
          <div className="space-y-4">
            <h1 className="text-4xl font-black uppercase leading-none tracking-tight sm:text-5xl">{text.name}</h1>
            <Price price={product.price} oldPrice={product.oldPrice} className="text-3xl text-[var(--accent)]"
                   badgeClassName="bg-[var(--accent)] text-[var(--on-accent)]" />
            <div className="hidden md:block">
              <OrderNowButton className="bg-[var(--accent)] text-[var(--on-accent)] hover:brightness-110" />
            </div>
          </div>
          {show.description && text.description && <Description text={text.description} className="text-lg text-white/80" />}
          {show.features && product.features.length > 0 && (
            <section>
              <SectionTitle className="uppercase tracking-wide text-[var(--accent)]">{t('features')}</SectionTitle>
              <Features features={product.features} className="text-lg" markerClassName="text-[var(--accent)]" />
            </section>
          )}
          {show.faq && product.faqs.length > 0 && (
            <section>
              <SectionTitle className="uppercase tracking-wide text-[var(--accent)]">{t('faq')}</SectionTitle>
              <Faq faqs={product.faqs} itemClassName="border-b border-white/15" />
            </section>
          )}
          <section id="order" className="scroll-mt-6">
            <OrderForm
              product={product}
              preview={preview}
              styles={{
                card: 'rounded-3xl bg-white/5 p-5 ring-1 ring-white/15',
                input: 'w-full rounded-xl border border-white/20 bg-slate-900 px-3 py-2.5 text-white focus:border-[var(--accent)] focus:outline-none',
                button: 'bg-[var(--accent)] text-[var(--on-accent)] hover:brightness-110',
              }}
            />
          </section>
          <ExploreLink className="bg-white/10 text-white hover:bg-white/20" />
        </div>
      </main>
      <div className="fixed inset-x-0 bottom-0 border-t border-white/10 bg-slate-950/95 p-3 backdrop-blur md:hidden">
        <OrderNowButton className="bg-[var(--accent)] text-[var(--on-accent)] hover:brightness-110" />
      </div>
    </div>
  )
}
