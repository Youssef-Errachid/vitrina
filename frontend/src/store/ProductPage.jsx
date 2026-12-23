import { useEffect } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Link, useParams } from 'react-router'
import { api } from '../lib/api'
import ProductView from './ProductView'
import StoreHeader from './StoreHeader'
import { useLang } from './useLang'

// Public landing page: /p/{slug} (published products only).
export default function ProductPage() {
  const { slug } = useParams()
  const { t } = useLang()
  const product = useQuery({ queryKey: ['store-product', slug], queryFn: () => api(`/public/products/${slug}`) })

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

  if (product.data) return <ProductView product={product.data} />

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <StoreHeader />
      <div className="px-4 py-16 text-center">
        {product.isPending ? (
          <p className="text-slate-500">{t('loading')}</p>
        ) : (
          <>
            <p className="text-lg font-medium">{t('notFound')}</p>
            <Link to="/shop" className="mt-4 inline-block underline">{t('explore')}</Link>
          </>
        )}
      </div>
    </div>
  )
}
