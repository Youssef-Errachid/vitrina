// Template 04 — Gallery: minimal, image-first luxury layout.
export default {
  code: 'gallery',
  name: 'Gallery',
  tagline: 'Minimal, image-first',
  badge: 'Minimal',
  frame: 'light',
  description:
    'Large images stacked on one side, product information and order button fixed on the other. Quiet typography, lots of white space.',
  defaultColor: '#341C0C',
  sections: ['description', 'features', 'faq', 'related'],
  options: [
    {
      key: 'imageLayout',
      label: 'Image layout',
      default: 'stack',
      choices: [
        { value: 'stack', label: 'Stack (one image per row)' },
        { value: 'grid', label: 'Grid (2-column mosaic)' },
      ],
    },
    {
      key: 'infoSide',
      label: 'Info side',
      default: 'end',
      choices: [
        { value: 'end', label: 'Right (logical, follows RTL)' },
        { value: 'start', label: 'Left (logical, follows RTL)' },
      ],
    },
  ],
}