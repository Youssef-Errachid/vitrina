import { useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { api } from '../../lib/api'
import { Button, Card, ErrorMessage } from '../ui'

const ACCEPT = 'image/jpeg,image/png,image/webp,video/mp4,video/webm,video/quicktime'

// Photos and videos of a saved product: upload, reorder (first image = cover), delete.
export default function MediaManager({ productId, media }) {
  const queryClient = useQueryClient()
  const [progress, setProgress] = useState(null)

  const refresh = () => {
    queryClient.invalidateQueries({ queryKey: ['product', productId] })
    queryClient.invalidateQueries({ queryKey: ['products'] })
  }

  const upload = useMutation({
    mutationFn: async (files) => {
      for (let i = 0; i < files.length; i++) {
        setProgress(`Uploading ${i + 1} of ${files.length}…`)
        const formData = new FormData()
        formData.append('file', files[i])
        await api(`/admin/products/${productId}/media`, { method: 'POST', formData })
      }
    },
    onSettled: () => {
      setProgress(null)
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

  function move(index, delta) {
    const ids = media.map((m) => m.id)
    const target = index + delta
    ;[ids[index], ids[target]] = [ids[target], ids[index]]
    reorder.mutate(ids)
  }

  const busy = upload.isPending || reorder.isPending || remove.isPending

  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-medium text-slate-900">Photos and videos</h2>
          <p className="text-xs text-slate-500">
            Images: JPEG, PNG, WebP up to 10 MB. Videos: MP4, WebM, MOV up to 50 MB. The first image is the cover.
          </p>
        </div>
        <label className={`cursor-pointer rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700 ${busy ? 'pointer-events-none opacity-50' : ''}`}>
          {progress ?? 'Upload'}
          <input
            type="file"
            accept={ACCEPT}
            multiple
            className="sr-only"
            disabled={busy}
            onChange={(e) => {
              const files = [...e.target.files]
              e.target.value = ''
              if (files.length) upload.mutate(files)
            }}
          />
        </label>
      </div>

      <ErrorMessage error={upload.error ?? reorder.error ?? remove.error} />

      {media.length === 0 ? (
        <p className="text-sm text-slate-500">No photos or videos yet.</p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {media.map((m, i) => (
            <li key={m.id} className="overflow-hidden rounded-lg ring-1 ring-slate-200">
              {m.type === 'VIDEO' ? (
                <video src={m.url} className="aspect-square w-full bg-black object-cover" muted controls />
              ) : (
                <img src={m.url} alt="" className="aspect-square w-full object-cover" />
              )}
              <div className="flex items-center justify-between gap-1 bg-slate-50 p-1">
                <Button variant="secondary" className="px-2 py-1" aria-label="Move left"
                        disabled={busy || i === 0} onClick={() => move(i, -1)}>
                  ←
                </Button>
                <Button variant="danger" className="px-2 py-1" aria-label="Delete" disabled={busy}
                        onClick={() => {
                          if (confirm('Delete this file?')) remove.mutate(m.id)
                        }}>
                  ✕
                </Button>
                <Button variant="secondary" className="px-2 py-1" aria-label="Move right"
                        disabled={busy || i === media.length - 1} onClick={() => move(i, 1)}>
                  →
                </Button>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}
