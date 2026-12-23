import { useEffect, useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { api } from '../../lib/api'
import { pick } from '../../store/i18n'
import { useLang } from '../../store/useLang'
import { useLandingContent } from '../content'
import Marquee from '../components/Marquee'
import PillLink from '../components/PillLink'
import ProductTeaserCard from '../components/ProductTeaserCard'
import SectionEyebrow from '../components/SectionEyebrow'

export default function SignaturePieces({ onReady }) {
  const { lang } = useLang()
  const { content, t } = useLandingContent()
  const copy = content.signature

  // Same query key as the store catalog so the data is shared.
  const products = useQuery({
    queryKey: ['store-products', null, ''],
    queryFn: () => api('/public/products'),
  })
  const categories = useQuery({
    queryKey: ['store-categories'],
    queryFn: () => api('/public/categories'),
  })

  const categoryName = (id) => pick(categories.data?.find((c) => c.id === id)?.names, lang)
  const count = products.data?.length
  const featured = useMemo(() => (products.data ?? []).slice(0, 3), [products.data])

  const categoryNames = useMemo(() => {
    const names = (categories.data ?? [])
      .map((category) => pick(category.names, lang))
      .filter(Boolean)
    return [...new Set(names)]
  }, [categories.data, lang])

  useEffect(() => {
    if (!products.isPending) onReady()
  }, [products.isPending, onReady])

  let pillLabel = t(copy.browseCatalog)
  if (count === 1) pillLabel = t(copy.viewAllOne)
  else if (count > 1) pillLabel = t(copy.viewAllMany, { count })

  const showGrid = !products.isError && (products.isPending || featured.length > 0)

  return (
    <section
      id="collection"
      data-section="collection"
      aria-labelledby="collection-title"
      className="mx-auto flex max-w-6xl flex-col gap-login-gutter-xl px-login-gutter-lg py-login-section md:px-login-page-margin"
    >
      <div
        data-anim="collection-head"
        className="flex flex-col justify-between gap-login-gutter-md border-b border-login-outline-variant pb-login-gutter-md sm:flex-row sm:items-end"
      >
        <div className="flex flex-col gap-login-gutter-xs">
          <SectionEyebrow data-anim="collection-eyebrow" className="text-login-warm-chestnut">
            {t(copy.eyebrow)}
          </SectionEyebrow>
          <h2
            key={lang}
            id="collection-title"
            data-anim="collection-title"
            className="font-login-headline text-login-headline-lg text-login-on-surface"
          >
            {t(copy.title)}
          </h2>
        </div>

        <PillLink to="/shop" variant="outlined" arrow className="self-start sm:self-auto">
          {pillLabel}
        </PillLink>
      </div>

      {!products.isError && <Marquee items={categoryNames} label={t(copy.categoriesLabel)} />}

      {showGrid && (
        <>
          {products.isPending ? (
            <div
              role="status"
              aria-label={t(copy.loading)}
              className="grid grid-cols-1 gap-login-gutter-lg md:grid-cols-3"
            >
              {[0, 1, 2].map((index) => (
                <div
                  key={index}
                  aria-hidden="true"
                  className="overflow-hidden rounded-login-xl border border-login-outline-variant bg-login-surface motion-safe:animate-pulse"
                >
                  <div className="aspect-[4/3] w-full bg-login-surface-container-high" />
                  <div className="space-y-3 p-login-gutter-lg">
                    <div className="h-3 w-20 rounded-login-sm bg-login-surface-container-high" />
                    <div className="h-6 w-4/5 rounded-login-sm bg-login-surface-container-high" />
                    <div className="h-px w-full bg-login-outline-variant" />
                    <div className="h-4 w-28 rounded-login-sm bg-login-surface-container-high" />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-login-gutter-lg md:grid-cols-3">
              {featured.map((product) => (
                <ProductTeaserCard
                  key={product.id}
                  product={product}
                  categoryName={categoryName(product.categoryId)}
                />
              ))}
            </div>
          )}
        </>
      )}
    </section>
  )
}
