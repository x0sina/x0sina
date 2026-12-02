import { useLayoutEffect, useRef } from "react"
import { enter, prefersReduced, useTrack } from "../lib/scroll"

export function PS1({ path = "~" }: { path?: string }) {
  return <span className="ps1" aria-hidden="true"><span className="ps1-user">x0sina@x0sina</span><span className="ps1-sep">:</span><span className="ps1-path">{path}</span><span className="ps1-sep">$</span> </span>
}

/**
 * A shell command that is typed by scrolling. Scroll forward to type, back to
 * erase — until the command "runs", then it stays in the scrollback like real
 * history, and the surrounding [data-session] reveals its output.
 */
export function ScrollPrompt({ cmd, path = "~", from = 0.92, to = 0.58, className = "" }: { cmd: string; path?: string; from?: number; to?: number; className?: string }) {
  const typed = useRef<HTMLSpanElement>(null)
  const done = useRef(false)
  const ref = useTrack<HTMLDivElement>(enter(from, to), (p, el) => {
    if (done.current) return
    const reduced = prefersReduced()
    const n = reduced ? cmd.length : Math.round(p * cmd.length)
    if (typed.current) typed.current.textContent = cmd.slice(0, n)
    if (n >= cmd.length) {
      done.current = true
      el.dataset.done = ""
      el.closest<HTMLElement>("[data-session]")?.setAttribute("data-ran", "")
    }
  }, [cmd])
  return (
    <div ref={ref} className={`prompt ${className}`}>
      <PS1 path={path} />
      <span className="typed" aria-hidden="true" ref={typed} />
      <span className="caret" aria-hidden="true" />
      <span className="sr-only">$ {cmd}</span>
      <span className="enter-key" aria-hidden="true">⏎</span>
    </div>
  )
}

const GLYPHS = "▓▒░█<>/\\|_-=+*#%@01$~"

/** Decodes text left→right through random glyphs. Writes to the DOM directly. */
export function Scramble({ text, delay = 0, duration = 900, className }: { text: string; delay?: number; duration?: number; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null)
  useLayoutEffect(() => {
    const el = ref.current!
    if (prefersReduced()) { el.textContent = text; return }
    let raf = 0, start = 0
    el.textContent = text.replace(/\S/g, "\u00a0")
    const tick = (t: number) => {
      if (!start) start = t
      const e = t - start - delay
      if (e < 0) { raf = requestAnimationFrame(tick); return }
      const p = Math.min(1, e / duration)
      let out = ""
      for (let i = 0; i < text.length; i++) {
        const c = text[i]
        const at = i / text.length
        if (c === " " || p >= 1 || at < p - 0.12) out += c
        else if (at < p + 0.05) out += GLYPHS[(Math.random() * GLYPHS.length) | 0]
        else out += " "
      }
      el.textContent = out
      if (p < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [text, delay, duration])
  return <span ref={ref} className={className} aria-hidden="true">{text}</span>
}
