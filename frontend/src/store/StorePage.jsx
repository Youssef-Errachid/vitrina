import { useDeferredValue, useState } from 'react'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import { api } from '../lib/api'
import { pick } from './i18n'
import { Price } from './sections'
import StoreHeader from './StoreHeader'
import { useLang } from './useLang'

// Store at "/": search + category filter (cahier §4.1, wireframe "Store").
export default function StorePage() {
  const { lang, t } = useLang()
  const [search, setSearch] = useState('')
  const [categoryId, setCategoryId] = useState(null)
  const q = useDeferredValue(search.trim())

  const categories = useQuery({ queryKey: ['store-categories'], queryFn: () => api('/public/categories') })
  const products = useQuery({
    queryKey: ['store-products', categoryId, q],
    queryFn: () => {
      const params = new URLSearchParams()
      if (categoryId) params.set('categoryId', categoryId)
      if (q) params.set('q', q)
      return api(`/public/products?${params}`)
    },
    placeholderData: keepPreviousData,
  })

  const chip = (active) =>
    `shrink-0 rounded-full px-4 py-1.5 text-sm font-medium ${
      active ? 'bg-slate-900 text-white' : 'bg-white text-slate-700 ring-1 ring-slate-300'
    }`

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <StoreHeader />
      <main className="mx-auto max-w-5xl space-y-4 px-4 py-5">
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder={t('search')}
          className="w-full rounded-xl border border-slate-300 bg-white px-4 py-3 focus:border-slate-900 focus:outline-none"
        />
        <div className="flex gap-2 overflow-x-auto pb-1">
          <button type="button" className={chip(!categoryId)} onClick={() => setCategoryId(null)}>{t('all')}</button>
          {categories.data?.map((c) => (
            <button key={c.id} type="button" className={chip(categoryId === c.id)} onClick={() => setCategoryId(c.id)}>
              {pick(c.names, lang)}
            </button>
          ))}
        </div>

        {products.isPending ? (
          <p className="py-10 text-center text-slate-500">{t('loading')}</p>
        ) : products.data?.length === 0 ? (
          <p className="py-10 text-center text-slate-500">{t('noProducts')}</p>
        ) : (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            {products.data?.map((p) => (
              <li key={p.id}>
                <Link to={`/p/${p.slug}`} className="block overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-slate-200 hover:ring-slate-400">
                  {p.imageUrl ? (
                    <img src={p.imageUrl} alt="" loading="lazy" className="aspect-square w-full object-cover" />
                  ) : (
                    <div className="aspect-square w-full bg-slate-200" />
                  )}
                  <div className="space-y-1 p-3">
                    <p className="line-clamp-2 text-sm font-medium">{pick(p.names, lang)}</p>
                    <Price price={p.price} oldPrice={p.oldPrice} className="text-sm" />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  )
}
