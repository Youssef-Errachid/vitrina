import { useEffect, useRef } from 'react'
import { useGSAP } from '@gsap/react'
import 'lenis/dist/lenis.css'

const HEADER_OFFSET = -64

const nextTask = () => new Promise((resolve) => setTimeout(resolve, 0))

function isRtl(root) {
  return getComputedStyle(root).direction === 'rtl' || document.documentElement.dir === 'rtl'
}

export default function LandingMotionRunner(props) {
  useLandingMotion(props.rootRef, props)
  return null
}

function useLandingMotion(
  rootRef,
  { api, menuOpen = false, productsReady = false, sectionsReady = false, lang = 'en' } = {},
) {
  const { gsap, ScrollTrigger, SplitText, Lenis } = api
  const menuOpenRef = useRef(menuOpen)
  const lenisRef = useRef(null)
  const pendingAnchorRef = useRef(null)

  useEffect(() => {
    menuOpenRef.current = menuOpen
  }, [menuOpen])

  // Smooth scrolling on the landing page only, synced with ScrollTrigger.
  // Disabled under reduced motion and destroyed on unmount so other pages keep native scrolling.
  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const lenis = new Lenis({
      duration: 1.05,
      smoothWheel: true,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    })
    lenisRef.current = lenis

    const onScroll = () => ScrollTrigger.update()
    lenis.on('scroll', onScroll)

    const raf = (time) => lenis.raf(time * 1000)
    gsap.ticker.add(raf)
    gsap.ticker.lagSmoothing(0)

    return () => {
      gsap.ticker.remove(raf)
      lenis.off('scroll', onScroll)
      lenis.destroy()
      if (lenisRef.current === lenis) lenisRef.current = null
      ScrollTrigger.refresh()
    }
  }, [rootRef, gsap, ScrollTrigger, Lenis])

  // In-page anchors work with Lenis, with reduced motion, and after the mobile menu closes.
  useEffect(() => {
    const onAnchorClick = (event) => {
      const anchor = event.target instanceof Element ? event.target.closest('a[href^="#"]') : null
      if (!anchor) return
      const hash = anchor.getAttribute('href')
      if (!hash || hash === '#') return
      const target = document.querySelector(hash)
      if (!target) return
      event.preventDefault()
      window.history.replaceState(null, '', hash)

      // The mobile menu locks the page while open; queue the jump until it closes.
      if (menuOpenRef.current) {
        pendingAnchorRef.current = target
        return
      }

      const lenis = lenisRef.current
      if (lenis) {
        lenis.scrollTo(target, { offset: HEADER_OFFSET, duration: 1.1, force: true })
      } else {
        const top = target.getBoundingClientRect().top + window.scrollY + HEADER_OFFSET
        window.scrollTo({ top, behavior: 'auto' })
      }
      if (target.hasAttribute('tabindex')) target.focus({ preventScroll: true })
    }

    document.addEventListener('click', onAnchorClick, true)
    return () => document.removeEventListener('click', onAnchorClick, true)
  }, [])

  // Pause/resume Lenis with the mobile menu and flush any queued anchor jump.
  useEffect(() => {
    const lenis = lenisRef.current
    if (menuOpen) {
      lenis?.stop()
      return
    }
    lenis?.start()

    const target = pendingAnchorRef.current
    if (!target) return
    pendingAnchorRef.current = null

    const frame = requestAnimationFrame(() => {
      const current = lenisRef.current
      if (current) {
        current.scrollTo(target, { offset: HEADER_OFFSET, duration: 1.1, force: true })
      } else {
        const top = target.getBoundingClientRect().top + window.scrollY + HEADER_OFFSET
        window.scrollTo({ top, behavior: 'auto' })
      }
      if (target.hasAttribute('tabindex')) target.focus({ preventScroll: true })
    })
    return () => cancelAnimationFrame(frame)
  }, [menuOpen])

  // Hero intro, hero parallax and header behavior. The below-the-fold
  // choreography lives in its own effect so it can attach after its chunk mounts.
  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    const q = (selector) => Array.from(root.querySelectorAll(selector))
    const ctx = gsap.context(() => {})
    const splits = []
    const cleanups = []
    let cancelled = false

    const createSplit = (element, makeTween) => {
      if (!element) return null
      const split = SplitText.create(element, {
        type: 'lines',
        mask: 'lines',
        onSplit(self) {
          return makeTween(self.lines)
        },
      })
      splits.push(split)
      return split
    }

    const setupHeader = () => {
      const heroSection = q('[data-anim="hero-section"]')[0]
      const header = q('[data-anim="header"]')[0]
      if (!header) return
      let compact = false
      let hidden = false
      let lastY = 0
      const showHeader = () => {
        if (!hidden) return
        hidden = false
        gsap.to(header, { yPercent: 0, duration: 0.35, ease: 'power2.out', overwrite: 'auto' })
      }
      ScrollTrigger.create({
        start: 0,
        end: 'max',
        onUpdate: (self) => {
          const y = self.scroll()
          const threshold = Math.max(220, (heroSection?.offsetHeight ?? window.innerHeight) - 80)
          const nextCompact = y > threshold
          if (nextCompact !== compact) {
            compact = nextCompact
            header.dataset.compact = compact ? 'true' : 'false'
            gsap.to(header, {
              height: compact ? 56 : 64,
              duration: 0.3,
              ease: 'power2.out',
              overwrite: 'auto',
            })
          }
          if (menuOpenRef.current) {
            showHeader()
            lastY = y
            return
          }
          if (y < 120) {
            showHeader()
          } else if (self.direction === 1 && y > lastY + 8 && y > 180 && !hidden) {
            hidden = true
            gsap.to(header, { yPercent: -110, duration: 0.4, ease: 'power2.inOut', overwrite: 'auto' })
          } else if (self.direction === -1 && y < lastY - 8 && hidden) {
            showHeader()
          }
          lastY = y
        },
      })
      cleanups.push(() => {
        gsap.killTweensOf(header)
        gsap.set(header, { clearProps: 'transform,height' })
        header.removeAttribute('data-compact')
      })

      // Magnetic hover on primary pills (fine pointers only, max 6px).
      if (window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
        q('[data-magnetic]').forEach((el) => {
          const xTo = gsap.quickTo(el, 'x', { duration: 0.45, ease: 'power3.out' })
          const yTo = gsap.quickTo(el, 'y', { duration: 0.45, ease: 'power3.out' })
          const onMove = (event) => {
            const rect = el.getBoundingClientRect()
            const relX = event.clientX - (rect.left + rect.width / 2)
            const relY = event.clientY - (rect.top + rect.height / 2)
            xTo(gsap.utils.clamp(-6, 6, relX * 0.18))
            yTo(gsap.utils.clamp(-6, 6, relY * 0.32))
          }
          const onLeave = () => {
            xTo(0)
            yTo(0)
          }
          el.addEventListener('pointermove', onMove)
          el.addEventListener('pointerleave', onLeave)
          cleanups.push(() => {
            el.removeEventListener('pointermove', onMove)
            el.removeEventListener('pointerleave', onLeave)
          })
        })
      }
    }

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    if (reducedMotion) {
      ctx.add(() => {
        const heroItems = q(
          '[data-anim="hero-eyebrow"], [data-anim="hero-title"], [data-anim="hero-description"], [data-anim="hero-actions"], [data-anim="hero-stat"], [data-anim="hero-caption"]',
        )
        if (heroItems.length) {
          gsap.from(heroItems, {
            opacity: 0,
            duration: 0.35,
            stagger: 0.04,
            ease: 'power1.out',
            clearProps: 'opacity',
          })
        }
        const heroFrame = q('[data-anim="hero-image-frame"]')[0]
        if (heroFrame) {
          gsap.from(heroFrame, {
            opacity: 0,
            duration: 0.45,
            ease: 'power1.out',
            clearProps: 'opacity',
          })
        }
      })
    } else {
      const run = async () => {
        // Hero title: masked line-by-line rise.
        ctx.add(() => {
          const heroTitle = q('[data-anim="hero-title"]')[0]
          createSplit(heroTitle, (lines) =>
            gsap.from(lines, {
              yPercent: 112,
              duration: 1.05,
              stagger: 0.08,
              ease: 'power4.out',
              delay: 0.05,
            }),
          )
        })
        await nextTask()
        if (cancelled) return

        // Hero intro (~1.6s): copy, stats, image reveal and caption.
        ctx.add(() => {
          const intro = gsap.timeline({ defaults: { ease: 'power3.out' } })
          const eyebrow = q('[data-anim="hero-eyebrow"]')
          const description = q('[data-anim="hero-description"]')
          const actions = q('[data-anim="hero-actions"]')
          const divider = q('[data-anim="hero-divider"]')
          const imageFrame = q('[data-anim="hero-image-frame"]')
          const image = q('[data-anim="hero-image"]')
          const stats = q('[data-anim="hero-stat"]')
          const caption = q('[data-anim="hero-caption"]')
          if (eyebrow.length) intro.from(eyebrow, { y: 12, autoAlpha: 0, duration: 0.5 }, 0)
          if (description.length) intro.from(description, { y: 16, autoAlpha: 0, duration: 0.6 }, 0.35)
          if (actions.length) intro.from(actions, { y: 16, autoAlpha: 0, duration: 0.6 }, 0.5)
          if (divider.length) {
            intro.fromTo(
              divider,
              { scaleX: 0, transformOrigin: isRtl(root) ? 'right center' : 'left center' },
              { scaleX: 1, duration: 0.65, ease: 'power2.inOut' },
              0.55,
            )
          }
          if (imageFrame.length) {
            intro.fromTo(
              imageFrame,
              { clipPath: 'inset(100% 0% 0% 0%)' },
              { clipPath: 'inset(0% 0% 0% 0%)', duration: 0.82, ease: 'power3.out' },
              0.08,
            )
          }
          if (image.length) intro.from(image, { scale: 1.2, duration: 0.95, ease: 'power3.out' }, 0.08)
          if (stats.length) intro.from(stats, { y: 14, autoAlpha: 0, duration: 0.55, stagger: 0.09 }, 0.72)
          if (caption.length) intro.from(caption, { y: 18, autoAlpha: 0, duration: 0.6 }, 0.68)
        })
        await nextTask()
        if (cancelled) return

        // Hero parallax: image drifts -8% while the copy fades back.
        ctx.add(() => {
          const heroSection = q('[data-anim="hero-section"]')[0]
          const image = q('[data-anim="hero-image"]')
          const heroCopy = q('[data-anim="hero-copy"]')[0]
          if (heroSection && image.length) {
            gsap.to(image, {
              yPercent: -8,
              ease: 'none',
              scrollTrigger: { trigger: heroSection, start: 'top top', end: 'bottom top', scrub: true },
            })
          }
          if (heroSection && heroCopy) {
            gsap.to(heroCopy, {
              opacity: 0.35,
              ease: 'none',
              scrollTrigger: { trigger: heroSection, start: 'top top', end: 'bottom top', scrub: true },
            })
          }
        })
        await nextTask()
        if (cancelled) return

        ctx.add(setupHeader)
      }
      run()
    }

    return () => {
      cancelled = true
      cleanups.forEach((fn) => fn())
      ctx.revert()
      splits.forEach((split) => {
        split.kill()
        split.revert()
      })
    }
  }, [rootRef, lang, gsap, ScrollTrigger, SplitText])

  // Below-the-fold headings, craft photos/features and closing banner.
  // Runs once the lazily mounted sections are in the DOM.
  useEffect(() => {
    const root = rootRef.current
    if (!root || !sectionsReady) return
    const q = (selector) => Array.from(root.querySelectorAll(selector))
    const ctx = gsap.context(() => {})
    const splits = []
    const timers = new Set()
    let cancelled = false
    let observer = null
    let refreshFrame = 0

    const schedule = (fn) => {
      const id = setTimeout(() => {
        timers.delete(id)
        if (!cancelled) ctx.add(fn)
      }, 0)
      timers.add(id)
    }

    const createSplit = (element, makeTween) => {
      if (!element) return null
      const split = SplitText.create(element, {
        type: 'lines',
        mask: 'lines',
        onSplit(self) {
          return makeTween(self.lines)
        },
      })
      splits.push(split)
      return split
    }

    const revealHeading = ({ trigger, eyebrow: eyebrowSel, title: titleSel }) => {
      const triggerEl = q(trigger)[0]
      const eyebrowEl = q(eyebrowSel)[0]
      const titleEl = q(titleSel)[0]
      if (!triggerEl) return
      if (eyebrowEl) {
        gsap.from(eyebrowEl, {
          y: 12,
          autoAlpha: 0,
          duration: 0.5,
          ease: 'power3.out',
          scrollTrigger: { trigger: triggerEl, start: 'top 75%', once: true },
        })
      }
      createSplit(titleEl, (lines) =>
        gsap.from(lines, {
          yPercent: 110,
          duration: 0.9,
          stagger: 0.08,
          ease: 'power4.out',
          scrollTrigger: { trigger: triggerEl, start: 'top 75%', once: true },
        }),
      )
    }

    const setupCraftSection = () => {
      const craftSection = q('[data-section="craft"]')[0]
      q('[data-anim="craft-frame"]').forEach((frame) => {
        gsap.fromTo(
          frame,
          { clipPath: 'inset(0% 0% 100% 0%)' },
          {
            clipPath: 'inset(0% 0% 0% 0%)',
            duration: 0.95,
            ease: 'power3.out',
            scrollTrigger: { trigger: frame, start: 'top 85%', once: true },
          },
        )
      })
      if (craftSection) {
        q('[data-anim="craft-photo"]').forEach((photo, index) => {
          gsap.to(photo, {
            yPercent: index === 0 ? -6 : 6,
            ease: 'none',
            scrollTrigger: { trigger: craftSection, start: 'top bottom', end: 'bottom top', scrub: true },
          })
        })
      }
    }

    const setupCraftFeatures = () => {
      const featuresWrap = q('[data-anim="craft-features"]')[0]
      const featureRows = q('[data-anim="craft-feature"]')
      if (!featuresWrap || !featureRows.length) return
      const tl = gsap.timeline({
        scrollTrigger: { trigger: featuresWrap, start: 'top 82%', once: true },
      })
      featureRows.forEach((row, index) => {
        const icon = row.querySelector('[data-anim="craft-feature-icon"]')
        tl.from(row, { y: 22, autoAlpha: 0, duration: 0.55, ease: 'power2.out' }, index * 0.14)
        if (icon) {
          tl.from(icon, { scale: 0.6, duration: 0.55, ease: 'back.out(2.4)' }, index * 0.14 + 0.08)
        }
      })
    }

    const setupBanner = () => {
      const banner = q('[data-anim="closing-banner"]')[0]
      const atelier = q('[data-section="atelier"]')[0]
      if (!banner || !atelier) return
      gsap.fromTo(
        banner,
        { scale: 0.94, borderRadius: 48, transformOrigin: 'center center' },
        {
          scale: 1,
          borderRadius: 24,
          ease: 'none',
          scrollTrigger: { trigger: atelier, start: 'top 88%', end: 'bottom bottom', scrub: 0.5 },
        },
      )
    }

    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    if (reducedMotion) {
      // Reduced motion: fade only, no transforms, no SplitText, no parallax.
      ctx.add(() => {
        const fadeOnScroll = (selector) => {
          q(selector).forEach((el) => {
            gsap.from(el, {
              opacity: 0,
              duration: 0.4,
              ease: 'power1.out',
              clearProps: 'opacity',
              scrollTrigger: { trigger: el, start: 'top 85%', once: true },
            })
          })
        }
        fadeOnScroll('[data-anim="collection-head"]')
        fadeOnScroll('[data-anim="craft-copy"]')
        fadeOnScroll('[data-anim="craft-frame"]')
        fadeOnScroll('[data-anim="craft-feature"]')
        fadeOnScroll('[data-anim="banner-content"]')
      })
    } else {
      // Attach each below-the-fold group when it first approaches the viewport.
      const lazySetups = new Map()
      const addLazy = (selector, setup) => {
        const element = q(selector)[0]
        if (element) lazySetups.set(element, setup)
      }
      addLazy('[data-anim="collection-head"]', () =>
        revealHeading({
          trigger: '[data-anim="collection-head"]',
          eyebrow: '[data-anim="collection-eyebrow"]',
          title: '[data-anim="collection-title"]',
        }),
      )
      addLazy('[data-anim="craft-copy"]', () =>
        revealHeading({
          trigger: '[data-anim="craft-copy"]',
          eyebrow: '[data-anim="craft-eyebrow"]',
          title: '[data-anim="craft-title"]',
        }),
      )
      addLazy('[data-section="craft"]', setupCraftSection)
      addLazy('[data-anim="craft-features"]', setupCraftFeatures)
      addLazy('[data-section="atelier"]', setupBanner)
      addLazy('[data-anim="banner-content"]', () =>
        revealHeading({
          trigger: '[data-anim="banner-content"]',
          eyebrow: '[data-anim="banner-eyebrow"]',
          title: '[data-anim="banner-title"]',
        }),
      )

      observer = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (!entry.isIntersecting) return
            const setup = lazySetups.get(entry.target)
            if (!setup) return
            lazySetups.delete(entry.target)
            observer.unobserve(entry.target)
            schedule(setup)
          })
          if (lazySetups.size === 0) observer.disconnect()
        },
        { rootMargin: '0px 0px 0px 0px' },
      )
      lazySetups.forEach((_, element) => observer.observe(element))
    }

    // The new sections change page height; recalculate trigger positions.
    refreshFrame = requestAnimationFrame(() => {
      if (!cancelled) ScrollTrigger.refresh()
    })

    return () => {
      cancelled = true
      cancelAnimationFrame(refreshFrame)
      timers.forEach((id) => clearTimeout(id))
      observer?.disconnect()
      ctx.revert()
      splits.forEach((split) => {
        split.kill()
        split.revert()
      })
    }
  }, [rootRef, sectionsReady, lang, gsap, ScrollTrigger, SplitText])

  // Stagger product cards once the real products have loaded, then refresh ScrollTrigger.
  useGSAP(
    () => {
      if (!productsReady) return
      const root = rootRef.current
      if (!root) return
      const cards = Array.from(root.querySelectorAll('[data-anim="product-card"]'))
      const trigger = cards[0]?.parentElement
      if (!cards.length || !trigger) return
      let mm = null
      let observer = null
      let refreshId = 0

      const setup = () => {
        mm = gsap.matchMedia()
        mm.add('(prefers-reduced-motion: no-preference)', () => {
          gsap.set(cards, { y: 40, autoAlpha: 0 })
          gsap.to(cards, {
            y: 0,
            autoAlpha: 1,
            duration: 0.75,
            stagger: 0.12,
            ease: 'power3.out',
            scrollTrigger: { trigger, start: 'top 85%', once: true },
          })
        })
        mm.add('(prefers-reduced-motion: reduce)', () => {
          gsap.from(cards, {
            opacity: 0,
            duration: 0.4,
            stagger: 0.08,
            clearProps: 'opacity',
            scrollTrigger: { trigger, start: 'top 85%', once: true },
          })
        })
      }

      observer = new IntersectionObserver(
        (entries) => {
          if (!entries.some((entry) => entry.isIntersecting)) return
          observer.disconnect()
          setup()
        },
        { rootMargin: '0px 0px 10% 0px' },
      )
      observer.observe(trigger)

      // Refresh once more after the asynchronous product list has rendered.
      refreshId = setTimeout(() => ScrollTrigger.refresh(), 0)

      return () => {
        clearTimeout(refreshId)
        observer?.disconnect()
        mm?.revert()
      }
    },
    { scope: rootRef, dependencies: [productsReady] },
  )

  // Mobile menu: fade in and stagger its links (the menu is portaled to body).
  useGSAP(
    () => {
      const header = document.querySelector('[data-anim="header"]')
      if (menuOpen && header) gsap.set(header, { yPercent: 0 })
      if (!menuOpen) return
      const menu = document.querySelector('[data-anim="mobile-menu"]')
      if (!menu) return
      const links = Array.from(menu.querySelectorAll('[data-anim="mobile-link"]'))
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        gsap.from(menu, { opacity: 0, duration: 0.25, clearProps: 'opacity' })
        return
      }
      const timeline = gsap.timeline()
      timeline.fromTo(menu, { opacity: 0 }, { opacity: 1, duration: 0.25, ease: 'power2.out' })
      timeline.fromTo(
        links,
        { y: 24, autoAlpha: 0 },
        { y: 0, autoAlpha: 1, duration: 0.5, stagger: 0.06, ease: 'power3.out' },
        0.08,
      )
    },
    { scope: rootRef, dependencies: [menuOpen], revertOnUpdate: false },
  )
}
