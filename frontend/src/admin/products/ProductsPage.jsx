import { useRef } from 'react'
import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import { api } from '../../lib/api'
import { formatMAD } from '../../lib/format'
import { displayName } from '../../lib/langs'
import { useAdminLang } from '../adminLangContext'
import { ListSearch, ListSelect, Pagination, SortControls } from '../listControls'
import { useAdminListState, useClampPage, useScrollToTopOnPageChange } from '../listState'
import { ErrorMessage, PageHeader } from '../ui'


const BADGE_CLASS =
  'inline-flex items-center rounded-login-full border px-login-gutter-sm py-0.5 font-login-mono text-login-mono-sm'

export default function ProductsPage() {
  const { lang, t } = useAdminLang()
  const list = useAdminListState({
    defaultSort: 'id',
    defaultDir: 'desc',
    filters: { status: '', categoryId: '', templateId: '', showOnHome: '' },
  })
  const { q, search, setSearch, page, setPage, size, setSize, sort, dir, setSort, toggleDir, filters, setFilter } = list
  const listTopRef = useRef(null)

  const products = useQuery({
    queryKey: ['products', { q, page, size, sort, dir, lang, filters }],
    queryFn: () => {
      const query = new URLSearchParams({ page: String(page), size: String(size), lang, sort, dir })
      if (q) query.set('q', q)
      for (const [key, value] of Object.entries(filters)) {
        if (value) query.set(key, value)
      }
      return api(`/admin/products?${query.toString()}`)
    },
    placeholderData: keepPreviousData,
    refetchOnWindowFocus: true,
  })
  const categories = useQuery({
    queryKey: ['category-options'],
    queryFn: () => api('/admin/categories/options'),
    refetchOnWindowFocus: true,
  })
  const templates = useQuery({ queryKey: ['templates'], queryFn: () => api('/admin/templates'), refetchOnWindowFocus: true })
  const templateName = (code) => templates.data?.find((t) => t.code === code)?.name ?? code

  useClampPage(products, page, setPage)
  useScrollToTopOnPageChange(page, listTopRef)

  const items = products.data?.items ?? []
  const count = products.data?.totalItems
  const hasFilters = Boolean(q || Object.values(filters).some(Boolean))
  const sortOptions = [
    { value: 'id', label: t('sortId') },
    { value: 'name', label: t('sortName') },
    { value: 'price', label: t('sortPrice') },
    { value: 'status', label: t('sortStatus') },
  ]

  return (
    <div className="flex flex-col gap-login-gutter-lg">
      <PageHeader title={t('productsTitle')} description={t('productsDescription')}>
        {count !== undefined && (
          <span className="font-login-mono text-login-mono-sm text-login-warm-chestnut tabular-nums">
            {t('productCount', { count })}
          </span>
        )}
        <NewProductButton />
      </PageHeader>

      <div className="flex flex-wrap items-center gap-login-gutter-sm">
        <ListSearch
          value={search}
          onChange={setSearch}
          label={t('searchProducts')}
          placeholder={t('searchProductsPlaceholder')}
        />
        <ListSelect
          label={t('filterByStatus')}
          value={filters.status}
          onChange={(value) => setFilter('status', value)}
        >
          <option value="">{t('allStatuses')}</option>
          <option value="PUBLISHED">{t('published')}</option>
          <option value="DRAFT">{t('draft')}</option>
        </ListSelect>
        <ListSelect
          label={t('filterByCategory')}
          value={filters.categoryId}
          onChange={(value) => setFilter('categoryId', value)}
        >
          <option value="">{t('allCategories')}</option>
          {(categories.data ?? []).map((category) => (
            <option key={category.id} value={category.id}>
              {displayName(category.names, lang)}
            </option>
          ))}
        </ListSelect>
        <ListSelect
          label={t('filterByTemplate')}
          value={filters.templateId}
          onChange={(value) => setFilter('templateId', value)}
        >
          <option value="">{t('allTemplates')}</option>
          {(templates.data ?? []).map((template) => (
            <option key={template.id} value={template.id}>
              {template.name}
            </option>
          ))}
        </ListSelect>
        <ListSelect
          label={t('filterByHome')}
          value={filters.showOnHome}
          onChange={(value) => setFilter('showOnHome', value)}
        >
          <option value="">{t('all')}</option>
          <option value="true">{t('shownOnHome')}</option>
          <option value="false">{t('notOnHome')}</option>
        </ListSelect>
        <SortControls
          sort={sort}
          dir={dir}
          onSortChange={setSort}
          onToggleDir={toggleDir}
          options={sortOptions}
        />
      </div>

      <ErrorMessage
        error={products.error ?? categories.error ?? templates.error}
        className="rounded-login-md border border-login-error/30 bg-login-error/10 px-login-gutter-md py-login-gutter-sm font-login-body text-login-body-md text-login-error"
      />

      {products.isPending ? (
        <ProductsSkeleton label={t('loadingProducts')} />
      ) : items.length === 0 ? (
        <section className="flex flex-col items-center justify-center gap-login-gutter-sm rounded-login-lg border border-login-outline-variant bg-login-surface p-login-gutter-lg py-login-section text-center shadow-sm">
          <span
            className="material-symbols-outlined text-login-headline-md text-login-warm-chestnut"
            aria-hidden="true"
          >
            inventory_2
          </span>
          <p className="font-login-body text-login-body-md text-login-on-surface-variant">
            {hasFilters ? t('noProductsMatch') : t('noProducts')}
          </p>
          {!hasFilters && (
            <div className="mt-login-gutter-sm">
              <NewProductButton />
            </div>
          )}
        </section>
      ) : (
        <>
          <ul ref={listTopRef} className="scroll-mt-28 grid grid-cols-1 gap-login-gutter-lg md:grid-cols-2">
            {items.map((p) => (
              <li key={p.id} className="min-w-0">
                <ProductCard product={p} templateName={templateName} />
              </li>
            ))}
          </ul>
          <Pagination
            page={page}
            totalPages={products.data?.totalPages ?? 0}
            totalItems={products.data?.totalItems ?? 0}
            size={size}
            onPageChange={setPage}
            onSizeChange={setSize}
          />
        </>
      )}
    </div>
  )
}

function NewProductButton() {
  const { t } = useAdminLang()
  return (
    <Link
      to="/admin/products/new"
      className="inline-flex items-center justify-center gap-login-gutter-xs rounded-login-full bg-login-primary px-login-gutter-lg py-2.5 font-login-label text-login-label-lg text-login-on-primary shadow-sm transition-colors duration-login-state-change ease-login-state-change hover:bg-login-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-login-accent focus-visible:ring-offset-2 focus-visible:ring-offset-login-surface-container"
    >
      <span className="material-symbols-outlined text-login-title-lg" aria-hidden="true">
        add
      </span>
      <span>{t('newProduct')}</span>
    </Link>
  )
}

function ProductCard({ product, templateName }) {
  const { lang, t } = useAdminLang()
  const name = displayName(product.names, lang)
  const initial = name.trim().charAt(0).toUpperCase() || '?'
  const categoryName = displayName(product.categoryNames, lang)
  const meta = `${categoryName} · /p/${product.slug}`
  const published = product.status === 'PUBLISHED'
  const hasOldPrice =
    product.oldPrice !== null &&
    product.oldPrice !== undefined &&
    Number(product.oldPrice) > Number(product.price)

  return (
    <article className="relative flex items-start gap-login-gutter-md rounded-login-lg border border-login-outline-variant bg-login-surface p-login-gutter-lg shadow-sm transition-colors duration-login-state-change ease-login-state-change hover:border-login-accent focus-within:border-login-accent focus-within:ring-2 focus-within:ring-login-accent focus-within:ring-offset-2 focus-within:ring-offset-login-surface-container">
      {product.imageUrl ? (
        <img
          src={product.imageUrl}
          alt=""
          className="h-24 w-24 shrink-0 rounded-login-md border border-login-outline-variant object-cover"
        />
      ) : (
        <div
          aria-hidden="true"
          className="grid h-24 w-24 shrink-0 place-items-center rounded-login-md border border-login-outline-variant bg-login-surface-container-high font-login-display text-login-headline-lg text-login-warm-chestnut"
        >
          {initial}
        </div>
      )}

      <div className="flex min-w-0 flex-1 flex-col gap-login-gutter-xs pe-login-gutter-xl">
        <Link
          to={`/admin/products/${product.id}`}
          title={name}
          className="min-w-0 after:absolute after:inset-0 after:rounded-login-lg after:content-[''] focus-visible:outline-none"
        >
          <h2 className="truncate font-login-title text-login-title-lg text-login-on-surface">{name}</h2>
        </Link>

        <p className="flex flex-wrap items-baseline gap-login-gutter-sm">
          <span className="font-login-label text-login-label-lg text-login-on-surface tabular-nums">
            <bdi dir="ltr">{formatMAD(product.price)}</bdi>
          </span>
          {hasOldPrice && (
            <span className="font-login-body text-login-body-md text-login-warm-chestnut line-through tabular-nums">
              <bdi dir="ltr">{formatMAD(product.oldPrice)}</bdi>
            </span>
          )}
        </p>

        <p
          title={meta}
          className="truncate font-login-mono text-login-mono-sm text-login-on-surface-variant"
        >
          {meta}
        </p>

        <div className="mt-login-gutter-xs flex flex-wrap items-center gap-login-gutter-xs">
          <span
            className={`${BADGE_CLASS} ${
              published
                ? 'border-transparent bg-login-espresso text-login-ivory-cream'
                : 'border-login-muted-taupe bg-transparent text-login-warm-chestnut'
            }`}
          >
            {published ? t('published') : t('draft')}
          </span>
          {product.templateCode && (
            <span className={`${BADGE_CLASS} border-transparent bg-login-warm-sand text-login-espresso`}>
              {templateName(product.templateCode)}
            </span>
          )}
        </div>
      </div>

      <Link
        to={`/admin/products/${product.id}`}
        aria-label={t('editProductNamed', { name })}
        title={t('editProductNamed', { name })}
        className="absolute end-login-gutter-sm top-login-gutter-sm z-10 inline-flex h-9 w-9 items-center justify-center rounded-login-full text-login-on-surface transition-colors duration-login-state-change ease-login-state-change hover:bg-login-surface-container-high focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-login-accent"
      >
        <span className="material-symbols-outlined text-login-title-lg" aria-hidden="true">
          edit
        </span>
      </Link>
    </article>
  )
}

function ProductsSkeleton({ label }) {
  return (
    <div
      role="status"
      aria-label={label}
      className="grid grid-cols-1 gap-login-gutter-lg md:grid-cols-2"
    >
      {[0, 1, 2, 3].map((i) => (
        <div
          key={i}
          aria-hidden="true"
          className="flex items-start gap-login-gutter-md rounded-login-lg border border-login-outline-variant bg-login-surface-container-high p-login-gutter-lg shadow-sm motion-safe:animate-pulse"
        >
          <span className="h-24 w-24 shrink-0 rounded-login-md bg-login-surface/70"></span>
          <div className="flex min-w-0 flex-1 flex-col gap-login-gutter-sm">
            <span className="h-5 w-2/3 rounded-login-sm bg-login-surface/70"></span>
            <span className="h-4 w-24 rounded-login-sm bg-login-surface/70"></span>
            <span className="h-4 w-4/5 rounded-login-sm bg-login-surface/70"></span>
            <div className="flex gap-login-gutter-xs">
              <span className="h-5 w-20 rounded-login-full bg-login-surface/70"></span>
              <span className="h-5 w-24 rounded-login-full bg-login-surface/70"></span>
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}
