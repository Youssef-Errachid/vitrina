import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react'
import { useLandingContent } from './content'
import LandingHeader from './sections/LandingHeader'
import Hero from './sections/Hero'
import LandingFooter from './sections/LandingFooter'

const LandingMotion = lazy(() => import('./LandingMotion'))
const LandingBelowFold = lazy(() => import('./sections/LandingBelowFold'))

export default function LandingPage() {
  const rootRef = useRef(null)
  const [menuOpen, setMenuOpen] = useState(false)
  const [productsReady, setProductsReady] = useState(false)
  const [sectionsReady, setSectionsReady] = useState(false)
  const [collectionVisible, setCollectionVisible] = useState(true)
  const [afterPaint, setAfterPaint] = useState(false)
  const { content, t, lang } = useLandingContent()

  const openMenu = useCallback(() => setMenuOpen(true), [])
  const closeMenu = useCallback(() => setMenuOpen(false), [])
  const onProductsReady = useCallback(() => setProductsReady(true), [])
  const onSectionsReady = useCallback(() => setSectionsReady(true), [])

  // Mount the motion layer and below-the-fold sections one frame after the
  // first paint so their chunks never block the initial content from appearing.
  useEffect(() => {
    let second = 0
    const first = requestAnimationFrame(() => {
      second = requestAnimationFrame(() => setAfterPaint(true))
    })
    return () => {
      cancelAnimationFrame(first)
      cancelAnimationFrame(second)
    }
  }, [])

  useEffect(() => {
    const previousTitle = document.title
    const existingMeta = document.head.querySelector('meta[name="description"]')
    const previousDescription = existingMeta?.getAttribute('content')
    const meta = existingMeta ?? document.createElement('meta')
    if (!existingMeta) {
      meta.setAttribute('name', 'description')
      document.head.appendChild(meta)
    }
    document.title = t(content.metaTitle, { headline: t(content.hero.title) })
    meta.setAttribute('content', t(content.metaDescription))

    return () => {
      document.title = previousTitle
      if (existingMeta) {
        if (previousDescription !== null) existingMeta.setAttribute('content', previousDescription)
      } else {
        meta.remove()
      }
    }
  }, [lang, t, content])

  return (
    <div
      ref={rootRef}
      className="flex min-h-screen flex-col bg-login-surface-container font-login-body text-login-on-surface antialiased"
    >
      <a
        href="#main-content"
        onClick={() => {
          document.getElementById('main-content')?.focus()
        }}
        className="sr-only rounded-login-full bg-login-ivory-cream px-login-gutter-md py-login-gutter-sm font-login-label text-login-label-lg text-login-espresso focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-[60] focus:outline-none focus:ring-2 focus:ring-login-accent"
      >
        {t(content.skipToContent)}
      </a>

      {afterPaint && (
        <Suspense fallback={null}>
          <LandingMotion
            rootRef={rootRef}
            menuOpen={menuOpen}
            productsReady={productsReady}
            sectionsReady={sectionsReady}
            lang={lang}
          />
        </Suspense>
      )}

      <LandingHeader
        menuOpen={menuOpen}
        onOpenMenu={openMenu}
        onCloseMenu={closeMenu}
        showCollection={collectionVisible}
      />

      <main id="main-content" tabIndex={-1} className="flex-1 outline-none">
        <Hero showCollection={collectionVisible} />
        {afterPaint && (
          <Suspense fallback={null}>
            <LandingBelowFold
              onReady={onProductsReady}
              onMounted={onSectionsReady}
              onCollectionChange={setCollectionVisible}
              showCollection={collectionVisible}
            />
          </Suspense>
        )}
      </main>

      <LandingFooter showCollection={collectionVisible} />
    </div>
  )
}
