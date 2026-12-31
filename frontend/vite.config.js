import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// Preload the lazily loaded landing motion chunks in parallel with the entry
// bundle. The inline loader only runs on `/` so catalog and admin routes do not
// pay for GSAP/Lenis bytes.
function landingMotionPreload() {
  const motionChunks = new Set([
    'LandingMotion',
    'useLandingMotion',
    'src',
    'gsap-core',
    'CSSPlugin',
    'ScrollTrigger',
    'SplitText',
    'lenis',
  ])
  return {
    name: 'landing-motion-preload',
    apply: 'build',
    enforce: 'post',
    generateBundle(_, bundle) {
      const html = bundle['index.html']
      if (!html || html.type !== 'asset') return
      const files = Object.values(bundle)
        .filter((item) => item.type === 'chunk' && motionChunks.has(item.name))
        .map((item) => item.fileName)
      if (!files.length) return
      const script = `<script>if(location.pathname==='/'){for(const f of ${JSON.stringify(files)}){const l=document.createElement('link');l.rel='modulepreload';l.crossOrigin='';l.href='/'+f;document.head.appendChild(l)}}</script>`
      html.source = html.source.replace('</head>', `${script}</head>`)
    },
  }
}

// Preload the login arch image only where it is above the fold: the landing
// hero and the admin login showcase. Store and privacy pages skip it.
function loginArchPreload() {
  return {
    name: 'login-arch-preload',
    apply: 'build',
    enforce: 'post',
    generateBundle(_, bundle) {
      const html = bundle['index.html']
      if (!html || html.type !== 'asset') return
      const image = Object.values(bundle).find(
        (item) => item.type === 'asset' && /(^|\/)login-arch-[^/]+\.webp$/.test(item.fileName),
      )
      if (!image) return
      const script = `<script>if(location.pathname==='/'||location.pathname==='/admin/login'){const l=document.createElement('link');l.rel='preload';l.as='image';l.type='image/webp';l.href='/${image.fileName}';l.setAttribute('fetchpriority','high');document.head.appendChild(l)}</script>`
      html.source = html.source.replace('</head>', `${script}</head>`)
    },
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss(), landingMotionPreload(), loginArchPreload()],
  server: { proxy: { '/api': 'http://localhost:8080' } },
})
