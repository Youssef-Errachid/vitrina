import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../../lib/api'
import { byLang, LANGS } from '../../lib/langs'
import { slugify } from '../../lib/format'
import { Button, Card, ErrorMessage, Field, inputClass, Loading, PageHeader } from '../ui'

const EMPTY = { id: null, slug: '', names: byLang(() => '') }

export default function CategoriesPage() {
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
        title="Categories"
        description="Group your products into categories shown across your storefront."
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
          <h2 className="font-medium text-slate-900">{form.id ? 'Edit category' : 'New category'}</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            {LANGS.map((l) => (
              <Field key={l.code} label={`Name (${l.label})`}>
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
          <Field label="Slug" hint="Lowercase letters, digits and dashes. Used in links.">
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
                From name
              </Button>
            </div>
          </Field>
          <ErrorMessage error={save.error} />
          <div className="flex gap-2">
            <Button type="submit" disabled={save.isPending}>
              {form.id ? 'Save changes' : 'Add category'}
            </Button>
            {form.id && (
              <Button variant="secondary" onClick={() => { setForm(EMPTY); save.reset() }}>
                Cancel
              </Button>
            )}
          </div>
        </form>
      </Card>

      <ErrorMessage error={categories.error ?? remove.error} />
      {categories.isPending ? (
        <Loading />
      ) : categories.data?.length === 0 ? (
        <p className="text-sm text-slate-500">No categories yet.</p>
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
                    Edit
                  </Button>
                  <Button
                    variant="danger"
                    disabled={remove.isPending}
                    onClick={() => {
                      if (confirm(`Delete the category "${c.names.en}"?`)) remove.mutate(c.id)
                    }}
                  >
                    Delete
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
