import { useEffect } from 'react'
import { pick } from './i18n'
import BoldTemplate from './templates/BoldTemplate'
import ClassicTemplate from './templates/ClassicTemplate'
import MinimalTemplate from './templates/MinimalTemplate'
import { useLang } from './useLang'

// template.code (seeded in V2__seed_templates.sql) -> component. Unknown codes fall back to classic.
const TEMPLATES = { classic: ClassicTemplate, bold: BoldTemplate, minimal: MinimalTemplate }

export default function ProductView({ product, preview = false }) {
  const { lang, t } = useLang()
  const text = pick(product.translations, lang) ?? { name: product.slug }
  const Template = TEMPLATES[product.templateCode] ?? ClassicTemplate

  useEffect(() => {
    document.title = `${text.name} · Vitrina`
  }, [text.name])

  return (
    <>
      {preview && (
        <p className="sticky top-0 z-20 bg-amber-300 px-4 py-2 text-center text-sm font-medium text-amber-950">
          {t('preview')}
        </p>
      )}
      <Template product={product} text={text} preview={preview} />
    </>
  )
}
