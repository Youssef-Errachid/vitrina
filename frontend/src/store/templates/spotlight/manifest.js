// Template 03 — Spotlight: high-conversion sales page for COD stores.
export default {
  code: 'spotlight',
  name: 'Spotlight',
  tagline: 'High-conversion sales page',
  badge: 'Best for ads',
  frame: 'dark',
  description:
    'Product on stage, order form right under the hero, benefits as icons, reviews carousel and FAQ. Built for traffic from ads and social media.',
  defaultColor: '#623B27',
  sections: ['description', 'features', 'reviews', 'faq', 'related'],
  options: [
    {
      key: 'stage',
      label: 'Stage',
      default: 'dark',
      choices: [
        { value: 'dark', label: 'Espresso stage' },
        { value: 'light', label: 'Warm-linen stage' },
      ],
    },
    {
      key: 'orderPlacement',
      label: 'Order placement',
      default: 'early',
      choices: [
        { value: 'early', label: 'Right after hero' },
        { value: 'end', label: 'At bottom' },
      ],
    },
  ],
}