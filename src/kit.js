import * as T from 'three/webgpu'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
export const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z)
export const { cos, sin, PI } = Math,
  tau = 2 * PI,
  rad = PI / 180
export const clamp = (a, b = 0, c = 1) => Math.min(c, Math.max(a, b))
export function ramp(a, b, t) {
  const x = clamp((t - a) / (b - a))
  return x * x * (3 - 2 * x)
}
export function group(parent, x = 0, y = 0, z = 0) {
  const g = new T.Group()
  parent.add(g)
  g.position.set(x, y, z)
  return g
}
export const std = (color, roughness = 0.55, metalness = 0.05, options = {}) =>
  new T.MeshStandardMaterial({ color, roughness, metalness, ...options })
export const plain = (color, power = 1, extra = {}) =>
  new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(power), ...extra })
export const cube = new T.BoxGeometry(),
  ball = new T.SphereGeometry(1, 32, 20),
  tube = new T.CylinderGeometry(1, 1, 1, 40),
  flat = new T.PlaneGeometry()
const mat = (m) => (m.isMaterial ? m : std(m))
export function obj(g, geo, m, x = 0, y = 0, z = 0, w = 1, h = 1, d = 1) {
  const o = new T.Mesh(geo, mat(m))
  g.add(o)
  o.position.set(x, y, z)
  o.scale.set(w, h, d)
  o.castShadow = o.receiveShadow = !!o.material.isMeshStandardMaterial
  return o
}
export function box(g, m, x, y, z, w, h, d, r = 0) {
  if (r) return obj(g, new RoundedBoxGeometry(w, h, d, 3, r), m, x, y, z)
  return obj(g, cube, m, x, y, z, w, h, d)
}
export const orb = (g, m, x, y, z, w, h = w, d = w) => obj(g, ball, m, x, y, z, w, h, d)
export const cyl = (g, m, x, y, z, r, h, r2 = r) =>
  r === r2 ? obj(g, tube, m, x, y, z, r, h, r) : obj(g, new T.CylinderGeometry(r, r2, h, 64), m, x, y, z)
export function line(g, m, points, r) {
  return obj(g, new T.TubeGeometry(new T.CatmullRomCurve3(points.map((a) => V(...a))), 24, r, 10, false), m)
}
export const tor = (g, m, x, y, z, r, d) => obj(g, new T.TorusGeometry(r, d, 12, 60), m, x, y, z)
export const panel = (g, m, x, y, z, w, h) => obj(g, flat, m, x, y, z, w, h, 1)

export function rng(seed) {
  return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
}
const transform = new T.Object3D()
export class Batch {
  groups = new Map()
  add(mat, pos, w, h, d, angle = 0, geo = cube, yaw = 0) {
    transform.position.copy(pos)
    if (typeof angle === 'number') transform.rotation.set(0, yaw, angle, 'ZYX')
    else transform.quaternion.copy(angle)
    transform.scale.set(w, h, d)
    transform.updateMatrix()
    const key = mat.id + ':' + geo.id
    if (!this.groups.has(key)) this.groups.set(key, { geo, mat, parts: [] })
    const parts = this.groups.get(key).parts
    transform.matrix.toArray(parts, parts.length)
  }
  finish(parent) {
    let count = 0
    for (const { mat, geo, parts } of this.groups.values()) {
      const obj = new T.InstancedMesh(geo, mat, parts.length / 16)
      obj.instanceMatrix.array.set(parts)
      obj.castShadow = obj.receiveShadow = !!mat.isMeshStandardMaterial
      obj.computeBoundingSphere()
      parent.add(obj)
      count += obj.count
    }
    this.groups.clear()
    return count
  }
}
// CPU-generated maps also work without a DOM canvas in JavaScriptCore.
export function texture(w, h, pixel, srgb = true) {
  const bytes = new Uint8Array(w * h * 4)
  for (let y = 0, k = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const c = pixel(x, y)
      bytes[k++] = c[0]
      bytes[k++] = c[1]
      bytes[k++] = c[2]
      bytes[k++] = c[3] ?? 255
    }
  const t = new T.DataTexture(bytes, w, h)
  if (srgb) t.colorSpace = T.SRGBColorSpace
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.generateMipmaps = true
  t.minFilter = T.LinearMipmapLinearFilter
  t.magFilter = T.LinearFilter
  t.anisotropy = 4
  t.needsUpdate = true
  return t
}
let haloMap
export function halo(parent, color, power, size, pos, falloff = 1) {
  haloMap ??= texture(256, 256, (x, y) => {
    const r = Math.hypot(x - 127.5, y - 127.5) / 128
    return [255, 255, 255, Math.round(255 * Math.max(0, 1 / (1 + r * r * 80) - 1 / 81))]
  })
  const m = new T.SpriteMaterial({
    map: haloMap,
    color: new T.Color(color).multiplyScalar(power),
    blending: T.AdditiveBlending,
    transparent: true,
    depthWrite: false,
    opacity: falloff,
    fog: false,
  })
  const o = new T.Sprite(m)
  o.userData.threeRTEffect = true
  o.position.copy(pos)
  o.scale.set(size, size, 1)
  parent.add(o)
  return o
}

export function atlasTiles(source) {
  return [0, 1, 2, 3].map((i) => {
    const map = source.clone()
    map.offset.set((i % 2) * 0.5 + 0.002, i < 2 ? 0.502 : 0.002)
    map.repeat.set(0.496, 0.496)
    map.needsUpdate = true
    return map
  })
}
