import { oldPages, contact } from './weathering.js'
import * as T from 'three/webgpu'
import {
  V,
  std,
  plain,
  group,
  cyl,
  box,
  orb,
  line,
  tor,
  panel,
  PI,
  tau,
  sin,
  cos,
  ramp,
  rng,
  Batch,
} from './kit.js'

function flower(g, solar, worn) {
  const leaf = std(0x739d43, 0.65, 0, worn),
    rim = std(0xf2ddac, 0.54, 0, worn),
    ink = std(0x381811, 0.24),
    red = std(0xd64c29, 0.58, 0.03, worn)
  const yellow = std(0xffb41a, 0.59, 0, { ...worn, emissive: 0xff8b0a, emissiveIntensity: 0.032 })
  cyl(g, ink, 0, 0.04, 0, 0.59, 0.075)
  cyl(g, red, 0, 0.3, 0, 0.675, 0.47, 0.535)
  cyl(g, rim, 0, 0.51, 0, 0.695, 0.1)
  tor(g, red, 0, 0.57, 0, 0.645, 0.055).rotation.x = PI / 2
  cyl(g, red, 0, 0.58, 0, 0.64, 0.05)
  cyl(g, leaf, 0, 0.63, -0.17, 0.17, 0.12, 0.225)
  const seam = std(0x773300, 0.31, 0.34)
  tor(g, seam, 0, 0.449, 0, 0.668, 0.009).rotation.x = PI / 2
  for (const s of [-1, 1]) {
    const screw = std(0x80786c, 0.42, 0.65)
    cyl(g, screw, 0.484 * s, 0.607, 0.08, 0.034, 0.009)
    box(g, ink, 0.484 * s, 0.614, 0.08, 0.047, 0.005, 0.009)
  }
  const cell = group(g, 0, 0.62, 0.315)
  cell.rotation.x = -1.21
  box(cell, ink, 0, 0, 0, 0.77, 0.335, 0.045, 0.023)
  panel(cell, std(0xadc2ff, 0.16, 0.35, { map: solar }), 0, 0, 0.025, 0.72, 0.29)
  const joint = group(g, 0, 0.66, -0.17)
  line(
    joint,
    leaf,
    [
      [0, 0, 0],
      [-0.06, 0.54, 0],
      [0.075, 1, 0],
      [0, 1.39, 0],
    ],
    0.056,
  )
  const leaves = []
  for (const s of [-1, 1]) {
    const a = group(joint, 0, 0.37 - s * 0.105, 0)
    orb(a, leaf, 0.35 * s, 0, 0, 0.395, 0.116, 0.185)
    line(
      a,
      std(0x9fe156),
      [
        [0.035 * s, 0.026, 0.01],
        [0.38 * s, 0.105, 0.035],
        [0.68 * s, 0.035, 0.015],
      ],
      0.016,
    )
    leaves.push(a)
  }
  const head = group(joint, 0, 1.38, 0)
  for (let i = 0; i < 12; i++) {
    const a = (i * tau) / 12,
      b = group(head, sin(a) * 0.565, cos(a) * 0.565, 0)
    b.rotation.z = -a
    orb(b, yellow, 0, 0, 0, 0.182, 0.29, 0.115)
  }
  orb(head, red, 0, 0, 0.02, 0.515, 0.515, 0.18)
  orb(head, rim, 0, 0, 0.105, 0.465, 0.465, 0.185)
  tor(head, seam, 0, 0, 0.166, 0.45, 0.008)
  tor(head, yellow, 0, 0, 0.148, 0.473, 0.018)
  for (const s of [-1, 1]) {
    orb(head, ink, s * 0.16, 0.063, 0.275, 0.039, 0.068, 0.025)
    orb(head, plain(0xfffee3), s * 0.16 - 0.008, 0.086, 0.299, 0.013)
    orb(head, red, s * 0.282, -0.046, 0.246, 0.074, 0.037, 0.013).rotation.y = s * 0.29
  }
  line(
    head,
    ink,
    [
      [-0.128, -0.087, 0.278],
      [0, -0.16, 0.28],
      [0.128, -0.087, 0.278],
    ],
    0.015,
  )
  return (t) => {
    const amplitude = 1 - ramp(6, 7.62, t) + ramp(50.04, 50.96, t)
    const motion = sin(t * 4.85) * amplitude
    joint.rotation.z = 0.215 * motion + 0.101 * (1 - amplitude)
    head.rotation.z = 0.16 * amplitude * sin(t * 4.85 - 0.93)
    head.rotation.y = 0.14 * motion
    leaves.forEach((a, i) => (a.rotation.z = (i ? 1 : -1) * (0.38 + 0.22 * amplitude * sin(t * 4.85 + 1.2))))
  }
}
const mote = new T.IcosahedronGeometry(1)
function clutter(g, worn) {
  const cream = std(0xd8d8bb, 0.62, 0.07, worn),
    navy = std(0x164052, 0.51, 0.25, worn),
    steel = std(0xac8e65, 0.62, 0.72, worn)
  const mug = group(g, -2.29, 0, 0.16)
  cyl(mug, cream, 0, 0.655, 0, 0.61, 1.26, 0.535)
  tor(mug, navy, 0, 1.278, 0, 0.606, 0.037).rotation.x = PI / 2
  cyl(mug, navy, 0, 1.286, 0, 0.564, 0.01)
  tor(mug, cream, -0.57, 0.68, 0, 0.351, 0.084).scale.y = 1.25
  for (let i = 0; i < 3; i++)
    tor(mug, navy, 0, 0.28 + 0.066 * i, 0, 0.553 + 0.005 * i, 0.017).rotation.x = PI / 2
  for (let i = 0; i < 4; i++) {
    const pen = group(mug, 0.1 * i - 0.14, 0.92, 0)
    pen.rotation.z = 0.35 - 0.22 * i
    cyl(pen, [navy, steel, 0xaf3c1d, 0xdf9926][i], 0, 0.69, 0, 0.065, 1.44)
    cyl(pen, steel, 0, 1.4, 0, 0.067, 0.117)
    cyl(pen, 0xe28575, 0, 1.48, 0, 0.05, 0.064)
  }
  const brass = std(0xba9752, 0.41, 0.45, worn)
  const seed = rng(983)
  for (let i = 0; i < 15; i++) {
    const a = seed() * 0.85 - 0.45
    const fleck = orb(
      mug,
      navy,
      0.606 * sin(a),
      1.28 - 0.025 * seed(),
      0.606 * cos(a),
      seed() * 0.052,
      0.031 * seed(),
      0.012,
    )
    fleck.rotation.y = a
  }
  const pages = std(0xe9dece, 0.82, 0, { map: oldPages() })
  const books = group(g, 2.94, 0.01, 0.41)
  books.rotation.y = -0.33
  for (let i = 0; i < 3; i++) {
    const b = group(books, 0.13 * i, 0.09 + i * 0.222, 0)
    b.rotation.y = i * 0.17
    box(b, std([0x823b2a, 0x426b62, 0xc59541][i], 0.87, 0, worn), 0, 0, 0, 2.1, 0.21, 1.51, 0.04)
    box(b, brass, -0.994, 0, 0.751, 0.029, 0.17, 0.018)
    box(b, pages, 0.045, 0, 0.018, 2.025, 0.144, 1.51)
  }
  const clock = group(books, 0, 1.383, 0)
  clock.rotation.y = 0.28
  cyl(clock, navy, 0, 0, 0, 0.71, 0.415).rotation.x = PI / 2
  tor(clock, steel, 0, 0, 0.217, 0.649, 0.034)
  cyl(clock, cream, 0, 0, 0.218, 0.64, 0.015).rotation.x = PI / 2
  for (let i = 0; i < 12; i++)
    box(
      clock,
      navy,
      0.545 * sin((i * PI) / 6),
      0.545 * cos((i * PI) / 6),
      0.234,
      0.032,
      0.098,
      0.013,
    ).rotation.z = (-i * PI) / 6
  for (const a of [3.09, -0.42])
    box(clock, navy, 0.183 * sin(a), 0.183 * cos(a), 0.24, 0.04, 0.386, 0.014).rotation.z = -a
  orb(clock, 0xb54317, 0, 0, 0.258, 0.055)
  for (const s of [-1, 1]) orb(clock, navy, 0.48 * s, 0.585, 0, 0.29, 0.182, 0.224).rotation.z = -s * 0.621
  for (const s of [-1, 1]) {
    line(
      clock,
      steel,
      [
        [s * 0.31, -0.51, 0.08],
        [s * 0.37, -0.639, 0.08],
        [s * 0.438, -0.701, 0.08],
      ],
      0.024,
    )
    cyl(clock, navy, s * 0.438, -0.705, 0.08, 0.059, 0.031)
    orb(clock, steel, s * 0.635, 0.709, 0, 0.059, 0.053, 0.057)
  }
  line(
    clock,
    steel,
    [
      [-0.34, 0.62, -0.024],
      [-0.235, 0.831, 0],
      [0, 0.912, 0],
      [0.235, 0.831, 0],
      [0.34, 0.62, -0.024],
    ],
    0.017,
  )
  cyl(clock, steel, 0, 0.757, 0, 0.033, 0.136)
  cyl(clock, navy, 0, 0.839, 0, 0.089, 0.042)
  const second = group(clock, 0, 0, 0.259)
  box(second, 0xb74227, 0, 0.203, 0, 0.017, 0.636, 0.014)
  for (let i = 0; i < 60; i++)
    if (i % 5)
      box(
        clock,
        navy,
        0.588 * sin((i * PI) / 30),
        0.588 * cos((i * PI) / 30),
        0.232,
        0.012,
        0.036,
        0.01,
      ).rotation.z = (-i * PI) / 30
  const rand = rng(847),
    batch = new Batch()
  for (let i = 0; i < 100; i++)
    batch.add(steel, V(rand() * 6 - 3, 0.004, rand() * 2 - 1), 0.006 + rand() * 0.016, 0.003, 0.01, 0, mote)
  batch.finish(g)
  return (t) => (second.rotation.z = (-(Math.floor(t) + 6) * PI) / 30)
}
export function room(g, maps) {
  const { wood, solar, ad, windows } = maps
  const backing = std(0xbfa98f, 0.65, 0.02, { map: wood, bumpMap: wood, bumpScale: 0.025 })
  const frame = std(0x618788, 0.53, 0.13, { map: wood })
  box(g, backing, 0, -0.187, 0, 13, 0.374, 3.47, 0.055)
  box(g, frame, 0, -0.38, 1.507, 13, 0.14, 0.374)
  for (let j = 0; j < 3; j++) box(g, frame, 0, 0.08 + j * 0.11, -1.13 - j * 0.155, 13, 0.23, 0.23, 0.023)
  for (const x of [-3.18, 3.97, -4.36, 4.74]) {
    box(g, frame, x, 3.33, -1.39, 0.41, 6.56, 0.338, 0.027)
    box(g, backing, x + 0.09, 3.33, -1.167, 0.167, 6.56, 0.128, 0.01)
  }
  for (let i = 0; i < 14; i++) box(g, backing, 0, 4.05 + i * 0.26, -1.01, 11, 0.052, 0.324).rotation.x = 0.31
  const cord = std(0xdcceae)
  for (const x of [-3.55, 3.4])
    line(
      g,
      cord,
      [
        [x, 5, -0.86],
        [x, 3, -0.86],
        [x, 1, -0.81],
      ],
      0.015,
    )
  contact(g, 0, 0.002, 0, 2.06, 1.97, 0.82)
  contact(g, -2.29, 0.002, 0.16, 2.01, 1.93, 0.79)
  contact(g, 2.94, 0.003, 0.41, 4.01, 2.83, 0.73)
  const tick = clutter(g, maps.worn)
  const move = flower(g, solar, maps.worn)
  const rand = rng(734)
  const night = plain(0xb9d4ea, 0.66, { map: maps.balcony })
  for (let j = 0; j < 27; j++) {
    const x = ((j % 9) - 4) * 15 + rand() * 3,
      z = -49 - 31 * Math.floor(j / 9) - rand() * 10
    const h = rand() * 33 - 6
    if (Math.abs(x) < 10 && j < 9) continue
    box(g, night, x, h - 28, z, 13, 56, 12)
    box(g, night, x, h + 0.68, z, 9, 1.4, 9)
    cyl(g, 0x364158, x, h + 2, z, 0.082, 5)
  }
  const sign = group(g, 11.52, 8.65, -38)
  box(sign, std(0x222c38), 0, 0, 0, 15.3, 5.45, 0.42)
  panel(sign, plain(0xffcd88, 2.12, { map: ad }), 0, 0, 0.235, 14.9, 4.97)
  const dust = group(g),
    air = new Batch(),
    dustMat = plain(0xffdd9c, 2.4)
  for (let i = 0; i < 220; i++) {
    const r = 0.002 + rand() ** 3 * 0.009
    air.add(dustMat, V(rand() * 10 - 5, rand() * 4, rand() * 4 - 2), r, r, r, 0, mote)
  }
  air.finish(dust)
  const change = group(g, 1.147, 0.015, 0.844)
  for (let j = 0; j < 6; j++) {
    const x = seedCoin(j),
      z = 0.23 * sin(j * 2.7)
    const m = std(j % 2 ? 0x987552 : 0xa99a7a, 0.63, 0.61, maps.worn)
    cyl(change, m, x, 0.018, z, 0.129, 0.033)
    tor(change, m, x, 0.036, z, 0.116, 0.006).rotation.x = PI / 2
  }
  function seedCoin(i) {
    return cos(i * 2.7) * (0.27 + i * 0.037)
  }
  const key = new T.DirectionalLight(0xffb568, 5.7),
    fill = new T.HemisphereLight(0xa5bcd5, 0xc39883, 1.19),
    edge = new T.PointLight(0xff9a37, 40, 12)
  key.position.set(-4, 2.85, -3.7)
  key.castShadow = true
  edge.position.set(1.83, 2.71, -2.8)
  const bounce = new T.PointLight(0xffd3a5, 2, 9)
  bounce.position.set(0.6, 2.72, 2.74)
  g.add(key, fill, edge, bounce)
  return (t) => {
    move(t)
    tick(t)
    const end = t >= 49,
      day = 1 - ramp(5.6, 6.45, t),
      adLight = ramp(49.52, 50.13, t)
    bounce.intensity = 4.45 + day * 1.21 + adLight * 8.4
    sign.visible = end && t > 49.54
    sign.scale.y = 0.008 + 0.992 * adLight
    dust.position.set(0.26 * sin(t), 0.29 * cos(t * 0.63), sin(t * 0.66) * 0.1)
    dustMat.color.set(0xffe2ab).multiplyScalar(day * 1.67 + 0.3 + adLight * 0.6)
    fill.intensity = 0.78 + adLight * 0.24
    edge.intensity = day * 34 + adLight * 61
    key.intensity = 3.2 + day * 3.1 + adLight * 1.89
    const exiting = ramp(9.25, 9.99, t)
    return {
      sky: V(1.5, 0.78, 0.38).lerp(V(1.45, 1.35, 0.89), exiting),
      zenith: V(0.12, 0.37, 0.7),
      light: V(-0.26, 0.153, -1),
      fog: end ? 0.005 : 0.012,
      gold: day,
      sweep: -0.39 + 1.57 * ramp(4.84, 6.66, t) - adLight * 0.073,
      reflection: 0.47 + day * 0.34 + adLight * 0.53,
      iris: end ? 0.0015 : 0.022,
      exposure: (0.793 + 0.052 * day + adLight * 0.61) * (1 - ramp(53.22, 53.94, t)),
    }
  }
}
