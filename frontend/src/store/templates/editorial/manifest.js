// Template 02 — magazine-style brand story.
export default {
  code: 'editorial',
  name: 'Editorial',
  tagline: 'Brand story, magazine layout',
  badge: 'Story-led',
  frame: 'dark',
  description:
    'Long-form brand story layout. Full-bleed hero, alternating image and text sections, testimonials as quotes and a sticky buy bar on phones.',
  defaultColor: '#9a3412',
  // No related-products section: this layout keeps the visitor on one story.
  sections: ['description', 'features', 'reviews', 'faq'],
  options: [
    {
      key: 'hero',
      label: 'Hero',
      default: 'full',
      choices: [
        { value: 'full', label: 'Full-screen image' },
        { value: 'split', label: 'Image beside the title' },
      ],
    },
    {
      key: 'tone',
      label: 'Background',
      default: 'cream',
      choices: [
        { value: 'cream', label: 'Cream' },
        { value: 'dark', label: 'Dark' },
      ],
    },
  ],
}
