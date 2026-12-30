import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../../lib/api'
import { byLang, displayName, LANGS } from '../../lib/langs'
import { slugify } from '../../lib/format'
import { useAdminLang } from '../adminLangContext'
import { adminLangLabel } from '../i18n'
import { Button, Card, ErrorMessage, Field, inputClass, Loading, PageHeader } from '../ui'

const EMPTY = { id: null, slug: '', names: byLang(() => '') }

export default function CategoriesPage() {
  const { lang, t } = useAdminLang()
  const queryClient = useQueryClient()
  const [form, setForm] = useState(EMPTY)
  const categories = useQuery({ queryKey: ['categories'], queryFn: () => api('/public/categories') })

  const save = useMutation({
    mutationFn: ({ id, slug, names }) =>
      id
        ? api(`/admin/categories/${id}`, { method: 'PUT', body: { slug, names } })
        : api('/admin/categories', { method: 'POST', body: { slug, names } }),
    onSuccess: () => {
      setForm(EMPTY)
      queryClient.invalidateQueries({ queryKey: ['categories'] })
    },
  })

  const remove = useMutation({
    mutationFn: (id) => api(`/admin/categories/${id}`, { method: 'DELETE' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['categories'] }),
  })

  function setName(lang, value) {
    setForm((f) => ({ ...f, names: { ...f.names, [lang]: value } }))
  }

  return (
    <>
      <PageHeader
        title={t('categoriesTitle')}
        description={t('categoriesDescription')}
        className="mb-6"
      />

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

      <ErrorMessage error={categories.error ?? remove.error} />
      {categories.isPending ? (
        <Loading />
      ) : categories.data?.length === 0 ? (
        <p className="text-sm text-slate-500">{t('noCategories')}</p>
      ) : (
        <ul className="space-y-2">
          {categories.data?.map((c) => (
            <li key={c.id}>
              <Card className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-medium text-slate-900">
                    {c.names.en} · {c.names.fr} · <span dir="rtl">{c.names.ar}</span>
                  </p>
                  <p className="text-xs text-slate-500">/{c.slug}</p>
                </div>
                <div className="flex gap-2">
                  <Button variant="secondary" onClick={() => { setForm(c); save.reset() }}>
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
      )}
    </>
  )
}
