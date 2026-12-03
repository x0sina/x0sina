/*
 * A tiny scroll engine. One passive listener, one rAF per frame, every tracked
 * element measured once. Callbacks receive a clamped 0→1 progress and usually
 * write it straight into a CSS custom property, so React never re-renders on scroll.
 */
import { useEffect, useLayoutEffect, useRef, useState } from "react"

export type Measure = (rect: DOMRect, vh: number) => number
type Track = { el: Element; measure: Measure; fn: (p: number) => void; last: number }

const tracks = new Set<Track>()
let queued = false
let bound = false

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t
export const range = (p: number, a: number, b: number) => clamp((p - a) / (b - a))

function frame() {
  queued = false
  const vh = window.innerHeight
  for (const t of tracks) {
    const p = clamp(t.measure(t.el.getBoundingClientRect(), vh))
    if (Math.abs(p - t.last) > 0.0004 || ((p === 0 || p === 1) && p !== t.last)) { t.last = p; t.fn(p) }
  }
}
export function schedule() { if (!queued) { queued = true; requestAnimationFrame(frame) } }

function bind() {
  if (bound) return
  bound = true
  addEventListener("scroll", schedule, { passive: true })
  addEventListener("resize", schedule)
}

export function track(el: Element, measure: Measure, fn: (p: number) => void) {
  bind()
  const t: Track = { el, measure, fn, last: -1 }
  tracks.add(t)
  schedule()
  return () => { tracks.delete(t) }
}

/** Element's top travels from `from`·vh to `to`·vh. */
export const enter = (from = 0.95, to = 0.5): Measure => (r, vh) => (vh * from - r.top) / (vh * (from - to))
/** Progress through a tall sticky container. */
export const through: Measure = (r, vh) => -r.top / Math.max(1, r.height - vh)
/** Whole journey: element enters at the bottom (0) until it leaves at the top (1). */
export const pass: Measure = (r, vh) => (vh - r.top) / (r.height + vh)
/** Whole page. */
export const page = () => clamp(scrollY / Math.max(1, document.documentElement.scrollHeight - innerHeight))

export function useTrack<T extends Element>(measure: Measure, fn: (p: number, el: T) => void, deps: unknown[] = []) {
  const ref = useRef<T>(null)
  const fnRef = useRef(fn)
  fnRef.current = fn
  useEffect(() => {
    const el = ref.current
    if (!el) return
    return track(el, measure, p => fnRef.current(p, el))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps)
  return ref
}

/** Writes progress to a CSS variable on the element. */
export function useScrollVar<T extends HTMLElement>(name: string, measure: Measure, deps: unknown[] = []) {
  return useTrack<T>(measure, (p, el) => el.style.setProperty(name, p.toFixed(4)), deps)
}

const reducedQuery = typeof matchMedia === "function" ? matchMedia("(prefers-reduced-motion: reduce)") : null
export const prefersReduced = () => !!reducedQuery?.matches

export function useReducedMotion() {
  const [reduced, set] = useState(prefersReduced)
  useEffect(() => {
    if (!reducedQuery) return
    const on = () => set(reducedQuery.matches)
    reducedQuery.addEventListener("change", on)
    return () => reducedQuery.removeEventListener("change", on)
  }, [])
  return reduced
}

export function useMedia(query: string) {
  const [match, set] = useState(() => typeof matchMedia === "function" && matchMedia(query).matches)
  useLayoutEffect(() => {
    const m = matchMedia(query)
    const on = () => set(m.matches)
    on()
    m.addEventListener("change", on)
    return () => m.removeEventListener("change", on)
  }, [query])
  return match
}

/** Re-reads theme colours whenever <html data-theme> flips. */
export function readPalette() {
  const s = getComputedStyle(document.documentElement)
  const v = (n: string) => s.getPropertyValue(n).trim()
  return { fg: v("--fg"), muted: v("--muted"), dim: v("--dim"), accent: v("--accent"), bg: v("--bg"), danger: v("--danger") }
}
export type Palette = ReturnType<typeof readPalette>
export function onThemeChange(fn: () => void) {
  const mo = new MutationObserver(fn)
  mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] })
  return () => mo.disconnect()
}
