import { useEffect, useRef, useState } from "react"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "./ui/dialog"
import { projects, sections, type SectionId } from "../data"
import { page, track } from "../lib/scroll"
import { Mark } from "./Sections"

/* ─────────────── title bar: the window you're "inside" ─────────────── */

export function TitleBar({ active, theme, onTheme, onShell }: { active: SectionId; theme: string; onTheme: (e: React.MouseEvent) => void; onShell: () => void }) {
  const [size, setSize] = useState("")
  useEffect(() => {
    const on = () => setSize(`${Math.floor(innerWidth / 8.4)}×${Math.floor(innerHeight / 18)}`)
    on(); addEventListener("resize", on)
    return () => removeEventListener("resize", on)
  }, [])
  const path = active === "top" ? "~" : `~/${active}`
  return (
    <header className="titlebar">
      <a className="tb-brand" href="#top" aria-label="x0sina — back to top"><Mark /><span>x0sina</span></a>
      <div className="tb-title" aria-live="off">
        <span className="tb-dots" aria-hidden="true"><i /><i /><i /></span>
        <span className="tb-path"><span className="sh-dim">x0sina@x0sina:</span><span key={path} className="tb-dir">{path}</span></span>
        <span className="tb-meta sh-dim" aria-hidden="true"> — zsh — {size}</span>
      </div>
      <div className="tb-actions">
        <button type="button" className="tb-btn" onClick={onShell} aria-label="Open shell (Command K)"><span aria-hidden="true">❯_</span><kbd>⌘K</kbd></button>
        <button type="button" className="tb-btn" onClick={onTheme} aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}>
          <span className="theme-glyph" aria-hidden="true">{theme === "dark" ? "◐" : "◑"}</span><span className="tb-label">{theme}</span>
        </button>
      </div>
    </header>
  )
}

/* ─────────────── status bar: tmux windows + scroll meter ─────────────── */

export function StatusBar({ active }: { active: SectionId }) {
  const bar = useRef<HTMLSpanElement>(null)
  const pct = useRef<HTMLSpanElement>(null)
  const [clock, setClock] = useState(() => new Date())
  useEffect(() => { const id = setInterval(() => setClock(new Date()), 15000); return () => clearInterval(id) }, [])
  useEffect(() => track(document.documentElement, () => page(), p => {
    const n = 10, f = Math.round(p * n)
    if (bar.current) bar.current.textContent = "█".repeat(f) + "░".repeat(n - f)
    if (pct.current) pct.current.textContent = `${String(Math.round(p * 100)).padStart(3, " ")}%`
  }), [])
  return (
    <nav className="statusbar" aria-label="Sections">
      <span className="sb-session" aria-hidden="true">[x0sina]</span>
      <ol className="sb-windows">
        {sections.map((s, i) => (
          <li key={s.id}>
            <a href={`#${s.id}`} aria-current={active === s.id ? "location" : undefined}>
              <span className="sb-i">{i}</span><span className="sb-n">:{s.label}</span>{active === s.id && <span aria-hidden="true">*</span>}
            </a>
          </li>
        ))}
      </ol>
      <span className="sb-right" aria-hidden="true">
        <span className="sb-meter"><span ref={bar}>░░░░░░░░░░</span><span ref={pct}>  0%</span></span>
        <span className="sb-clock">{clock.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
      </span>
    </nav>
  )
}

/* ─────────────── cursor: snaps to the character grid, frames targets ─────────────── */

export function CellCursor() {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (!matchMedia("(pointer: fine)").matches) return
    const el = ref.current!
    const CW = 12, CH = 24
    let raf = 0, ev: PointerEvent | null = null
    const apply = () => {
      raf = 0
      if (!ev) return
      const t = (ev.target as Element | null)?.closest?.("a, button, [data-hover]")
      const field = (ev.target as Element | null)?.closest?.("input, textarea, .shell-scroll, .dialog-content, .sh-line")
      if (field && !t) { el.dataset.mode = "hidden"; return }
      if (t) {
        const r = t.getBoundingClientRect()
        el.dataset.mode = "target"
        el.style.transform = `translate(${r.left - 6}px, ${r.top - 5}px)`
        el.style.width = `${r.width + 12}px`
        el.style.height = `${r.height + 10}px`
      } else {
        el.dataset.mode = "cell"
        el.style.transform = `translate(${Math.floor(ev.clientX / CW) * CW}px, ${Math.floor(ev.clientY / CH) * CH}px)`
        el.style.width = `${CW}px`
        el.style.height = `${CH}px`
      }
    }
    const move = (e: PointerEvent) => { ev = e; if (!raf) raf = requestAnimationFrame(apply) }
    const leave = () => { el.dataset.mode = "hidden" }
    const scroll = () => { if (ev && !raf) raf = requestAnimationFrame(apply) }
    addEventListener("pointermove", move, { passive: true })
    addEventListener("scroll", scroll, { passive: true })
    document.documentElement.addEventListener("pointerleave", leave)
    return () => { removeEventListener("pointermove", move); removeEventListener("scroll", scroll); document.documentElement.removeEventListener("pointerleave", leave); cancelAnimationFrame(raf) }
  }, [])
  return <div ref={ref} className="cell-cursor" data-mode="hidden" aria-hidden="true"><i /><i /><i /><i /></div>
}

/* ─────────────── man page ─────────────── */

export function ManPage({ id, onClose }: { id: string | null; onClose: () => void }) {
  const p = projects.find(x => x.id === id)
  const last = useRef(p)
  if (p) last.current = p
  const proj = p ?? last.current
  const title = proj ? `${proj.slug.toUpperCase()}(1)` : ""
  return (
    <Dialog open={!!p} onOpenChange={o => { if (!o) onClose() }}>
      {proj && (
        <DialogContent className="man" onKeyDown={e => { if (e.key === "q" && !(e.target as HTMLElement).closest("input")) onClose() }}>
          <div className="man-top" aria-hidden="true"><span>{title}</span><span>Selected Work</span><span>{title}</span></div>
          <div className="man-scroll">
            <h4 className="man-h">NAME</h4>
            <div className="man-b"><DialogTitle className="man-title">{proj.name}</DialogTitle> <span className="sh-dim">— {proj.type.toLowerCase()}</span></div>
            <h4 className="man-h">SYNOPSIS</h4>
            <div className="man-b"><code>git clone https://github.com/{proj.repo}</code></div>
            <h4 className="man-h">DESCRIPTION</h4>
            <DialogDescription className="man-b">{proj.summary}</DialogDescription>
            {proj.image && (
              <figure className="man-fig">
                <img src={proj.image} width={1920} height={1497} alt="PasarGuard subscription template's English dashboard showing subscription status, connection links, and usage information." />
                <figcaption>Screenshot from the project repository; example values are part of the original image.</figcaption>
              </figure>
            )}
            <h4 className="man-h">FEATURES</h4>
            <ul className="man-b man-list">{proj.details.map(d => <li key={d}>{d}</li>)}</ul>
            <h4 className="man-h">STACK</h4>
            <div className="man-b flags">{proj.tags.map(t => <span key={t}>{t}</span>)}</div>
            <h4 className="man-h">SEE ALSO</h4>
            <div className="man-b man-links">
              <a className="btn btn-primary" href={proj.url} target="_blank" rel="noreferrer">repository ↗</a>
              <a className="btn" href={proj.source} target="_blank" rel="noreferrer">README.md ↗</a>
            </div>
          </div>
          <div className="man-foot" aria-hidden="true"><span>Manual page {proj.slug}(1) · press <kbd>q</kbd> or <kbd>esc</kbd> to quit</span><span>{proj.owner}</span></div>
        </DialogContent>
      )}
    </Dialog>
  )
}
