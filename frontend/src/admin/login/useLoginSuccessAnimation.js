import { useCallback, useEffect, useRef, useState } from 'react'
import gsap from 'gsap'
import { useGSAP } from '@gsap/react'

// Timeline timings in seconds. Total success animation: 2.2s.
export const LOGIN_SUCCESS_TIMINGS = {
  confirm: { label: 0.22, icon: 0.32, accentIn: 0.16, accentOut: 0.22 },
  ring: { peak: 0.08, fade: 0.36, scale: 1.06 },
  clear: { start: 0.4, stagger: 0.05, duration: 0.3, y: 12 },
  showcase: { start: 0.8, duration: 0.7, scrimOpacity: 0.65, scrimDuration: 0.6 },
  card: { start: 1.0, duration: 0.5 },
  arch: { start: 1.2, duration: 0.8, scale: 1.6, origin: '41% 55%' },
  title: { start: 1.3, duration: 0.7, scale: 1.12, yBias: 0 },
  bar: { start: 1.35, duration: 0.55, scaleX: 2.4 },
  copyFade: { start: 1.25, duration: 0.35 },
  opening: { start: 1.55, duration: 0.35 },
  exit: { start: 1.9, duration: 0.3 },
}

export const LOGIN_SUCCESS_DURATION = 2.2

const SAFETY_TIMEOUT_MS = 3000
const REDUCED_MOTION_DURATION = 0.3
const ERROR_SHAKE_DURATION = 0.4

export function useLoginSuccessAnimation(scopeRef) {
  const [successAnimating, setSuccessAnimating] = useState(false)
  const onDoneRef = useRef(null)
  const timelineRef = useRef(null)
  const errorTimelineRef = useRef(null)
  const safetyTimerRef = useRef(null)
  const skipHandlerRef = useRef(null)
  const scrollLockRef = useRef(null)
  const startedRef = useRef(false)
  const finishedRef = useRef(false)

  const { contextSafe } = useGSAP(() => {}, { scope: scopeRef })

  const unlockScroll = useCallback(() => {
    const saved = scrollLockRef.current
    if (!saved) return
    document.documentElement.style.overflow = saved.html
    document.body.style.overflow = saved.body
    scrollLockRef.current = null
  }, [])

  const finish = useCallback(() => {
    if (finishedRef.current) return
    finishedRef.current = true

    if (safetyTimerRef.current !== null) {
      window.clearTimeout(safetyTimerRef.current)
      safetyTimerRef.current = null
    }

    const skipHandler = skipHandlerRef.current
    if (skipHandler) {
      window.removeEventListener('click', skipHandler, true)
      window.removeEventListener('keydown', skipHandler, true)
      skipHandlerRef.current = null
    }

    unlockScroll()
    const onDone = onDoneRef.current
    onDoneRef.current = null
    onDone?.()
  }, [unlockScroll])

  const playSuccess = useCallback((onDone) => {
    if (startedRef.current) return
    startedRef.current = true
    finishedRef.current = false
    onDoneRef.current = onDone
    setSuccessAnimating(true)
  }, [])

  const playError = useCallback((onDone) => {
    const root = scopeRef.current
    if (!root || startedRef.current) return
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      onDone?.()
      return
    }

    const card = root.querySelector('[data-anim="card"]')
    if (!card) {
      onDone?.()
      return
    }

    contextSafe(() => {
      errorTimelineRef.current?.kill()
      errorTimelineRef.current = gsap
        .timeline({ onComplete: () => onDone?.() })
        .set(card, { x: 0 })
        .to(card, { x: -8, duration: ERROR_SHAKE_DURATION * 0.2, ease: 'power1.inOut' })
        .to(card, { x: 8, duration: ERROR_SHAKE_DURATION * 0.3, ease: 'power1.inOut' })
        .to(card, { x: -4, duration: ERROR_SHAKE_DURATION * 0.2, ease: 'power1.inOut' })
        .to(card, { x: 4, duration: ERROR_SHAKE_DURATION * 0.2, ease: 'power1.inOut' })
        .to(card, { x: 0, duration: ERROR_SHAKE_DURATION * 0.1, ease: 'power1.out' })
    })()
  }, [contextSafe, scopeRef])

  useEffect(() => {
    if (!successAnimating) return

    const root = scopeRef.current
    if (!root) {
      finish()
      return
    }

    const q = (name) => root.querySelector(`[data-anim="${name}"]`)
    const card = q('card')
    const fadeOverlay = q('fade-overlay')
    const button = q('submit-button')
    const labelPending = q('button-label-pending')
    const labelWelcome = q('button-label-welcome')
    const iconArrow = q('button-icon-arrow')
    const iconCheck = q('button-icon-check')
    const buttonRing = q('button-ring')
    const formHeader = q('form-header')
    const formHeading = q('form-heading')
    const emailField = q('field-email')
    const passwordField = q('field-password')
    const formPasswordLabel = q('field-password-label')
    const formFooter = q('form-footer')
    const showcase = q('showcase')
    const showcaseContent = q('showcase-content')
    const showcaseHeadline = q('showcase-headline-block')
    const showcaseHeading = q('showcase-heading')
    const showcaseGoldBar = q('showcase-gold-bar')
    const showcaseParagraph = q('showcase-paragraph')
    const showcaseOpening = q('showcase-opening')
    const showcaseStrip = q('showcase-strip')
    const showcaseTop = q('showcase-top')
    const arch = q('arch')
    const scrim = q('scrim')

    if (!card || !fadeOverlay || !button || !showcase) {
      finish()
      return
    }

    if (!scrollLockRef.current) {
      scrollLockRef.current = {
        html: document.documentElement.style.overflow,
        body: document.body.style.overflow,
      }
      document.documentElement.style.overflow = 'hidden'
      document.body.style.overflow = 'hidden'
    }

    const prefersReducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

    const buildReducedTimeline = contextSafe(() => {
      const tl = gsap.timeline({ onComplete: finish })
      tl.to(fadeOverlay, { opacity: 1, duration: REDUCED_MOTION_DURATION, ease: 'power1.out' }, 0)
      return tl
    })

    const buildFullTimeline = contextSafe(() => {
      const cardRect = card.getBoundingClientRect()
      const showcaseRect = showcase.getBoundingClientRect()
      const contentRect = showcaseContent.getBoundingClientRect()

      const cardOriginX = cardRect.left + card.clientLeft
      const cardOriginY = cardRect.top + card.clientTop
      const cardInnerWidth = card.clientWidth
      const cardInnerHeight = card.clientHeight

      const clipTop = Math.max(0, showcaseRect.top - cardOriginY)
      const clipLeft = Math.max(0, showcaseRect.left - cardOriginX)
      const clipRight = Math.max(0, cardOriginX + cardInnerWidth - showcaseRect.right)
      const clipBottom = Math.max(0, cardOriginY + cardInnerHeight - showcaseRect.bottom)
      const initialClip = `inset(${clipTop}px ${clipRight}px ${clipBottom}px ${clipLeft}px)`

      const contentLeft = contentRect.left - cardOriginX
      const contentTop = contentRect.top - cardOriginY

      const viewportWidth = window.innerWidth
      const viewportHeight = window.innerHeight
      const cardScaleX = viewportWidth / cardRect.width
      const cardScaleY = viewportHeight / cardRect.height
      const cardMoveX = -cardRect.left
      const cardMoveY = -cardRect.top

      // Measure the heading when its tween starts (font metrics can settle late).
      // Scaling from the left edge keeps the heading, bar and opening line aligned.
      let headingMove
      const getHeadingMove = () => {
        if (headingMove) return headingMove
        const currentHeading = showcaseHeading.getBoundingClientRect()
        const currentCard = card.getBoundingClientRect()
        const currentScaleX = currentCard.width / card.offsetWidth || 1
        const currentScaleY = currentCard.height / card.offsetHeight || 1
        const centerLocalX = (currentHeading.left + currentHeading.width / 2 - currentCard.left) / currentScaleX
        const centerLocalY = (currentHeading.top + currentHeading.height / 2 - currentCard.top) / currentScaleY
        const widthLocal = currentHeading.width / currentScaleX
        const targetLocalX = (viewportWidth / 2) / cardScaleX
        const targetLocalY =
          (viewportHeight / 2 + LOGIN_SUCCESS_TIMINGS.title.yBias) / cardScaleY
        headingMove = {
          x:
            targetLocalX -
            centerLocalX -
            (widthLocal * (LOGIN_SUCCESS_TIMINGS.title.scale - 1)) / 2,
          y: targetLocalY - centerLocalY,
        }
        return headingMove
      }

      const tl = gsap.timeline({ onComplete: finish })

      // Preserve the card's current height once the showcase leaves the grid flow.
      tl.set(card, { height: cardRect.height }, 0)
      tl.set(button, { transition: 'none' }, 0)

      // Step 1: confirm.
      tl.to(labelPending, { opacity: 0, duration: 0.18, ease: 'power2.out' }, 0)
      tl.to(labelWelcome, { opacity: 1, duration: LOGIN_SUCCESS_TIMINGS.confirm.label, ease: 'power2.out' }, 0.04)
      tl.to(iconArrow, { scale: 0, opacity: 0, duration: 0.18, ease: 'power2.in' }, 0)
      tl.fromTo(
        iconCheck,
        { scale: 0, opacity: 0 },
        { scale: 1, opacity: 1, duration: LOGIN_SUCCESS_TIMINGS.confirm.icon, ease: 'back.out(2.2)' },
        0.12,
      )
      tl.to(button, { backgroundColor: '#A67C59', duration: LOGIN_SUCCESS_TIMINGS.confirm.accentIn, ease: 'power2.out' }, 0.02)
      tl.to(button, { backgroundColor: '#341C0C', duration: LOGIN_SUCCESS_TIMINGS.confirm.accentOut, ease: 'power2.inOut' }, 0.28)
      tl.set(buttonRing, { scale: 1, opacity: 0 }, 0)
      tl.to(buttonRing, { opacity: 1, duration: 0.06, ease: 'power1.out' }, 0.02)
      tl.to(
        buttonRing,
        {
          scale: LOGIN_SUCCESS_TIMINGS.ring.scale,
          opacity: 0,
          duration: LOGIN_SUCCESS_TIMINGS.ring.fade,
          ease: 'power2.out',
        },
        0.08,
      )

      // Step 2: clear the form, top to bottom, with the submit button last.
      // The Forgot password link moves with the password label row (not nested twice).
      const clearTargets = [
        formHeader,
        formHeading,
        emailField,
        formPasswordLabel,
        passwordField,
        formFooter,
        button,
      ].filter(Boolean)
      clearTargets.forEach((target, index) => {
        tl.to(
          target,
          {
            y: LOGIN_SUCCESS_TIMINGS.clear.y,
            opacity: 0,
            duration: LOGIN_SUCCESS_TIMINGS.clear.duration,
            ease: 'power2.in',
          },
          LOGIN_SUCCESS_TIMINGS.clear.start + index * LOGIN_SUCCESS_TIMINGS.clear.stagger,
        )
      })

      // Step 3a: showcase clip-path expands over the card.
      tl.set(
        showcase,
        {
          position: 'absolute',
          top: 0,
          left: 0,
          width: '100%',
          height: '100%',
          zIndex: 30,
          borderWidth: 0,
          clipPath: initialClip,
        },
        LOGIN_SUCCESS_TIMINGS.showcase.start,
      )
      tl.set(
        showcaseContent,
        {
          position: 'absolute',
          left: contentLeft,
          top: contentTop,
          width: contentRect.width,
          height: contentRect.height,
        },
        LOGIN_SUCCESS_TIMINGS.showcase.start,
      )
      tl.to(
        showcase,
        {
          clipPath: 'inset(0px 0px 0px 0px)',
          duration: LOGIN_SUCCESS_TIMINGS.showcase.duration,
          ease: 'power3.inOut',
        },
        LOGIN_SUCCESS_TIMINGS.showcase.start,
      )
      tl.to(
        scrim,
        {
          opacity: LOGIN_SUCCESS_TIMINGS.showcase.scrimOpacity,
          duration: LOGIN_SUCCESS_TIMINGS.showcase.scrimDuration,
          ease: 'power2.inOut',
        },
        LOGIN_SUCCESS_TIMINGS.showcase.start,
      )

      // Step 3b: card expands to fill the viewport (transform-only FLIP).
      tl.set(card, { transformOrigin: '0 0' }, LOGIN_SUCCESS_TIMINGS.card.start)
      tl.to(
        card,
        {
          x: cardMoveX,
          y: cardMoveY,
          scaleX: cardScaleX,
          scaleY: cardScaleY,
          borderRadius: 0,
          borderTopColor: 'rgba(121, 84, 59, 0)',
          borderRightColor: 'rgba(121, 84, 59, 0)',
          borderBottomColor: 'rgba(121, 84, 59, 0)',
          borderLeftColor: 'rgba(121, 84, 59, 0)',
          duration: LOGIN_SUCCESS_TIMINGS.card.duration,
          ease: 'power3.inOut',
        },
        LOGIN_SUCCESS_TIMINGS.card.start,
      )

      // Step 4: walk through the arch.
      if (arch) {
        tl.to(
          arch,
          {
            scale: LOGIN_SUCCESS_TIMINGS.arch.scale,
            transformOrigin: LOGIN_SUCCESS_TIMINGS.arch.origin,
            duration: LOGIN_SUCCESS_TIMINGS.arch.duration,
            ease: 'power2.in',
          },
          LOGIN_SUCCESS_TIMINGS.arch.start,
        )
      }
      if (showcaseHeadline) {
        tl.to(
          showcaseHeadline,
          {
            x: () => getHeadingMove().x,
            y: () => getHeadingMove().y,
            duration: LOGIN_SUCCESS_TIMINGS.title.duration,
            ease: 'power3.inOut',
          },
          LOGIN_SUCCESS_TIMINGS.title.start,
        )
      }
      tl.to(
        showcaseHeading,
        {
          scale: LOGIN_SUCCESS_TIMINGS.title.scale,
          transformOrigin: '0% 50%',
          duration: LOGIN_SUCCESS_TIMINGS.title.duration,
          ease: 'power2.inOut',
        },
        LOGIN_SUCCESS_TIMINGS.title.start,
      )
      tl.to(
        showcaseGoldBar,
        {
          scaleX: LOGIN_SUCCESS_TIMINGS.bar.scaleX,
          transformOrigin: '0% 50%',
          duration: LOGIN_SUCCESS_TIMINGS.bar.duration,
          ease: 'power2.inOut',
        },
        LOGIN_SUCCESS_TIMINGS.bar.start,
      )
      tl.to(
        [showcaseParagraph, showcaseStrip, showcaseTop].filter(Boolean),
        {
          opacity: 0,
          duration: LOGIN_SUCCESS_TIMINGS.copyFade.duration,
          ease: 'power2.out',
        },
        LOGIN_SUCCESS_TIMINGS.copyFade.start,
      )
      tl.to(
        showcaseOpening,
        {
          opacity: 1,
          duration: LOGIN_SUCCESS_TIMINGS.opening.duration,
          ease: 'power2.out',
        },
        LOGIN_SUCCESS_TIMINGS.opening.start,
      )

      // Step 5: exit to solid espresso.
      tl.to(
        fadeOverlay,
        {
          opacity: 1,
          duration: LOGIN_SUCCESS_TIMINGS.exit.duration,
          ease: 'power2.in',
        },
        LOGIN_SUCCESS_TIMINGS.exit.start,
      )

      return tl
    })

    errorTimelineRef.current?.kill()
    errorTimelineRef.current = null
    gsap.set(card, { x: 0 })

    let timeline
    try {
      timeline = prefersReducedMotion ? buildReducedTimeline() : buildFullTimeline()
    } catch {
      finish()
      return
    }
    if (!timeline) {
      finish()
      return
    }
    timelineRef.current = timeline

    const skipToEnd = () => {
      if (finishedRef.current) return
      const current = timelineRef.current
      if (current) current.progress(1)
      finish()
    }

    const handleSkip = (event) => {
      if (event.type === 'keydown' && event.key !== 'Escape') return
      event.preventDefault()
      event.stopPropagation()
      skipToEnd()
    }
    skipHandlerRef.current = handleSkip
    window.addEventListener('click', handleSkip, true)
    window.addEventListener('keydown', handleSkip, true)

    safetyTimerRef.current = window.setTimeout(finish, SAFETY_TIMEOUT_MS)

    return () => {
      if (safetyTimerRef.current !== null) {
        window.clearTimeout(safetyTimerRef.current)
        safetyTimerRef.current = null
      }
      const skipHandler = skipHandlerRef.current
      if (skipHandler) {
        window.removeEventListener('click', skipHandler, true)
        window.removeEventListener('keydown', skipHandler, true)
        skipHandlerRef.current = null
      }
      timelineRef.current?.kill()
      timelineRef.current = null
      onDoneRef.current = null
      unlockScroll()
    }
  }, [contextSafe, finish, scopeRef, successAnimating, unlockScroll])

  return { playSuccess, playError, successAnimating }
}
