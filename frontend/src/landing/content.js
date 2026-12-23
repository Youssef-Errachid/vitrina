// Business claims (dispatch time, workshops, cities, cash-on-delivery inspection, seasonal edit)
// must be confirmed by the store owner before publishing.

import { useCallback } from 'react'
import { useLang } from '../store/useLang'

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
    catalog: entry('Catalog', 'Catalogue', 'المتجر'),
    shop: entry('Shop collection', 'Découvrir la collection', 'تسوق التشكيلة'),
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
    viewAllOne: entry('View all 1 product', 'Voir le produit', 'عرض المنتج'),
    viewAllMany: entry('View all {count} products', 'Voir les {count} produits', 'عرض كل المنتجات ({count})'),
    browseCatalog: entry('Browse the catalog', 'Parcourir le catalogue', 'تصفح المتجر'),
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
    cta: entry('Browse the storefront', 'Voir la boutique', 'تصفح المتجر'),
  },

  footer: {
    brand: entry('Vitrina Atelier · Morocco', 'Atelier Vitrina · Maroc', 'ورشة فيترينا · المغرب'),
    catalog: entry('Catalog', 'Catalogue', 'المتجر'),
    admin: entry('Admin Portal', 'Portail admin', 'بوابة الإدارة'),
    copyright: entry('© {year} Vitrina', '© {year} Vitrina', '© {year} فيترينا'),
  },
}

// Reads a { ar, fr, en } entry with the current language.
export function readLandingText(lang, value, vars = {}) {
  if (!value) return ''
  const text = value[lang] ?? value.fr ?? value.en ?? value.ar ?? ''
  return text.replace(/\{(\w+)\}/g, (_, key) => vars[key] ?? '')
}

export function useLandingContent() {
  const { lang } = useLang()
  const t = useCallback((value, vars) => readLandingText(lang, value, vars), [lang])
  return { lang, t, content: landingContent }
}
