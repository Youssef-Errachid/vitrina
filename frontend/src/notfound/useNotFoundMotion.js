import { useGSAP } from '@gsap/react'
import gsap from 'gsap'
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin.js'
import { SplitText } from 'gsap/SplitText.js'

gsap.registerPlugin(DrawSVGPlugin, SplitText)

// Intro choreography, idle door light and pointer parallax for the 404 page.
export default function useNotFoundMotion(rootRef, { variant = 'page', lang = 'en' } = {}) {
  useGSAP(
    () => {
      const root = rootRef.current
      if (!root) return

      const q = (selector) => root.querySelector(selector)
      const qa = (selector) => Array.from(root.querySelectorAll(selector))
      const splits = []
      const cleanups = []
      let mm = null

      const createSplit = (element, options) => {
        if (!element) return null
        const split = SplitText.create(element, options)
        splits.push(split)
        return split
      }

      const cleanup = () => {
        cleanups.forEach((fn) => fn())
        splits.forEach((split) => split.revert())
        mm?.revert()
      }

      mm = gsap.matchMedia()

      mm.add('(prefers-reduced-motion: no-preference)', () => {
        const outer = q('[data-nf="arch-outer"]')
        const inner = q('[data-nf="arch-inner"]')
        const floors = qa('[data-nf="arch-floor"]')
        const pedestal = q('[data-nf="arch-pedestal"]')
        const vasePaths = qa('[data-nf="vase"]')
        const vaseBreathe = q('[data-nf="vase-breathe"]')
        const code = q('[data-nf="code"]')
        const eyebrow = q('[data-nf="eyebrow"]')
        const title = q('[data-nf="title"]')
        const text = q('[data-nf="text"]')
        const search = q('[data-nf="search"]')
        const actions = q('[data-nf="actions"]')
        const sweep = q('[data-nf="sweep"]')

        if (sweep) gsap.set(sweep, { autoAlpha: 0 })

        const tl = gsap.timeline({ defaults: { overwrite: 'auto' } })

        // 1. Draw the architecture from the floor up.
        if (outer) {
          tl.fromTo(
            outer,
            { drawSVG: '0%' },
            { drawSVG: '100%', duration: 1.1, ease: 'power2.inOut' },
            0,
          )
        }
        if (inner) {
          tl.fromTo(
            inner,
            { drawSVG: '0%' },
            { drawSVG: '100%', duration: 0.95, ease: 'power2.inOut' },
            0.15,
          )
        }
        if (floors.length) {
          tl.fromTo(
            floors,
            { drawSVG: '0%' },
            { drawSVG: '100%', duration: 0.4, ease: 'power2.out' },
            0.95,
          )
        }
        if (pedestal) {
          tl.fromTo(
            pedestal,
            { drawSVG: '0%' },
            { drawSVG: '100%', duration: 0.45, ease: 'power2.out' },
            1.05,
          )
        }
        if (vasePaths.length) {
          tl.fromTo(
            vasePaths,
            { drawSVG: '0%' },
            { drawSVG: '100%', duration: 0.45, ease: 'power2.out', stagger: 0.06 },
            1.15,
          )
        }

        // 2. 404 rises out of its mask while the arch completes.
        const codeSplit = createSplit(code, { type: 'chars', mask: 'chars' })
        if (codeSplit) {
          tl.from(
            codeSplit.chars,
            {
              yPercent: 100,
              duration: 0.9,
              stagger: 0.06,
              ease: 'power4.out',
            },
            0.55,
          )
        }

        // 3. Copy, search and actions fade up in sequence.
        if (eyebrow) {
          tl.from(
            eyebrow,
            { y: 16, autoAlpha: 0, duration: 0.55, ease: 'power2.out' },
            0.75,
          )
        }
        const titleSplit = createSplit(title, { type: 'lines', mask: 'lines' })
        if (titleSplit) {
          tl.from(
            titleSplit.lines,
            {
              yPercent: 110,
              duration: 0.8,
              stagger: 0.08,
              ease: 'power4.out',
            },
            0.85,
          )
        }
        const revealItems = [text, search, actions].filter(Boolean)
        if (revealItems.length) {
          tl.from(
            revealItems,
            {
              y: 16,
              autoAlpha: 0,
              duration: 0.55,
              stagger: 0.08,
              ease: 'power2.out',
            },
            1.05,
          )
        }

        // Idle: vase breathing float.
        if (vaseBreathe) {
          gsap.fromTo(
            vaseBreathe,
            { y: 3 },
            {
              y: -3,
              duration: 4,
              ease: 'sine.inOut',
              yoyo: true,
              repeat: -1,
              delay: 1.8,
            },
          )
        }

        // Idle: soft warm light sweeping across the doorway every ~6s.
        if (sweep) {
          const sweepTimeline = gsap.timeline({
            repeat: -1,
            repeatDelay: 4.4,
            delay: 2,
          })
          sweepTimeline.fromTo(
            sweep,
            { x: 20, autoAlpha: 0 },
            { x: 210, duration: 1.6, ease: 'power1.inOut' },
            0,
          )
          sweepTimeline.to(sweep, { autoAlpha: 0.35, duration: 0.45, ease: 'power1.in' }, 0)
          sweepTimeline.to(sweep, { autoAlpha: 0, duration: 0.5, ease: 'power1.out' }, 1.1)
        }
      })

      // Reduced motion: a single 300ms fade, no transforms or idle loops.
      mm.add('(prefers-reduced-motion: reduce)', () => {
        const sweep = q('[data-nf="sweep"]')
        if (sweep) gsap.set(sweep, { autoAlpha: 0 })
        const content = q('[data-nf="content"]') ?? root
        gsap.fromTo(
          content,
          { opacity: 0 },
          {
            opacity: 1,
            duration: 0.3,
            ease: 'power1.out',
            clearProps: 'opacity',
          },
        )
      })

      // Pointer-fine only: light depth parallax and magnetic primary button.
      mm.add('(prefers-reduced-motion: no-preference) and (pointer: fine)', () => {
        const arch = q('[data-nf="arch"]')
        const codeParallax = q('[data-nf="code-parallax"]')
        const isRtl = () =>
          document.documentElement.dir === 'rtl' ||
          getComputedStyle(root).direction === 'rtl'

        const archX = arch ? gsap.quickTo(arch, 'x', { duration: 0.7, ease: 'power3.out' }) : null
        const archY = arch ? gsap.quickTo(arch, 'y', { duration: 0.7, ease: 'power3.out' }) : null
        const codeX = codeParallax
          ? gsap.quickTo(codeParallax, 'x', { duration: 0.7, ease: 'power3.out' })
          : null
        const codeY = codeParallax
          ? gsap.quickTo(codeParallax, 'y', { duration: 0.7, ease: 'power3.out' })
          : null

        const onPointerMove = (event) => {
          const rect = root.getBoundingClientRect()
          const xDir = isRtl() ? -1 : 1
          const nx = gsap.utils.clamp(
            -1,
            1,
            ((event.clientX - (rect.left + rect.width / 2)) / (rect.width / 2)) * xDir,
          )
          const ny = gsap.utils.clamp(
            -1,
            1,
            (event.clientY - (rect.top + rect.height / 2)) / (rect.height / 2),
          )
          archX?.(-nx * 8)
          archY?.(-ny * 8)
          codeX?.(-nx * 14)
          codeY?.(-ny * 14)
        }

        const resetParallax = () => {
          archX?.(0)
          archY?.(0)
          codeX?.(0)
          codeY?.(0)
        }

        root.addEventListener('pointermove', onPointerMove)
        root.addEventListener('pointerleave', resetParallax)
        cleanups.push(() => {
          root.removeEventListener('pointermove', onPointerMove)
          root.removeEventListener('pointerleave', resetParallax)
        })

        qa('[data-magnetic]').forEach((el) => {
          const xTo = gsap.quickTo(el, 'x', { duration: 0.45, ease: 'power3.out' })
          const yTo = gsap.quickTo(el, 'y', { duration: 0.45, ease: 'power3.out' })
          const onMove = (event) => {
            const rect = el.getBoundingClientRect()
            const relX = event.clientX - (rect.left + rect.width / 2)
            const relY = event.clientY - (rect.top + rect.height / 2)
            xTo(gsap.utils.clamp(-6, 6, relX * 0.22))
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
      })

      return cleanup
    },
    { scope: rootRef, dependencies: [variant, lang] },
  )
}
