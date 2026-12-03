import { useEffect, useRef, useState } from "react"
import { CharGrid, alpha, loop } from "../lib/chargrid"
import { enter, onThemeChange, readPalette, useReducedMotion, useScrollVar } from "../lib/scroll"

/* ─────────────────────────────── screenshot: ascii → pixels ─────────────────────────────── */

const RAMP = " .,:-=+*#%@"

export function AsciiShot({ src, alt, width, height, label }: { src: string; alt: string; width: number; height: number; label: string }) {
  const fig = useScrollVar<HTMLElement>("--rp", enter(0.95, 0.32))
  const canvas = useRef<HTMLCanvasElement>(null)
  const img = useRef<HTMLImageElement>(null)

  useEffect(() => {
    const c = canvas.current!, stage = c.parentElement!
    const g = new CharGrid(c, 7, 1.2)
    const probe = document.createElement("canvas")
    const pctx = probe.getContext("2d", { willReadFrequently: true })!
    const source = new Image()
    source.src = src
    let ready = false
    const draw = () => {
      const r = stage.getBoundingClientRect()
      if (!r.width) return
      g.size = r.width < 500 ? 5.5 : 7
      g.resize(r.width, r.height)
      g.clear()
      if (ready) {
        probe.width = g.cols; probe.height = g.rows
        pctx.drawImage(source, 0, 0, g.cols, g.rows)
        const d = pctx.getImageData(0, 0, g.cols, g.rows).data
        for (let i = 0; i < g.cols * g.rows; i++) {
          const l = (0.2126 * d[i * 4] + 0.7152 * d[i * 4 + 1] + 0.0722 * d[i * 4 + 2]) / 255
          const k = Math.round(l * (RAMP.length - 1))
          if (k > 0) g.set(i % g.cols, Math.floor(i / g.cols), RAMP[k], l > 0.78 ? 3 : l > 0.4 ? 2 : 1)
        }
      }
      const pal = readPalette()
      g.render(["", alpha(pal.muted, 0.45), alpha(pal.fg, 0.7), pal.accent])
    }
    source.onload = () => { ready = true; draw() }
    const ro = new ResizeObserver(draw)
    ro.observe(stage)
    const off = onThemeChange(draw)
    return () => { ro.disconnect(); off() }
  }, [src])

  return (
    <figure className="shot" ref={fig}>
      <div className="shot-frame">
        <div className="shot-bar" aria-hidden="true"><span className="shot-url">{label}</span><span className="shot-pct">render</span></div>
        <div className="shot-stage" style={{ aspectRatio: `${width} / ${height}` }}>
          <canvas ref={canvas} aria-hidden="true" />
          <img ref={img} src={src} alt={alt} width={width} height={height} loading="lazy" decoding="async" />
          <span className="shot-scan" aria-hidden="true" />
        </div>
      </div>
      <figcaption>fig. original project screenshot — example values are part of the image</figcaption>
    </figure>
  )
}

/* ─────────────────────────────── panel: multi-node topology ─────────────────────────────── */

const N = 1, E = 2, S = 4, W = 8
const BOX: Record<number, string> = { 1: "│", 4: "│", 5: "│", 2: "─", 8: "─", 10: "─", 6: "┌", 12: "┐", 3: "└", 9: "┘", 7: "├", 13: "┤", 14: "┬", 11: "┴", 15: "┼" }
type Cell = [number, number]

export function Topology() {
  const ref = useRef<HTMLCanvasElement>(null)
  const reduced = useReducedMotion()

  useEffect(() => {
    const c = ref.current!, parent = c.parentElement!
    const g = new CharGrid(c, 11, 1.3)
    let pal = readPalette()
    let colors: string[] = []
    const paint = () => { pal = readPalette(); colors = ["", alpha(pal.muted, 0.35), alpha(pal.muted, 0.9), pal.fg, pal.accent] }
    paint()
    let mask = new Uint8Array(0)
    let paths: Cell[][] = []
    let nodes: { x: number; y: number; label: string; hit: number }[] = []
    let box = { x: 0, y: 0, w: 0, h: 0 }
    const spark: number[] = Array.from({ length: 18 }, (_, i) => 0.3 + 0.5 * Math.abs(Math.sin(i * 1.7)))

    const layout = () => {
      const r = parent.getBoundingClientRect()
      g.size = r.width < 440 ? 9 : 11
      g.resize(r.width, r.height)
      const { cols, rows } = g
      mask = new Uint8Array(cols * rows)
      const compact = cols < 58
      const bw = compact ? 11 : 15, bh = 5
      box = { x: Math.round(cols / 2 - bw / 2), y: Math.round(rows / 2 - bh / 2) + 1, w: bw, h: bh }
      const cy = box.y + 2
      const perSide = rows > 22 ? 3 : 2
      const label = (i: number) => compact ? `n${i + 1}` : `node-0${i + 1}`
      const lw = compact ? 4 : 9
      nodes = []
      paths = []
      for (let side = 0; side < 2; side++) {
        for (let k = 0; k < perSide; k++) {
          const i = side * perSide + k
          const span = rows - 8
          const ny = Math.round(4 + (span * k) / (perSide - 1)) + 1
          const nx = side === 0 ? 1 : cols - lw - 3
          nodes.push({ x: nx, y: ny, label: label(i), hit: 0 })
          // route: node → bus column → panel side
          const startX = side === 0 ? nx + lw + 2 : nx - 1
          const endX = side === 0 ? box.x - 1 : box.x + box.w
          const bus = side === 0 ? endX - 2 - k * 2 : endX + 2 + k * 2
          const path: Cell[] = []
          const walk = (x: number, y: number) => {
            const prev = path[path.length - 1]
            if (prev) {
              const dx = Math.sign(x - prev[0]), dy = Math.sign(y - prev[1])
              const a = prev[1] * cols + prev[0], b = y * cols + x
              if (dx > 0) { mask[a] |= E; mask[b] |= W } else if (dx < 0) { mask[a] |= W; mask[b] |= E }
              if (dy > 0) { mask[a] |= S; mask[b] |= N } else if (dy < 0) { mask[a] |= N; mask[b] |= S }
            }
            path.push([x, y])
          }
          let x = startX, y = ny
          walk(x, y)
          while (x !== bus) { x += Math.sign(bus - x); walk(x, y) }
          while (y !== cy) { y += Math.sign(cy - y); walk(x, y) }
          while (x !== endX) { x += Math.sign(endX - x); walk(x, y) }
          paths.push(path)
        }
      }
    }

    const draw = (t: number) => {
      const { cols, rows } = g
      if (!mask.length) return
      g.clear()
      for (let i = 0; i < mask.length; i++) if (mask[i]) g.set(i % cols, Math.floor(i / cols), BOX[mask[i]] ?? "·", 1)
      // panel box
      const { x, y, w, h } = box
      for (let i = 0; i < w; i++) { g.set(x + i, y, "─", 3, true); g.set(x + i, y + h - 1, "─", 3, true) }
      for (let j = 0; j < h; j++) { g.set(x, y + j, "│", 3, true); g.set(x + w - 1, y + j, "│", 3, true) }
      g.set(x, y, "╭", 3, true); g.set(x + w - 1, y, "╮", 3, true); g.set(x, y + h - 1, "╰", 3, true); g.set(x + w - 1, y + h - 1, "╯", 3, true)
      g.text(x + 2, y + 1, w > 12 ? "◆ panel" : "◆ pnl", 4)
      g.text(x + 2, y + 2, w > 12 ? "dashboard" : "ui", 2)
      g.text(x + 2, y + 3, w > 12 ? "rest api" : "api", 2)
      // packets
      const time = reduced ? 1.3 : t / 1000
      paths.forEach((p, i) => {
        const L = p.length
        const speed = 9 + (i % 3) * 3
        const inbound = i % 2 === 0
        for (let k = 0; k < 2; k++) {
          const raw = (time * speed + i * 7 + k * L * 0.55) % (L + 10)
          if (raw >= L) continue
          const pos = Math.max(0, Math.min(L - 1, Math.floor(inbound ? raw : L - 1 - raw)))
          const [px, py] = p[pos]
          g.set(px, py, "■", 4, true)
          const back = inbound ? -1 : 1
          for (let tr = 1; tr < 4; tr++) { const q = p[pos + back * tr]; if (q) g.set(q[0], q[1], tr === 1 ? "▪" : "·", 3, true) }
          if (!inbound && pos < 2) nodes[i].hit = time
        }
      })
      nodes.forEach(n => {
        const flash = time - n.hit < 0.35
        g.set(n.x, n.y, flash ? "◉" : "○", flash ? 4 : 3, true)
        g.text(n.x + 2, n.y, n.label, 2)
      })
      // traffic sparkline (illustrative)
      if (!reduced && Math.floor(t / 280) !== Math.floor((t - 34) / 280)) { spark.shift(); spark.push(0.15 + Math.random() * 0.85) }
      const bars = "▁▂▃▄▅▆▇█"
      g.text(1, 0, "traffic", 2)
      spark.forEach((v, i) => g.set(9 + i, 0, bars[Math.min(7, Math.floor(v * 8))], 4, true))
      g.text(1, rows - 1, `${nodes.length} nodes · illustrative`, 1)
      g.render(colors, [4], pal.accent)
      void cols
    }

    const ro = new ResizeObserver(() => { layout(); draw(performance.now()) })
    ro.observe(parent)
    document.fonts?.ready.then(() => { layout(); draw(performance.now()) })
    const off = onThemeChange(() => { paint(); draw(performance.now()) })
    const stop = reduced ? () => {} : loop(c, 24, draw)
    return () => { ro.disconnect(); off(); stop() }
  }, [reduced])

  return (
    <figure className="topo">
      <div className="topo-stage"><canvas ref={ref} aria-hidden="true" /></div>
      <figcaption>fig. a panel coordinating nodes — illustration, not live data</figcaption>
    </figure>
  )
}

/* ─────────────────────────────── marzban sub: polyglot links ─────────────────────────────── */

const LANGS = [
  { code: "EN", lang: "en", dir: "ltr", word: "Subscription", sub: "Connection links" },
  { code: "FA", lang: "fa", dir: "rtl", word: "اشتراک", sub: "لینک‌های اتصال" },
  { code: "RU", lang: "ru", dir: "ltr", word: "Подписка", sub: "Ссылки для подключения" },
] as const

export function Polyglot() {
  const [i, setI] = useState(0)
  const [paused, setPaused] = useState(false)
  const [copied, setCopied] = useState(-1)
  const reduced = useReducedMotion()
  useEffect(() => {
    if (paused || reduced) return
    const id = setInterval(() => setI(v => (v + 1) % LANGS.length), 2600)
    return () => clearInterval(id)
  }, [paused, reduced])
  useEffect(() => {
    if (reduced) return
    const id = setInterval(() => setCopied(v => (v + 1) % 4), 1300)
    return () => clearInterval(id)
  }, [reduced])
  const L = LANGS[i]
  return (
    <figure className="poly" onPointerEnter={() => setPaused(true)} onPointerLeave={() => setPaused(false)}>
      <div className="poly-frame">
        <div className="poly-tabs" role="group" aria-label="Preview language">
          {LANGS.map((l, k) => <button type="button" key={l.code} aria-pressed={k === i} onClick={() => { setI(k); setPaused(true) }}>{l.code}</button>)}
        </div>
        <div className="poly-word" key={L.code} lang={L.lang} dir={L.dir}>
          <span className="poly-big">{L.word}</span>
          <span className="poly-sub">{L.sub}</span>
        </div>
        <ul className="poly-links" aria-hidden="true">
          {[0, 1, 2].map(k => (
            <li key={k} data-copied={copied === k || undefined}>
              <span className="poly-ico">{copied === k ? "✓" : "⧉"}</span>
              <span>link-0{k + 1}</span>
              <span className="poly-dots" />
              <span className="poly-act">{copied === k ? "copied" : "copy"}</span>
            </li>
          ))}
        </ul>
      </div>
      <figcaption>fig. one page, three languages — illustration</figcaption>
    </figure>
  )
}
