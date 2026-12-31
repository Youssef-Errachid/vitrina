import { useRef, useState } from 'react'
import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../../lib/api'
import { byLang, displayName, LANGS } from '../../lib/langs'
import { slugify } from '../../lib/format'
import { useAdminLang } from '../adminLangContext'
import { adminLangLabel } from '../i18n'
import { invalidateAdminQueries } from '../invalidation'
import { ListSearch, Pagination, SortControls } from '../listControls'
import { useAdminListState, useClampPage, useScrollToTopOnPageChange } from '../listState'
import { Button, Card, ErrorMessage, Field, inputClass, Loading, PageHeader } from '../ui'

const EMPTY = { id: null, slug: '', names: byLang(() => '') }

export default function CategoriesPage() {
  const { lang, t } = useAdminLang()
  const queryClient = useQueryClient()
  const [form, setForm] = useState(EMPTY)
  const list = useAdminListState({ defaultSort: 'slug', defaultDir: 'asc' })
  const { q, search, setSearch, page, setPage, size, setSize, sort, dir, setSort, toggleDir } = list
  const listTopRef = useRef(null)

  const categories = useQuery({
    queryKey: ['categories', { q, page, size, sort, dir, lang }],
    queryFn: () => {
      const query = new URLSearchParams({
        page: String(page),
        size: String(size),
        lang,
        sort,
        dir,
      })
      if (q) query.set('q', q)
      return api(`/admin/categories?${query.toString()}`)
    },
    placeholderData: keepPreviousData,
    refetchOnWindowFocus: true,
  })

  useClampPage(categories, page, setPage)
  useScrollToTopOnPageChange(page, listTopRef)

  const save = useMutation({
    mutationFn: ({ id, slug, names }) =>
      id
        ? api(`/admin/categories/${id}`, { method: 'PUT', body: { slug, names } })
        : api('/admin/categories', { method: 'POST', body: { slug, names } }),
    onSuccess: () => {
      setForm(EMPTY)
      invalidateAdminQueries(queryClient)
    },
  })

  const remove = useMutation({
    mutationFn: (id) => api(`/admin/categories/${id}`, { method: 'DELETE' }),
    onSuccess: () => invalidateAdminQueries(queryClient),
  })

  function setName(lang, value) {
    setForm((f) => ({ ...f, names: { ...f.names, [lang]: value } }))
  }

  const items = categories.data?.items ?? []
  const count = categories.data?.totalItems
  const sortOptions = [
    { value: 'slug', label: t('sortSlug') },
    { value: 'name', label: t('sortName') },
    { value: 'productCount', label: t('sortProductCount') },
  ]

  return (
    <>
      <PageHeader title={t('categoriesTitle')} description={t('categoriesDescription')} className="mb-6">
        {count !== undefined && (
          <span className="font-login-mono text-login-mono-sm text-login-warm-chestnut tabular-nums">
            {t('categoryCount', { count })}
          </span>
        )}
      </PageHeader>

      <Card className="mb-6">
        <form
          className="space-y-4"
          onSubmit={(e) => {
            e.preventDefault()
            save.mutate(form)
          }}
        >
          <h2 className="font-medium text-slate-900">{form.id ? t('editCategory') : t('newCategory')}</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            {LANGS.map((l) => (
              <Field key={l.code} label={t('nameInLanguage', { language: adminLangLabel(t, l.code) })}>
                <input
                  required
                  maxLength={150}
                  dir={l.dir}
                  className={inputClass}
                  value={form.names[l.code]}
                  onChange={(e) => setName(l.code, e.target.value)}
                />
              </Field>
            ))}
          </div>
          <Field label={t('slug')} hint={t('slugHint')}>
            <div className="flex gap-2">
              <input
                required
                maxLength={150}
                pattern="[a-z0-9]+(-[a-z0-9]+)*"
                className={inputClass}
                value={form.slug}
                onChange={(e) => setForm((f) => ({ ...f, slug: e.target.value }))}
              />
              <Button variant="secondary" onClick={() => setForm((f) => ({ ...f, slug: slugify(f.names.en || f.names.fr) }))}>
                {t('fromName')}
              </Button>
            </div>
          </Field>
          <ErrorMessage error={save.error} />
          <div className="flex gap-2">
            <Button type="submit" disabled={save.isPending}>
              {form.id ? t('saveChanges') : t('addCategory')}
            </Button>
            {form.id && (
              <Button variant="secondary" onClick={() => { setForm(EMPTY); save.reset() }}>
                {t('cancel')}
              </Button>
            )}
          </div>
        </form>
      </Card>

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <ListSearch
          value={search}
          onChange={setSearch}
          label={t('searchCategories')}
          placeholder={t('searchCategoriesPlaceholder')}
        />
        <SortControls
          sort={sort}
          dir={dir}
          onSortChange={setSort}
          onToggleDir={toggleDir}
          options={sortOptions}
        />
      </div>

      <ErrorMessage error={categories.error ?? remove.error} />
      {categories.isPending ? (
        <Loading />
      ) : items.length === 0 ? (
        <p className="text-sm text-slate-500">
          {q ? t('noCategoriesMatch') : t('noCategories')}
        </p>
      ) : (
        <>
          <ul ref={listTopRef} className="scroll-mt-28 space-y-2">
            {items.map((c) => (
              <li key={c.id}>
                <Card className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <p className="font-medium text-slate-900">
                      {c.names.en} · {c.names.fr} · <span dir="rtl">{c.names.ar}</span>
                    </p>
                    <p className="text-xs text-slate-500">
                      /{c.slug} · {t('productCount', { count: c.productCount })}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="secondary"
                      onClick={() => {
                        setForm({ id: c.id, slug: c.slug, names: c.names })
                        save.reset()
                      }}
                    >
                      {t('edit')}
                    </Button>
                    <Button
                      variant="danger"
                      disabled={remove.isPending}
                      onClick={() => {
                        if (confirm(t('deleteCategoryConfirm', { name: displayName(c.names, lang) }))) remove.mutate(c.id)
                      }}
                    >
                      {t('delete')}
                    </Button>
                  </div>
                </Card>
              </li>
            ))}
          </ul>
          <div className="mt-4">
            <Pagination
              page={page}
              totalPages={categories.data?.totalPages ?? 0}
              totalItems={categories.data?.totalItems ?? 0}
              size={size}
              onPageChange={setPage}
              onSizeChange={setSize}
            />
          </div>
        </>
      )}
    </>
  )
}
