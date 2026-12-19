import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import { api } from '../../lib/api'
import { formatMAD } from '../../lib/format'
import { displayName } from '../../lib/langs'
import { Card, ErrorMessage, Loading, PageHeader } from '../ui'

export default function ProductsPage() {
  const products = useQuery({ queryKey: ['products'], queryFn: () => api('/admin/products') })
  const categories = useQuery({ queryKey: ['categories'], queryFn: () => api('/public/categories') })
  const templates = useQuery({ queryKey: ['templates'], queryFn: () => api('/admin/templates') })
  const categoryName = (id) => displayName(categories.data?.find((c) => c.id === id)?.names)
  const templateName = (code) => templates.data?.find((t) => t.code === code)?.name ?? code

  return (
    <>
      <PageHeader title="Products">
        <Link to="/admin/products/new" className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700">
          New product
        </Link>
      </PageHeader>

      <ErrorMessage error={products.error} />
      {products.isPending ? (
        <Loading />
      ) : products.data?.length === 0 ? (
        <p className="text-sm text-slate-500">No products yet. Create your first one.</p>
      ) : (
        <ul className="grid gap-3 sm:grid-cols-2">
          {products.data?.map((p) => (
            <li key={p.id}>
              <Link to={`/admin/products/${p.id}`} className="block">
                <Card className="flex gap-4 hover:ring-slate-400">
                  {p.imageUrl ? (
                    <img src={p.imageUrl} alt="" className="h-20 w-20 shrink-0 rounded-lg object-cover" />
                  ) : (
                    <div className="grid h-20 w-20 shrink-0 place-items-center rounded-lg bg-slate-100 text-xs text-slate-400">
                      No image
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="truncate font-medium text-slate-900">{displayName(p.names)}</p>
                    <p className="text-sm text-slate-700">
                      {formatMAD(p.price)}
                      {p.oldPrice && <span className="ml-2 text-slate-400 line-through">{formatMAD(p.oldPrice)}</span>}
                    </p>
                    <p className="text-xs text-slate-500">{categoryName(p.categoryId)} · /p/{p.slug}</p>
                    <div className="mt-1 flex flex-wrap gap-1.5">
                      <span
                        className={`inline-block rounded-full px-2 py-0.5 text-xs font-semibold ${
                          p.status === 'PUBLISHED' ? 'bg-green-100 text-green-800' : 'bg-slate-200 text-slate-700'
                        }`}
                      >
                        {p.status === 'PUBLISHED' ? 'Published' : 'Draft'}
                      </span>
                      {p.templateCode && (
                        <span className="inline-block rounded-full bg-indigo-50 px-2 py-0.5 text-xs font-medium text-indigo-800">
                          {templateName(p.templateCode)}
                        </span>
                      )}
                    </div>
                  </div>
                </Card>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}

