// Cloudinary product images are stored without a width. Add a bounded width
// transformation only in rendered URLs; stored URLs stay untouched so Open
// Graph tags and media deletion keep working.
const CLOUDINARY_IMAGE = /^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)q_auto,f_auto\/(.+)$/

export const CLOUDINARY_WIDTHS = [320, 480, 800, 1200, 1600]

function withWidth(match, width) {
  return `${match[1]}q_auto,f_auto,c_limit,w_${width}/${match[2]}`
}

export function cloudinaryImage(url, { sizes, width = 1200, widths = CLOUDINARY_WIDTHS } = {}) {
  if (typeof url !== 'string') return { src: url }
  const match = CLOUDINARY_IMAGE.exec(url)
  if (!match) return { src: url }
  const allWidths = [...new Set([...widths, width])].sort((a, b) => a - b)
  return {
    src: withWidth(match, width),
    srcSet: allWidths.map((w) => `${withWidth(match, w)} ${w}w`).join(', '),
    ...(sizes ? { sizes } : {}),
  }
}
