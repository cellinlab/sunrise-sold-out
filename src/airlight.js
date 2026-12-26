import * as T from 'three/webgpu'
import {
  Fn,
  Loop,
  If,
  Break,
  float,
  texture3D,
  uniform,
  uv,
  vec2,
  vec3,
  vec4,
  texture as tex2,
} from 'three/tsl'
import { rng, V, texture } from './kit.js'

// Tileable 3D fractal noise. The RGB channels carry the density field,
// a look-up towards the light, and small turbulent details for edge erosion.
export function weather(size = 96) {
  const rand = rng(135865)
  const n = size ** 3,
    data = new Uint8Array(n * 4),
    sum = new Float32Array(n)
  for (let level = 0; level < 5; level++) {
    const f = 4 << level,
      values = Float32Array.from({ length: f ** 3 }, rand)
    const indices = Array.from({ length: size }, (_, i) => {
      const x = (f * i) / size,
        a = Math.floor(x),
        t = x - a
      return [a, (a + 1) % f, t * t * (3 - 2 * t)]
    })
    const scale = [0.51, 0.275, 0.14, 0.078, 0.043][level]
    for (let z = 0, k = 0; z < size; z++) {
      const [a, b, w] = indices[z]
      for (let y = 0; y < size; y++) {
        const [c, d, v] = indices[y],
          p = f * (a * f + c),
          q = f * (a * f + d),
          r = f * (b * f + c),
          s = f * (b * f + d)
        for (let x = 0; x < size; x++, k++) {
          const [i, j, u] = indices[x]
          const bottom =
            (1 - v) * ((1 - u) * values[p + i] + u * values[p + j]) +
            v * ((1 - u) * values[q + i] + u * values[q + j])
          const top =
            (1 - v) * ((1 - u) * values[r + i] + u * values[r + j]) +
            v * ((1 - u) * values[s + i] + u * values[s + j])
          sum[k] += scale * (bottom * (1 - w) + top * w)
          if (level === 3) data[4 * k + 2] = Math.round(255 * (bottom * (1 - w) + top * w))
        }
      }
    }
  }
  for (let z = 0, k = 0; z < size; z++)
    for (let y = 0; y < size; y++)
      for (let x = 0; x < size; x++, k++) {
        const above = (j) => sum[(((z + size - j) % size) * size + ((y + j) % size)) * size + x]
        data[4 * k] = Math.min(255, Math.round(sum[k] * 244))
        data[4 * k + 1] = Math.min(
          255,
          Math.round(244 * (0.51 * above(2) + 0.32 * above(5) + 0.17 * above(9))),
        )
        data[4 * k + 3] = 255
      }
  const map = new T.Data3DTexture(data, size, size, size)
  map.format = T.RGBAFormat
  map.wrapR = map.wrapS = map.wrapT = T.RepeatWrapping
  map.minFilter = map.magFilter = T.LinearFilter
  map.needsUpdate = true
  return map
}

import { banks, cloudFloor, cloudTop, origin as bounds, extent } from './cumulus.js'
export { cloudFloor, cloudTop }
// Trace the interval inside the weather layer, ending at the first solid surface.
// Light and extinction are accumulated front to back in linear HDR.
export function airlight(distance, level, film) {
  const origin = uniform(V()),
    right = uniform(V()),
    up = uniform(V()),
    forward = uniform(V())
  const clock = uniform(0),
    enabled = uniform(1),
    sun = uniform(1)
  const seed = rng(371)
  const dither = texture(256, 256, () => [seed() * 255, 0, 0], false)
  const field = weather(level ? 96 : 64)
  const shapes = banks(level)
  const steps = film ? 110 : level === 0 ? 32 : 56
  const march = Fn(() => {
    const ray = forward.add(right.mul(uv().x.sub(0.5))).sub(up.mul(uv().y.sub(0.5)))
    const dir = ray.normalize().toVar()
    const dy = dir.y.abs().lessThan(0.0001).select(float(0.0001), dir.y)
    const a = float(cloudFloor).sub(origin.y).div(dy)
    const b = float(cloudTop).sub(origin.y).div(dy)
    const entry = a.min(b).max(0).toVar()
    const stop = a.max(b).min(distance.mul(ray.length())).min(1030).toVar()
    const radiance = vec3(0).toVar(),
      trans = float(1).toVar()
    const jitter = tex2(dither, uv().mul(vec2(11, 5)))
      .level(0)
      .r.toVar()
    If(stop.greaterThan(entry).and(enabled.greaterThan(0.5)), () => {
      // Chord through the bounded bank, with distance-guided skips in empty air.
      const stride = stop
        .sub(entry)
        .div(steps)
        .min(film ? 1.87 : 3.8)
        .toVar()
      const t = entry.add(jitter.mul(stride)).toVar()
      const L = vec3(0, 0.66, -0.75)
      const forwardLight = dir.dot(L).max(0).pow(6).toVar()
      const flow = clock.sub(22.0)
      const base = vec3(...bounds)
      const scale = vec3(...extent)
      Loop(steps, () => {
        If(trans.lessThan(0.002).or(t.greaterThanEqual(stop)), () => {
          Break()
        })
        const pos = t
        const p = origin.add(dir.mul(pos)).toVar()
        const wind = p.add(vec3(flow.mul(0.86), flow.mul(-2.52), flow.mul(0.46))).toVar()
        const roll = texture3D(field, wind.div(165)).level(0).rgb.sub(0.5).toVar()
        const squash = p.x.abs().sub(32).mul(0.012).saturate()
        const spin = roll.z.mul(1.9)
        const q = p
          .mul(vec3(squash.mul(-0.21).add(1), 1, 1))
          .add(vec3(0, p.x.mul(-0.13), 0))
          .add(vec3(spin.sin(), spin.cos().sub(0.85), roll.x).mul(10))
          .add(vec3(roll.z, roll.x, roll.y).mul(vec3(13, 31, 26)))
          .add(vec3(flow.mul(0.45), flow.mul(-0.59), flow.mul(0.23)))
          .toVar()
        const bank = texture3D(shapes, q.sub(base).div(scale)).level(0).toVar()
        const inside = bank.r.sub(0.502).mul(51).toVar()
        // Deform the edge in a rising curl. Small scales move faster than the column.
        const offset = vec3(0, flow.mul(-1.92), flow.mul(1.04))
        const noise = texture3D(field, wind.zxy.div(121)).level(0).toVar()
        const detail = texture3D(field, wind.add(offset).div(43).add(roll.mul(0.146)))
          .level(0)
          .toVar()
        const fine = texture3D(field, wind.add(offset.mul(1.32)).yzx.div(15))
          .level(0)
          .toVar()
        const erosion = noise.r
          .sub(0.51)
          .mul(26)
          .add(detail.r.sub(0.52).mul(10))
          .add(fine.r.sub(0.52).mul(4.3))
          .add(fine.b.sub(0.5).mul(0.72))
          .toVar()
        const depth = inside.add(erosion).toVar()
        const amount = depth.add(1.9).mul(0.23).saturate().toVar()
        const sky = bank.b.mul(-5.8).exp().toVar()
        const lightDepth = bank.g
          .mul(9)
          .add(noise.g.sub(noise.r).mul(3.7))
          .add(detail.g.sub(detail.r).mul(1.85))
          .add(erosion.mul(0.091))
          .max(0)
        const shadow = lightDepth.negate().exp().toVar()
        const shell = depth.max(0).mul(-0.22).exp().toVar()
        const altitude = p.y.add(262).div(160).saturate()
        const bounce = bank.g.mul(-2.77).exp().mul(0.087).add(bank.b.mul(-2.5).exp().mul(0.05))
        const ambient = vec3(0.027, 0.046, 0.076)
          .add(vec3(0.155, 0.201, 0.293).mul(sky))
          .add(vec3(0.85, 0.56, 0.36).mul(bounce))
          .mul(altitude.mul(0.38).add(0.87))
          .mul(noise.r.sub(0.5).mul(0.53).add(1))
        const direct = shadow.mul(shell.mul(0.73).add(0.34)).mul(forwardLight.mul(1.73).add(0.94))
        const scatter = ambient.add(vec3(1.34, 0.65, 0.27).mul(direct)).mul(sun)
        const skip = inside.negate().sub(4).mul(jitter.mul(0.14).add(0.58))
        const walk = stride.max(skip).min(stop.sub(t)).toVar()
        const coverage = amount.mul(walk).mul(-0.28).exp().oneMinus().toVar()
        radiance.addAssign(scatter.mul(trans).mul(coverage))
        trans.mulAssign(coverage.oneMinus())
        t.addAssign(walk)
      })
    })
    // Veils of high ice form a broken second layer above the array.
    If(enabled.greaterThan(0.5).and(dir.y.greaterThan(0.003)).and(distance.greaterThan(2400)), () => {
      const theta = dir.mul(vec3(1.37, 5.14, 1.37)).add(vec3(clock.mul(0.003), 0, 0.83))
      const warp = texture3D(field, theta.mul(0.51)).level(0).rgb
      const q = theta.add(warp.mul(0.16)).toVar()
      const w = texture3D(field, q).level(0).r
      const filaments = texture3D(field, q.mul(3.1)).level(0).r
      const mist = w.add(filaments.mul(0.34)).add(warp.r.mul(0.72)).sub(1.035).mul(1.8).saturate()
      const facing = dir
        .dot(vec3(-0.182, 0.135, -0.97))
        .max(0)
        .pow(8)
      const brightness = vec3(0.28, 0.36, 0.47).add(vec3(1.37, 0.65, 0.23).mul(facing))
      const coverage = mist.mul(0.52).mul(dir.y.smoothstep(0.005, 0.14))
      radiance.addAssign(brightness.mul(trans).mul(coverage))
      trans.mulAssign(coverage.oneMinus())
    })
    return vec4(radiance, trans)
  })
  return {
    layer: march(),
    update(camera, d) {
      const f = 2 * Math.tan((camera.fov * Math.PI) / 360),
        m = camera.matrixWorld
      origin.value.copy(camera.position)
      forward.value.setFromMatrixColumn(m, 2).negate()
      right.value.setFromMatrixColumn(m, 0).multiplyScalar(f * camera.aspect)
      up.value.setFromMatrixColumn(m, 1).multiplyScalar(f)
      clock.value = d.time
      enabled.value = d.clouds ? 1 : 0
      sun.value = d.sun
    },
  }
}
