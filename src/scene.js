import * as T from 'three/webgpu'
import { V, atlasTiles, group, rad, clamp } from './kit.js'
import { room } from './home.js'
import { metropolis } from './city.js'
import { showroom } from './set.js'
import { lighting, wear } from './weathering.js'
import { optics } from './lens.js'

// Absolute seconds, position, pitch, yaw, roll and vertical field of view.
// The cloud bank straddles the lane. Two maintenance hatches lie at z=320,64.
const flight = [
  [10, 0, -465, 821, -1, 0, 0, 49],
  [11, -5, -467, 798, -4, 3, -5, 55],
  [13, 8, -462, 731, 6, -5, 7, 58],
  [15, -9, -438, 648, 23, 3, -8, 63],
  [17, -2, -378, 576, 33, -3, 3, 65],
  [19, 9, -307, 528, 54, 2, -8, 63],
  [21, 8, -236, 488, 47, 1, -5, 58],
  [23, 10, -151, 425, 48, 4, 7, 56],
  [24.5, 8, -68, 365, 46, -6, 9, 61],
  [25.64, 5, -11, 327, 27, -9, 6, 72],
  [26, 0, 0, 320, 13, 2, -3, 70],
  [26.7, -7, 5.2, 295, 5, 17, -9, 65],
  [27.45, -6, 12.6, 266, 4, 12, -7, 58],
  [28.36, 6, 24, 237, -3, 10, -3, 55],
  [29.75, 29, 79, 182, -18, -6, 8, 49],
  [31.45, 6, 122, 142, -26, -8, 11, 50],
  [33.3, -38, 97, 98, -49, 24, 16, 59],
  [34.73, -19, 50, 72, -64, 19, 9, 61],
  [35.8, 0, 0, 64, -72, 0, 0, 63],
  [37, 19, -71, 39, -71, -5, -20, 66],
  [39, -16, -237, -18, -68, 3, -8, 61],
  [40.5, 3, -329, -47, -55, -1, 6, 58],
  [42, 0, -376, -64, -4, 0, 0, 41],
]
function track(keys, t) {
  const i = clamp(
    keys.findLastIndex((k) => t >= k[0]),
    0,
    keys.length - 2,
  )
  const a = keys[i],
    b = keys[i + 1],
    dt = b[0] - a[0],
    u = clamp((t - a[0]) / dt)
  return a
    .map((v, k) => {
      const slope = (j) => (keys[j + 1][k] - keys[j][k]) / (keys[j + 1][0] - keys[j][0])
      function tangent(j) {
        if (j === 0 || j === keys.length - 1) return 0
        const p = slope(j - 1),
          q = slope(j)
        return p * q > 0 ? (2 * p * q) / (p + q) : 0
      }
      return (
        v + (b[k] - v) * u * u * (3 - 2 * u) + dt * u * (1 - u) * ((1 - u) * tangent(i) - u * tangent(i + 1))
      )
    })
    .slice(1)
}
const sill = [
  [0, -1.53, 1.44, 3.34, 0.08, 1.82, -0.16, 32],
  [4.7, -0.49, 2.43, 5.63, 0.24, 1.35, 0, 35],
  [7.55, 0.15, 2.17, 5.71, 0.21, 1.38, 0, 35],
  [9.25, 0.78, 1.86, 4.08, 0.74, 1.74, -0.64, 38],
  [10, 1.14, 2.06, -1.43, 1.16, 2.13, -3, 49],
]
const studio = [
  [42, 1.23, 1.5, 2.16, 0.68, 1.63, -2, 39],
  [44, 1.86, 1.35, 3.075, 0.53, 1.82, -2, 36],
  [47, 0.688, 1.71, 6.8, 0.19, 1.77, -1, 34],
  [49, -0.26, 1.94, 7.65, 0.097, 1.709, -1, 33],
]
const closing = [
  [49, 0.21, 1.83, 5.24, 0.68, 1.55, 0, 35],
  [50.5, 0.51, 1.7, 5.33, 0.76, 1.41, 0, 36],
  [54, 0.71, 1.59, 5.72, 0.77, 1.38, 0, 37],
]
export function pose(camera, t) {
  camera.up.set(0, 1, 0)
  const fly = t >= 10 && t < 42
  if (fly) {
    const [x, y, z, pitch, yaw, roll, fov] = track(flight, t)
    camera.position.set(x, y, z)
    camera.rotation.set(pitch * rad, -yaw * rad, roll * rad, 'YXZ')
    camera.fov = fov
  } else {
    const [x, y, z, u, v, w, fov] = track(t < 10 ? sill : t < 49 ? studio : closing, t)
    camera.position.set(x, y, z)
    camera.lookAt(u, v, w)
    camera.fov = fov
  }
  camera.near = fly ? 0.11 : 0.026
  camera.far = fly ? 3400 : 265
  camera.fov = (2 * Math.atan(Math.tan((camera.fov * rad) / 2) * Math.max(1, 1.21 / camera.aspect))) / rad
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
}
export async function createScene({ renderer, scene, camera, native, level }) {
  const loader = new T.TextureLoader()
  const [ad, tiles, balcony, tower, diagrid, panels] = await Promise.all(
    ['ad.png', 'tiles.png', 'balcony.jpg', 'tower.jpg', 'diagrid.jpg', 'panels.jpg'].map(async (key) => {
      const t = await loader.loadAsync('./art/' + key)
      t.colorSpace = T.SRGBColorSpace
      t.anisotropy = 8
      return t
    }),
  )
  const [wood, solar, windows, steel] = atlasTiles(tiles)
  const maps = { wood, solar, windows, steel, ad, balcony, tower, diagrid, panels, worn: wear() }
  const interior = lighting(),
    exterior = lighting(true)
  const sets = [room, metropolis, showroom].map((f) => {
    const root = group(scene)
    return { root, update: f(root, maps, level) }
  })
  let last = -1,
    d
  scene.background = new T.Color(0x182330)
  const render = optics(renderer, scene, camera, level)
  return {
    update(t) {
      const cut = t < 10 ? 0 : t < 42 ? 1 : t < 49 ? 2 : 0
      if (cut !== last) renderer.pass?.resetHistory?.()
      last = cut
      pose(camera, t)
      sets.forEach((s, i) => (s.root.visible = i === cut))
      d = sets[cut].update(t)
      d.time = t
      scene.environment = cut === 1 ? exterior : interior
      scene.environmentIntensity = d.reflection ?? 0.36
      d.sun ??= 1
      if (!cut) d.focus = Math.max(1, camera.position.distanceTo(V(0, 1.72, 0)))
    },
    draw() {
      render(d)
    },
  }
}
