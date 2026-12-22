"use client"
import * as React from "react"

/**
 * Aurora — blue aurora curtains above mountain peaks, over a field of twinkling
 * stars. Rays are drawn additively from three pre-baked sprites. The cursor pulls
 * the curtains toward it and a tap sends a shockwave through them.
 *
 * Canvas 2D at 1920×1080 (16:9). Holds a still frame under prefers-reduced-motion
 * and while the tab is hidden.
 */
export default function Aurora({ className, style }: { className?: string; style?: React.CSSProperties }) {
  const ref = React.useRef<HTMLCanvasElement>(null)
  React.useEffect(() => {
    if (ref.current) return mount(ref.current)
  }, [])
  return (
    <canvas
      ref={ref}
      width={1920}
      height={1080}
      className={className}
      aria-label="Blue aurora above mountain peaks"
      role="img"
      style={{ touchAction: "none", display: "block", width: "100%", height: "auto", ...style }}
    />
  )
}

function mount(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext("2d")!
  if (!ctx) return
  const W = 1920,
    H = 1080,
    { sin, cos, exp, pow } = Math
  let seed = 279
  const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  function layer(w = W, h = H) {
    const c = document.createElement("canvas")
    c.width = w
    c.height = h
    return c.getContext("2d")!
  }
  const sky = layer(),
    ridge = layer(),
    grain = layer(),
    lights = layer()
  const bg = sky.createLinearGradient(0, 0, 0, H)
  ;["#020812", "#040e20", "#05152e", "#071b38", "#123356"].forEach((v, i) => bg.addColorStop(i / 4, v))
  sky.fillStyle = bg
  sky.fillRect(0, 0, W, H)
  function haze(x: number, y: number, w: number, h: number, rgb: string, a: number, angle = 0) {
    sky.save()
    sky.translate(x, y)
    sky.rotate(angle)
    sky.scale(w, h)
    const g = sky.createRadialGradient(0, 0, 0, 0, 0, 1)
    g.addColorStop(0, "rgba(" + rgb + "," + a + ")")
    g.addColorStop(1, "rgba(" + rgb + ",0)")
    sky.fillStyle = g
    sky.fillRect(-1, -1, 2, 2)
    sky.restore()
  }
  haze(402, 320, 545, 710, "19,37,99", 0.37)
  haze(997, 900, 940, 300, "9,99,168", 0.31)
  haze(1840, 946, 480, 360, "0,5,13", 0.5)
  for (let i = 0; i < 42; i++) {
    const y = rand() * 550 + 345
    haze(990 + rand() * 950, y, 150 + rand() * 360, 15 + rand() * 56, "25,53,95", 0.055, -0.36)
  }
  for (let i = 0; i < 38; i++) {
    haze(rand() * W, 868 + rand() * 170, 70 + rand() * 163, 6 + rand() * 23, "0,10,25", 0.19, 0.09)
  }
  function mountain(points: number[], top: string, base: string) {
    const g = ridge.createLinearGradient(0, 872, 0, H)
    g.addColorStop(0, top)
    g.addColorStop(1, base)
    ridge.fillStyle = g
    ridge.beginPath()
    ridge.moveTo(0, H)
    for (let j = 2; j < points.length; j += 2) {
      const x0 = points[j - 2],
        y0 = points[j - 1],
        dx = points[j] - x0
      for (let x = x0; x < points[j]; x++) {
        const f = (x - x0) / dx
        ridge.lineTo(
          x,
          y0 + (points[j + 1] - y0) * f + sin(Math.PI * f) * (6 * sin(x * 0.064) + 3 * sin(x * 0.22) + sin(x * 0.55) + rand() * 2),
        )
      }
    }
    ridge.lineTo(W, H)
    ridge.fill()
  }
  mountain([0, 927, 83, 888, 152, 935, 220, 919, 296, 982, 394, 952, 440, 977, 486, 966, 584, 1010, 626, 992, 677, 1003, 785, 966, 849, 982, 914, 948, 964, 959, 1054, 902, 1120, 936, 1160, 928, 1245, 966, 1335, 927, 1409, 951, 1540, 898, 1620, 942, 1720, 903, 1790, 919, 1920, 846], "#061426", "#0a1e34")
  mountain([0, 876, 64, 917, 98, 913, 177, 954, 214, 943, 295, 992, 333, 984, 441, 1020, 513, 1010, 607, 1042, 730, 1026, 811, 1008, 848, 982, 889, 976, 958, 925, 990, 932, 1058, 871, 1080, 867, 1106, 849, 1142, 876, 1168, 876, 1230, 927, 1266, 920, 1327, 958, 1440, 910, 1513, 963, 1585, 940, 1680, 984, 1920, 937], "#010812", "#081829")
  mountain([0, 915, 89, 968, 122, 956, 215, 1016, 261, 1002, 383, 1080, 624, 1080, 819, 1029, 914, 974, 967, 962, 1020, 918, 1055, 901, 1106, 853, 1136, 903, 1182, 915, 1350, 1050, 1920, 1070], "#030e1b", "#030b15")
  mountain([0, 1080, 1054, 1080, 1233, 1007, 1290, 955, 1346, 932, 1390, 897, 1434, 889, 1496, 841, 1540, 854, 1575, 889, 1630, 911, 1694, 899, 1740, 919, 1820, 853, 1856, 862, 1920, 806], "#020b14", "#01050a")
  mountain([0, 1080, 1190, 1080, 1315, 1014, 1365, 1002, 1440, 910, 1496, 850, 1538, 893, 1560, 897, 1650, 963, 1712, 948, 1820, 990, 1920, 933], "#01060b", "#020811")
  const pixels = grain.createImageData(W, H)
  for (let i = 0; i < pixels.data.length; i += 4) {
    const v = rand()
    pixels.data[i] = pixels.data[i + 1] = pixels.data[i + 2] = v > 0.53 ? 255 : 0
    pixels.data[i + 3] = v > 0.53 ? rand() * 5 : rand() * 26
  }
  grain.putImageData(pixels, 0, 0)
  const stars = Array.from({ length: 1650 }, () => [rand() * W, rand() * 1000, 0.27 + pow(rand(), 6) * 1.12, rand() * 6, 0.45 + rand() * 1.4])
  // Each ray has a soft lower edge and a long translucent tail.
  function ray(color: string) {
    const r = layer(64, 256)
    const g = r.createLinearGradient(0, 0, 0, 256)
    ;[0, 0.026, 0.1, 0.26, 0.53, 0.81, 1, 0.07, 0].forEach((a, i) => g.addColorStop(i / 8, "rgba(" + color + "," + a + ")"))
    r.fillStyle = g
    r.fillRect(0, 0, 64, 256)
    r.globalCompositeOperation = "destination-in"
    const side = r.createLinearGradient(0, 0, 64, 0)
    for (let i = 0; i <= 16; i++) side.addColorStop(i / 16, "rgba(0,0,0," + exp(-pow((i - 8) / 3.2, 2)) + ")")
    r.fillStyle = side
    r.fillRect(0, 0, 64, 256)
    return r.canvas
  }
  const blue = ray("61,115,228"),
    cyan = ray("0,151,225"),
    violet = ray("84,99,198")
  let tx = W / 2,
    ty = H / 2,
    mx = tx,
    my = ty,
    active = 0,
    strength = 0
  let px = 0,
    py = 0,
    age = 10
  function move(e: PointerEvent) {
    const b = canvas.getBoundingClientRect()
    tx = ((e.clientX - b.left) * W) / b.width
    ty = ((e.clientY - b.top) * H) / b.height
    active = 1
  }
  function leave() {
    active = 0
  }
  function release(e: PointerEvent) {
    if (e.pointerType !== "mouse") leave()
  }
  function tap(e: PointerEvent) {
    move(e)
    px = tx
    py = ty
    age = 0
  }
  function paint(t: number) {
    mx += (tx - mx) * 0.115
    my += (ty - my) * 0.115
    strength += (active - strength) * 0.09
    const wave = age * 575
    function response(x: number, y: number) {
      const reach = strength * exp(-((x - mx) ** 2 + (y - my) ** 2) / 195000)
      const dist = Math.hypot(x - px, y - py)
      return reach + (age < 4 ? 1.5 * exp(-((dist - wave) ** 2) / 27000 - age * 0.53) : 0)
    }
    lights.clearRect(0, 0, W, H)
    lights.globalCompositeOperation = "lighter"
    function beam(sprite: HTMLCanvasElement, x: number, y: number, w: number, h: number, a: number, slant: number) {
      lights.setTransform(1, 0, slant, 1, x, y)
      lights.globalAlpha = Math.min(1, Math.max(0, a * 6))
      lights.drawImage(sprite, -w / 2, -h * 0.75, w, h)
    }
    for (let k = 0; k < 3; k++) {
      for (let i = 0; i < 730; i += 6) {
        const u = i / 730
        const y = k === 0 ? -130 + 1100 * u : k === 1 ? 1300 - 1480 * u : 1130 - 865 * u
        const p = y * 0.007 + t * 0.29 + k
        const baseX =
          (k === 0 ? 55 - 58 * cos(y * 0.0056) + 10 * sin(y * 0.013) : k === 1 ? 83 + 0.00034 * (y - 1040) ** 2 - 38 * cos(y * 0.006) : 73 + 0.00061 * (y - 1080) ** 2) +
          19 * sin(p) +
          10 * sin(0.009 * y - 0.41 * t)
        const bx = 110 + baseX * 2.12,
          by = y * 0.78
        const pull = response(bx, by)
        const x = bx + pull * 35 + strength * (mx - W / 2) * 0.105
        const amp = (1 + pull * 0.85) * sin(Math.PI * u) ** 0.8 * (0.72 + 0.26 * cos(p * 2 - y * 0.02))
        const a = amp * (k === 0 ? 0.95 : k === 1 ? 0.62 : 0.45)
        const d = k === 1 ? -1 : 1
        beam(k === 0 ? violet : blue, x + d * 68, by, 347, 335, 0.003 * a, -0.06)
        beam(k === 1 ? violet : blue, x + d * 21, by, 114, 164, 0.006 * a, -0.04)
        beam(blue, x, by, 36, 88, 0.019 * a, -0.035)
      }
    }
    ctx.drawImage(sky.canvas, 0, 0)
    ctx.globalCompositeOperation = "lighter"
    ctx.globalAlpha = 0.85
    ctx.drawImage(lights.canvas, 0, 0)
    lights.resetTransform()
    lights.clearRect(0, 0, W, H)
    for (let k = 0; k < 2; k++) {
      for (let i = 0; i < 1150; i += 2) {
        const u = i / 1150,
          q = u - 0.22
        const phase = 13 * u + 0.5 * t + k
        const bx = 545 + k * 391 + 2810 * q * q + 44 * sin(phase * 0.48) + 11 * cos(11 * u - 0.32 * t + k)
        const by = 935 - 825 * u + k * (154 * u - 8) + 29 * sin(phase) + 6 * sin(31 * u - 0.46 * t)
        const pull = response(bx, by)
        const x = bx + strength * (mx - W / 2) * 0.08 + pull * 23 * sin(phase * 0.4)
        const y = by - pull * 52 + strength * (my - H / 2) * 0.16
        const pulse = 0.74 + 0.2 * sin(phase * 1.4) + 0.09 * cos(phase * 3.4)
        const a = (1 + pull) * pulse * sin(Math.PI * u) ** 1.35 * (k ? 0.98 : 0.8)
        const stria = 0.68 + 0.18 * sin(123 * u + t * 0.96) + 0.11 * cos(290 * u - 0.65 * t) + 0.12 * sin(533 * u + 0.77 * t)
        const h = (390 + 107 * sin(phase * 0.91) + 49 * sin(32 * u + t * 0.38)) * (k ? 0.8 : 1)
        const slant = -0.14 + 0.11 * cos(phase * 0.43)
        beam(blue, x, y, 235, h + 165, a * 0.002, slant)
        beam(cyan, x, y, 83, h + 48, a * 0.006 * stria, slant)
        beam(cyan, x, y + 6 * stria, 16, h * (0.5 + stria * 0.62), a * 0.014 * stria * stria, slant)
      }
    }
    lights.resetTransform()
    lights.globalAlpha = 1
    ctx.globalAlpha = 0.69
    ctx.globalCompositeOperation = "lighter"
    ctx.drawImage(lights.canvas, 0, 0)
    if (strength > 0.01 || age < 4) {
      const glow = ctx.createRadialGradient(mx, my, 0, mx, my, 338)
      glow.addColorStop(0, "rgba(28,122,223,.27)")
      glow.addColorStop(1, "rgba(11,59,196,0)")
      ctx.globalAlpha = strength
      ctx.fillStyle = glow
      ctx.fillRect(mx - 338, my - 338, 676, 676)
    }
    ctx.globalCompositeOperation = "source-over"
    for (const [x, y, r, p, s] of stars) {
      ctx.globalAlpha = Math.min(1, (0.47 + 0.31 * sin(p + t * s) + 0.11 * cos(t * 2 + p)) * r * 0.8)
      ctx.fillStyle = "#cfe4ff"
      ctx.beginPath()
      ctx.arc(x, y, r, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.globalAlpha = 1
    ctx.drawImage(ridge.canvas, 0, 0)
    ctx.drawImage(grain.canvas, 0, 0)
  }
  const reduced = matchMedia("(prefers-reduced-motion: reduce)")
  let id = 0,
    last = 0,
    time = 0
  function frame(now: number) {
    if (now - last >= 32) {
      const dt = Math.min(now - last, 80) / 1000
      age += dt
      time += dt
      last = now
      paint(time)
    }
    id = requestAnimationFrame(frame)
  }
  function start() {
    cancelAnimationFrame(id)
    if (!reduced.matches && !document.hidden) id = requestAnimationFrame(frame)
  }
  canvas.addEventListener("pointermove", move)
  canvas.addEventListener("pointerdown", tap)
  canvas.addEventListener("pointerup", release)
  canvas.addEventListener("pointerleave", leave)
  canvas.addEventListener("pointercancel", leave)
  paint(0)
  start()
  reduced.addEventListener("change", start)
  document.addEventListener("visibilitychange", start)
  return () => {
    canvas.removeEventListener("pointermove", move)
    canvas.removeEventListener("pointerdown", tap)
    canvas.removeEventListener("pointerup", release)
    canvas.removeEventListener("pointerleave", leave)
    canvas.removeEventListener("pointercancel", leave)
    cancelAnimationFrame(id)
    reduced.removeEventListener("change", start)
    document.removeEventListener("visibilitychange", start)
  }
}
