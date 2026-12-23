// Store interface texts. Product content itself comes from the API in the same three languages.
export const STORE_LANGS = [
  { code: 'ar', label: 'العربية', dir: 'rtl' },
  { code: 'fr', label: 'Français', dir: 'ltr' },
  { code: 'en', label: 'English', dir: 'ltr' },
]

export const FALLBACK_LANG = 'fr'

const MESSAGES = {
  fr: {
    storeTitle: 'Collection choisie',
    storeSubtitle: 'Essentiels marocains faits main, livrés chez vous avec paiement à la livraison.',
    itemsCount_one: '1 article',
    itemsCount_other: '{count} articles',
    searchLabel: 'Rechercher des produits',
    categories: 'Catégories',
    search: 'Rechercher un produit…',
    all: 'Tout',
    noProducts: 'Aucun produit trouvé.',
    noResults: 'Aucun produit trouvé.',
    clearFilters: 'Effacer les filtres',
    retry: 'Réessayer',
    explore: 'Découvrir tous les produits',
    backToStore: '← Tous les produits',
    orderNow: 'Commander maintenant',
    description: 'Description',
    features: 'Caractéristiques',
    faq: 'Questions fréquentes',
    orderTitle: 'Passer la commande',
    name: 'Nom complet',
    phone: 'Numéro WhatsApp',
    city: 'Ville',
    address: 'Adresse',
    quantity: 'Quantité',
    confirmOrder: 'Confirmer la commande',
    sending: 'Envoi…',
    cod: 'Paiement à la livraison',
    total: 'Total',
    orderReceived: 'Commande reçue !',
    orderNumber: 'Commande n°{id}',
    orderNext: 'Nous vous contacterons sur WhatsApp pour confirmer la livraison.',
    openWhatsApp: 'Ouvrir WhatsApp',
    waMessage: 'Bonjour, je viens de passer la commande n°{id} : {product} x{qty}, total {total} (paiement à la livraison).',
    currency: 'DH',
    loading: 'Chargement…',
    notFound: 'Ce produit n’est pas disponible.',
    error404: 'Erreur 404',
    notFoundTitlePage: 'Cette porte ne mène nulle part.',
    notFoundTextPage: 'La page que vous cherchez a été déplacée, ou n’a jamais existé.',
    notFoundTitleProduct: 'Cette pièce n’est plus exposée.',
    notFoundTextProduct: 'Parcourez le catalogue pour découvrir d’autres pièces encore disponibles.',
    backHome: 'Retour à l’accueil',
    browseCatalog: 'Parcourir le catalogue',
    goBack: 'Retour',
    errorForm: 'Vérifiez les informations saisies.',
    errorTooMany: 'Trop de commandes. Réessayez dans quelques minutes.',
    errorUnavailable: 'Ce produit n’est plus disponible.',
    errorGeneric: 'Une erreur est survenue. Réessayez.',
    reviews: 'Avis clients',
    reviewsCount: '{count} avis',
    outOf5: '{rating} sur 5',
    related: 'Vous aimerez aussi',
    buyNow: 'Acheter maintenant',
    orderWhatsApp: 'Commander sur WhatsApp',
    waProductMessage: 'Bonjour, je souhaite commander : {product} ({price}).',
    youSave: 'Vous économisez {amount}',
    badgeCod: 'Paiement à la livraison',
    badgeNoAccount: 'Commande sans inscription',
    badgeWhatsApp: 'Confirmation sur WhatsApp',
    home: 'Accueil',
    details: 'Détails',
    theStory: 'L’histoire',
    whyLove: 'Pourquoi vous allez l’adorer',
    customersSay: 'Ils l’ont adopté',
    goodToKnow: 'Bon à savoir',
    getYours: 'Commandez le vôtre',
    view: 'Voir',
    preview: 'Aperçu — le formulaire de commande est désactivé.',
  },
  ar: {
    storeTitle: 'تشكيلة مختارة',
    storeSubtitle: 'منتجات مغربية مصنوعة يدويا تصلك إلى باب بيتك مع الدفع عند الاستلام.',
    itemsCount_one: 'منتج واحد',
    itemsCount_other: '{count} منتجات',
    searchLabel: 'ابحث عن المنتجات',
    categories: 'الفئات',
    search: 'ابحث عن منتج…',
    all: 'الكل',
    noProducts: 'لا توجد منتجات.',
    noResults: 'لا توجد منتجات.',
    clearFilters: 'مسح الفلاتر',
    retry: 'إعادة المحاولة',
    explore: 'اكتشف جميع المنتجات',
    backToStore: '→ جميع المنتجات',
    orderNow: 'اطلب الآن',
    description: 'الوصف',
    features: 'المميزات',
    faq: 'الأسئلة الشائعة',
    orderTitle: 'إتمام الطلب',
    name: 'الاسم الكامل',
    phone: 'رقم الواتساب',
    city: 'المدينة',
    address: 'العنوان',
    quantity: 'الكمية',
    confirmOrder: 'تأكيد الطلب',
    sending: 'جارٍ الإرسال…',
    cod: 'الدفع عند الاستلام',
    total: 'المجموع',
    orderReceived: 'تم استلام طلبك!',
    orderNumber: 'الطلب رقم {id}',
    orderNext: 'سنتواصل معك عبر واتساب لتأكيد التوصيل.',
    openWhatsApp: 'فتح واتساب',
    waMessage: 'مرحبا، لقد قمت للتو بالطلب رقم {id}: {product} x{qty}، المجموع {total} (الدفع عند الاستلام).',
    currency: 'درهم',
    loading: 'جارٍ التحميل…',
    notFound: 'هذا المنتج غير متوفر.',
    error404: 'خطأ 404',
    notFoundTitlePage: 'هذا الباب لا يؤدي إلى أي مكان.',
    notFoundTextPage: 'الصفحة التي تبحث عنها نُقلت أو لم تكن موجودة.',
    notFoundTitleProduct: 'هذه القطعة لم تعد معروضة.',
    notFoundTextProduct: 'تصفح المتجر لاكتشاف قطع أخرى لا تزال متاحة.',
    backHome: 'العودة إلى الرئيسية',
    browseCatalog: 'تصفح المتجر',
    goBack: 'رجوع',
    errorForm: 'يرجى التحقق من المعلومات.',
    errorTooMany: 'طلبات كثيرة. حاول مرة أخرى بعد بضع دقائق.',
    errorUnavailable: 'هذا المنتج لم يعد متوفرا.',
    errorGeneric: 'حدث خطأ. حاول مرة أخرى.',
    reviews: 'آراء العملاء',
    reviewsCount: '{count} تقييم',
    outOf5: '{rating} من 5',
    related: 'قد يعجبك أيضا',
    buyNow: 'اشتر الآن',
    orderWhatsApp: 'اطلب عبر واتساب',
    waProductMessage: 'مرحبا، أريد طلب: {product} ({price}).',
    youSave: 'توفر {amount}',
    badgeCod: 'الدفع عند الاستلام',
    badgeNoAccount: 'طلب بدون تسجيل',
    badgeWhatsApp: 'تأكيد عبر واتساب',
    home: 'الرئيسية',
    details: 'التفاصيل',
    theStory: 'القصة',
    whyLove: 'لماذا ستحبه',
    customersSay: 'قالوا عنه',
    goodToKnow: 'معلومات مهمة',
    getYours: 'اطلب الآن',
    view: 'عرض',
    preview: 'معاينة — نموذج الطلب معطل.',
  },
  en: {
    storeTitle: 'Curated Collection',
    storeSubtitle: 'Handcrafted Moroccan essentials delivered to your door with cash on delivery.',
    itemsCount_one: '1 item',
    itemsCount_other: '{count} items',
    searchLabel: 'Search products',
    categories: 'Categories',
    search: 'Search for a product…',
    all: 'All',
    noProducts: 'No products found.',
    noResults: 'No products found.',
    clearFilters: 'Clear filters',
    retry: 'Retry',
    explore: 'Explore all products',
    backToStore: '← All products',
    orderNow: 'Order now',
    description: 'Description',
    features: 'Features',
    faq: 'FAQ',
    orderTitle: 'Place your order',
    name: 'Full name',
    phone: 'WhatsApp number',
    city: 'City',
    address: 'Address',
    quantity: 'Quantity',
    confirmOrder: 'Confirm order',
    sending: 'Sending…',
    cod: 'Cash on delivery',
    total: 'Total',
    orderReceived: 'Order received!',
    orderNumber: 'Order #{id}',
    orderNext: 'We will contact you on WhatsApp to confirm delivery.',
    openWhatsApp: 'Open WhatsApp',
    waMessage: 'Hello, I just placed order #{id}: {product} x{qty}, total {total} (cash on delivery).',
    currency: 'MAD',
    loading: 'Loading…',
    notFound: 'This product is not available.',
    error404: 'Error 404',
    notFoundTitlePage: 'This door leads nowhere.',
    notFoundTextPage: "The page you're looking for has moved, or never existed.",
    notFoundTitleProduct: 'This piece is no longer on display.',
    notFoundTextProduct: 'Explore the catalog to discover other pieces still available.',
    backHome: 'Back to home',
    browseCatalog: 'Browse the catalog',
    goBack: 'Go back',
    errorForm: 'Please check your details.',
    errorTooMany: 'Too many orders. Please try again in a few minutes.',
    errorUnavailable: 'This product is no longer available.',
    errorGeneric: 'Something went wrong. Please try again.',
    reviews: 'Customer reviews',
    reviewsCount: '{count} reviews',
    outOf5: '{rating} out of 5',
    related: 'You may also like',
    buyNow: 'Buy now',
    orderWhatsApp: 'Order on WhatsApp',
    waProductMessage: 'Hello, I would like to order: {product} ({price}).',
    youSave: 'You save {amount}',
    badgeCod: 'Cash on delivery',
    badgeNoAccount: 'No account needed',
    badgeWhatsApp: 'Confirmed on WhatsApp',
    home: 'Home',
    details: 'Details',
    theStory: 'The story',
    whyLove: 'Why you’ll love it',
    customersSay: 'What customers say',
    goodToKnow: 'Good to know',
    getYours: 'Get yours',
    view: 'View',
    preview: 'Preview — the order form is disabled.',
  },
}

function lookup(lang, key) {
  return MESSAGES[lang]?.[key] ?? MESSAGES[FALLBACK_LANG][key]
}

export function translate(lang, key, vars = {}) {
  let text
  if (vars.count !== undefined) {
    const form = Number(vars.count) === 1 ? 'one' : 'other'
    text = lookup(lang, `${key}_${form}`) ?? lookup(lang, key)
  } else {
    text = lookup(lang, key)
  }
  text = text ?? key
  return text.replace(/\{(\w+)\}/g, (_, name) => vars[name] ?? '')
}

// ?lang= in the link, then the visitor's last choice, then the browser language, then French.
export function initialLang() {
  const supported = STORE_LANGS.map((l) => l.code)
  const fromUrl = new URLSearchParams(window.location.search).get('lang')
  if (supported.includes(fromUrl)) return fromUrl
  try {
    const saved = localStorage.getItem('vitrina.lang')
    if (supported.includes(saved)) return saved
  } catch {
    // storage unavailable
  }
  for (const browserLang of navigator.languages ?? [navigator.language]) {
    const code = browserLang?.slice(0, 2).toLowerCase()
    if (supported.includes(code)) return code
  }
  return FALLBACK_LANG
}

// Picks the visitor's language from a { ar, fr, en } map, falling back to any filled one.
export function pick(map, lang) {
  if (!map) return undefined
  return map[lang] ?? map[FALLBACK_LANG] ?? map.en ?? map.ar
}

