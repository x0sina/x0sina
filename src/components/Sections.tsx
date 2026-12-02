import { useEffect, useRef, useState, type CSSProperties } from "react"
import { links, principles, projects, toolkit, type Project } from "../data"
import { clamp, enter, pass, range, through, useMedia, useReducedMotion, useScrollVar, useTrack } from "../lib/scroll"
import { AsciiGlobe } from "./AsciiGlobe"
import { AsciiMark } from "./AsciiMark"
import { PS1, Scramble, ScrollPrompt } from "./Typed"
import { AsciiShot, Polyglot, Topology } from "./Visuals"
import { Shell, type ShellActions } from "./Shell"

const css = (o: Record<string, string | number>) => o as CSSProperties
const flag = (t: string) => "--" + t.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")

/* ════════════════════════════════ 00 · boot / hero ════════════════════════════════ */

const BOOT = [
  ["OK", "mounted /home/sina"],
  ["OK", "started typescript.service"],
  ["OK", "reached target open-source.target"],
  ["OK", "started network-freedom.service"],
  ["OK", "loaded ~/work — 3 selected projects"],
]

export function Hero({ onShell }: { onShell: () => void }) {
  const reduced = useReducedMotion()
  const [boot, setBoot] = useState(reduced ? BOOT.length + 1 : 0)
  const progress = useRef(0)
  const typed = useRef<HTMLSpanElement>(null)
  const cmd = "cd ~/work && ls -la"
  const [started] = useState(() => new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }))

  useEffect(() => {
    if (reduced) { setBoot(BOOT.length + 1); return }
    let n = 0
    const id = setInterval(() => { n++; setBoot(n); if (n > BOOT.length) clearInterval(id) }, 110)
    return () => clearInterval(id)
  }, [reduced])

  const ref = useTrack<HTMLElement>(through, (p, el) => {
    progress.current = p
    el.style.setProperty("--hp", p.toFixed(4))
    if (typed.current) typed.current.textContent = cmd.slice(0, Math.round(range(p, 0.08, 0.5) * cmd.length))
  })

  const ready = boot > BOOT.length
  return (
    <section id="top" className="hero" ref={ref} aria-labelledby="hero-title">
      <div className="hero-sticky">
        <div className="hero-globe"><AsciiGlobe progress={progress} reduced={reduced} /></div>
        <div className="hero-inner">
          <pre className="boot" aria-hidden="true">
            {BOOT.slice(0, boot).map(([s, l]) => <div key={l}><span className="boot-ok">[  {s}  ]</span> {l}</div>)}
            {ready && <div className="boot-welcome">session started {started} · welcome to <b>x0sina</b></div>}
          </pre>
          <h1 id="hero-title" className="hero-title" data-ready={ready || undefined}>
            <span className="sr-only">Interfaces for a freer internet.</span>
            <span className="t-line t-1" aria-hidden="true">{ready ? <Scramble text="Interfaces for" duration={700} /> : " "}</span>
            <span className="t-line t-2" aria-hidden="true">
              <span className="t-a">a</span>
              <em className="freer">freer<svg viewBox="0 0 220 18" aria-hidden="true"><path d="M3 12Q110 1 216 8" pathLength="1" /></svg></em>
              <span className="t-net">{ready ? <Scramble text="internet" delay={380} duration={650} /> : " "}<span className="accent">.</span></span>
            </span>
          </h1>
          <p className="hero-lede">I’m <b>Sina</b>, a TypeScript developer turning complex systems into thoughtful digital experiences. Built with purpose. Shared with everyone.</p>
          <div className="hero-actions">
            <a className="btn btn-primary" href="#work"><span className="btn-k">↵</span> explore my work</a>
            <a className="btn" href={links.github} target="_blank" rel="noreferrer">github <span aria-hidden="true">↗</span></a>
            <button className="btn btn-ghost" type="button" onClick={onShell}>open shell <kbd>⌘K</kbd></button>
          </div>
        </div>
        <div className="hero-foot" aria-hidden="true">
          <div className="prompt hero-prompt"><PS1 /><span className="typed" ref={typed} /><span className="caret" /></div>
          <div className="scroll-hint"><span className="scroll-mouse"><i /></span> scroll to execute</div>
        </div>
        <div className="wipe" aria-hidden="true">{Array.from({ length: 18 }, (_, i) => <i key={i} style={css({ "--i": i })} />)}</div>
      </div>
    </section>
  )
}

/* ════════════════════════════════ 01 · work ════════════════════════════════ */

function Pane({ p, i, onMan }: { p: Project; i: number; onMan: (id: string) => void }) {
  const visual = p.id === "subscription"
    ? <AsciiShot src={p.image!} width={1920} height={1497} label="pasarguard / subscription · en" alt="PasarGuard subscription template's English dashboard showing subscription status, connection links, and usage information." />
    : p.id === "panel" ? <Topology /> : <Polyglot />
  return (
    <article className={`pane pane-${p.id}`} id={`p-${p.id}`} style={css({ "--i": i })} aria-labelledby={`t-${p.id}`}>
      <div className="pane-inner">
        <header className="pane-bar">
          <span className="dots" aria-hidden="true"><i /><i /><i /></span>
          <span className="pane-path">[{p.number}] ~/work/{p.slug}</span>
          <span className="pane-owner">{p.repo}</span>
        </header>
        <div className="pane-body">
          <div className="pane-copy">
            <span className="pane-type"># {p.type}</span>
            <h3 id={`t-${p.id}`}>{p.name}</h3>
            <p className="pane-summary">{p.summary}</p>
            <ul className="feats">{p.details.map(d => <li key={d}><span aria-hidden="true">[✓]</span> {d}</li>)}</ul>
            <div className="flags" aria-label="Technologies">{p.tags.map(t => <span key={t}>{flag(t)}</span>)}</div>
            <div className="pane-actions">
              <button type="button" className="btn btn-primary" onClick={() => onMan(p.id)}><span className="btn-k">$</span> man {p.slug}</button>
              <a className="btn" href={p.url} target="_blank" rel="noreferrer">repository <span aria-hidden="true">↗</span></a>
            </div>
          </div>
          <div className="pane-visual">{visual}</div>
        </div>
      </div>
    </article>
  )
}

export function Work({ onMan }: { onMan: (id: string) => void }) {
  const sticky = useMedia("(min-width: 1000px) and (min-height: 700px)")
  const reduced = useReducedMotion()
  const stack = useTrack<HTMLDivElement>(pass, (_p, el) => {
    const panes = [...el.querySelectorAll<HTMLElement>(".pane")]
    const vh = innerHeight
    panes.forEach((pane, i) => {
      const next = panes[i + 1]
      if (!next || !sticky || reduced) { pane.style.setProperty("--cover", "0"); return }
      const top = parseFloat(getComputedStyle(pane).top) || 0
      const cover = clamp(1 - (next.getBoundingClientRect().top - top) / (vh * 0.8))
      pane.style.setProperty("--cover", cover.toFixed(4))
    })
  }, [sticky, reduced])

  return (
    <section id="work" className="session work" aria-labelledby="work-title">
      <div className="block" data-session>
        <ScrollPrompt path="~" cmd="ls -la ~/work" />
        <div className="out ls" style={css({ "--d": 0 })}>
          <div className="ls-head" aria-hidden="true">total 3 · selected work</div>
          {projects.map((p, i) => (
            <a key={p.id} className="ls-row" href={`#p-${p.id}`} style={css({ "--d": i + 1 })}>
              <span className="ls-perm" aria-hidden="true">drwxr-xr-x</span>
              <span className="ls-owner">{p.owner}</span>
              <span className="ls-name">{p.slug}/</span>
              <span className="ls-tags" aria-hidden="true">{p.tags.join(" · ")}</span>
            </a>
          ))}
        </div>
        <h2 id="work-title" className="out section-title" style={css({ "--d": 4 })}>Purpose, put<br /> into <em>pixels</em><span className="accent">.</span></h2>
        <p className="out section-aside" style={css({ "--d": 5 })}># a few projects from my open-source corner of the internet</p>
      </div>
      <div className="stack" ref={stack}>
        {projects.map((p, i) => <Pane key={p.id} p={p} i={i} onMan={onMan} />)}
      </div>
      <a className="more" href={links.repos} target="_blank" rel="noreferrer"><span className="accent">→</span> more experiments live on GitHub <span aria-hidden="true">↗</span></a>
    </section>
  )
}

/* ════════════════════════════════ 02 · approach (git diff) ════════════════════════════════ */

function HunkView({ h, i, q }: { h: (typeof principles)[number]; i: number; q: number }) {
  const add = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    if (add.current) add.current.textContent = h.added.slice(0, Math.round(range(q, 0.35, 0.85) * h.added.length))
  }, [q, h.added])
  const start = 1 + i * 3
  return (
    <div className="hunk" style={css({ "--q": q.toFixed(3) })} data-done={q >= 1 || undefined}>
      <div className="hunk-head"><span className="hunk-at">@@ -{start},{h.removed.length + 1} +{i + 1},2 @@</span><h3>{h.n} · {h.title}</h3></div>
      {h.removed.map((l, k) => (
        <div className="line del" key={k} style={css({ "--k": k })}><span className="ln" aria-hidden="true">{start + k}</span><span className="sign" aria-hidden="true">-</span><code><span className="sr-only">removed: </span>{l}</code></div>
      ))}
      <div className="line add"><span className="ln" aria-hidden="true">{i + 1}</span><span className="sign" aria-hidden="true">+</span><code><span className="sr-only">added: {h.added}</span><span aria-hidden="true" ref={add} /><span className="caret sm" aria-hidden="true" /></code></div>
      <div className="line ctx"><span className="ln" aria-hidden="true" /><span className="sign" aria-hidden="true"> </span><p>{h.body}</p></div>
    </div>
  )
}

export function Approach() {
  const sticky = useMedia("(min-width: 1000px) and (min-height: 700px)")
  const reduced = useReducedMotion()
  const [qs, setQs] = useState([0, 0, 0])
  const last = useRef("")
  const update = (next: number[]) => { const k = next.map(v => v.toFixed(3)).join(); if (k !== last.current) { last.current = k; setQs(next) } }

  const section = useTrack<HTMLElement>(sticky ? through : pass, (p, el) => {
    el.style.setProperty("--ap", p.toFixed(4))
    if (reduced) return update([1, 1, 1])
    if (sticky) return update(principles.map((_, i) => range(p, 0.08 + i * 0.27, 0.08 + i * 0.27 + 0.27)))
    const hunks = [...el.querySelectorAll<HTMLElement>(".hunk")]
    update(hunks.map(h => clamp(enter(0.9, 0.4)(h.getBoundingClientRect(), innerHeight))))
  }, [sticky, reduced])

  const total = qs.reduce((a, b) => a + b, 0) / 3
  const adds = qs.filter(q => q > 0.6).length
  const dels = qs.reduce((n, q, i) => n + (q > 0.2 ? principles[i].removed.length : 0), 0)
  return (
    <section id="approach" className="session approach" ref={section} data-sticky={sticky || undefined} aria-labelledby="approach-title">
      <div className="approach-sticky">
        <div className="approach-head block" data-session>
          <ScrollPrompt path="~/approach" cmd="git diff complexity..clarity" />
          <h2 id="approach-title" className="out section-title" style={css({ "--d": 1 })}>Complex underneath.<br /><span className="muted">Simple in your <em>hands</em>.</span></h2>
          <p className="out lede" style={css({ "--d": 2 })}>I care about the space between a powerful system and the person using it. That’s where thoughtful design makes the difference.</p>
          <div className="out diffstat" style={css({ "--d": 3 })} aria-hidden="true">
            <span>principles.md</span><span className="sep">|</span>
            <span className="add">+{adds}</span> <span className="del">−{dels}</span>
            <span className="bar"><i style={css({ "--t": total.toFixed(3) })} /></span>
            <span className="pct">{Math.round(total * 100)}%</span>
          </div>
        </div>
        <div className="diff" data-session data-ran>
          <div className="diff-head" aria-hidden="true"><span>diff --git a/interfaces b/interfaces</span><span className="sh-dim">index 3f2a…c1e0 100644</span></div>
          {principles.map((h, i) => <HunkView key={h.n} h={h} i={i} q={qs[i] ?? 0} />)}
        </div>
      </div>
    </section>
  )
}

/* ════════════════════════════════ 03 · about (README + neofetch) ════════════════════════════════ */

const LOGO = (() => {
  const rows: string[] = []
  for (let r = 0; r < 9; r++) {
    const d = 4 - Math.abs(r - 4)
    const line = Array(30).fill(" ")
    for (const off of [0, 10]) for (let k = 0; k < 4; k++) line[d * 2 + off + k] = "█"
    line[26] = "█"; line[27] = "█"
    rows.push(line.join(""))
  }
  return rows.join("\n")
})()

function Uptime() {
  const [s, set] = useState(0)
  useEffect(() => { const t0 = performance.now(); const id = setInterval(() => set(Math.floor((performance.now() - t0) / 1000)), 1000); return () => clearInterval(id) }, [])
  return <>{Math.floor(s / 60)}m {String(s % 60).padStart(2, "0")}s <span className="sh-dim">(this visit)</span></>
}

function TermSize() {
  const [v, set] = useState("")
  useEffect(() => { const on = () => set(`${Math.floor(innerWidth / 8.4)}×${Math.floor(innerHeight / 18)}`); on(); addEventListener("resize", on); return () => removeEventListener("resize", on) }, [])
  return <>{v}</>
}

export function About() {
  const word = useScrollVar<HTMLDivElement>("--wp", enter(0.9, 0.3))
  return (
    <section id="about" className="session about" aria-labelledby="about-title">
      <div className="block" data-session>
        <ScrollPrompt path="~/about" cmd="cat README.md" />
        <div className="readme" ref={word}>
          <div className="readme-copy">
            <h2 id="about-title" className="out section-title" style={css({ "--d": 0 })}>Hey, I’m <em>Sina</em><span className="accent">.</span></h2>
            <p className="out big" style={css({ "--d": 1 })}>I build at the intersection of <mark>TypeScript, open source, and network freedom.</mark> I’m drawn to tools that give people more control, and interfaces that make powerful things feel simple.</p>
            <p className="out" style={css({ "--d": 2 })}>My toolkit spans the interface and the infrastructure behind it. The common thread: clear thinking, purposeful design, and code that’s worth sharing.</p>
          </div>
          <div className="out readme-art" style={css({ "--d": 3 })}><AsciiMark /></div>
        </div>
      </div>
      <div className="block" data-session>
        <ScrollPrompt path="~/about" cmd="neofetch" />
        <div className="neofetch out" style={css({ "--d": 0 })}>
          <pre className="nf-logo" aria-hidden="true">{LOGO}</pre>
          <dl className="nf-info">
            <div className="nf-title"><span className="accent">sina</span>@<span className="accent">x0sina</span></div>
            <div className="nf-rule" aria-hidden="true">──────────────</div>
            {[
              ["Name", "Sina"],
              ["Handle", "@x0sina"],
              ["Shell", "TypeScript"],
              ["Focus", "interfaces · open source · network freedom"],
              ["Toolkit", toolkit.join(", ")],
              ["Web", <a key="w" href={links.website} target="_blank" rel="noreferrer">x0sina.com ↗</a>],
              ["Uptime", <Uptime key="u" />],
              ["Theme", "graphite · cream · mint"],
              ["Terminal", <TermSize key="t" />],
            ].map(([k, v], i) => <div className="nf-row" key={String(k)} style={css({ "--d": i + 1 })}><dt>{k}</dt><dd>{v}</dd></div>)}
            <div className="nf-blocks" aria-hidden="true">{Array.from({ length: 8 }, (_, i) => <i key={i} style={css({ "--n": i })} />)}</div>
          </dl>
        </div>
        <div className="toolkit out" style={css({ "--d": 3 })} aria-label="Toolkit">
          {toolkit.map((t, i) => <span key={t} style={css({ "--d": i })}>{t}</span>)}
        </div>
      </div>
    </section>
  )
}

/* ════════════════════════════════ 04 · contact ════════════════════════════════ */

export function Contact({ actions }: { actions: ShellActions }) {
  const hello = useScrollVar<HTMLHeadingElement>("--cp", enter(1, 0.25))
  const [copied, setCopied] = useState<"" | "ok" | "err">("")
  useEffect(() => { if (!copied) return; const id = setTimeout(() => setCopied(""), 2600); return () => clearTimeout(id) }, [copied])
  return (
    <section id="contact" className="session contact" aria-labelledby="contact-title">
      <div className="block" data-session>
        <ScrollPrompt path="~/contact" cmd="./say-hello --via telegram" />
        <h2 id="contact-title" className="hello" ref={hello}>
          <span className="hello-pre out" style={css({ "--d": 0 })}>Good things start with a</span>
          <span className="hello-word out" style={css({ "--d": 1 })}>hello<span className="accent">.</span><span className="caret xl" aria-hidden="true" /></span>
        </h2>
        <div className="contact-grid">
          <div className="contact-copy out" style={css({ "--d": 1 })}>
            <p>Have an idea, a question, or something interesting to build? Let’s connect.</p>
            <a className="cta" href={links.telegram} target="_blank" rel="noreferrer">
              <span className="cta-label">Say hello on Telegram</span>
              <span className="cta-url">t.me/x0sina</span>
              <span className="cta-arrow" aria-hidden="true">↗</span>
            </a>
            <div className="copy-row">
              <button type="button" className="btn btn-ghost" onClick={async () => setCopied((await actions.copyHandle()) ? "ok" : "err")}>
                <span aria-hidden="true">{copied === "ok" ? "✓" : "⧉"}</span> {copied === "ok" ? "copied @x0sina" : "copy @x0sina"}
              </button>
              <span role="status" className="copy-status">{copied === "err" ? "You can reach me at @x0sina on Telegram." : copied === "ok" ? "Telegram handle copied to clipboard." : ""}</span>
            </div>
          </div>
          <div className="contact-shell out" style={css({ "--d": 2 })}>
            <div className="term">
              <div className="term-bar" aria-hidden="true"><span className="dots"><i /><i /><i /></span><span>zsh — try it</span><span /></div>
              <Shell actions={actions} />
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}

/* ════════════════════════════════ exit ════════════════════════════════ */

export function Footer() {
  return (
    <footer className="session foot">
      <div className="block" data-session>
        <ScrollPrompt path="~" cmd="exit" from={1} to={0.9} />
        <div className="out foot-log" style={css({ "--d": 0 })} aria-hidden="true">
          <div>logout</div>
          <div className="sh-dim">Connection to x0sina.com closed. Thanks for scrolling through.</div>
        </div>
      </div>
      <div className="foot-row">
        <a className="foot-brand" href="#top" aria-label="Back to top"><Mark /> sina<span className="accent">.</span></a>
        <span className="foot-note">Thoughtfully built. Open by design.</span>
        <nav className="foot-links" aria-label="Elsewhere">
          <a href={links.github} target="_blank" rel="noreferrer">GitHub ↗</a>
          <a href={links.telegram} target="_blank" rel="noreferrer">Telegram ↗</a>
          <a href="#top">↑ top</a>
        </nav>
        <span className="foot-copy">© {new Date().getFullYear()} Sina</span>
      </div>
    </footer>
  )
}

export function Mark() {
  return <svg className="mark" viewBox="0 0 40 40" fill="none" aria-hidden="true"><path d="m6 10 10 10L6 30m13-20 10 10-10 10M34 8v24" stroke="currentColor" strokeWidth="3.5" strokeLinejoin="round" /></svg>
}
