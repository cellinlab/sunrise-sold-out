import { filmPipeline } from './shutter.js'
import * as T from 'three/webgpu'
import { pass, uniform, uv, vec2, vec3, vec4, mix, float, Fn, If, Loop, texture } from 'three/tsl'
import { bloom } from 'three/addons/tsl/display/BloomNode.js'
import { V, rng, texture as pixels, sin, cos } from './kit.js'
import { airlight } from './airlight.js'

export function optics(renderer, scene, camera, level) {
  const view = pass(scene, camera),
    beauty = view.getTextureNode(),
    depth = view.getViewZNode().negate()
  view.renderTarget.texture.userData.threeRTMainView = true
  const glow = bloom(beauty, 0.3, 0.61, 0.8)
  const volume = airlight(depth, level, level === 2)
  const aspect = uniform(1),
    focus = uniform(4),
    iris = uniform(0),
    exposure = uniform(1)
  const fog = uniform(0.0018),
    sky = uniform(V()),
    zenith = uniform(V()),
    light = uniform(V()),
    front = uniform(V()),
    right = uniform(V()),
    up = uniform(V()),
    gold = uniform(1)
  const farPlane = uniform(200),
    sweep = uniform(-2),
    beam = uniform(0),
    origin = uniform(V()),
    shaft = uniform(V()),
    base = uniform(V())
  const seed = rng(444)
  const grain = texture(
    pixels(256, 256, () => [seed() * 255, 0, 0], false),
    uv().mul(vec2(9, 4)),
  )
    .level(0)
    .r.sub(0.5)
  const film = Fn(() => {
    const rgb = beauty.rgb.toVar()
    If(iris.greaterThan(0.0001), () => {
      const coc = depth.sub(focus).abs().div(depth.max(0.1)).min(1).mul(iris).toVar()
      const radius = vec2(coc.div(aspect), coc)
      const count = level ? 18 : 6
      for (let i = 1; i <= count; i++) {
        const theta = i * 2.39996,
          r = Math.sqrt(i / count)
        rgb.addAssign(beauty.sample(uv().add(vec2(cos(theta) * r, sin(theta) * r).mul(radius))).level(0).rgb)
      }
      rgb.divAssign(count + 1)
    })
    const ray = front
      .add(right.mul(uv().x.sub(0.5)))
      .sub(up.mul(uv().y.sub(0.5)))
      .toVar()
    const d = ray.normalize().toVar()
    const delta = d.sub(light).length().toVar()
    const solar = delta
      .mul(-4.25)
      .exp()
      .mul(vec3(1.24, 0.57, 0.177))
      .add(
        delta
          .mul(-26)
          .exp()
          .mul(vec3(5.8, 2.55, 0.82)),
      )
      .add(
        float(1)
          .sub(delta.smoothstep(0.025, 0.026))
          .mul(vec3(22, 15, 8))
          .mul(depth.div(farPlane).smoothstep(0.88, 0.98)),
      )
      .mul(gold)
    const air = mix(sky, zenith, d.y.max(0).mul(2).saturate().pow(0.72)).add(solar)
    const veil = depth.mul(fog).negate().exp().oneMinus().toVar()
    const edge = uv().x.add(uv().y.mul(-0.18)).smoothstep(sweep, sweep.add(0.085))
    const tint = mix(vec3(0.155, 0.253, 0.413), vec3(1), edge)
    const combined = mix(rgb.add(glow.rgb), air, veil)
      .mul(tint)
      .mul(volume.layer.w)
      .add(volume.layer.rgb)
      .toVar()
    // Integrate a narrow bundle of rays in the humid air. Stratified samples
    // retain a soft penumbra looking toward or along the bundle.
    If(beam.greaterThan(0.001), () => {
      const delta = origin.sub(base).toVar()
      const stop = depth.mul(ray.length()).min(510).toVar()
      const lum = float(0).toVar()
      const step = stop.div(46)
      const t = step.mul(grain.mul(0.88).add(0.5)).toVar()
      Loop(46, () => {
        const p = delta.add(d.mul(t)).toVar()
        const along = p.dot(shaft).toVar()
        const r = p.sub(shaft.mul(along)).length().toVar()
        const column = r.mul(-0.102).exp().mul(0.006).add(r.mul(-0.45).exp().mul(0.069))
        const vis = along.smoothstep(-7, 2).mul(along.smoothstep(615, 692).oneMinus())
        lum.addAssign(column.mul(vis))
        t.addAssign(step)
      })
      const glow = lum.mul(step).mul(0.68).negate().exp().oneMinus().mul(beam)
      combined.addAssign(vec3(2.2, 0.94, 0.138).mul(glow))
    })
    const facing = d.sub(light).toVar()
    const flare = facing
      .mul(vec3(4.75, 146, 2.3))
      .length()
      .negate()
      .exp()
      .mul(gold)
      .mul(depth.div(farPlane).smoothstep(0.86, 0.99))
      .mul(volume.layer.w)
    combined.addAssign(vec3(0.79, 0.45, 0.19).mul(flare))
    const vig = uv().sub(0.5).length().pow(2).mul(1.21).oneMinus()
    return vec4(combined.add(0.0008).mul(vig).mul(grain.mul(0.055).add(1)).mul(exposure).max(0).pow(0.96), 1)
  })
  const pipeline = filmPipeline(renderer, camera, view, film(), [10, 42, 49])
  return (d) => {
    camera.updateMatrixWorld()
    volume.update(camera, d)
    const f = 2 * Math.tan((camera.fov * Math.PI) / 360),
      m = camera.matrixWorld
    front.value.setFromMatrixColumn(m, 2).negate()
    right.value.setFromMatrixColumn(m, 0).multiplyScalar(f * camera.aspect)
    up.value.setFromMatrixColumn(m, 1).multiplyScalar(f)
    origin.value.copy(camera.position)
    aspect.value = camera.aspect
    farPlane.value = camera.far
    sky.value.copy(d.sky)
    zenith.value.copy(d.zenith)
    light.value.copy(d.light).normalize()
    focus.value = d.focus ?? 4
    iris.value = d.iris ?? 0
    exposure.value = d.exposure ?? 1
    gold.value = d.gold ?? 1
    fog.value = d.fog
    sweep.value = d.sweep ?? -2
    beam.value = d.beam ?? 0
    if (d.base) {
      base.value.copy(d.base)
      shaft.value.copy(d.end).sub(d.base).normalize()
    }
    pipeline.render()
  }
}
