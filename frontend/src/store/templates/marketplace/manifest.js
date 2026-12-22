// Template 01 — complete e-commerce product page.
export default {
  code: 'marketplace',
  name: 'Marketplace',
  tagline: 'Complete e-commerce page',
  badge: 'Recommended',
  frame: 'light',
  description:
    'Classic e-commerce product page. Gallery on the left, purchase box on the right, structured details and FAQ below.',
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
