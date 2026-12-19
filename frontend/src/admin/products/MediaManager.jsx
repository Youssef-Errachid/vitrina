import { useEffect, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../../lib/api'
import { Button, Card, ErrorMessage } from '../ui'
import { MAX_IMAGES } from './productForm'

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const VIDEO_TYPES = ['video/mp4', 'video/webm', 'video/quicktime']
const MAX_IMAGE_MB = 10
const MAX_VIDEO_MB = 50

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
    <div className="space-y-6">
      <Card className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="font-medium text-slate-900">Product images</h2>
            <p className="text-xs text-slate-500">
              1 to {MAX_IMAGES} images · JPEG, PNG or WebP up to {MAX_IMAGE_MB} MB. Image 1 is the main image, the others
              form the gallery. Every template uses these same images. ← → reorder, ↻ replaces, ✕ removes.
            </p>
          </div>
          <span className={`rounded-full px-3 py-1 text-sm font-semibold ${
            images.length === 0 ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-700'
          }`}>
            {images.length} / {MAX_IMAGES}
          </span>
        </div>

        <ErrorMessage error={notice ?? upload.error ?? replace.error ?? reorder.error ?? remove.error} />

        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {images.map((m, i) => (
            <li key={m.id} className={`overflow-hidden rounded-xl bg-white ring-1 ${i === 0 ? 'ring-2 ring-slate-900' : 'ring-slate-200'}`}>
              <div className="relative">
                <img src={m.url} alt={`Image ${i + 1}`} className={`aspect-square w-full object-cover ${replacing === m.id ? 'opacity-40' : ''}`} />
                <span className={`absolute start-2 top-2 rounded-full px-2 py-0.5 text-xs font-semibold ${
                  i === 0 ? 'bg-slate-900 text-white' : 'bg-white/90 text-slate-700'
                }`}>
                  {i === 0 ? 'Main image' : `Image ${i + 1}`}
                </span>
                {replacing === m.id && <span className="absolute inset-0 grid place-items-center text-sm font-medium">Replacing…</span>}
              </div>
              <div className="grid grid-cols-4 gap-1 bg-slate-50 p-1.5">
                <Button variant="secondary" className="px-0 py-1" aria-label="Move earlier" title="Move earlier"
                        disabled={busy || i === 0} onClick={() => moveImage(i, -1)}>←</Button>
                <label title="Replace this image"
                       className={`grid cursor-pointer place-items-center rounded-lg bg-white text-sm text-slate-900 ring-1 ring-slate-300 hover:bg-slate-50 ${busy ? 'pointer-events-none opacity-50' : ''}`}>
                  <span aria-hidden="true">↻</span>
                  <span className="sr-only">Replace image {i + 1}</span>
                  <input type="file" accept={IMAGE_TYPES.join(',')} className="sr-only" disabled={busy}
                         onChange={(e) => {
                           const file = e.target.files[0]
                           e.target.value = ''
                           if (file) replaceImage(m.id, file)
                         }} />
                </label>
                <Button variant="danger" className="px-0 py-1" aria-label="Remove image" title="Remove" disabled={busy}
                        onClick={() => {
                          if (confirm(images.length === 1
                            ? 'Remove the only image? The product cannot be published without one.'
                            : 'Remove this image?')) remove.mutate(m.id)
                        }}>✕</Button>
                <Button variant="secondary" className="px-0 py-1" aria-label="Move later" title="Move later"
                        disabled={busy || i === images.length - 1} onClick={() => moveImage(i, 1)}>→</Button>
              </div>
            </li>
          ))}

          {pending.map((p) => (
            <li key={p.key} className="relative overflow-hidden rounded-xl ring-1 ring-slate-200">
              <img src={p.url} alt="" className="aspect-square w-full object-cover opacity-50" />
              <span className="absolute inset-0 grid place-items-center text-sm font-medium text-slate-900">Uploading…</span>
            </li>
          ))}

          {Array.from({ length: Math.max(0, free - pending.length) }, (_, i) => (
            <li key={`slot-${i}`}>
              <label className={`grid aspect-square cursor-pointer place-items-center rounded-xl border-2 border-dashed text-center text-sm transition ${
                i === 0 ? 'border-slate-400 text-slate-700 hover:border-slate-900 hover:bg-white' : 'border-slate-200 text-slate-400 hover:border-slate-400'
              } ${busy ? 'pointer-events-none opacity-50' : ''}`}>
                <span>
                  <span className="block text-2xl" aria-hidden="true">+</span>
                  {images.length + pending.length + i === 0 ? 'Add main image' : 'Add image'}
                </span>
                <input type="file" accept={IMAGE_TYPES.join(',')} multiple className="sr-only" disabled={busy}
                       onChange={(e) => {
                         const files = e.target.files
                         if (files.length) addImages(files)
                         e.target.value = ''
                       }} />
              </label>
            </li>
          ))}
        </ul>
        {images.length === MAX_IMAGES && (
          <p className="text-xs text-slate-500">All {MAX_IMAGES} slots are used. Use ↻ to replace an image.</p>
        )}
      </Card>

      <Card className="space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="font-medium text-slate-900">Videos <span className="font-normal text-slate-400">(optional)</span></h2>
            <p className="text-xs text-slate-500">MP4, WebM or MOV up to {MAX_VIDEO_MB} MB. Shown after the images.</p>
          </div>
          <label className={`cursor-pointer rounded-lg bg-white px-4 py-2 text-sm font-medium text-slate-900 ring-1 ring-slate-300 hover:bg-slate-50 ${busy ? 'pointer-events-none opacity-50' : ''}`}>
            Upload video
            <input type="file" accept={VIDEO_TYPES.join(',')} multiple className="sr-only" disabled={busy}
                   onChange={(e) => {
                     const files = e.target.files
                     if (files.length) addVideos(files)
                     e.target.value = ''
                   }} />
          </label>
        </div>
        {videos.length === 0 ? (
          <p className="text-sm text-slate-500">No videos.</p>
        ) : (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {videos.map((v) => (
              <li key={v.id} className="overflow-hidden rounded-xl ring-1 ring-slate-200">
                <video src={v.url} className="aspect-square w-full bg-black object-cover" muted controls />
                <div className="flex justify-end bg-slate-50 p-1.5">
                  <Button variant="danger" className="px-2 py-1" aria-label="Remove video" disabled={busy}
                          onClick={() => confirm('Remove this video?') && remove.mutate(v.id)}>✕</Button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </div>
  )
}
