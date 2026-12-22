import { useEffect, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../../lib/api'
import { ErrorMessage } from '../ui'
import { MAX_IMAGES } from './productForm'
import { CARD_CLASS, ERROR_CLASS, OUTLINED_PILL_CLASS, WizardButton } from './wizardUi'

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const VIDEO_TYPES = ['video/mp4', 'video/webm', 'video/quicktime']
const MAX_IMAGE_MB = 10
const MAX_VIDEO_MB = 50

const REPLACE_LABEL_CLASS =
  'inline-flex h-8 cursor-pointer items-center justify-center rounded-login-md border border-login-outline-variant bg-login-surface text-login-on-surface transition-colors duration-login-state-change ease-login-state-change hover:bg-login-surface-container-high focus-within:ring-2 focus-within:ring-login-accent'

// Step 3 — images (1 to 5, the first is the main image) and optional videos.
// Media belong to the product, so every template shows the same files.
export default function MediaManager({ productId, media }) {
  const queryClient = useQueryClient()
  const images = media.filter((m) => m.type === 'IMAGE')
  const videos = media.filter((m) => m.type === 'VIDEO')
  const [pending, setPending] = useState([]) // local previews while uploading: { key, url }
  const [notice, setNotice] = useState(null)
  const [replacing, setReplacing] = useState(null) // media id being replaced

  useEffect(() => () => pending.forEach((p) => URL.revokeObjectURL(p.url)), [pending])

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['product', String(productId)] })
    queryClient.invalidateQueries({ queryKey: ['products'] })
  }

  const send = (file, path = `/admin/products/${productId}/media`) => {
    const formData = new FormData()
    formData.append('file', file)
    return api(path, { method: 'POST', formData })
  }

  const upload = useMutation({
    mutationFn: async (files) => {
      for (const file of files) await send(file)
    },
    onSettled: () => {
      setPending([])
      refresh()
    },
  })

  const replace = useMutation({
    mutationFn: ({ mediaId, file }) => send(file, `/admin/products/${productId}/media/${mediaId}`),
    onSettled: () => {
      setReplacing(null)
      refresh()
    },
  })

  const reorder = useMutation({
    mutationFn: (ids) => api(`/admin/products/${productId}/media/order`, { method: 'PUT', body: { ids } }),
    onSuccess: refresh,
  })

  const remove = useMutation({
    mutationFn: (mediaId) => api(`/admin/products/${productId}/media/${mediaId}`, { method: 'DELETE' }),
    onSuccess: refresh,
  })

  const busy = upload.isPending || replace.isPending || reorder.isPending || remove.isPending
  const free = MAX_IMAGES - images.length

  function check(file, types, maxMb, label) {
    if (!types.includes(file.type)) return `${file.name}: ${label} must be ${types === IMAGE_TYPES ? 'JPEG, PNG or WebP' : 'MP4, WebM or MOV'}.`
    if (file.size > maxMb * 1024 * 1024) return `${file.name}: ${label} must be at most ${maxMb} MB.`
    return null
  }

  // Keeps the valid files, at most the free slots; explains anything left out.
  function addImages(fileList) {
    const files = [...fileList]
    const problems = files.map((f) => check(f, IMAGE_TYPES, MAX_IMAGE_MB, 'Images')).filter(Boolean)
    const valid = files.filter((f) => !check(f, IMAGE_TYPES, MAX_IMAGE_MB, 'Images'))
    const accepted = valid.slice(0, free)
    if (valid.length > free) {
      problems.push(`A product can have at most ${MAX_IMAGES} images: ${valid.length - free} not added. Remove or replace one first.`)
    }
    setNotice(problems.length ? problems.join(' ') : null)
    if (accepted.length === 0) return
    setPending(accepted.map((f, i) => ({ key: `${Date.now()}-${i}`, url: URL.createObjectURL(f) })))
    upload.mutate(accepted)
  }

  function addVideos(fileList) {
    const files = [...fileList]
    const problems = files.map((f) => check(f, VIDEO_TYPES, MAX_VIDEO_MB, 'Videos')).filter(Boolean)
    setNotice(problems.length ? problems.join(' ') : null)
    const valid = files.filter((f) => !check(f, VIDEO_TYPES, MAX_VIDEO_MB, 'Videos'))
    if (valid.length) upload.mutate(valid)
  }

  function replaceImage(mediaId, file) {
    const problem = check(file, IMAGE_TYPES, MAX_IMAGE_MB, 'Images')
    setNotice(problem)
    if (problem) return
    setReplacing(mediaId)
    replace.mutate({ mediaId, file })
  }

  // Images keep their order among themselves; videos stay after them.
  function moveImage(index, delta) {
    const ids = images.map((m) => m.id)
    const target = index + delta
    ;[ids[index], ids[target]] = [ids[target], ids[index]]
    reorder.mutate([...ids, ...videos.map((v) => v.id)])
  }

  return (
    <div className="flex flex-col gap-login-gutter-lg">
      <section className={`${CARD_CLASS} flex flex-col gap-login-gutter-md`}>
        <div className="flex flex-wrap items-start justify-between gap-login-gutter-md">
          <div className="flex max-w-2xl flex-col gap-login-gutter-xs">
            <h2 className="font-login-headline text-login-headline-md text-login-on-surface">Product images</h2>
            <p className="font-login-body text-login-body-md text-login-on-surface-variant">
              1 to {MAX_IMAGES} images · JPEG, PNG or WebP up to {MAX_IMAGE_MB} MB. Image 1 is the main image, the others
              form the gallery. Every template uses these same images. ← → reorder, ↻ replaces, ✕ removes.
            </p>
          </div>
          <span
            className={`inline-flex shrink-0 items-center gap-login-gutter-xs rounded-login-full border px-login-gutter-md py-login-gutter-xs font-login-mono text-login-mono-sm tabular-nums ${
              images.length === 0
                ? 'border-login-accent bg-login-warm-sand text-login-espresso'
                : 'border-login-outline-variant bg-login-surface-container text-login-warm-chestnut'
            }`}
          >
            {images.length === 0 && <span className="h-1.5 w-1.5 rounded-login-full bg-login-accent" aria-hidden="true" />}
            {images.length} / {MAX_IMAGES}
          </span>
        </div>

        <ErrorMessage error={notice ?? upload.error ?? replace.error ?? reorder.error ?? remove.error} className={ERROR_CLASS} />

        <ul className="grid grid-cols-2 gap-login-gutter-md sm:grid-cols-3 lg:grid-cols-5">
          {images.map((m, i) => (
            <li
              key={m.id}
              className={`flex flex-col overflow-hidden rounded-login-lg border bg-login-surface shadow-sm ${
                i === 0 ? 'border-2 border-login-espresso' : 'border-login-outline-variant'
              }`}
            >
              <div className="relative">
                <img
                  src={m.url}
                  alt={`Image ${i + 1}`}
                  className={`aspect-square w-full object-cover ${replacing === m.id ? 'opacity-40' : ''}`}
                />
                <span
                  className={`absolute start-2 top-2 rounded-login-full px-login-gutter-sm py-0.5 font-login-mono text-login-mono-sm ${
                    i === 0
                      ? 'bg-login-espresso text-login-ivory-cream'
                      : 'border border-login-outline-variant bg-login-surface/90 text-login-on-surface'
                  }`}
                >
                  {i === 0 ? 'Main image' : `Image ${i + 1}`}
                </span>
                {replacing === m.id && (
                  <span className="absolute inset-0 grid place-items-center bg-login-surface/40 font-login-label text-login-label-lg text-login-on-surface">
                    Replacing…
                  </span>
                )}
              </div>
              <div className="grid grid-cols-4 gap-1 border-t border-login-outline-variant bg-login-surface-container p-1">
                <WizardButton
                  variant="icon"
                  className="h-8 w-full rounded-login-md"
                  aria-label="Move earlier"
                  title="Move earlier"
                  disabled={busy || i === 0}
                  onClick={() => moveImage(i, -1)}
                >
                  <span className="material-symbols-outlined text-login-body-lg" aria-hidden="true">
                    arrow_back
                  </span>
                </WizardButton>
                <label
                  title="Replace this image"
                  className={`${REPLACE_LABEL_CLASS} ${busy ? 'pointer-events-none opacity-40' : ''}`}
                >
                  <span className="material-symbols-outlined text-login-body-lg" aria-hidden="true">
                    refresh
                  </span>
                  <span className="sr-only">Replace image {i + 1}</span>
                  <input
                    type="file"
                    accept={IMAGE_TYPES.join(',')}
                    className="sr-only"
                    disabled={busy}
                    onChange={(e) => {
                      const file = e.target.files[0]
                      e.target.value = ''
                      if (file) replaceImage(m.id, file)
                    }}
                  />
                </label>
                <WizardButton
                  variant="iconDanger"
                  className="h-8 w-full rounded-login-md"
                  aria-label="Remove image"
                  title="Remove"
                  disabled={busy}
                  onClick={() => {
                    if (
                      confirm(
                        images.length === 1
                          ? 'Remove the only image? The product cannot be published without one.'
                          : 'Remove this image?',
                      )
                    )
                      remove.mutate(m.id)
                  }}
                >
                  <span className="material-symbols-outlined text-login-body-lg" aria-hidden="true">
                    close
                  </span>
                </WizardButton>
                <WizardButton
                  variant="icon"
                  className="h-8 w-full rounded-login-md"
                  aria-label="Move later"
                  title="Move later"
                  disabled={busy || i === images.length - 1}
                  onClick={() => moveImage(i, 1)}
                >
                  <span className="material-symbols-outlined text-login-body-lg" aria-hidden="true">
                    arrow_forward
                  </span>
                </WizardButton>
              </div>
            </li>
          ))}

          {pending.map((p) => (
            <li
              key={p.key}
              className="relative overflow-hidden rounded-login-lg border border-login-outline-variant bg-login-surface"
            >
              <img src={p.url} alt="" className="aspect-square w-full object-cover opacity-50" />
              <span className="absolute inset-0 grid place-items-center bg-login-surface/40 font-login-label text-login-label-lg text-login-on-surface">
                Uploading…
              </span>
            </li>
          ))}

          {Array.from({ length: Math.max(0, free - pending.length) }, (_, i) => (
            <li key={`slot-${i}`}>
              <label
                className={`grid aspect-square cursor-pointer place-items-center rounded-login-lg border-2 border-dashed p-login-gutter-sm text-center transition-colors duration-login-state-change ease-login-state-change focus-within:ring-2 focus-within:ring-login-accent ${
                  i === 0
                    ? 'border-login-muted-taupe bg-login-surface-container text-login-on-surface hover:border-login-accent hover:bg-login-surface'
                    : 'border-login-outline-variant bg-login-surface text-login-warm-chestnut hover:border-login-accent hover:text-login-on-surface'
                } ${busy ? 'pointer-events-none opacity-40' : ''}`}
              >
                <span className="flex flex-col items-center gap-login-gutter-xs">
                  <span className="material-symbols-outlined text-login-headline-md" aria-hidden="true">
                    add
                  </span>
                  <span className="font-login-label text-login-label-sm">
                    {images.length + pending.length + i === 0 ? 'Add main image' : 'Add image'}
                  </span>
                </span>
                <input
                  type="file"
                  accept={IMAGE_TYPES.join(',')}
                  multiple
                  className="sr-only"
                  disabled={busy}
                  onChange={(e) => {
                    const files = e.target.files
                    if (files.length) addImages(files)
                    e.target.value = ''
                  }}
                />
              </label>
            </li>
          ))}
        </ul>
        {images.length === MAX_IMAGES && (
          <p className="font-login-body text-login-body-md text-login-warm-chestnut">
            All {MAX_IMAGES} slots are used. Use ↻ to replace an image.
          </p>
        )}
      </section>

      <section className={`${CARD_CLASS} flex flex-col gap-login-gutter-md`}>
        <div className="flex flex-wrap items-start justify-between gap-login-gutter-md">
          <div className="flex max-w-2xl flex-col gap-login-gutter-xs">
            <h2 className="font-login-headline text-login-headline-md text-login-on-surface">
              Videos{' '}
              <span className="font-login-body text-login-body-md text-login-warm-chestnut">(optional)</span>
            </h2>
            <p className="font-login-body text-login-body-md text-login-on-surface-variant">
              MP4, WebM or MOV up to {MAX_VIDEO_MB} MB. Shown after the images.
            </p>
          </div>
          <label
            className={`${OUTLINED_PILL_CLASS} cursor-pointer focus-within:ring-2 focus-within:ring-login-accent focus-within:ring-offset-2 focus-within:ring-offset-login-surface ${
              busy ? 'pointer-events-none opacity-40' : ''
            }`}
          >
            <span className="material-symbols-outlined text-login-body-lg" aria-hidden="true">
              add
            </span>
            <span>Upload video</span>
            <input
              type="file"
              accept={VIDEO_TYPES.join(',')}
              multiple
              className="sr-only"
              disabled={busy}
              onChange={(e) => {
                const files = e.target.files
                if (files.length) addVideos(files)
                e.target.value = ''
              }}
            />
          </label>
        </div>
        {videos.length === 0 ? (
          <div className="flex flex-col items-center justify-center gap-login-gutter-xs rounded-login-md border border-dashed border-login-outline-variant bg-login-surface-container px-login-gutter-lg py-login-gutter-lg text-center">
            <span className="material-symbols-outlined text-login-headline-md text-login-warm-chestnut" aria-hidden="true">
              videocam
            </span>
            <p className="font-login-body text-login-body-md text-login-on-surface-variant">No videos.</p>
          </div>
        ) : (
          <ul className="grid grid-cols-2 gap-login-gutter-md sm:grid-cols-4">
            {videos.map((v) => (
              <li
                key={v.id}
                className="flex flex-col overflow-hidden rounded-login-lg border border-login-outline-variant bg-login-surface shadow-sm"
              >
                <video src={v.url} className="aspect-square w-full bg-login-espresso object-cover" muted controls />
                <div className="flex justify-end border-t border-login-outline-variant bg-login-surface-container p-1">
                  <WizardButton
                    variant="iconDanger"
                    className="h-8 w-8"
                    aria-label="Remove video"
                    title="Remove video"
                    disabled={busy}
                    onClick={() => confirm('Remove this video?') && remove.mutate(v.id)}
                  >
                    <span className="material-symbols-outlined text-login-body-lg" aria-hidden="true">
                      close
                    </span>
                  </WizardButton>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  )
}
