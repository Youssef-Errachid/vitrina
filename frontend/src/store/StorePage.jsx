import { useDeferredValue, useState } from 'react'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Link, useSearchParams } from 'react-router'
import { api } from '../lib/api'
import { pick } from './i18n'
import StoreHeader from './StoreHeader'
import { useLang } from './useLang'

const GRID_CLASS = 'grid grid-cols-2 gap-5 sm:gap-6 md:grid-cols-3 lg:grid-cols-4'

const PILL_FOCUS_CLASS =
  'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-login-accent focus-visible:ring-offset-2 focus-visible:ring-offset-login-surface-container'

// Store at "/shop": search + category filter (cahier §4.1, wireframe "Store").
// Filters live in the URL so reloading and shared links keep the same view.
export default function StorePage() {
  const { lang, t } = useLang()
  const [searchParams, setSearchParams] = useSearchParams()
  const qParam = searchParams.get('q') ?? ''
  const categoryParam = searchParams.get('categoryId')
  const parsedCategory = categoryParam ? Number(categoryParam) : null
  const categoryId = Number.isFinite(parsedCategory) ? parsedCategory : null
  const [search, setSearch] = useState(qParam)
  const q = useDeferredValue(search.trim())

  const updateParams = (updates) => {
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        for (const [key, value] of Object.entries(updates)) {
          if (value === null || value === undefined || value === '') next.delete(key)
          else next.set(key, String(value))
        }
        return next
      },
      { replace: true },
    )
  }

  const setCategoryId = (id) => updateParams({ categoryId: id })

  const onSearchChange = (value) => {
    // Keep the URL in sync without stripping spaces mid-typing.
    setSearch(value)
    updateParams({ q: value })
  }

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

  const categoryName = (id) => pick(categories.data?.find((c) => c.id === id)?.names, lang)

  const chip = (active) =>
    `shrink-0 whitespace-nowrap rounded-login-full border px-4 py-1.5 font-login-label text-login-label-lg transition-colors duration-login-state-change ease-login-state-change ${PILL_FOCUS_CLASS} ${
      active
        ? 'border-login-espresso bg-login-espresso text-login-ivory-cream'
        : 'border-login-outline-variant bg-login-surface text-login-espresso hover:border-login-accent'
    }`

  const clearFilters = () => {
    setSearch('')
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev)
        next.delete('q')
        next.delete('categoryId')
        return next
      },
      { replace: true },
    )
  }

  const count = products.data?.length

  return (
    <div className="min-h-screen bg-login-surface-container font-login-body text-login-espresso">
      <StoreHeader />

      <main className="mx-auto max-w-6xl px-4 py-8 sm:py-10">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between sm:gap-6">
          <div className="text-start">
            <h1 className="font-login-headline text-login-display-lg-mobile text-login-espresso sm:text-login-headline-lg">
              {t('storeTitle')}
            </h1>
            <p className="mt-2 max-w-2xl font-login-body text-login-body-md text-login-roasted-umber">
              {t('storeSubtitle')}
            </p>
          </div>
          {count !== undefined && !products.isError && (
            <p
              className="shrink-0 whitespace-nowrap font-login-mono text-login-mono-sm tabular-nums text-login-warm-chestnut"
              aria-live="polite"
            >
              {t('itemsCount', { count })}
            </p>
          )}
        </div>

        <div className="mt-6">
          <div className="relative">
            <label htmlFor="store-search" className="sr-only">
              {t('searchLabel')}
            </label>
            <span
              className="pointer-events-none absolute start-4 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            >
              <span className="material-symbols-outlined text-login-title-lg text-login-warm-chestnut">
                search
              </span>
            </span>
            <input
              id="store-search"
              type="search"
              value={search}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder={t('search')}
              className="h-11 w-full rounded-login-full border border-login-muted-taupe bg-login-surface ps-12 pe-4 font-login-body text-login-body-md text-login-espresso placeholder:text-login-warm-chestnut transition-colors duration-login-state-change ease-login-state-change focus:border-login-accent focus:outline-none focus:ring-1 focus:ring-login-accent"
            />
          </div>

          <div
            role="group"
            aria-label={t('categories')}
            className="mt-4 flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:flex-wrap md:overflow-visible md:pb-0"
          >
            <button
              type="button"
              className={chip(!categoryId)}
              aria-pressed={!categoryId}
              onClick={() => setCategoryId(null)}
            >
              {t('all')}
            </button>
            {categories.data?.map((c) => (
              <button
                key={c.id}
                type="button"
                className={chip(categoryId === c.id)}
                aria-pressed={categoryId === c.id}
                onClick={() => setCategoryId(c.id)}
              >
                {pick(c.names, lang)}
              </button>
            ))}
          </div>

          <div className="mt-4 h-px w-full bg-login-outline-variant" aria-hidden="true" />
        </div>

        <div className="mt-6">
          {products.isPending ? (
            <StoreSkeleton label={t('loading')} />
          ) : products.isError ? (
            <section
              role="alert"
              className="flex flex-col items-center justify-center gap-4 py-16 text-center"
            >
              <p className="font-login-body text-login-body-md text-login-error">{t('errorGeneric')}</p>
              <button
                type="button"
                onClick={() => products.refetch()}
                className={`rounded-login-full border border-login-muted-taupe bg-login-surface px-4 py-2 font-login-label text-login-label-lg text-login-espresso transition-colors duration-login-state-change ease-login-state-change hover:bg-login-surface-container-high ${PILL_FOCUS_CLASS}`}
              >
                {t('retry')}
              </button>
            </section>
          ) : products.data?.length === 0 ? (
            <section className="flex flex-col items-center justify-center gap-4 py-16 text-center">
              <span
                className="material-symbols-outlined text-login-display-lg text-login-warm-chestnut"
                aria-hidden="true"
              >
                search_off
              </span>
              <p className="font-login-body text-login-body-md text-login-roasted-umber">{t('noResults')}</p>
              <button
                type="button"
                onClick={clearFilters}
                className={`rounded-login-full bg-login-espresso px-4 py-2 font-login-label text-login-label-lg text-login-ivory-cream transition-colors duration-login-state-change ease-login-state-change hover:bg-login-primary-container ${PILL_FOCUS_CLASS}`}
              >
                {t('clearFilters')}
              </button>
            </section>
          ) : (
            <ul className={GRID_CLASS}>
              {products.data?.map((p) => (
                <li key={p.id} className="min-w-0">
                  <ProductCard product={p} categoryName={categoryName(p.categoryId)} lang={lang} />
                </li>
              ))}
            </ul>
          )}
        </div>
      </main>
    </div>
  )
}

function ProductCard({ product, categoryName, lang }) {
  const { money } = useLang()
  const name = pick(product.names, lang) ?? ''
  const initial = name.trim().charAt(0).toUpperCase()
  const hasDiscount =
    product.oldPrice !== null &&
    product.oldPrice !== undefined &&
    Number(product.oldPrice) > Number(product.price)
  const discount = hasDiscount
    ? Math.round((1 - Number(product.price) / Number(product.oldPrice)) * 100)
    : 0

  return (
    <Link
      to={`/p/${product.slug}`}
      className={`group flex h-full flex-col overflow-hidden rounded-login-xl border border-login-outline-variant bg-login-surface transition-[transform,border-color] duration-300 ease-out hover:-translate-y-0.5 hover:border-login-accent motion-reduce:transition-none motion-reduce:hover:translate-y-0 ${PILL_FOCUS_CLASS}`}
    >
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-login-surface-container-high">
        {product.imageUrl ? (
          <img
            src={product.imageUrl}
            alt=""
            loading="lazy"
            className="h-full w-full object-cover transition-transform duration-300 ease-out group-hover:scale-[1.04] motion-reduce:transition-none motion-reduce:group-hover:scale-100"
          />
        ) : (
          <div
            aria-hidden="true"
            className="flex h-full w-full items-center justify-center font-login-display text-login-display-lg text-login-warm-chestnut"
          >
            {initial}
          </div>
        )}
        {hasDiscount && (
          <span className="absolute start-3 top-3 inline-flex rounded-login-full bg-login-espresso px-2.5 py-1 font-login-mono text-login-mono-sm tabular-nums text-login-ivory-cream">
            <span dir="ltr">-{discount}%</span>
          </span>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        {categoryName && (
          <p className="font-login-label text-login-label-sm uppercase text-login-warm-chestnut">
            {categoryName}
          </p>
        )}
        <h2
          title={name}
          className="mt-1 line-clamp-2 font-login-title text-login-title-lg font-semibold text-login-espresso"
        >
          {name}
        </h2>

        <div className="mt-auto pt-3">
          <div className="h-px w-full bg-login-outline-variant" aria-hidden="true" />
          <div className="mt-3 flex flex-wrap items-baseline gap-x-2 gap-y-1">
            <span
              dir="ltr"
              className="font-login-mono text-login-body-md tabular-nums text-login-espresso"
            >
              {money(product.price)}
            </span>
            {hasDiscount && (
              <span
                dir="ltr"
                className="font-login-mono text-login-mono-sm line-through tabular-nums text-login-warm-chestnut"
              >
                {money(product.oldPrice)}
              </span>
            )}
          </div>
        </div>
      </div>
    </Link>
  )
}

function StoreSkeleton({ label }) {
  return (
    <div role="status" aria-label={label} className={GRID_CLASS}>
      {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
        <div
          key={i}
          aria-hidden="true"
          className="overflow-hidden rounded-login-xl border border-login-outline-variant bg-login-surface motion-safe:animate-pulse"
        >
          <div className="aspect-[4/3] w-full bg-login-surface-container-high" />
          <div className="space-y-3 p-4">
            <div className="h-3 w-16 rounded-login-full bg-login-surface-container-high" />
            <div className="space-y-2">
              <div className="h-4 w-full rounded-login-sm bg-login-surface-container-high" />
              <div className="h-4 w-2/3 rounded-login-sm bg-login-surface-container-high" />
            </div>
            <div className="h-px w-full bg-login-outline-variant" />
            <div className="flex items-baseline gap-3">
              <div className="h-4 w-20 rounded-login-sm bg-login-surface-container-high" />
              <div className="h-3 w-14 rounded-login-sm bg-login-surface-container-high" />
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}
