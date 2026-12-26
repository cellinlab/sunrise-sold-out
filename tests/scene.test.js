import test from 'node:test'
import assert from 'node:assert/strict'
import { PerspectiveCamera, Vector3 } from 'three/webgpu'
import { pose } from '../src/scene.js'
import { duration } from '../src/film.js'

test('Each frame has a finite projection, including the near-vertical dive', () => {
  for (const aspect of [2.39, 16 / 9, 9 / 16]) {
    const camera = new PerspectiveCamera(60, aspect)
    for (let i = 0; i <= 24 * duration; i++) {
      pose(camera, i / 24)
      assert.ok(camera.matrixWorld.elements.every(Number.isFinite))
      assert.ok(camera.projectionMatrix.elements.every(Number.isFinite))
      assert.ok(camera.fov > 0 && camera.fov < 160 && camera.near > 0 && camera.near < camera.far)
    }
  }
})
test('Ascent and descent pass through the two open cells', () => {
  const camera = new PerspectiveCamera()
  for (const [time, z] of [
    [26, 320],
    [35.8, 64],
  ]) {
    pose(camera, time)
    assert.ok(camera.position.distanceTo(new Vector3(0, 0, z)) < 1e-7)
    for (let i = -6; i <= 6; i++) {
      pose(camera, time + i / 24)
      assert.ok(Math.hypot(camera.position.x, camera.position.z - z) < 13)
    }
  }
})
test('Arbitrary scrubbing reproduces the same transform', () => {
  const camera = new PerspectiveCamera(50, 2.39)
  const frame = (t) => {
    pose(camera, t)
    return [...camera.matrixWorld.elements, ...camera.projectionMatrix.elements].map((v) => v.toFixed(7))
  }
  const times = [7.29, 26, 13.7, 36.29, 49.75, 45, 29, 9, 1.75, 0]
  const references = times.map(frame)
  for (let i = times.length - 1; i >= 0; i--) assert.deepEqual(frame(times[i]), references[i])
})

import { horizon } from '../src/array.js'
test('The far field is one static draw with four triangles per hexagon', () => {
  const far = horizon(34, 74)
  const count = far.geometry.getAttribute('position').count / 6
  assert.equal(count, 9720)
  assert.equal(far.geometry.getIndex().count / 3, count * 4)
  assert.equal(count + 69 * 47 - 2, 12961)
})

import { drive } from '../src/array.js'

test('The camera clears every moving panel at 96 Hz, for all quality tiers', () => {
  const camera = new PerspectiveCamera()
  for (let n = 25 * 96; n <= 37 * 96; n++) {
    const t = n / 96
    pose(camera, t)
    const p = camera.position
    if (Math.abs(p.y) > 23) continue
    for (let i = -2; i <= 2; i++)
      for (let j = 0; j <= 12; j++) {
        const x = (i + (j % 2) * 0.5) * 36.95,
          z = j * 32
        if (x === 0 && (j === 10 || j === 2)) continue
        const dx = Math.abs(x - p.x),
          dz = p.z - z
        if (dx > 20 || Math.abs(dz) > 23) continue
        for (let k = 0; k <= 18; k++) {
          const { angle: a } = drive(t, x, z, k * 0.03)
          const y = Math.cos(a) * p.y + Math.sin(a) * dz
          const r = Math.abs(Math.cos(a) * dz - Math.sin(a) * p.y)
          const gap = Math.max(Math.abs(y) - 1.87, dx - 18.69, (dx + r * Math.sqrt(3)) / 2 - 18.9)
          assert.ok(gap > 0.65, JSON.stringify({ t, x, z, gap, k }))
        }
      }
  }
})
