/*
 * A character-cell framebuffer drawn onto a <canvas>. Everything "ASCII" on the
 * page — the globe, the node topology, the dithered screenshot — renders through it.
 */
export const FONT = `"JetBrains Mono Variable", ui-monospace, monospace`

export class CharGrid {
  ctx: CanvasRenderingContext2D
  cols = 0
  rows = 0
  cw = 0
  ch = 0
  w = 0
  h = 0
  chars: string[] = []
  levels = new Uint8Array(0)

  constructor(public canvas: HTMLCanvasElement, public size = 12, public lineHeight = 1.25) {
    this.ctx = canvas.getContext("2d")!
  }

  resize(w: number, h: number) {
    const dpr = Math.min(2, window.devicePixelRatio || 1)
    this.w = w; this.h = h
    this.canvas.width = Math.max(1, Math.round(w * dpr))
    this.canvas.height = Math.max(1, Math.round(h * dpr))
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
    this.ctx.font = `${this.size}px ${FONT}`
    this.cw = this.ctx.measureText("M").width || this.size * 0.6
    this.ch = this.size * this.lineHeight
    this.cols = Math.max(1, Math.floor(w / this.cw))
    this.rows = Math.max(1, Math.floor(h / this.ch))
    this.chars = new Array(this.cols * this.rows).fill(" ")
    this.levels = new Uint8Array(this.cols * this.rows)
  }

  clear() { this.chars.fill(" "); this.levels.fill(0) }

  set(x: number, y: number, c: string, level: number, force = false) {
    x = Math.round(x); y = Math.round(y)
    if (x < 0 || y < 0 || x >= this.cols || y >= this.rows) return
    const i = y * this.cols + x
    if (force || level >= this.levels[i]) { this.chars[i] = c; this.levels[i] = level }
  }

  text(x: number, y: number, s: string, level: number) { for (let k = 0; k < s.length; k++) this.set(x + k, y, s[k], level, true) }

  /** colors[level]; level 0 is never drawn. `glow` levels get a soft bloom. */
  render(colors: string[], glow: number[] = [], glowColor = "") {
    const { ctx } = this
    ctx.clearRect(0, 0, this.w, this.h)
    ctx.textBaseline = "top"
    ctx.font = `${this.size}px ${FONT}`
    const ox = (this.w - this.cols * this.cw) / 2
    const oy = (this.h - this.rows * this.ch) / 2
    for (let l = 1; l < colors.length; l++) {
      ctx.fillStyle = colors[l]
      const g = glow.includes(l)
      ctx.shadowBlur = g ? 10 : 0
      ctx.shadowColor = g ? glowColor : "transparent"
      for (let i = 0; i < this.levels.length; i++) {
        if (this.levels[i] !== l) continue
        const c = this.chars[i]
        if (c === " ") continue
        ctx.fillText(c, ox + (i % this.cols) * this.cw, oy + Math.floor(i / this.cols) * this.ch)
      }
    }
    ctx.shadowBlur = 0
  }
}

/** Run a draw loop only while the canvas is on screen and the tab is visible. */
export function loop(el: Element, fps: number, draw: (t: number) => void) {
  let visible = false, raf = 0, last = 0
  const step = (t: number) => {
    raf = requestAnimationFrame(step)
    if (t - last < 1000 / fps) return
    last = t
    draw(t)
  }
  const sync = () => {
    const run = visible && document.visibilityState === "visible"
    if (run && !raf) raf = requestAnimationFrame(step)
    if (!run && raf) { cancelAnimationFrame(raf); raf = 0 }
  }
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; sync() }, { rootMargin: "100px" })
  io.observe(el)
  document.addEventListener("visibilitychange", sync)
  return () => { io.disconnect(); document.removeEventListener("visibilitychange", sync); cancelAnimationFrame(raf) }
}

/** Deterministic PRNG so generated art is identical on every visit. */
export function rng(seed: number) {
  return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296 }
}

/** Hex colour (#rgb / #rrggbb) → rgba() with the given alpha. */
export function alpha(color: string, a: number) {
  let h = color.replace("#", "").trim()
  if (h.length === 3) h = h.split("").map(c => c + c).join("")
  const n = parseInt(h.slice(0, 6), 16)
  if (Number.isNaN(n)) return color
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`
}
