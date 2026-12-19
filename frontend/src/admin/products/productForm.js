// Product <-> admin form state <-> API request. Shared by the information step and the publish step.
import { byLang, LANGS } from '../../lib/langs'
import { DEFAULT_THEME } from '../../store/templates/themes'

// Same limits as the backend (MediaService.MAX_IMAGES, ProductRequest).
export const MAX_IMAGES = 5
export const MAX_REVIEWS = 20
export const MAX_RELATED = 8

export const imageCount = (product) => product?.media?.filter((m) => m.type === 'IMAGE').length ?? 0

export function toForm(product, categories) {
  if (!product) {
    return {
      categoryId: String(categories[0]?.id ?? ''),
      slug: '',
      price: '',
      oldPrice: '',
      translations: byLang(() => ({ name: '', description: '' })),
      features: [],
      faqs: [],
      reviews: [],
      relatedIds: [],
      theme: DEFAULT_THEME,
    }
  }
  return {
    categoryId: String(product.categoryId),
    slug: product.slug,
    price: String(product.price),
    oldPrice: product.oldPrice == null ? '' : String(product.oldPrice),
    translations: byLang((l) => ({
      name: product.translations[l]?.name ?? '',
      description: product.translations[l]?.description ?? '',
    })),
    features: product.features.map((f) => byLang((l) => f.texts[l] ?? '')),
    faqs: product.faqs.map((f) =>
      byLang((l) => ({ question: f.texts[l]?.question ?? '', answer: f.texts[l]?.answer ?? '' })),
    ),
    reviews: (product.reviews ?? []).map((r) => ({
      author: r.author,
      city: r.city ?? '',
      rating: String(r.rating),
      body: r.body,
    })),
    relatedIds: product.relatedIds ?? [],
    theme: { ...DEFAULT_THEME, ...product.theme, options: product.theme?.options ?? {} },
  }
}

// templateId is passed separately: it is chosen in the template step, never in this form.
export function toRequest(form, { status, templateId }) {
  return {
    categoryId: Number(form.categoryId),
    templateId: Number(templateId),
    slug: form.slug,
    price: Number(form.price),
    oldPrice: form.oldPrice === '' ? null : Number(form.oldPrice),
    status,
    translations: byLang((l) => ({
      name: form.translations[l].name.trim(),
      description: form.translations[l].description.trim() || null,
    })),
    features: form.features,
    faqs: form.faqs,
    theme: form.theme,
    reviews: form.reviews.map((r) => ({
      author: r.author.trim(),
      city: r.city.trim() || null,
      rating: Number(r.rating),
      body: r.body.trim(),
    })),
    relatedIds: form.relatedIds,
  }
}

// Saved product -> request, e.g. to publish from the preview step without touching any field.
export function requestFromProduct(product, status) {
  return toRequest(toForm(product, []), { status, templateId: product.templateId })
}

// Every text must exist in all three languages (the backend rejects the product otherwise).
export function findMissing(form) {
  for (const lang of LANGS) {
    const l = lang.code
    if (!form.translations[l].name.trim()) return { lang: l, message: `The name is missing in ${lang.label}.` }
    const f = form.features.findIndex((feature) => !feature[l].trim())
    if (f >= 0) return { lang: l, message: `Feature ${f + 1} is missing in ${lang.label}.` }
    const q = form.faqs.findIndex((faq) => !faq[l].question.trim() || !faq[l].answer.trim())
    if (q >= 0) return { lang: l, message: `FAQ ${q + 1} is incomplete in ${lang.label}.` }
  }
  const r = form.reviews.findIndex((review) => !review.author.trim() || !review.body.trim())
  if (r >= 0) return { message: `Review ${r + 1} needs a name and a text.` }
  return null
}
