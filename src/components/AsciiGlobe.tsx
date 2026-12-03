import { useEffect, useRef, type MutableRefObject } from "react"
import { CharGrid, alpha, loop, rng } from "../lib/chargrid"
import { onThemeChange, readPalette, type Palette } from "../lib/scroll"

type V = [number, number, number]
const rotY = ([x, y, z]: V, a: number): V => [x * Math.cos(a) + z * Math.sin(a), y, -x * Math.sin(a) + z * Math.cos(a)]
const rotX = ([x, y, z]: V, a: number): V => [x, y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)]
const rotZ = ([x, y, z]: V, a: number): V => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a), z]
const fromLatLon = (lat: number, lon: number): V => [Math.cos(lat) * Math.sin(lon), Math.sin(lat), Math.cos(lat) * Math.cos(lon)]
const norm = (v: V): V => { const l = Math.hypot(...v) || 1; return [v[0] / l, v[1] / l, v[2] / l] }

/** Great-circle arc a→b, lifted off the surface like a flight path. */
function arc(a: V, b: V, steps = 56): V[] {
  const dot = Math.max(-1, Math.min(1, a[0] * b[0] + a[1] * b[1] + a[2] * b[2]))
  const om = Math.acos(dot), so = Math.sin(om) || 1
  const pts: V[] = []
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    const ka = Math.sin((1 - t) * om) / so, kb = Math.sin(t * om) / so
    const lift = 1 + 0.22 * Math.sin(Math.PI * t) * (om / Math.PI + 0.25)
    const p = norm([a[0] * ka + b[0] * kb, a[1] * ka + b[1] * kb, a[2] * ka + b[2] * kb])
    pts.push([p[0] * lift, p[1] * lift, p[2] * lift])
  }
  return pts
}

const rand = rng(1337)
const NODES: V[] = Array.from({ length: 12 }, () => fromLatLon((rand() - 0.5) * 2.2, rand() * Math.PI * 2))
const ARCS = [[0, 3], [1, 4], [2, 7], [3, 8], [4, 9], [5, 10], [6, 11], [7, 1], [8, 2], [9, 5], [10, 0], [11, 6], [0, 6]]
  .map(([a, b], i) => ({ pts: arc(NODES[a], NODES[b]), phase: rand() * 3, speed: 0.18 + rand() * 0.16, i }))
const LABELS: Record<number, string> = { 1: "open", 4: "connected", 9: "free" }

export function AsciiGlobe({ progress, reduced }: { progress: MutableRefObject<number>; reduced: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current!
    const parent = canvas.parentElement!
    const g = new CharGrid(canvas, 11, 1.25)
    let pal: Palette = readPalette()
    let colors: string[] = []
    const paint = () => { pal = readPalette(); colors = ["", alpha(pal.muted, 0.28), alpha(pal.muted, 0.75), alpha(pal.accent, 0.72), pal.accent] }
    paint()
    const mouse = { x: 0, y: 0, tx: 0, ty: 0 }
    let spin = 0, lastT = 0

    const draw = (t: number) => {
      const dt = Math.min(0.1, (t - lastT) / 1000 || 0)
      lastT = t
      const p = progress.current
      mouse.x += (mouse.tx - mouse.x) * 0.06
      mouse.y += (mouse.ty - mouse.y) * 0.06
      spin += dt * (0.16 + p * 0.9)
      g.clear()
      const { cols, rows, cw, ch } = g
      const ox = (g.w - cols * cw) / 2, oy = (g.h - rows * ch) / 2
      const cx = g.w * 0.5, cy = g.h * 0.5
      const R = Math.min(g.w, g.h * 1.05) * 0.4 * (1 + p * 0.55)
      const ry = spin + mouse.x * 0.5 + p * 1.4
      const rx = -0.42 + mouse.y * 0.25
      const rz = -0.38
      const L = norm([-0.55, 0.55, 0.75])
      const toView = (v: V) => rotZ(rotX(rotY(v, ry), rx), rz)
      const fromView = (v: V) => rotY(rotX(rotZ(v, -rz), -rx), -ry)
      const step = Math.PI / 9
      const thrH = (cw / R) * 0.55, thrV = (ch / R) * 0.5

      for (let y = 0; y < rows; y++) {
        const py = oy + (y + 0.5) * ch, dy = (py - cy) / R
        for (let x = 0; x < cols; x++) {
          const px = ox + (x + 0.5) * cw, dx = (px - cx) / R
          const d2 = dx * dx + dy * dy
          if (d2 > 1.12) continue
          if (d2 > 1) { if ((x * 7 + y * 13) % 5 === 0) g.set(x, y, ".", 1); continue }
          const z = Math.sqrt(1 - d2)
          const n: V = [dx, -dy, z]
          const lit = Math.max(0, n[0] * L[0] + n[1] * L[1] + n[2] * L[2])
          const gp = fromView(n)
          const lat = Math.asin(gp[1]), lon = Math.atan2(gp[0], gp[2])
          const k = 1 / Math.max(z, 0.22)
          const mLon = Math.abs(lon / step - Math.round(lon / step)) * step * Math.cos(lat)
          const mLat = Math.abs(lat / step - Math.round(lat / step)) * step
          const onMer = mLon < thrH * k && Math.abs(lat) < 1.4
          const onPar = mLat < thrV * k
          if (onMer || onPar) {
            const both = onMer && onPar
            const c = both ? "+" : onPar ? (lit > 0.55 ? "=" : "-") : (lit > 0.55 ? "|" : ":")
            g.set(x, y, c, both || lit > 0.6 ? 3 : 2)
          } else if (lit > 0.1 && (x + y * 3) % 2 === 0) {
            g.set(x, y, lit > 0.7 ? ":" : "·", lit > 0.55 ? 2 : 1)
          } else if (d2 > 0.9) g.set(x, y, "·", 1)
        }
      }

      const project = (v: V) => {
        const w = toView(v)
        const sx = (cx + w[0] * R - ox) / cw - 0.5, sy = (cy - w[1] * R - oy) / ch - 0.5
        const visible = w[2] > 0 || w[0] * w[0] + w[1] * w[1] > 1
        return { sx, sy, visible }
      }

      // orbit ring — a tilted ellipse that drifts against the spin
      const ringR = 1.38
      for (let i = 0; i < 160; i++) {
        const th = (i / 160) * Math.PI * 2
        if (Math.floor(i / 3 + t / 220) % 4 === 0) continue
        let v: V = [Math.cos(th) * ringR, 0, Math.sin(th) * ringR]
        v = rotX(rotY(v, -spin * 0.4), 1.15)
        const w = rotZ(rotX(v, rx * 0.4), rz - 0.2)
        if (w[2] < 0 && w[0] * w[0] + w[1] * w[1] < 1) continue
        g.set((cx + w[0] * R - ox) / cw - 0.5, (cy - w[1] * R - oy) / ch - 0.5, w[2] > 0 ? "—" : "-", w[2] > 0 ? 2 : 1)
      }

      // network arcs with travelling pulses
      const time = reduced ? 0.6 : t / 1000
      for (const a of ARCS) {
        const s = ((time * a.speed + a.phase) % 1.7)
        const head = Math.floor(s * a.pts.length)
        for (let i = 0; i < a.pts.length; i++) {
          const q = project(a.pts[i])
          if (!q.visible) continue
          const behind = head - i
          if (s <= 1 && behind >= 0 && behind < 9) g.set(q.sx, q.sy, behind === 0 ? "●" : behind < 4 ? "•" : "·", behind === 0 ? 4 : 3)
          else if (i % 2 === 0) g.set(q.sx, q.sy, "·", 2)
        }
      }
      NODES.forEach((nv, i) => {
        const q = project(nv)
        if (!q.visible) return
        g.set(q.sx, q.sy, "◉", 4, true)
        if (LABELS[i]) g.text(Math.round(q.sx) + 2, Math.round(q.sy), LABELS[i], 2)
      })
      g.render(colors, [4], pal.accent)
    }

    const resize = () => {
      const r = parent.getBoundingClientRect()
      g.size = r.width < 520 ? 9 : 11
      g.resize(r.width, r.height)
      draw(lastT || 1)
    }
    const ro = new ResizeObserver(resize)
    ro.observe(parent)
    document.fonts?.ready.then(resize)
    const offTheme = onThemeChange(() => { paint(); draw(lastT || 1) })
    const onMove = (e: PointerEvent) => { mouse.tx = (e.clientX / innerWidth) * 2 - 1; mouse.ty = (e.clientY / innerHeight) * 2 - 1 }
    if (!reduced) addEventListener("pointermove", onMove, { passive: true })
    const stop = reduced ? () => {} : loop(canvas, 30, draw)
    return () => { ro.disconnect(); offTheme(); stop(); removeEventListener("pointermove", onMove) }
  }, [progress, reduced])

  return <canvas ref={ref} className="ascii-canvas" aria-hidden="true" />
}
