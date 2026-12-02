import { useEffect, useRef, useState, type ReactNode } from "react"
import { links, projects, sections, toolkit, type SectionId } from "../data"
import { PS1 } from "./Typed"

export type ShellActions = {
  goTo: (id: SectionId) => void
  openMan: (id: string) => void
  setTheme: (t: "dark" | "light" | "toggle") => void
  copyHandle: () => Promise<boolean>
  close?: () => void
}

type Line = { id: number; kind: "in" | "out" | "err" | "sys"; body: ReactNode }

const findProject = (q = "") => {
  q = q.toLowerCase().replace(/\/$/, "")
  return projects.find(p => [p.id, p.slug, p.name.toLowerCase(), p.repo.toLowerCase(), p.number].includes(q))
}
const sectionFor = (q = ""): SectionId | undefined => {
  q = q.toLowerCase().replace(/^~\/?/, "").replace(/\/$/, "")
  if (q === "" || q === "~" || q === "home" || q === "top") return "top"
  return sections.find(s => s.name === q || s.label === q)?.id
}

const COMMANDS: Record<string, string> = {
  help: "list commands",
  whoami: "who is behind this terminal",
  ls: "list selected work",
  man: "read a project's manual · man panel",
  open: "open github | telegram | website | <project>",
  cd: "jump to ~ | work | approach | about | contact",
  neofetch: "system information",
  theme: "dark | light | toggle",
  copy: "copy the telegram handle",
  hello: "start a conversation",
  history: "show command history",
  echo: "print text",
  date: "print the date",
  clear: "clear the screen (or ctrl+l)",
  exit: "close the session",
}

const A = ({ href, children }: { href: string; children: ReactNode }) => <a className="sh-link" href={href} target="_blank" rel="noreferrer">{children}</a>

export function Shell({ actions, autoFocus, intro = true, label = "Interactive terminal" }: { actions: ShellActions; autoFocus?: boolean; intro?: boolean; label?: string }) {
  const [lines, setLines] = useState<Line[]>(() => intro ? [
    { id: 0, kind: "sys", body: <>x0sina shell — type <b>help</b> and press enter. <span className="sh-dim">tab completes · ↑↓ history</span></> },
  ] : [])
  const [value, setValue] = useState("")
  const [hist, setHist] = useState<string[]>([])
  const [hi, setHi] = useState(-1)
  const nextId = useRef(1)
  const input = useRef<HTMLInputElement>(null)
  const scroller = useRef<HTMLDivElement>(null)

  useEffect(() => { if (autoFocus) input.current?.focus({ preventScroll: true }) }, [autoFocus])
  useEffect(() => { const s = scroller.current; if (s) s.scrollTop = s.scrollHeight }, [lines])

  const push = (...ls: Omit<Line, "id">[]) => setLines(prev => [...prev, ...ls.map(l => ({ ...l, id: nextId.current++ }))].slice(-120))
  const out = (body: ReactNode) => ({ kind: "out" as const, body })
  const err = (body: ReactNode) => ({ kind: "err" as const, body })

  function run(raw: string) {
    const cmdline = raw.trim()
    const echo = { kind: "in" as const, body: cmdline }
    if (!cmdline) { push({ kind: "in", body: "" }); return }
    setHist(h => [...h.filter(x => x !== cmdline), cmdline].slice(-50))
    setHi(-1)
    const [cmd0, ...args] = cmdline.split(/\s+/)
    const cmd = cmd0.toLowerCase()
    const arg = args.join(" ")

    switch (cmd) {
      case "help": case "?":
        return push(echo, out(<div className="sh-grid">{Object.entries(COMMANDS).map(([k, v]) => <div key={k}><b>{k}</b><span>{v}</span></div>)}</div>))
      case "whoami":
        return push(echo, out(<>x0sina <span className="sh-dim">(@x0sina)</span> — a TypeScript developer building interfaces for a freer internet.</>))
      case "ls": case "ll": case "dir": {
        const where = sectionFor(arg || "work")
        if (arg && where !== "work") return push(echo, out(<>{sections.map(s => <span key={s.id} className="sh-dir">{s.name === "~" ? "./" : s.name + "/"}</span>)}</>))
        return push(echo, out(<div className="sh-ls">{projects.map(p => <div key={p.id}><span className="sh-dim">drwxr-xr-x</span> <span className="sh-dim">{p.owner.padEnd(10)}</span> <button type="button" className="sh-dir" onClick={() => actions.openMan(p.id)}>{p.slug}/</button></div>)}<div className="sh-dim">→ man &lt;name&gt; for details</div></div>))
      }
      case "man": case "cat": case "less": {
        const p = findProject(arg)
        if (!arg) return push(echo, err("What manual page do you want? Try: man panel"))
        if (!p) {
          const s = sectionFor(arg)
          if (s) { actions.goTo(s); return push(echo, out(<>→ ~/{arg}</>)) }
          return push(echo, err(<>No manual entry for {arg}. Try <b>ls</b>.</>))
        }
        actions.openMan(p.id)
        return push(echo, out(<>opening {p.slug}(1)…</>))
      }
      case "open": case "xdg-open": {
        const t = arg.toLowerCase()
        const url = t === "github" || t === "gh" ? links.github : t === "telegram" || t === "tg" ? links.telegram : t === "website" || t === "web" ? links.website : findProject(t)?.url
        if (!url) return push(echo, err(<>open: try github, telegram, website, or a project name.</>))
        window.open(url, "_blank", "noopener,noreferrer")
        return push(echo, out(<>opened <A href={url}>{url.replace("https://", "")}</A></>))
      }
      case "cd": {
        const s = sectionFor(arg)
        if (!s) return push(echo, err(<>cd: no such directory: {arg}</>))
        actions.goTo(s)
        actions.close?.()
        return push(echo)
      }
      case "pwd": return push(echo, out("/home/x0sina"))
      case "neofetch": case "fastfetch":
        return push(echo, out(<div className="sh-neo"><b>x0sina@x0sina</b>{[["shell", "TypeScript"], ["focus", "interfaces · open source · network freedom"], ["toolkit", toolkit.join(", ")]].map(([k, v]) => <div key={k}><span>{k}</span>{v}</div>)}<div><span>web</span><A href={links.website}>x0sina.com</A></div></div>))
      case "theme": {
        const t = (arg || "toggle").toLowerCase()
        if (t !== "dark" && t !== "light" && t !== "toggle") return push(echo, err("theme: dark | light | toggle"))
        actions.setTheme(t)
        return push(echo, out(<>theme → {t}</>))
      }
      case "copy": case "pbcopy":
        actions.copyHandle().then(ok => push(ok ? out("✓ @x0sina copied to clipboard") : err("clipboard unavailable — the handle is @x0sina")))
        return push(echo)
      case "hello": case "hi": case "hey": case "contact": case "telegram":
        return push(echo, out(<>hello! the fastest way to reach me is Telegram → <A href={links.telegram}>t.me/x0sina</A></>))
      case "github": return push(echo, out(<A href={links.github}>github.com/x0sina</A>))
      case "history": return push(echo, out(<div>{[...hist, cmdline].map((h, i) => <div key={i}><span className="sh-dim">{String(i + 1).padStart(4)}</span>  {h}</div>)}</div>))
      case "echo": return push(echo, out(arg || " "))
      case "date": return push(echo, out(new Date().toString()))
      case "uname": return push(echo, out("x0sina 2026 TypeScript open-source"))
      case "clear": case "cls": setLines([]); return
      case "sudo": return push(echo, err(<>x0sina is not in the sudoers file. You don't need root here — the source is already open.</>))
      case "rm": return push(echo, err("rm: refusing to delete the open internet."))
      case "vim": case "vi": case "nvim": case "emacs": case "nano": return push(echo, out(<>no editor wars today. <span className="sh-dim">(:q works though)</span></>))
      case ":q": case ":wq": case "exit": case "logout": case "q":
        if (actions.close) { actions.close(); return push(echo) }
        return push(echo, out(<>you can't leave that easily — <b>cd contact</b> instead?</>))
      case "x0sina": case "sina": return push(echo, out("that's me. try: whoami"))
      case "ping": return push(echo, out(<>PING x0sina.com — reply from a human. <A href={links.telegram}>say hello</A></>))
      default: {
        const s = sectionFor(cmd)
        if (s) { actions.goTo(s); actions.close?.(); return push(echo) }
        const p = findProject(cmd)
        if (p) { actions.openMan(p.id); return push(echo) }
        return push(echo, err(<>zsh: command not found: {cmd0}. Try <b>help</b>.</>))
      }
    }
  }

  function complete() {
    const parts = value.split(" ")
    const pool = parts.length === 1
      ? Object.keys(COMMANDS)
      : ["cd", "ls"].includes(parts[0]) ? sections.slice(1).map(s => s.name)
      : parts[0] === "theme" ? ["dark", "light", "toggle"]
      : parts[0] === "open" ? ["github", "telegram", "website", ...projects.map(p => p.slug)]
      : projects.map(p => p.slug)
    const last = parts[parts.length - 1].toLowerCase()
    const hits = pool.filter(c => c.startsWith(last))
    if (hits.length === 1) { parts[parts.length - 1] = hits[0]; setValue(parts.join(" ") + " ") }
    else if (hits.length > 1) push({ kind: "in", body: value }, out(<div className="sh-row">{hits.map(h => <span key={h}>{h}</span>)}</div>))
  }

  function onKey(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Enter") { run(value); setValue(""); return }
    if (e.key === "Tab") { e.preventDefault(); complete(); return }
    if (e.key === "l" && e.ctrlKey) { e.preventDefault(); setLines([]); return }
    if (e.key === "c" && e.ctrlKey && !window.getSelection()?.toString()) { e.preventDefault(); push({ kind: "in", body: value + "^C" }); setValue(""); return }
    if (e.key === "ArrowUp" && hist.length) {
      e.preventDefault()
      const i = hi < 0 ? hist.length - 1 : Math.max(0, hi - 1)
      setHi(i); setValue(hist[i])
    }
    if (e.key === "ArrowDown" && hi >= 0) {
      e.preventDefault()
      const i = hi + 1
      if (i >= hist.length) { setHi(-1); setValue("") } else { setHi(i); setValue(hist[i]) }
    }
  }

  return (
    <div className="shell" onClick={e => { if (!(e.target as HTMLElement).closest("a,button") && !window.getSelection()?.toString()) input.current?.focus({ preventScroll: true }) }}>
      <div className="shell-scroll" ref={scroller} role="log" aria-live="polite" aria-label="Terminal output">
        {lines.map(l => (
          <div key={l.id} className={`sh-line sh-${l.kind}`}>
            {l.kind === "in" ? <><PS1 />{l.body}</> : l.body}
          </div>
        ))}
        <label className="sh-line sh-input">
          <PS1 />
          <span className="sr-only">{label}</span>
          <input
            ref={input}
            value={value}
            onChange={e => setValue(e.target.value)}
            onKeyDown={onKey}
            spellCheck={false}
            autoCapitalize="off"
            autoComplete="off"
            autoCorrect="off"
            enterKeyHint="send"
            placeholder={lines.length < 2 ? "help" : ""}
          />
        </label>
      </div>
      <div className="shell-chips" aria-label="Suggested commands">
        {["help", "ls", "man panel", "neofetch", "theme toggle", "hello"].map(c => (
          <button type="button" key={c} onClick={() => { run(c); input.current?.focus({ preventScroll: true }) }}>{c}</button>
        ))}
      </div>
    </div>
  )
}
