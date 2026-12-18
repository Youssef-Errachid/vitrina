import OrderForm from '../OrderForm'
import { Description, ExploreLink, Faq, Features, MediaCarousel, OrderNowButton, Price, SectionTitle } from '../sections'
import StoreHeader from '../StoreHeader'
import { useLang } from '../useLang'

// Minimal: one calm column, serif headings, black and white with lots of space.
export default function MinimalTemplate({ product, text, preview }) {
  const { t } = useLang()
  return (
    <div className="min-h-screen bg-stone-50 text-stone-900">
      <StoreHeader className="border-stone-200 bg-stone-50 text-stone-900" />
      <main className="mx-auto max-w-xl space-y-12 px-5 py-10">
        <div className="space-y-6 text-center">
          <h1 className="font-serif text-3xl sm:text-4xl">{text.name}</h1>
          <Price price={product.price} oldPrice={product.oldPrice} className="justify-center text-xl"
                 badgeClassName="border border-stone-900 text-stone-900" />
        </div>
        <MediaCarousel media={product.media} name={text.name} rounded="rounded-none" className="text-stone-900" />
        <OrderNowButton className="rounded-none bg-stone-900 text-stone-50 hover:bg-stone-700" />
        {text.description && <Description text={text.description} className="text-stone-700" />}
        {product.features.length > 0 && (
          <section className="border-t border-stone-300 pt-8">
            <SectionTitle className="font-serif text-xl font-normal">{t('features')}</SectionTitle>
            <Features features={product.features} className="text-stone-700" markerClassName="text-stone-400" />
          </section>
        )}
        {product.faqs.length > 0 && (
          <section className="border-t border-stone-300 pt-8">
            <SectionTitle className="font-serif text-xl font-normal">{t('faq')}</SectionTitle>
            <Faq faqs={product.faqs} itemClassName="border-b border-stone-300" />
          </section>
        )}
        <section id="order" className="scroll-mt-6 border-t border-stone-300 pt-8">
          <OrderForm
            product={product}
            preview={preview}
            styles={{
              card: '',
              input: 'w-full border-0 border-b border-stone-400 bg-transparent px-0 py-2 focus:border-stone-900 focus:outline-none focus:ring-0',
              button: 'rounded-none bg-stone-900 text-stone-50 hover:bg-stone-700',
            }}
          />
        </section>
        <ExploreLink className="rounded-none border border-stone-900 text-stone-900 hover:bg-stone-900 hover:text-stone-50" />
      </main>
    </div>
  )
}
