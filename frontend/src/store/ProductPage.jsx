import { useEffect, useId } from 'react'
import { useQuery } from '@tanstack/react-query'
import { useLocation, useParams } from 'react-router'
import { api } from '../lib/api'
import { captureAttributionFromUrl } from '../lib/attribution'
import { trackProductView } from '../lib/metaPixel'
import NotFound from '../notfound/NotFound'
import ConsentBanner from './ConsentBanner'
import ProductView from './ProductView'
import StoreHeader from './StoreHeader'
import { pick } from './i18n'
import { useLang } from './useLang'

// Public landing page: /p/{slug} (published products only).
export default function ProductPage() {
  const { slug } = useParams()
  const location = useLocation()
  const { lang, t } = useLang()
  const product = useQuery({
    queryKey: ['store-product', slug],
    queryFn: () => api(`/public/products/${slug}`),
    // Refetch on focus only when the cached product is older than one minute,
    // so price and availability stay current without re-sending visits/Meta events.
    staleTime: 60_000,
    refetchOnWindowFocus: true,
  })
  const viewId = useId()

  // Capture ad-click attribution on product page loads; stored for the session.
  useEffect(() => {
    captureAttributionFromUrl(location.search)
  }, [slug, location.search])

  // One visit per product per browser session (statistics: visits and conversion rate).
  const productId = product.data?.id
  useEffect(() => {
    if (!productId) return
    const key = `vitrina.visited.${productId}`
    try {
      if (sessionStorage.getItem(key)) return
      sessionStorage.setItem(key, '1')
    } catch {
      // storage unavailable: count the visit anyway
    }
    api(`/public/products/${productId}/visits`, { method: 'POST' }).catch(() => {})
  }, [productId])

  let content
  const data = product.data
  const trackedProductId = data?.id
  const trackedName = data ? (pick(data.translations, lang)?.name ?? data.slug) : ''
  const trackedValue = data ? Number(data.price) : 0
  useEffect(() => {
    if (!trackedProductId) return undefined
    return trackProductView(viewId, {
      productId: trackedProductId,
      contentName: trackedName,
      value: trackedValue,
    })
  }, [viewId, trackedProductId, trackedName, trackedValue])

  if (product.data) {
    content = <ProductView product={product.data} />
  } else if (!product.isPending) {
    content = <NotFound variant="product" />
  } else {
    content = (
      <div className="min-h-screen bg-white text-slate-900">
        <StoreHeader />
        <div className="px-4 py-16 text-center">
          <p className="text-slate-500">{t('loading')}</p>
        </div>
      </div>
    )
  }

  return (
    <>
      <ConsentBanner />
      {content}
    </>
  )
}
