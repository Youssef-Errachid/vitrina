// Template 01 — complete e-commerce product page.
export default {
  code: 'marketplace',
  name: 'Marketplace',
  tagline: 'Complete e-commerce page',
  description:
    'Image gallery with thumbnails, price and buy buttons, trust badges, features, customer reviews, FAQ and related products.',
  defaultColor: '#2563eb',
  sections: ['description', 'features', 'reviews', 'faq', 'related'],
  options: [
    {
      key: 'gallery',
      label: 'Gallery',
      default: 'thumbnails',
      choices: [
        { value: 'thumbnails', label: 'Main image + thumbnails' },
        { value: 'grid', label: 'Image grid (desktop)' },
      ],
    },
    {
      key: 'badges',
      label: 'Trust badges',
      default: 'show',
      choices: [
        { value: 'show', label: 'Shown' },
        { value: 'hide', label: 'Hidden' },
      ],
    },
  ],
}
