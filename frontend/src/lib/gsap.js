// Loaded lazily by LandingMotion. Each library evaluates in its own task so a
// low-end mobile CPU never receives one long module-evaluation block.
let loaderPromise = null

const nextTask = () => new Promise((resolve) => setTimeout(resolve, 0))

export function loadGsapMotion() {
  if (loaderPromise) return loaderPromise

  loaderPromise = (async () => {
    const { gsap } = await import('gsap/gsap-core.js')
    await nextTask()

    const { CSSPlugin } = await import('gsap/CSSPlugin.js')
    await nextTask()
    gsap.registerPlugin(CSSPlugin)

    const { ScrollTrigger } = await import('gsap/ScrollTrigger.js')
    await nextTask()

    const { SplitText } = await import('gsap/SplitText.js')
    await nextTask()

    const { DrawSVGPlugin } = await import('gsap/DrawSVGPlugin.js')
    await nextTask()
    // Register all free plugins once for the pages that use GSAP.
    gsap.registerPlugin(ScrollTrigger, SplitText, DrawSVGPlugin)

    const { default: Lenis } = await import('lenis')

    return { gsap, ScrollTrigger, SplitText, DrawSVGPlugin, Lenis }
  })()

  return loaderPromise
}
