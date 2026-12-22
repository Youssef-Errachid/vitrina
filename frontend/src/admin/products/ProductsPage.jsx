import { useQuery } from '@tanstack/react-query'
import { Link } from 'react-router'
import { api } from '../../lib/api'
import { formatMAD } from '../../lib/format'
import { displayName } from '../../lib/langs'
import { ErrorMessage } from '../ui'

const BADGE_CLASS =
  'inline-flex items-center rounded-login-full border px-login-gutter-sm py-0.5 font-login-mono text-login-mono-sm'

export default function ProductsPage() {
  const products = useQuery({ queryKey: ['products'], queryFn: () => api('/admin/products') })
  const categories = useQuery({ queryKey: ['categories'], queryFn: () => api('/public/categories') })
  const templates = useQuery({ queryKey: ['templates'], queryFn: () => api('/admin/templates') })
  const categoryName = (id) => displayName(categories.data?.find((c) => c.id === id)?.names)
  const templateName = (code) => templates.data?.find((t) => t.code === code)?.name ?? code

  const count = products.data?.length

  return (
    <div className="flex flex-col gap-login-gutter-lg">
      <section className="flex flex-col justify-between gap-login-gutter-md border-b border-login-outline-variant pb-login-gutter-md sm:flex-row sm:items-end">
        <div className="flex flex-col gap-login-gutter-xs">
          <h1 className="font-login-headline text-login-headline-lg text-login-on-surface">Products</h1>
          <p className="font-login-body text-login-body-md text-login-on-surface-variant">
            Curate your storefront catalog, pricing and templates.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-login-gutter-md">
          {count !== undefined && (
            <span className="font-login-mono text-login-mono-sm text-login-warm-chestnut tabular-nums">
              {count} {count === 1 ? 'product' : 'products'}
            </span>
          )}
          <NewProductButton />
        </div>
      </section>

      <ErrorMessage
        error={products.error}
        className="rounded-login-md border border-login-error/30 bg-login-error/10 px-login-gutter-md py-login-gutter-sm font-login-body text-login-body-md text-login-error"
      />

      {products.isPending ? (
        <ProductsSkeleton />
      ) : products.data?.length === 0 ? (
        <section className="flex flex-col items-center justify-center gap-login-gutter-sm rounded-login-lg border border-login-outline-variant bg-login-surface p-login-gutter-lg py-login-section text-center shadow-sm">
          <span
            className="material-symbols-outlined text-login-headline-md text-login-warm-chestnut"
            aria-hidden="true"
          >
            inventory_2
          </span>
          <p className="font-login-body text-login-body-md text-login-on-surface-variant">
            No products yet.
          </p>
          <div className="mt-login-gutter-sm">
            <NewProductButton />
          </div>
        </section>
      ) : (
        <ul className="grid grid-cols-1 gap-login-gutter-lg md:grid-cols-2">
          {products.data?.map((p) => (
            <li key={p.id} className="min-w-0">
              <ProductCard product={p} categoryName={categoryName} templateName={templateName} />
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

function NewProductButton() {
  return (
    <Link
      to="/admin/products/new"
      className="inline-flex items-center justify-center gap-login-gutter-xs rounded-login-full bg-login-primary px-login-gutter-lg py-2.5 font-login-label text-login-label-lg text-login-on-primary shadow-sm transition-colors duration-login-state-change ease-login-state-change hover:bg-login-primary-container focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-login-accent focus-visible:ring-offset-2 focus-visible:ring-offset-login-surface-container"
    >
      <span className="material-symbols-outlined text-login-title-lg" aria-hidden="true">
        add
      </span>
      <span>New product</span>
    </Link>
  )
}

function ProductCard({ product, categoryName, templateName }) {
  const name = displayName(product.names)
  const initial = name.trim().charAt(0).toUpperCase() || '?'
  const meta = `${categoryName(product.categoryId)} · /p/${product.slug}`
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

      <div className="flex min-w-0 flex-1 flex-col gap-login-gutter-xs pr-login-gutter-xl">
        <Link
          to={`/admin/products/${product.id}`}
          title={name}
          className="min-w-0 after:absolute after:inset-0 after:rounded-login-lg after:content-[''] focus-visible:outline-none"
        >
          <h2 className="truncate font-login-title text-login-title-lg text-login-on-surface">{name}</h2>
        </Link>

        <p className="flex flex-wrap items-baseline gap-login-gutter-sm">
          <span className="font-login-label text-login-label-lg text-login-on-surface tabular-nums">
            {formatMAD(product.price)}
          </span>
          {hasOldPrice && (
            <span className="font-login-body text-login-body-md text-login-warm-chestnut line-through tabular-nums">
              {formatMAD(product.oldPrice)}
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
            {published ? 'Published' : 'Draft'}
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
        aria-label={`Edit ${name}`}
        title={`Edit ${name}`}
        className="absolute right-login-gutter-sm top-login-gutter-sm z-10 inline-flex h-9 w-9 items-center justify-center rounded-login-full text-login-on-surface transition-colors duration-login-state-change ease-login-state-change hover:bg-login-surface-container-high focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-login-accent"
      >
        <span className="material-symbols-outlined text-login-title-lg" aria-hidden="true">
          edit
        </span>
      </Link>
    </article>
  )
}

function ProductsSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading products"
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
