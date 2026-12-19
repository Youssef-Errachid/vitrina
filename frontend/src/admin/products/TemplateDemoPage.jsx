import { useParams } from 'react-router'
import ProductView from '../../store/ProductView'
import { demoProduct } from './demoProduct'

// /admin/templates/:code/demo — a template with sample content, for the template gallery.
export default function TemplateDemoPage() {
  const { code } = useParams()
  return <ProductView product={demoProduct(code)} preview banner={false} />
}
