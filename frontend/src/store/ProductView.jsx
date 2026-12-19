import { useEffect } from 'react'
import { pick } from './i18n'
import BoldTemplate from './templates/BoldTemplate'
import ClassicTemplate from './templates/ClassicTemplate'
import MinimalTemplate from './templates/MinimalTemplate'
import { DEFAULT_THEME, TEMPLATE_COLORS, textOn } from './templates/themes'
import { useLang } from './useLang'

// template.code (seeded in V2__seed_templates.sql) -> component. Unknown codes fall back to classic.
const TEMPLATES = { classic: ClassicTemplate, bold: BoldTemplate, minimal: MinimalTemplate }

export default function ProductView({ product, preview = false }) {
  const { lang, t } = useLang()
  const text = pick(product.translations, lang) ?? { name: product.slug }
  const code = TEMPLATES[product.templateCode] ? product.templateCode : 'classic'
  const Template = TEMPLATES[code]
  // theme_config: custom colour and visible sections, or the template's defaults.
  const theme = { ...DEFAULT_THEME, ...product.theme }
  const accent = theme.primaryColor ?? TEMPLATE_COLORS[code]
  const show = { description: theme.showDescription, features: theme.showFeatures, faq: theme.showFaq }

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
      <div style={{ '--accent': accent, '--on-accent': textOn(accent) }}>
        <Template product={product} text={text} preview={preview} show={show} />
      </div>
    </>
  )
}
