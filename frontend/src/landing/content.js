// Business claims (dispatch time, workshops, cities, cash-on-delivery inspection, seasonal edit)
// must be confirmed by the store owner before publishing.

import { useCallback, useMemo } from 'react'
import { useLang } from '../store/useLang'
import { useStoreSettings } from '../store/useStoreSettings'

const entry = (en, fr, ar) => ({ en, fr, ar })

export const landingContent = {
  metaTitle: entry('Vitrina — {headline}', 'Vitrina — {headline}', 'فيترينا — {headline}'),
  metaDescription: entry(
    'Handcrafted Moroccan suede footwear, vegetable-tanned leather goods, and cold-pressed botanicals. Small-batch provenance, dispatched from Marrakech with cash on delivery.',
    'Chaussures en daim, maroquinerie en cuir tanné végétal et huiles végétales pressées à froid, façonnées en petites séries au Maroc. Expédition depuis Marrakech, paiement à la livraison.',
    'أحذية من الشمواه، جلود مدبوغة نباتياً، وزيوت نباتية معصورة على البارد، مصنوعة بكميات محدودة في المغرب. تُرسل من مراكش مع الدفع عند الاستلام.',
  ),
  skipToContent: entry('Skip to content', 'Aller au contenu', 'انتقل إلى المحتوى'),
  brandName: entry('Vitrina', 'Vitrina', 'فيترينا'),

  header: {
    navLabel: entry('Landing navigation', 'Navigation principale', 'التنقل الرئيسي'),
    collection: entry('Collection', 'Collection', 'التشكيلة'),
    craft: entry('Craft', 'Savoir-faire', 'الحرفة'),
    atelier: entry('Atelier', 'Atelier', 'الورشة'),
    openMenu: entry('Open menu', 'Ouvrir le menu', 'افتح القائمة'),
    closeMenu: entry('Close menu', 'Fermer le menu', 'أغلق القائمة'),
    mobileNavLabel: entry('Mobile navigation', 'Navigation mobile', 'قائمة التنقل للجوال'),
    languageLabel: entry('Select language', 'Choisir la langue', 'اختر اللغة'),
  },

  hero: {
    eyebrow: entry(
      'Moroccan Atelier · Curated Objects',
      'Atelier marocain · Objets choisis',
      'ورشة مغربية · قطع مختارة',
    ),
    title: entry(
      'Crafted for quiet permanence.',
      'Façonné pour durer, en toute discrétion.',
      'مصنوع ليبقى بهدوء.',
    ),
    description: entry(
      'Small-batch suede footwear, vegetable-tanned leather goods, and cold-pressed botanicals—dispatched from Marrakech with cash on delivery.',
      'Chaussures en daim en petites séries, maroquinerie en cuir tanné végétal et huiles végétales pressées à froid — expédiées depuis Marrakech, paiement à la livraison.',
      'أحذية من الشمواه بكميات محدودة، جلود مدبوغة نباتياً، وزيوت نباتية معصورة على البارد — تُرسل من مراكش مع الدفع عند الاستلام.',
    ),
    explore: entry('Explore the catalog', 'Explorer le catalogue', 'استكشف المتجر'),
    ourCraft: entry('Our craft', 'Notre savoir-faire', 'حرفتنا'),
    stats: [
      {
        value: entry('48h', '48h', '48 ساعة'),
        label: entry('Morocco dispatch', 'Expédition depuis le Maroc', 'الإرسال من المغرب'),
      },
      {
        value: entry('COD', 'COD', 'الدفع عند الاستلام'),
        label: entry('Pay on delivery', 'Paiement à la livraison', 'الدفع عند التسليم'),
      },
      {
        value: entry('AR · FR · EN', 'AR · FR · EN', 'ع · ف · إ'),
        label: entry('Concierge care', 'Service conciergerie', 'عناية خاصة'),
      },
    ],
    imageAlt: entry(
      'Sunlit Moroccan travertine archway and handcrafted objects in the Vitrina atelier',
      'Arche marocaine en travertin baignée de lumière et objets artisanaux dans l’atelier Vitrina',
      'قوس مغربي من الحجر الجيري يتوسطه ضوء الشمس وقطع يدوية داخل ورشة فيترينا',
    ),
    captionPlace: entry('Atelier Marrakech', 'Atelier de Marrakech', 'ورشة مراكش'),
    captionSeason: entry('Autumn / Winter Edit', 'Édition automne / hiver', 'تشكيلة الخريف / الشتاء'),
  },

  signature: {
    eyebrow: entry('The Edit', 'La Sélection', 'المختارات'),
    title: entry('Signature pieces', 'Pièces signature', 'قطع مميزة'),
    loading: entry('Loading products', 'Chargement des produits', 'جارٍ تحميل المنتجات'),
    categoriesLabel: entry('Product categories', 'Catégories de produits', 'فئات المنتجات'),
  },

  craft: {
    eyebrow: entry('Provenance & Craft', 'Origine et savoir-faire', 'الأصل والحرفة'),
    title: entry(
      'Honest materials, unhurried hands.',
      'Des matières honnêtes, des mains patientes.',
      'مواد صادقة وأيادٍ لا تستعجل.',
    ),
    body: entry(
      'Every object in the Vitrina collection is produced in small runs alongside independent workshops across Marrakech, Fez, and Essaouira. We pair timeless silhouettes with direct doorstep delivery and transparent cash-on-delivery service.',
      'Chaque objet de la collection Vitrina voit le jour en petites séries, aux côtés d’ateliers indépendants à Marrakech, Fès et Essaouira. Nous associons des silhouettes intemporelles à une livraison directe à domicile et à un paiement à la livraison tout en transparence.',
      'تُصنع كل قطعة في تشكيلة فيترينا بكميات صغيرة بالتعاون مع ورشات مستقلة في مراكش وفاس والصويرة. نجمع بين تصاميم خالدة والتوصيل المباشر إلى باب المنزل والدفع عند الاستلام بشفافية.',
    ),
    images: [
      {
        alt: entry(
          'Handwoven Moroccan wool throw folded on a stone plinth',
          'Plaid marocain tissé main, plié sur un socle en pierre',
          'بطانية صوف مغربية منسوجة يدوياً مطوية فوق قاعدة حجرية',
        ),
      },
      {
        alt: entry(
          'Hammered brass atelier candle with amber glass on a travertine coaster',
          'Bougie d’atelier en laiton martelé et verre ambré sur un dessous en travertin',
          'شمعة ورشة من النحاس المطروق بزجاج كهرماني فوق قاعدة من الحجر الجيري',
        ),
      },
    ],
    features: [
      {
        title: entry('Small-batch provenance', 'Origine en petites séries', 'أصل بكميات محدودة'),
        body: entry(
          'Sourced directly from Moroccan artisans using natural hides, raw linen, and pure botanicals.',
          'Sélectionné directement auprès d’artisans marocains, à partir de peaux naturelles, de lin brut et de matières végétales pures.',
          'مصدرها مباشرة من حرفيين مغاربة، باستخدام جلود طبيعية وكتان خام ومكونات نباتية نقية.',
        ),
      },
      {
        title: entry('Cash on delivery nationwide', 'Paiement à la livraison partout au Maroc', 'الدفع عند الاستلام في كل المغرب'),
        body: entry(
          'Inspect your order upon arrival anywhere in Morocco before you pay.',
          'Inspectez votre commande à la livraison, partout au Maroc, avant de régler.',
          'افحص طلبك عند وصوله إلى أي مكان في المغرب قبل الأداء.',
        ),
      },
    ],
  },

  banner: {
    eyebrow: entry('Vitrina Atelier', 'Atelier Vitrina', 'ورشة فيترينا'),
    title: entry(
      'Objects meant to age with grace, delivered straight to your door.',
      'Des objets faits pour vieillir avec élégance, livrés directement chez vous.',
      'قطع صُممت لتكبر بجمال، تصلك مباشرة إلى باب منزلك.',
    ),
    body: entry(
      'Cash on delivery across Morocco, with direct WhatsApp confirmation.',
      'Paiement à la livraison partout au Maroc, avec confirmation directe sur WhatsApp.',
      'الدفع عند الاستلام في كل المغرب، مع تأكيد مباشر عبر الواتساب.',
    ),
    cta: entry('Browse the storefront', 'Voir la boutique', 'تصفح المتجر'),
  },

  footer: {
    brand: entry('Vitrina Atelier · Morocco', 'Atelier Vitrina · Maroc', 'ورشة فيترينا · المغرب'),
    catalog: entry('Catalog', 'Catalogue', 'المتجر'),
    privacy: entry('Privacy', 'Confidentialité', 'الخصوصية'),
    admin: entry('Admin Portal', 'Portail admin', 'بوابة الإدارة'),
    copyright: entry('© {year} Vitrina', '© {year} Vitrina', '© {year} فيترينا'),
  },
}

// Landing page texts that the store owner can edit in /admin/settings.
// Each maps to a settings field; empty settings fall back to the defaults below.
const SETTING_FIELDS = {
  'hero.eyebrow': 'heroEyebrow',
  'hero.title': 'heroTitle',
  'hero.description': 'heroDescription',
  'hero.stats[0].value': 'heroStat1Value',
  'hero.stats[0].label': 'heroStat1Label',
  'hero.stats[1].value': 'heroStat2Value',
  'hero.stats[1].label': 'heroStat2Label',
  'hero.stats[2].value': 'heroStat3Value',
  'hero.stats[2].label': 'heroStat3Label',
  'craft.title': 'craftTitle',
  'craft.body': 'craftBody',
  'banner.title': 'closingTitle',
  'banner.body': 'closingBody',
}

// Reads a { ar, fr, en } entry with the current language.
export function readLandingText(lang, value, vars = {}) {
  if (!value) return ''
  const text = value[lang] ?? value.fr ?? value.en ?? value.ar ?? ''
  return text.replace(/\{(\w+)\}/g, (_, key) => vars[key] ?? '')
}

function getDefaultEntry(content, path) {
  let target = content
  for (const part of path.split('.')) {
    const m = part.match(/^(\w+)\[(\d+)\]$/)
    target = m ? target[m[1]][Number(m[2])] : target[part]
  }
  return target
}

// Merges one admin-editable text over its default. Empty translations fall
// back to the current default in landing/content.js, per language.
function mergeSetting(defaultEntry, settings, field) {
  const map = settings && settings[field]
  if (!map || typeof map !== 'object') return defaultEntry
  const merged = { ...defaultEntry }
  let changed = false
  for (const lang of ['ar', 'fr', 'en']) {
    const value = map[lang]
    if (typeof value === 'string' && value.trim() !== '') {
      merged[lang] = value
      changed = true
    }
  }
  return changed ? merged : defaultEntry
}

export function useLandingContent() {
  const { lang } = useLang()
  const settings = useStoreSettings()

  const content = useMemo(() => {
    if (!settings) return landingContent
    const merged = JSON.parse(JSON.stringify(landingContent))
    for (const [path, field] of Object.entries(SETTING_FIELDS)) {
      const fallback = getDefaultEntry(landingContent, path)
      const entry = mergeSetting(fallback, settings, field)
      if (entry === fallback) continue
      let target = merged
      const parts = path.split('.')
      for (const part of parts.slice(0, -1)) {
        const m = part.match(/^(\w+)\[(\d+)\]$/)
        target = m ? target[m[1]][Number(m[2])] : target[part]
      }
      const last = parts[parts.length - 1]
      const m = last.match(/^(\w+)\[(\d+)\]$/)
      if (m) target[m[1]][Number(m[2])] = entry
      else target[last] = entry
    }
    return merged
  }, [settings])

  const t = useCallback((value, vars) => readLandingText(lang, value, vars), [lang])
  return { lang, t, content }
}
