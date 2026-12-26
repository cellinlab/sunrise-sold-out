import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Vector2, Vector3, Vector4, Matrix4, PerspectiveCamera } from 'three/webgpu'
import { screenProjection } from '../src/shutter.js'

test('All image quadrants reproject to their own UVs for a static lens', () => {
  const c = new PerspectiveCamera(52, 3840 / 1608, 0.04, 6500)
  c.position.set(18, -23, 137)
  c.lookAt(new Vector3(15, 2, 29))
  c.rotateZ(0.65)
  c.updateMatrixWorld()
  const prev = new Matrix4(),
    cone = new Vector2()
  screenProjection(c, prev, cone)
  for (const u of [0.05, 0.42, 0.83])
    for (const v of [0.12, 0.5, 0.69, 0.98])
      for (const d of [0.07, 5, 140, 2700]) {
        const p = new Vector4((2 * u - 1) * cone.x * d, (2 * v - 1) * cone.y * d, -d, 1)
        p.applyMatrix4(c.matrixWorld).applyMatrix4(prev)
        assert.ok(Math.abs(p.x / p.w - u) < 1e-10 && Math.abs(p.y / p.w - v) < 1e-10)
      }
})
test('An upward camera move projects a closer point farther up the previous frame', () => {
  const c = new PerspectiveCamera(60, 2.39, 0.1, 1200),
    prev = new Matrix4(),
    cone = new Vector2()
  c.updateMatrixWorld()
  screenProjection(c, prev, cone)
  c.position.y = 1
  c.updateMatrixWorld()
  const y = (d) => {
    const p = new Vector4(0, 0, -d, 1).applyMatrix4(c.matrixWorld).applyMatrix4(prev)
    return p.y / p.w
  }
  assert.ok(y(5) < y(50) && y(50) < 0.5)
  assert.ok(Math.abs((0.5 - y(5)) / (0.5 - y(50)) - 10) < 1e-7)
})
