import { useEffect, type RefObject } from 'react'

function animateCount(element: HTMLElement, frames: Set<number>) {
  const label = element.textContent ?? ''
  const parts = label.match(/^([^\d]*)([\d ]*\d)(.*)$/)
  if (!parts) return

  const [, prefix, digits, suffix] = parts
  const target = Number(digits.replaceAll(' ', ''))
  if (!target) return

  let start: number | undefined
  let frame: number
  function tick(now: number) {
    frames.delete(frame)
    start ??= now
    const progress = Math.min(1, (now - start) / 600)
    const value = String(Math.round(target * (1 - (1 - progress) ** 3)))
    const formatted = digits.includes(' ') ? value.replace(/\B(?=(\d{3})+(?!\d))/g, ' ') : value
    element.textContent = progress === 1 ? label : `${prefix}${formatted}${suffix}`
    if (progress < 1) schedule()
  }

  function schedule() {
    frame = requestAnimationFrame(tick)
    frames.add(frame)
  }

  schedule()
}

export function useScrollReveal(section: RefObject<HTMLElement | null>, content?: unknown) {
  useEffect(() => {
    if (!section.current || !window.IntersectionObserver ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const frames = new Set<number>()
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        entry.target.classList.add('has-entered')
        observer.unobserve(entry.target)
        for (const counter of entry.target.querySelectorAll<HTMLElement>('[data-scroll-count]')) {
          animateCount(counter, frames)
        }
      }
    }, { threshold: .15 })

    for (const element of section.current.querySelectorAll('[data-scroll-reveal]:not(.has-entered)')) {
      if (element.getBoundingClientRect().top > window.innerHeight * .85) observer.observe(element)
    }

    return () => {
      observer.disconnect()
      frames.forEach(cancelAnimationFrame)
    }
  }, [section, content])
}
