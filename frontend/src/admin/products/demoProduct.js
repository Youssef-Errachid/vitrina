// Sample product used only to preview templates in the admin gallery (never saved).
// Images are generated SVG still lifes so the preview works offline and without uploads.

function still({ bg1, bg2, body, shade, cap, shape }) {
  const shapes = {
    bottle: `<path d="M560 250h80v70c0 20 70 40 70 120v330c0 40-30 60-60 60H550c-30 0-60-20-60-60V440c0-80 70-100 70-120z" fill="url(#b)"/>
             <rect x="555" y="200" width="90" height="60" rx="10" fill="${cap}"/>
             <rect x="520" y="520" width="160" height="150" rx="8" fill="#fff" opacity=".85"/>
             <rect x="545" y="560" width="110" height="12" rx="6" fill="${shade}" opacity=".7"/>
             <rect x="565" y="590" width="70" height="8" rx="4" fill="${shade}" opacity=".45"/>`,
    jar: `<rect x="440" y="380" width="320" height="400" rx="60" fill="url(#b)"/>
          <rect x="460" y="320" width="280" height="80" rx="18" fill="${cap}"/>
          <rect x="490" y="500" width="220" height="150" rx="10" fill="#fff" opacity=".85"/>
          <rect x="530" y="545" width="140" height="14" rx="7" fill="${shade}" opacity=".7"/>`,
    tube: `<path d="M500 300h200l-20 480H520z" fill="url(#b)"/>
           <rect x="560" y="780" width="80" height="50" rx="8" fill="${cap}"/>
           <rect x="525" y="420" width="150" height="120" rx="8" fill="#fff" opacity=".8"/>`,
    duo: `<rect x="360" y="420" width="220" height="360" rx="40" fill="url(#b)"/>
          <rect x="385" y="370" width="170" height="60" rx="12" fill="${cap}"/>
          <path d="M680 330h70v60c0 15 55 35 55 100v270c0 30-25 50-50 50h-100c-25 0-50-20-50-50V490c0-65 55-85 55-100z" fill="url(#b)" opacity=".9"/>
          <rect x="670" y="290" width="90" height="50" rx="10" fill="${cap}"/>`,
  }
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 1200">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${bg1}"/><stop offset="1" stop-color="${bg2}"/></linearGradient>
      <linearGradient id="b" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${shade}"/><stop offset=".45" stop-color="${body}"/><stop offset="1" stop-color="${shade}"/></linearGradient>
    </defs>
    <rect width="1200" height="1200" fill="url(#g)"/>
    <circle cx="930" cy="250" r="160" fill="#fff" opacity=".18"/>
    <ellipse cx="600" cy="850" rx="330" ry="38" fill="#000" opacity=".14"/>
    ${shapes[shape]}
  </svg>`
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
}

const IMAGES = [
  still({ bg1: '#f6e7d8', bg2: '#e9c9a8', body: '#c2703d', shade: '#8a4520', cap: '#2b2118', shape: 'bottle' }),
  still({ bg1: '#e3ece6', bg2: '#b9d1c2', body: '#f4f1ea', shade: '#b9b1a3', cap: '#3f5a49', shape: 'jar' }),
  still({ bg1: '#efe4f2', bg2: '#d3bfdc', body: '#d98a5f', shade: '#9b5532', cap: '#2b2118', shape: 'duo' }),
  still({ bg1: '#e6eef6', bg2: '#bcd0e4', body: '#f8f6f2', shade: '#c4beb3', cap: '#c2703d', shape: 'tube' }),
  still({ bg1: '#f3efe3', bg2: '#ddd2b6', body: '#c2703d', shade: '#7d3f1d', cap: '#e8dcc4', shape: 'jar' }),
]

const t = (ar, fr, en) => ({ ar, fr, en })

export function demoProduct(templateCode) {
  const names = t('زيت الأرغان النقي', 'Huile d’argan pure', 'Pure Argan Oil')
  const descriptions = t(
    'زيت أرغان بكر معصور على البارد في تعاونية نسائية بنواحي الصويرة.\n\nيغذي البشرة والشعر ويمنحهما لمعانا طبيعيا دون أي إضافات.',
    'Huile d’argan vierge pressée à froid dans une coopérative de femmes près d’Essaouira.\n\nElle nourrit la peau et les cheveux et leur rend leur éclat naturel, sans aucun additif.',
    'Cold-pressed virgin argan oil from a women’s cooperative near Essaouira.\n\nIt nourishes skin and hair and restores their natural shine, with nothing added.',
  )
  const features = [
    t('معصور على البارد للحفاظ على الفيتامين E', 'Pressée à froid pour garder la vitamine E', 'Cold-pressed to keep its vitamin E'),
    t('100% طبيعي وبدون عطور', '100 % naturelle, sans parfum', '100% natural, fragrance-free'),
    t('قارورة زجاجية مع قطارة', 'Flacon en verre avec pipette', 'Glass bottle with dropper'),
    t('مناسب للبشرة والشعر والأظافر', 'Pour la peau, les cheveux et les ongles', 'For skin, hair and nails'),
    t('يدعم تعاونية نسائية محلية', 'Soutient une coopérative de femmes', 'Supports a women’s cooperative'),
  ]
  const faqs = [
    {
      ar: { question: 'كيف أستعمله؟', answer: 'بضع قطرات على البشرة النظيفة صباحا ومساء.' },
      fr: { question: 'Comment l’utiliser ?', answer: 'Quelques gouttes sur une peau propre, matin et soir.' },
      en: { question: 'How do I use it?', answer: 'A few drops on clean skin, morning and evening.' },
    },
    {
      ar: { question: 'ما هي مدة التوصيل؟', answer: 'من يومين إلى أربعة أيام حسب المدينة.' },
      fr: { question: 'Quel est le délai de livraison ?', answer: 'De deux à quatre jours selon la ville.' },
      en: { question: 'How long is delivery?', answer: 'Two to four days depending on the city.' },
    },
  ]
  return {
    id: 0,
    slug: 'demo',
    price: 149,
    oldPrice: 199,
    status: 'DRAFT',
    categoryId: null,
    templateId: null,
    templateCode,
    translations: Object.fromEntries(
      ['ar', 'fr', 'en'].map((l) => [l, { name: names[l], description: descriptions[l] }]),
    ),
    features: features.map((texts, i) => ({ id: i + 1, position: i, texts })),
    faqs: faqs.map((texts, i) => ({ id: i + 1, position: i, texts })),
    media: IMAGES.map((url, i) => ({ id: i + 1, type: 'IMAGE', url, position: i })),
    theme: null,
    reviews: [
      { id: 1, position: 0, author: 'Salma', city: 'Rabat', rating: 5, body: 'Very pure, my hair has never been so soft.' },
      { id: 2, position: 1, author: 'Karim', city: 'Casablanca', rating: 5, body: 'Arrived in two days, well packaged.' },
      { id: 3, position: 2, author: 'Nadia', city: 'Fès', rating: 4, body: 'Lovely oil, I use it every night.' },
    ],
    relatedIds: [],
    related: [
      { id: 101, slug: 'demo', price: 89, oldPrice: null, status: 'PUBLISHED', categoryId: null, names: t('صابون بلدي', 'Savon beldi', 'Beldi soap'), imageUrl: IMAGES[1] },
      { id: 102, slug: 'demo', price: 120, oldPrice: 150, status: 'PUBLISHED', categoryId: null, names: t('غسول', 'Ghassoul', 'Ghassoul clay'), imageUrl: IMAGES[4] },
      { id: 103, slug: 'demo', price: 65, oldPrice: null, status: 'PUBLISHED', categoryId: null, names: t('ماء الورد', 'Eau de rose', 'Rose water'), imageUrl: IMAGES[3] },
      { id: 104, slug: 'demo', price: 210, oldPrice: null, status: 'PUBLISHED', categoryId: null, names: t('مجموعة العناية', 'Coffret soin', 'Care set'), imageUrl: IMAGES[2] },
    ],
  }
}
