import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { flushSync } from "react-dom"
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "./components/ui/dialog"
import { sections, type SectionId } from "./data"
import { prefersReduced } from "./lib/scroll"
import { CellCursor, ManPage, StatusBar, TitleBar } from "./components/Chrome"
import { About, Approach, Contact, Footer, Hero, Work } from "./components/Sections"
import { Shell, type ShellActions } from "./components/Shell"

type Theme = "dark" | "light"

export function App() {
  const [theme, setThemeState] = useState<Theme>(() => (document.documentElement.dataset.theme as Theme) || "dark")
  const [active, setActive] = useState<SectionId>("top")
  const [man, setMan] = useState<string | null>(null)
  const [shell, setShell] = useState(false)
  /* set when the palette hands off to another dialog, so it doesn't steal focus back on close */
  const handoff = useRef(false)

  /* theme — swapped inside a View Transition that grows from the click point */
  const applyTheme = useCallback((next: Theme, origin?: { x: number; y: number }) => {
    const commit = () => {
      document.documentElement.dataset.theme = next
      try { localStorage.setItem("sina-theme", next) } catch { /* private mode */ }
      setThemeState(next)
    }
    const root = document.documentElement
    root.style.setProperty("--vt-x", `${origin?.x ?? innerWidth - 40}px`)
    root.style.setProperty("--vt-y", `${origin?.y ?? 20}px`)
    const doc = document as Document & { startViewTransition?: (cb: () => void) => unknown }
    if (!doc.startViewTransition || prefersReduced()) return commit()
    doc.startViewTransition(() => flushSync(commit))
  }, [])

  const actions = useMemo<ShellActions>(() => ({
    goTo: id => {
      const el = document.getElementById(id)
      if (!el) return
      el.scrollIntoView({ behavior: prefersReduced() ? "auto" : "smooth", block: "start" })
      history.replaceState(null, "", id === "top" ? location.pathname : `#${id}`)
    },
    openMan: id => {
      if (document.querySelector(".palette")) { handoff.current = true; setShell(false); setTimeout(() => setMan(id), 0) }
      else setMan(id)
    },
    setTheme: t => applyTheme(t === "toggle" ? (document.documentElement.dataset.theme === "dark" ? "light" : "dark") : t),
    copyHandle: async () => { try { await navigator.clipboard.writeText("@x0sina"); return true } catch { return false } },
  }), [applyTheme])
  const paletteActions = useMemo<ShellActions>(() => ({ ...actions, close: () => setShell(false) }), [actions])

  /* which "window" are we in? */
  useEffect(() => {
    let raf = 0
    const on = () => {
      raf = 0
      const line = innerHeight * 0.42
      let cur: SectionId = "top"
      for (const s of sections) {
        const el = document.getElementById(s.id)
        if (el && el.getBoundingClientRect().top <= line) cur = s.id
      }
      setActive(cur)
    }
    const schedule = () => { if (!raf) raf = requestAnimationFrame(on) }
    addEventListener("scroll", schedule, { passive: true })
    addEventListener("resize", schedule)
    on()
    return () => { removeEventListener("scroll", schedule); removeEventListener("resize", schedule); cancelAnimationFrame(raf) }
  }, [])

  /* ⌘K / ctrl+K / "/" open the shell */
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      const typing = (e.target as HTMLElement)?.closest?.("input, textarea, [contenteditable]")
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setShell(s => !s); return }
      if (!typing && !e.metaKey && !e.ctrlKey && !e.altKey && (e.key === "/" || e.key === "`")) { e.preventDefault(); setShell(true) }
    }
    addEventListener("keydown", on)
    return () => removeEventListener("keydown", on)
  }, [])

  return (
    <>
      <a className="skip-link" href="#work">Skip to content</a>
      <div className="bg" aria-hidden="true"><div className="bg-grid" /><div className="bg-glow" /><div className="bg-noise" /><div className="bg-scan" /></div>
      <TitleBar active={active} theme={theme} onShell={() => setShell(true)} onTheme={e => applyTheme(theme === "dark" ? "light" : "dark", { x: e.clientX, y: e.clientY })} />
      <main id="main">
        <Hero onShell={() => setShell(true)} />
        <Work onMan={setMan} />
        <Approach />
        <About />
        <Contact actions={actions} />
      </main>
      <Footer />
      <StatusBar active={active} />
      <CellCursor />
      <ManPage id={man} onClose={() => setMan(null)} />
      <Dialog open={shell} onOpenChange={setShell}>
        <DialogContent className="palette" aria-describedby="palette-desc" onCloseAutoFocus={e => { if (handoff.current) { e.preventDefault(); handoff.current = false } }}>
          <DialogTitle className="sr-only">Shell</DialogTitle>
          <DialogDescription id="palette-desc" className="sr-only">Type a command such as help, ls, cd work, or theme light. Press Escape to close.</DialogDescription>
          <div className="term-bar" aria-hidden="true"><span className="dots"><i /><i /><i /></span><span>x0sina@x0sina — zsh</span><span><kbd>esc</kbd></span></div>
          <Shell actions={paletteActions} autoFocus label="Shell command" />
        </DialogContent>
      </Dialog>
    </>
  )
}
