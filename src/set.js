import { contact } from './weathering.js'
import * as T from 'three/webgpu'
import {
  V,
  std,
  plain,
  group,
  box,
  cyl,
  orb,
  panel,
  line,
  halo,
  PI,
  tau,
  sin,
  cos,
  rng,
  texture,
} from './kit.js'
function cameraRig(g, maps) {
  const alloy = std(0x20252a, 0.34, 0.51, { map: maps.steel })
  const ink = std(0x0c1221, 0.26, 0.29),
    brass = std(0xb39263, 0.29, 0.52)
  const post = group(g, -1.52, 0, 3.12)
  post.rotation.y = -0.35
  for (let i = 0; i < 3; i++) {
    const arm = group(post)
    arm.rotation.y = (i * tau) / 3
    const foot = group(arm, 0, 1.36, 0)
    foot.rotation.x = -0.47
    cyl(foot, ink, 0, -0.779, 0, 0.034, 1.572)
    for (let j of [-1, 1]) cyl(foot, alloy, j * 0.032, -0.46, 0, 0.019, 0.83)
    cyl(foot, brass, 0, -0.823, 0, 0.059, 0.082)
  }
  cyl(post, alloy, 0, 1.36, 0, 0.123, 0.26)
  box(post, alloy, 0, 1.64, 0, 0.399, 0.36, 0.653, 0.036)
  for (let i = 0; i < 6; i++)
    cyl(post, i === 2 ? brass : ink, 0, 1.67, -0.36 - 0.068 * i, 0.134 + i * 0.006, 0.064).rotation.x = PI / 2
  for (let j = 0; j < 8; j++) box(post, ink, 0.21, 1.651, 0.029 + j * 0.031, 0.03, 0.27, 0.013)
  box(post, ink, 0, 1.88, 0, 0.05, 0.35, 0.05)
  box(post, ink, 0, 2.08, 0, 0.75, 0.439, 0.087, 0.023)
  panel(post, plain(0xffffff, 1.35, { map: maps.ad }), 0, 2.08, 0.046, 0.68, 0.226)
  for (let s of [-1, 1]) {
    box(post, alloy, s * 0.158, 1.86, -0.04, 0.031, 0.033, 0.57)
    box(post, alloy, s * 0.158, 1.471, -0.18, 0.031, 0.025, 0.98)
    box(post, ink, s * 0.158, 1.7, -0.711, 0.12, 0.404, 0.042)
  }
  for (let j = 0; j < 3; j++) {
    box(post, brass, 0.209, 1.735 - j * 0.047, -0.16, 0.021, 0.027, 0.092)
    box(post, alloy, 0, 1.511 + j * 0.05, 0.344, 0.34, 0.019, 0.025)
  }
  box(post, ink, 0, 1.658, 0.405, 0.324, 0.245, 0.132, 0.026)
  for (let j = 0; j < 6; j++) box(post, alloy, -0.127 + 0.05 * j, 1.647, 0.479, 0.018, 0.189, 0.023)
  line(
    post,
    ink,
    [
      [0.155, 2.078, 0.013],
      [0.451, 2.177, -0.042],
      [0.491, 1.784, -0.008],
      [0.178, 1.53, -0.08],
    ],
    0.011,
  )
  orb(post, plain(0xff1108, 5), 0.226, 1.735, 0.31, 0.036)
  halo(post, 0xff1202, 1, 0.46, V(0.226, 1.735, 0.33))
  line(
    post,
    ink,
    [
      [0.17, 1.623, 0.27],
      [0.36, 0.78, 0.66],
      [0.55, 0.04, 0.74],
      [1, 0.02, 1.18],
      [2.2, 0.02, 1.01],
    ],
    0.014,
  )
  for (const s of [-1, 1]) {
    const lamp = group(g, s * 3.75, 0, 2.38)
    lamp.rotation.y = -s * 0.82
    cyl(lamp, alloy, 0, 1.54, 0, 0.027, 3.08)
    cyl(lamp, ink, 0, 0.059, 0, 0.29, 0.118)
    box(lamp, ink, 0, 2.67, 0, 0.91, 1.226, 0.31, 0.052)
    panel(lamp, plain(0xffdb9c, 2.7, { side: T.DoubleSide }), 0, 2.67, -0.158, 0.862, 1.16)
    for (let i = 0; i < 7; i++) box(lamp, alloy, 0, 2.37 + i * 0.091, 0.164, 0.67, 0.026, 0.071)
  }
}
export function showroom(g, maps) {
  const gilt = std(0xe7af57, 0.25, 0.75),
    ivory = std(0xffebc9, 0.82),
    teal = std(0x18404b, 0.77)
  const rand = rng(19)
  const linen = texture(256, 256, (x, y) => {
    const c = 183 + rand() * 63 + 12 * sin(x * 1.57) * cos(y * 0.78)
    return [c, c, c]
  })
  linen.repeat.set(5, 5)
  ivory.bumpMap = linen
  ivory.bumpScale = 0.0017
  ivory.map = linen
  const backdrop = std(0xbeb19b, 0.84, 0.03, { map: linen, bumpMap: linen, bumpScale: 0.001 })
  const marble = texture(512, 512, (x, y) => {
    const w = sin(y * 0.04 + x * 0.02 + 2 * sin(x * 0.02 + y * 0.03) + sin(x * 0.041) + 0.22 * rand())
    const c = 203 + rand() * 21 + 12 * sin(x * 0.06 + y * 0.05) - Math.pow(Math.abs(w), 32) * 40
    return [c, c * 0.94, c * 0.83]
  })
  box(g, std(0x8499a2, 0.23, 0.34, { map: maps.steel }), 0, -0.117, 1, 22, 0.214, 20)
  box(g, std(0xffffff, 0.27, 0.16, { map: marble }), 0, 0, -0.5, 9, 0.117, 5.3)
  for (const x of [-4.37, 4.37]) box(g, backdrop, x, 2, -0.53, 0.29, 4, 5.28)
  const wall = std(0x724936, 0.58, 0.12, { map: maps.wood })
  for (let i = 0; i < 49; i++) box(g, wall, -1.55 + i * 0.122, 2, -3, 0.109, 4, 0.16)
  box(g, wall, 1.28, 2, -3.15, 5.97, 4, 0.112)
  box(g, gilt, 1.1, 2.54, -2.852, 5.05, 1.735, 0.182)
  panel(g, plain(0xffffff, 0.72, { map: maps.ad }), 1.1, 2.54, -2.75, 4.95, 1.65)
  for (let i = 0; i < 5; i++) box(g, gilt, -4.18 + i * 0.62, 2, -2.84, 0.055, 4, 0.058)
  for (let i = 0; i < 28; i++) box(g, ivory, -4.18 + i * 0.039, 2, -2.66 + 0.042 * cos(i), 0.046, 4, 0.031)
  contact(g, 0.36, 0.061, 0.685, 1.73, 1.68, 0.82)
  contact(g, 0.786, 0.567, 0.68, 0.73, 0.72, 0.85)
  contact(g, -0.06, 0.567, 0.786, 0.97, 0.68, 0.68)
  contact(g, 0.6, 0.061, -1.29, 7.62, 2.86, 0.74)
  contact(g, -2.76, 0.061, -1.16, 1.63, 1.58, 0.87)
  box(g, wall, 0.6, 0.141, -1.32, 4.01, 0.154, 1.13, 0.041)
  box(g, ivory, 0.6, 0.37, -1.32, 4.3, 0.52, 1.41, 0.21)
  contact(g, 0.36, 0.061, 0.685, 1.73, 1.68, 0.82)
  contact(g, 0.786, 0.567, 0.68, 0.73, 0.72, 0.85)
  contact(g, -0.06, 0.567, 0.786, 0.97, 0.68, 0.68)
  contact(g, 0.6, 0.061, -1.29, 7.62, 2.86, 0.74)
  contact(g, -2.76, 0.061, -1.16, 1.63, 1.58, 0.87)
  box(g, wall, 0.6, 0.141, -1.32, 4.01, 0.154, 1.13, 0.041)
  box(g, ivory, 0.6, 0.89, -1.97, 4.24, 0.997, 0.483, 0.218)
  for (const x of [-0.79, 0.6, 1.99]) {
    box(g, ivory, x, 1.06, -1.648, 1.344, 0.831, 0.34, 0.138).rotation.x = -0.126
    line(
      g,
      wall,
      [
        [x - 0.59, 1.369, -1.508],
        [x - 0.528, 1.445, -1.51],
        [x + 0.52, 1.445, -1.51],
        [x + 0.59, 1.369, -1.51],
      ],
      0.006,
    )
  }
  for (const s of [-1, 1]) {
    box(g, ivory, 0.6 + s * 1.915, 0.767, -1.306, 0.436, 0.638, 1.43, 0.19)
    box(g, s > 0 ? teal : 0xcb7137, 0.6 + s * 1.218, 0.986, -1.351, 0.74, 0.753, 0.274, 0.131).rotation.z =
      s * 0.27
    box(g, ivory, 0.6 + s * 0.844, 0.592, -1.15, 1.68, 0.216, 1.026, 0.093)
  }
  cyl(g, gilt, 0.36, 0.287, 0.685, 0.37, 0.488)
  cyl(g, teal, 0.36, 0.529, 0.685, 0.986, 0.071)
  cyl(g, gilt, 0.36, 0.507, 0.685, 0.992, 0.02)
  cyl(g, ivory, 0.786, 0.841, 0.68, 0.112, 0.538, 0.182)
  const petals = [std(0xffbb3a, 0.63), std(0xff6642, 0.62), std(0xffdfac, 0.64)]
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4,
      r = 0.27 * (i ? 1 : 0)
    const x = 0.786 + r * cos(a),
      y = 1.25 + rand() * 0.138 + (i === 0 ? 0.19 : 0),
      z = 0.68 + r * sin(a)
    line(
      g,
      teal,
      [
        [0.786, 0.824, 0.68],
        [0.786, 1.012, 0.68],
        [x, y, z],
      ],
      0.009,
    )
    const bud = group(g, x, y, z)
    bud.rotation.z = -(x - 0.786) * 2.1
    bud.rotation.x = (z - 0.68) * 2.1 + 0.3
    for (let j = 0; j < 6; j++) {
      const lobe = group(bud)
      lobe.rotation.y = (j * PI) / 3
      orb(lobe, petals[i % 3], 0, 0.016, 0.055, 0.058, 0.117, 0.023).rotation.x = 0.178
    }
    orb(bud, petals[i % 3], 0, 0.031, 0, 0.058, 0.079, 0.058)
    orb(bud, teal, 0, -0.107, 0.041, 0.024, 0.102, 0.013).rotation.x = 0.63
  }
  for (let i = 0; i < 3; i++)
    box(g, i === 1 ? 0x742916 : ivory, -0.01, 0.591 + i * 0.059, 0.786, 0.577, 0.053, 0.367).rotation.y =
      rand()
  cyl(g, teal, -2.76, 0.421, -1.16, 0.39, 0.72, 0.282)
  for (let i = 0; i < 22; i++) {
    const a = i * 2.41,
      r = 0.33 + rand() * 0.611
    const x = -2.76 + r * cos(a),
      y = 1.02 + rand() * 1.45,
      z = -1.16 + r * sin(a)
    line(
      g,
      teal,
      [
        [-2.76, 0.49, -1.16],
        [-2.76, 1, -1.16],
        [x, y, z],
      ],
      0.015,
    )
    orb(g, i % 2 ? 0x325c39 : 0x61732f, x, y, z, 0.136, 0.449, 0.071).rotation.set(sin(a), a, -cos(a))
  }
  box(g, plain(0xc2e3fd, 0.71, { map: maps.diagrid }), -3.29, 1.7, -6.8, 5.73, 7.18, 0.088)
  box(g, wall, 0, 4.06, 0, 9, 0.136, 5.91)
  for (const x of [-4.19, 4.19]) box(g, wall, x, 0.14, -0.43, 0.073, 0.18, 5.24)
  for (const z of [-2.42, -1.03, 0.36, 1.75]) {
    box(g, wall, 4.192, 2, z, 0.059, 3.98, 0.036)
    box(g, gilt, 4.158, 2, z, 0.021, 3.98, 0.017)
  }
  cameraRig(g, maps)
  for (const z of [-0.3, 1.9]) box(g, teal, 0, 3.87, z, 9, 0.088, 0.122)
  for (let i = -2; i <= 2; i++) {
    const s = group(g, 1.43 * i, 3.745, -0.3)
    s.rotation.x = -0.63
    cyl(s, teal, 0, 0, 0, 0.113, 0.325)
    cyl(s, plain(0xffdeaa, 3), 0, -0.166, 0, 0.111, 0.016)
  }
  const key = new T.DirectionalLight(0xffca87, 3.93)
  key.castShadow = true
  key.position.set(-1, 0.73, 0.42)
  const lamp = new T.PointLight(0xffb04d, 14, 8)
  lamp.position.set(-3, 2.4, -1)
  const skylight = new T.PointLight(0xffd8a2, 21.6, 7)
  skylight.position.set(0.44, 3.5, 0.94)
  skylight.castShadow = true
  g.add(skylight, lamp, key, new T.HemisphereLight(0xffead7, 0xc6dafc, 0.72))
  return (t) => ({
    sky: V(1.65, 0.9, 0.44),
    zenith: V(0.3, 0.57, 0.9),
    light: V(-0.6, 0.23, -1),
    fog: 0.003,
    iris: 0.0065,
    focus: t < 44 ? 5.4 : 5.4 + Math.min(1, (t - 44) / 3) * 1.29,
    gold: 0,
    exposure: 0.78,
  })
}
