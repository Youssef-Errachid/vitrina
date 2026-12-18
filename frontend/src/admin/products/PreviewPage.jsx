import { useQuery } from '@tanstack/react-query'
import { useParams } from 'react-router'
import { api } from '../../lib/api'
import ProductView from '../../store/ProductView'
import { ErrorMessage, Loading } from '../ui'

// Shows a product (draft or published) with its template, order form disabled.
export default function PreviewPage() {
  const { id } = useParams()
  const product = useQuery({ queryKey: ['product', id], queryFn: () => api(`/admin/products/${id}`) })
  if (product.error) return <div className="p-4"><ErrorMessage error={product.error} /></div>
  if (!product.data) return <Loading />
  return <ProductView product={product.data} preview />
}
