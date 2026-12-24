import { useEffect } from 'react'
import { pick } from './i18n'
import { getTemplate } from './templates/registry'
import { resolveTheme } from './templates/themes'
import { useLang } from './useLang'

// Renders a product with its template. The template only receives product data plus its own
// configuration (accent colour, visible sections, options), so any template can show any product.
// banner=false hides the preview notice (template gallery thumbnails); the order form stays disabled.
export default function ProductView({ product, preview = false, banner = true }) {
  const { lang, t } = useLang()
  const text = pick(product.translations, lang) ?? { name: product.slug }
  const { manifest, Component } = getTemplate(product.templateCode)
  const { accent, onAccent, show, options } = resolveTheme(product.theme, manifest)

  useEffect(() => {
    document.title = `${text.name} · Vitrina`
  }, [text.name])

  return (
    <>
      {preview && banner && (
        <p className="sticky top-0 z-30 bg-[#EAD7C6] px-4 py-2 text-center text-sm font-medium text-[#341C0C] border-b border-[#A67C59]">
          {t('preview')}
        </p>
      )}
      <div style={{ '--accent': accent, '--on-accent': onAccent }}>
        <Component product={product} text={text} preview={preview} show={show} options={options} />
      </div>
    </>
  )
}
