import { useQuery } from '@tanstack/react-query'
import { Link, useParams } from 'react-router'
import { api } from '../../lib/api'
import { ErrorMessage, Loading, PageHeader } from '../ui'
import MediaManager from './MediaManager'
import ProductEditor from './ProductEditor'

// Loads everything the form needs, then mounts the editor once (keyed by product id).
export default function ProductFormPage() {
  const { id } = useParams()
  const categories = useQuery({ queryKey: ['categories'], queryFn: () => api('/public/categories') })
  const templates = useQuery({ queryKey: ['templates'], queryFn: () => api('/admin/templates') })
  const product = useQuery({
    queryKey: ['product', id],
    queryFn: () => api(`/admin/products/${id}`),
    enabled: Boolean(id),
  })

  const error = categories.error ?? templates.error ?? product.error
  const loading = categories.isPending || templates.isPending || (id && product.isPending)

  return (
    <>
      <PageHeader title={id ? 'Edit product' : 'New product'}>
        <Link to="/admin/products" className="text-sm text-slate-600 hover:text-slate-900">
          ← All products
        </Link>
      </PageHeader>
      <ErrorMessage error={error} />
      {!error && loading && <Loading />}
      {!error && !loading && (
        <div className="space-y-6">
          {categories.data.length === 0 ? (
            <p className="text-sm text-slate-600">
              Create a category first: <Link className="underline" to="/admin/categories">Categories</Link>.
            </p>
          ) : (
            <ProductEditor
              key={id ?? 'new'}
              product={product.data}
              categories={categories.data}
              templates={templates.data}
            />
          )}
          {id && <MediaManager productId={id} media={product.data.media} />}
        </div>
      )}
    </>
  )
}
