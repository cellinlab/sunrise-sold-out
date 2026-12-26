import * as T from 'three/webgpu'
import { V, std, plain, group, box, halo, ramp, rng, Batch } from './kit.js'
import { mirrorField } from './array.js'

export function metropolis(g, maps, level) {
  const city = group(g),
    field = group(g)
  const mirror = mirrorField(field, maps, level)
  const rand = rng(882),
    blocks = new Batch(),
    glass = []
  const roof = std(0x87919a, 0.66, 0.26, { map: maps.steel }),
    stone = std(0x4f5c68, 0.56, 0.17)
  const red = plain(0xff421a, 1.5),
    gold = plain(0xffba5b, 4)
  const trim = std(0xbac4c7, 0.4, 0.33)
  const facade = [maps.tower, maps.balcony, maps.diagrid, maps.windows]
  for (const c of [0xc3d2e0, 0x91a9ba, 0xa5b5b8, 0x8ea6b2])
    glass.push(
      std(c, 0.31, 0.34, {
        map: facade[glass.length],
        emissive: 0xffd3a7,
        emissiveMap: facade[glass.length],
        emissiveIntensity: 0.32,
      }),
    )
  const detail = rng(483)
  const ceramic = std(0x728486, 0.53, 0.21, { map: maps.panels })
  const stripes = std(0xb5ac9b, 0.62, 0.12, { map: maps.steel })
  const radius = [8, 16, 19][level]
  box(city, stone, 0, -571, 0, 3100, 21, 3100)
  for (let j = -radius; j <= 20; j++)
    for (let i = -radius; i <= radius; i++) {
      const z = j * 43 + rand() * 3,
        x = i * 44 + rand() * 4
      if ((i === 0 && j > 8) || (Math.abs(x) < 34 && Math.abs(z + 86) < 36)) continue
      const h = (28 + rand() ** 1.38 * 136) * (1 - 0.4 * ramp(840, 1100, z))
      const w = 21 + rand() * 16,
        d = 22 + rand() * 14,
        y = h - 560
      const skin = glass[Math.floor(rand() * glass.length)]
      const floors = Math.ceil(h / 58)
      for (let f = 0; f < floors; f++)
        blocks.add(skin, V(x, -560 + (h / floors) * (f + 0.5), z), w, h / floors, d)
      blocks.add(roof, V(x, y, z), w + 0.42, 1.4, d + 0.42)
      blocks.add(stone, V(x, y + 1, z), w * 0.8, 2, d * 0.76)
      blocks.add(roof, V(x, y + 3, z), w * 0.5, 4, d * 0.34)
      blocks.add(trim, V(x, y + 7, z), 0.3, 12, 0.3)
      if (rand() > 0.28) blocks.add(red, V(x, y + 13, z), 0.51, 0.59, 0.51)
      if ((Math.abs(x) < 141 && z > 277) || Math.hypot(x, z + 73) < 173) {
        for (const s of [-1, 1]) {
          blocks.add(stone, V(x + s * w * 0.49, y - h / 2, z), 1.6, h, d + 1.3)
          for (let f = 0; f < floors; f++)
            blocks.add(trim, V(x + s * w * 0.33, y - (h / floors) * (f + 0.5), z), 0.51, h / floors, d + 0.4)
        }
        for (let k = 0; k < 6; k++) {
          const u = x + (detail() - 0.5) * (w - 5),
            v = z + (detail() - 0.5) * (d - 5)
          blocks.add(ceramic, V(u, y + 2.4, v), 3.5, 4.68, 4.86)
          blocks.add(stripes, V(u, y + 4.91, v), 2.95, 0.24, 3.5)
          if (k === 0) blocks.add(stone, V(u, y + 9, v), 1.19, 16, 1.16)
        }
        for (let k = 1; k < h / 7; k++) {
          blocks.add(trim, V(x, y - k * 7, z), w + 1, 0.38, d + 1)
          if (Math.abs(x) < 72 || Math.hypot(x, z + 86) < 91) {
            const side = x > 0 ? -1 : 1
            for (let a = 0; a < 3; a++) {
              const p = (a - 1) * d * 0.29
              blocks.add(ceramic, V(x + side * (w * 0.5 + 0.85), y - k * 7, z + p), 1.95, 0.23, 6.52)
              blocks.add(trim, V(x + side * (w * 0.5 + 1.67), y - k * 7 + 0.9, z + p), 0.088, 0.14, 6.49)
              blocks.add(
                stripes,
                V(x + side * (w * 0.5 + 0.55), y - k * 7 + 1.3, z + p + 2.01),
                1.64,
                2.31,
                0.88,
              )
            }
          }
          if (rand() < 0.25) blocks.add(gold, V(x, y - k * 7 + 0.4, z + d / 2 + 0.2), w * 0.43, 0.12, 0.31)
        }
      }
    }
  // High-level skybridges run across the deep shaft below the camera.
  for (let k = 0; k < 8; k++) {
    const z = 763 - k * 49,
      y = -478 - detail() * 28
    blocks.add(glass[0], V(0, y, z), 83, 5, 7.3)
    blocks.add(stone, V(0, y + 2.67, z), 84, 0.47, 7.62)
    for (let i = 0; i < 27; i++) blocks.add(trim, V(i * 3 - 39, y, z), 0.4, 5.93, 7.52)
    blocks.add(gold, V(0, y + 2.72, z + 3.86), 81, 0.108, 0.108)
  }
  blocks.finish(city)
  const tower = group(city, 0, -383, -86)
  box(tower, glass[2], 0, -90, 0, 31, 180, 33)
  for (let i = 0; i < 9; i++) box(tower, stone, 0, -4 - 17 * i, 0, 32, 1, 34)
  box(tower, roof, 0, 0.4, 0, 36, 1.1, 38)
  box(tower, gold, 0, 5, 0, 26, 8, 27)
  box(tower, stone, 0, 9.42, 0, 30, 0.63, 29)
  box(tower, gold, 0, 9.756, 0, 14, 0.042, 19)
  for (let i = -3; i <= 3; i++) box(tower, stone, i * 2.34, 9.81, 0, 0.32, 0.083, 19.45)
  for (let j = -3; j <= 3; j++) box(tower, stone, 0, 9.84, j * 3.2, 14.52, 0.088, 0.32)
  for (const side of [-1, 1]) {
    for (let j = -2; j <= 2; j++) box(tower, roof, side * 11, 10.45, j * 4.25, 3.48, 1.58, 3.74)
    box(tower, trim, 0, 10.16, side * 14.22, 30, 0.86, 0.35)
  }
  for (let i = -3; i <= 3; i++) box(tower, trim, i * 4, 5, 13.55, 0.21, 8, 0.21)
  halo(tower, 0xffad39, 2.21, 92, V(0, 6, 13.71))
  const key = new T.DirectionalLight(0xffb564, 3.2)
  key.position.set(-0.27, 0.63, -1)
  key.castShadow = true
  const ambient = new T.HemisphereLight(0x9cd9ff, 0x6b7883, 0.87)
  g.add(key, ambient)
  return (t) => {
    const day = ramp(18, 25.48, t) * (1 - ramp(35.4, 37.55, t))
    const still = 1 - ramp(14.5, 21, t),
      night = ramp(35.4, 37.9, t)
    field.visible = t > 19.9 && t < 37
    city.visible = t < 24.73 || t > 33.76
    if (field.visible) mirror(t)
    key.intensity = 0.74 + day * 2.67 + still * 1.36 - 0.56 * night
    ambient.intensity = 0.53 + day * 0.61 - 0.28 * night
    glass.forEach((m) => (m.emissiveIntensity = 0.43 + still * 0.28 - night * 0.34))
    return {
      fog: 0.0032 - day * 0.00234 - night * 0.00163,
      reflection: 0.21 + day * 0.52 - night * 0.11,
      exposure: 0.88 - day * 0.102 + night * 0.038,
      sky: V(0.26, 0.357, 0.42)
        .lerp(V(0.525, 0.327, 0.204), day)
        .lerp(V(0.032, 0.066, 0.132), night),
      zenith: V(0.014, 0.077, 0.156).lerp(V(0.008, 0.09, 0.258), day),
      gold: day * 0.84 + 0.031 * (1 - night),
      light: V(-0.19, 0.14, -1),
      clouds: t > 13 && t < 36,
      sun: 0.62 + day * 0.67,
      base: t < 30 ? V(-7, -470, 746) : V(0, -378, -86),
      end: t < 30 ? V(17, 0, 301) : V(0, 0, 64),
      beam:
        t < 30 ? ramp(10, 11, t) * (1 - ramp(23, 25.4, t)) : ramp(34, 36, t) * 0.74 * (1 - ramp(41, 42, t)),
    }
  }
}
