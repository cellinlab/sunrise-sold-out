import * as T from 'three/webgpu'
import { rng, texture, PI, sin, cos, clamp } from './kit.js'

// The same rough surface drives highlights and diffuse staining. Tiny
// scratches are cut in separate directions to catch grazing light.
export function wear() {
  const rand = rng(913)
  const n = 512,
    heights = new Float32Array(n * n)
  for (let i = 0; i < heights.length; i++) heights[i] = rand() * 28
  for (let k = 0; k < 900; k++) {
    const a = rand() * PI,
      x = rand() * n,
      y = rand() * n,
      w = rand() ** 3 * 55 + 3,
      depth = rand() * 64
    for (let j = 0; j < w; j++) {
      const index = (Math.floor(x + cos(a) * j) & 511) + n * (Math.floor(y + sin(a) * j) & 511)
      heights[index] += depth * sin((j / w) * PI)
    }
  }
  const map = texture(n, n, (x, y) => {
    const q = heights[y * n + x]
    const c = 244 - q * 0.87 - 6 * sin(x * 0.045 + 1.2 * sin(y * 0.036)) * sin(y * 0.017)
    return [c, c * 0.986, c * 0.952]
  })
  const rough = texture(
    n,
    n,
    (x, y) => {
      const c = 112 + heights[y * n + x] * 1.6 + 21 * sin(x * 0.056 + sin(y * 0.088)) * sin(y * 0.064)
      return [c, c, c]
    },
    false,
  )
  return { map, bumpMap: rough, bumpScale: 0.0025, roughnessMap: rough }
}

// Two rectangular bounce cards and a graduated skyline are reflected
// in curved plastic, metal fittings, enamel and glazing.
export function lighting(outdoor = false) {
  const width = 256,
    height = 128
  const buffer = new Float32Array(width * height * 4)
  for (let j = 0, i = 0; j < height; j++)
    for (let k = 0; k < width; k++) {
      const u = k / width,
        v = j / height
      const sun = Math.exp(-((u - 0.138) ** 2 + (v - 0.59) ** 2) * 870)
      const bright = u > 0.143 && u < 0.28 && v > 0.44 && v < 0.758 && k % 10 > 0 && j % 13 > 0 ? 1 : 0
      const bounce = u > 0.66 && u < 0.78 && v > 0.476 && v < 0.72 ? 0.43 : 0
      const sky = Math.max(v - 0.39, 0) * 1.25
      if (outdoor) {
        const glow = Math.exp(-Math.abs(v - 0.51) * 11)
        const dawn = Math.exp(-((u - 0.221) ** 2 + (v - 0.545) ** 2) * 510)
        const wave = 0.83 + 0.12 * cos(u * 35 + v * 12) + 0.055 * sin(u * 68 + v * 42)
        buffer[i++] = 0.041 + glow * 0.79 * wave + dawn * 9
        buffer[i++] = 0.073 + glow * 0.58 * wave + dawn * 4.1
        buffer[i++] = 0.126 + glow * 0.28 * wave + dawn * 1.2 + sky * 0.31
        buffer[i++] = 1
        continue
      }
      buffer[i++] = 0.055 + sky * 0.48 + sun * 16 + bright * 4.4 + bounce * 1.4
      buffer[i++] = 0.051 + sky * 0.68 + sun * 8 + bright * 3.58 + bounce * 1.6
      buffer[i++] = 0.052 + sky + sun * 2 + bright * 2.45 + bounce * 2
      buffer[i++] = 1
    }
  const tex = new T.DataTexture(
    Uint16Array.from(buffer, (t) => T.DataUtils.toHalfFloat(t)),
    width,
    height,
    T.RGBAFormat,
    T.HalfFloatType,
  )
  tex.mapping = T.EquirectangularReflectionMapping
  tex.needsUpdate = true
  return tex
}
export function oldPages() {
  const rand = rng(484)
  const stripes = Array.from({ length: 256 }, () => rand() * 64)
  return texture(512, 256, (x, y) => {
    const c = clamp(232 - stripes[y] - rand() * 24 - 37 * Math.exp(-x / 40), 0, 255)
    return [c, c * 0.914, c * 0.755]
  })
}

// Small occlusion footprints preserve the contact patch in the half-scale
// ray pass, including the thin feet of the pen cup and flowerpot.
let stain
export function contact(g, x, y, z, w, d, opacity = 0.54) {
  stain ??= texture(128, 128, (u, v) => {
    const r = Math.hypot(u - 63.5, v - 63.5) / 64
    return [255, 255, 255, 255 * clamp(1 - r ** 2) ** 2]
  })
  const m = new T.MeshBasicMaterial({
    color: 0x120b07,
    map: stain,
    opacity,
    transparent: true,
    depthWrite: false,
  })
  const o = new T.Mesh(new T.PlaneGeometry(w, d), m)
  o.position.set(x, y, z)
  o.rotation.x = -PI / 2
  g.add(o)
}
