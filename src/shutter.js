// Screen-space integration for a moving camera. The only image sampled is
// the current, linear-light 3D render. Never blend the previous frame into it.
import * as T from 'three/webgpu'
import { uniform, rtt, uv, vec2, vec4, float, Fn, If, screenCoordinate } from 'three/tsl'

// The screen origin is at the top left. Convert clip coordinates to UVs
// before dividing by w. Use the exact inverse for the current viewing ray.
export function screenProjection(camera, matrix, cone) {
  const p = camera.projectionMatrix
  matrix
    .set(0.5, 0, 0, 0.5, 0, -0.5, 0, 0.5, 0, 0, 1, 0, 0, 0, 0, 1)
    .multiply(p)
    .multiply(camera.matrixWorldInverse)
  cone.set(1 / p.elements[0], -1 / p.elements[5])
}

export function filmPipeline(renderer, camera, view, output, cuts) {
  if (import.meta.env?.VITE_FILM_START === undefined || import.meta.env.VITE_STILL === '1') {
    return new T.RenderPipeline(renderer, output)
  }
  // Keep log view distance with radiance in the half float target. Relative
  // range comparisons then work from the macro lens to the planetary shot.
  const linear = view.getViewZNode().negate()
  const plate = rtt(vec4(output.rgb, linear.max(0.00001).log2()))
  const prevFromNow = uniform(new T.Matrix4()),
    cone = uniform(new T.Vector2())
  const shutter = uniform(0),
    tick = uniform(0)
  const expose = Fn(() => {
    const dir = uv().mul(2).sub(1)
    const center = plate.sample(uv()).level(0).toVar()
    const z = center.a.exp2().toVar()
    const prev = prevFromNow.mul(vec4(dir.mul(cone).mul(z), z.negate(), 1)).toVar()
    const offset = prev.xy.div(prev.w.max(0.0001)).sub(uv()).mul(shutter).toVar()
    const span = offset.div(offset.length().div(0.009).max(1)).toVar()
    const color = center.rgb.toVar(),
      mass = float(1).toVar()
    const phase = screenCoordinate
      .dot(vec2(0.06711056, 0.00583715))
      .add(tick.mul(0.13627))
      .fract()
      .mul(52.982)
      .fract()
    If(span.dot(span).greaterThan(0.000000022), () => {
      for (let i = -6; i <= 6; i++) {
        if (i === 0) continue
        const u = phase.sub(0.5).mul(0.74).add(i).div(13)
        const sample = plate
          .sample(uv().add(span.mul(u)).clamp(0.0001, 0.9999))
          .level(0)
          .toVar()
        const agreement = sample.a.sub(center.a).abs().smoothstep(0.07, 0.62).oneMinus()
        const weight = agreement.mul(1 - 0.012 * i * i)
        color.addAssign(sample.rgb.mul(weight))
        mass.addAssign(weight)
      }
    })
    return vec4(color.div(mass).mul(phase.sub(0.5).mul(0.019).add(1)), 1)
  })
  const previous = new T.Matrix4()
  const pipe = new T.RenderPipeline(renderer, expose())
  let last = -1
  return {
    render() {
      const seconds = camera.userData.filmTime
      camera.updateMatrixWorld()
      const dt = seconds - last
      const adjacent = Math.abs(dt - 1 / 24) < 0.00001 && !cuts.some((c) => last < c && seconds >= c)
      shutter.value = adjacent ? 0.44 : 0
      prevFromNow.value.multiplyMatrices(previous, camera.matrixWorld)
      tick.value = Math.round(seconds * 24) % 2048
      screenProjection(camera, previous, cone.value)
      pipe.render()
      last = seconds
    },
  }
}
