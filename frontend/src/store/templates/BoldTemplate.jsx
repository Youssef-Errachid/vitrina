import OrderForm from '../OrderForm'
import { Description, ExploreLink, Faq, Features, MediaCarousel, OrderNowButton, Price, SectionTitle } from '../sections'
import StoreHeader from '../StoreHeader'
import { useLang } from '../useLang'

// Bold: dark, full-width media, big type and a sticky "Order now" bar on phones.
export default function BoldTemplate({ product, text, preview }) {
  const { t } = useLang()
  return (
    <div className="min-h-screen bg-slate-950 pb-24 text-white md:pb-0">
      <StoreHeader className="border-white/10 bg-slate-950 text-white" />
      <main className="mx-auto max-w-3xl">
        <MediaCarousel media={product.media} name={text.name} rounded="rounded-none md:rounded-3xl" className="text-amber-400 md:mt-6 md:px-4" />
        <div className="space-y-10 px-4 py-8">
          <div className="space-y-4">
            <h1 className="text-4xl font-black uppercase leading-none tracking-tight sm:text-5xl">{text.name}</h1>
            <Price price={product.price} oldPrice={product.oldPrice} className="text-3xl text-amber-400"
                   badgeClassName="bg-amber-400 text-slate-950" />
            <div className="hidden md:block">
              <OrderNowButton className="bg-amber-400 text-slate-950 hover:bg-amber-300" />
            </div>
          </div>
          {text.description && <Description text={text.description} className="text-lg text-white/80" />}
          {product.features.length > 0 && (
            <section>
              <SectionTitle className="uppercase tracking-wide text-amber-400">{t('features')}</SectionTitle>
              <Features features={product.features} className="text-lg" markerClassName="text-amber-400" />
            </section>
          )}
          {product.faqs.length > 0 && (
            <section>
              <SectionTitle className="uppercase tracking-wide text-amber-400">{t('faq')}</SectionTitle>
              <Faq faqs={product.faqs} itemClassName="border-b border-white/15" />
            </section>
          )}
          <section id="order" className="scroll-mt-6">
            <OrderForm
              product={product}
              preview={preview}
              styles={{
                card: 'rounded-3xl bg-white/5 p-5 ring-1 ring-white/15',
                input: 'w-full rounded-xl border border-white/20 bg-slate-900 px-3 py-2.5 text-white focus:border-amber-400 focus:outline-none',
                button: 'bg-amber-400 text-slate-950 hover:bg-amber-300',
              }}
            />
          </section>
          <ExploreLink className="bg-white/10 text-white hover:bg-white/20" />
        </div>
      </main>
      <div className="fixed inset-x-0 bottom-0 border-t border-white/10 bg-slate-950/95 p-3 backdrop-blur md:hidden">
        <OrderNowButton className="bg-amber-400 text-slate-950" />
      </div>
    </div>
  )
}
