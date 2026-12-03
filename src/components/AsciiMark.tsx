import { useEffect, useRef } from "react"
import { CharGrid, alpha, loop } from "../lib/chargrid"
import { onThemeChange, readPalette, useReducedMotion } from "../lib/scroll"

/*
 * The >>| mark as a solid: the 2D logo strokes are turned into a signed
 * distance field, extruded, and ray-marched once per character cell.
 * Drag to spin it; it keeps its momentum.
 */

type S = [number, number, number, number]
const K = 1 / 13
const SEG: S[] = [
  [6, 10, 16, 20], [16, 20, 6, 30],
  [19, 10, 29, 20], [29, 20, 19, 30],
  [34, 8, 34, 32],
].map(([a, b, c, d]) => [(a - 20) * K, -(b - 20) * K, (c - 20) * K, -(d - 20) * K] as S)
const R = 1.9 * K
const H = 0.2
const RAMP = ".,-~:;=!*#$@"

function sd2(x: number, y: number) {
  let m = 1e9
  for (const [ax, ay, bx, by] of SEG) {
    const px = x - ax, py = y - ay, vx = bx - ax, vy = by - ay
    const h = Math.max(0, Math.min(1, (px * vx + py * vy) / (vx * vx + vy * vy)))
    const dx = px - vx * h, dy = py - vy * h
    const d = dx * dx + dy * dy
    if (d < m) m = d
  }
  return Math.sqrt(m) - R
}
function sdf(x: number, y: number, z: number) {
  const wx = sd2(x, y), wy = Math.abs(z) - H
  const ox = Math.max(wx, 0), oy = Math.max(wy, 0)
  return Math.min(Math.max(wx, wy), 0) + Math.hypot(ox, oy)
}

export function AsciiMark() {
  const ref = useRef<HTMLCanvasElement>(null)
  const reduced = useReducedMotion()

  useEffect(() => {
    const c = ref.current!, parent = c.parentElement!
    const g = new CharGrid(c, 10, 1.25)
    let colors: string[] = [], glow = ""
    const paint = () => { const p = readPalette(); glow = p.accent; colors = ["", alpha(p.muted, 0.45), alpha(p.accent, 0.55), alpha(p.accent, 0.85), p.accent] }
    paint()
    const st = { ay: -0.6, ax: 0.25, vy: reduced ? 0 : 0.55, vx: 0, drag: false, lx: 0, ly: 0, last: 0 }

    const draw = (t: number) => {
      const dt = st.last ? Math.min(0.05, (t - st.last) / 1000) : 0
      st.last = t
      if (!st.drag) {
        st.ay += st.vy * dt
        st.ax += st.vx * dt
        st.vy += ((reduced ? 0 : 0.45) - st.vy) * Math.min(1, dt * 0.8)
        st.vx += (0 - st.vx) * Math.min(1, dt * 1.5)
        st.ax += (0.22 - st.ax) * Math.min(1, dt * 0.6)
      }
      g.clear()
      const { cols, rows, cw, ch } = g
      const cy = Math.cos(st.ay), sy = Math.sin(st.ay), cx = Math.cos(st.ax), sx = Math.sin(st.ax)
      // world→object rotation (inverse of object rotation)
      const rot = (x: number, y: number, z: number): [number, number, number] => {
        const x1 = x * cy - z * sy, z1 = x * sy + z * cy
        const y2 = y * cx - z1 * sx, z2 = y * sx + z1 * cx
        return [x1, y2, z2]
      }
      const ro = rot(0, 0, -3.4)
      const L = [-0.4, 0.5, -0.78]
      const ll = Math.hypot(L[0], L[1], L[2])
      const lo = rot(L[0] / ll, L[1] / ll, L[2] / ll)
      const aspect = cw / ch
      const half = Math.min(rows, cols * aspect) / 2
      for (let j = 0; j < rows; j++) {
        const v = -(j + 0.5 - rows / 2) / half
        for (let i = 0; i < cols; i++) {
          const u = ((i + 0.5 - cols / 2) * aspect) / half
          let dx = u, dy = v, dz = 2.15
          const dl = Math.hypot(dx, dy, dz); dx /= dl; dy /= dl; dz /= dl
          const rd = rot(dx, dy, dz)
          // bounding sphere
          const b = ro[0] * rd[0] + ro[1] * rd[1] + ro[2] * rd[2]
          const cc = ro[0] * ro[0] + ro[1] * ro[1] + ro[2] * ro[2] - 1.45 * 1.45
          const disc = b * b - cc
          if (disc < 0) continue
          let tt = Math.max(0, -b - Math.sqrt(disc))
          const tmax = -b + Math.sqrt(disc)
          let hit = false, px = 0, py = 0, pz = 0
          for (let s = 0; s < 40 && tt < tmax; s++) {
            px = ro[0] + rd[0] * tt; py = ro[1] + rd[1] * tt; pz = ro[2] + rd[2] * tt
            const d = sdf(px, py, pz)
            if (d < 0.003) { hit = true; break }
            tt += d * 0.95
          }
          if (!hit) continue
          const e = 0.004
          let nx = sdf(px + e, py, pz) - sdf(px - e, py, pz)
          let ny = sdf(px, py + e, pz) - sdf(px, py - e, pz)
          let nz = sdf(px, py, pz + e) - sdf(px, py, pz - e)
          const nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl
          const diff = Math.max(0, nx * lo[0] + ny * lo[1] + nz * lo[2])
          // half-vector specular toward the viewer
          const hx = lo[0] - rd[0], hy = lo[1] - rd[1], hz = lo[2] - rd[2]
          const hl = Math.hypot(hx, hy, hz) || 1
          const spec = Math.pow(Math.max(0, (nx * hx + ny * hy + nz * hz) / hl), 24)
          const lum = Math.min(1, 0.14 + diff * 0.86 + spec * 0.6)
          const k = Math.min(RAMP.length - 1, Math.floor(lum * RAMP.length))
          g.set(i, j, RAMP[k], spec > 0.5 ? 4 : lum > 0.62 ? 3 : lum > 0.32 ? 2 : 1)
        }
      }
      g.render(colors, [4], glow)
    }

    const resize = () => { const r = parent.getBoundingClientRect(); g.size = r.width < 420 ? 8 : 10; g.resize(r.width, r.height); draw(performance.now()) }
    const ro = new ResizeObserver(resize)
    ro.observe(parent)
    document.fonts?.ready.then(resize)
    const off = onThemeChange(() => { paint(); draw(performance.now()) })

    const down = (e: PointerEvent) => { st.drag = true; st.lx = e.clientX; st.ly = e.clientY; st.vx = st.vy = 0; c.setPointerCapture(e.pointerId) }
    const move = (e: PointerEvent) => {
      if (!st.drag) return
      const dx = e.clientX - st.lx, dy = e.clientY - st.ly
      st.lx = e.clientX; st.ly = e.clientY
      st.ay -= dx * 0.012; st.ax = Math.max(-1.2, Math.min(1.2, st.ax - dy * 0.01))
      st.vy = -dx * 0.6; st.vx = -dy * 0.4
      if (reduced) draw(performance.now())
    }
    const up = () => { st.drag = false }
    c.addEventListener("pointerdown", down)
    c.addEventListener("pointermove", move)
    c.addEventListener("pointerup", up)
    c.addEventListener("pointercancel", up)
    const stop = reduced ? () => {} : loop(c, 30, draw)
    return () => { ro.disconnect(); off(); stop(); c.removeEventListener("pointerdown", down); c.removeEventListener("pointermove", move); c.removeEventListener("pointerup", up); c.removeEventListener("pointercancel", up) }
  }, [reduced])

  return (
    <figure className="amark">
      <div className="amark-stage"><canvas ref={ref} aria-hidden="true" data-hover /></div>
      <figcaption>fig. the mark, ray-marched into characters — drag to spin</figcaption>
    </figure>
  )
}
