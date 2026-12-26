import * as T from 'three/webgpu'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { std, plain, PI, sin, cos, V, Batch } from './kit.js'

// A chain of suspended maintenance gantries below the array gives depth
// perception during the two aperture crossings. The access shaft stays clear.
export function serviceDeck(g, maps) {
  const b = new Batch(),
    alloy = std(0x8498a7, 0.48, 0.47, { map: maps.panels }),
    dark = std(0x334654, 0.48, 0.52, { map: maps.steel }),
    amber = plain(0xff9320, 5),
    white = plain(0xe2eeff, 2.7)
  for (let j = -2; j <= 5; j++) {
    const z = j * 64 + 32
    for (const x of [-277, -166, -55, 55, 166, 277]) {
      b.add(dark, V(x, -24, z), 111, 0.55, 5)
      b.add(alloy, V(x, -29, z), 111, 0.48, 3.2)
      for (let i = -5; i <= 5; i++) {
        const u = x + i * 10
        b.add(alloy, V(u, -26.5, z), 0.43, 5, 0.49)
        b.add(amber, V(u, -29.5, z), 0.55, 0.33, 0.52)
        b.add(dark, V(u, -26.4, z), 0.39, 10.96, 0.44, 1.088 * (i % 2 === 0 ? 1 : -1))
        for (let s of [-1, 1]) {
          b.add(alloy, V(u, -23.17, z + s * 1.83), 0.094, 1.67, 0.083)
          b.add(alloy, V(u, -22.43, z + s * 1.83), 10.33, 0.106, 0.108)
        }
      }
      b.add(dark, V(x, -13, z), 1.19, 23, 1.25)
      b.add(alloy, V(x, -18, z), 2.36, 9.2, 2.25)
      b.add(alloy, V(x, -26, z), 7.95, 6.43, 7.33)
      b.add(white, V(x, -26, z + 3.69), 5.68, 1.58, 0.086)
      b.add(dark, V(x, -22.94, z), 3.18, 0.46, 64)
    }
  }
  b.finish(g)
}

// Assemble a single instanced mechanical carrier. Each hinge and folded
// radiator follows its own mirror's rigid transform, including the shadow.
export function actuators(g, maps, coords) {
  const solids = [],
    lights = [],
    coils = []
  const cube = new T.BoxGeometry()
  function add(parts, x, y, z, w, h, d, yaw = 0, geo = cube, roll = 0) {
    const piece = geo.clone()
    piece.scale(w, h, d).rotateZ(roll).rotateY(yaw).translate(x, y, z)
    parts.push(piece)
  }
  for (let k = 0; k < 6; k++) {
    const a = (k * PI) / 3 + PI / 6,
      f = (parts, x, y, z, w, h, d) =>
        add(parts, x * cos(a) + z * sin(a), y, z * cos(a) - x * sin(a), w, h, d, a)
    f(solids, 0, 0, 17.25, 19.63, 2.29, 0.37)
    for (const s of [-1, 1]) {
      f(coils, 0, s * 1.15, 17.29, 19.46, 0.11, 0.53)
      f(lights, s * 6.6, 0, 17.47, 3.75, 0.154, 0.12)
      f(solids, s * 8.21, 0, 17.2, 1.27, 2.54, 1.55)
      f(coils, s * 8.21, 0, 18.03, 1.34, 1.63, 0.116)
      f(lights, s * 8.21, 1.32, 17.32, 0.47, 0.18, 0.51)
      f(solids, 0, s * 1.13, 9.54, 0.157, 0.18, 14.71)
      for (let u = 0; u < 4; u++) f(solids, s * (2 + u * 1.28), 0, 17.49, 0.21, 2.11, 0.49)
    }
  }
  const hub = new T.CylinderGeometry(1, 1, 1, 12)
  add(solids, 0, 0, 0, 2.12, 2.97, 2.12, 0, hub)
  add(coils, 0, 0, 0, 1.68, 3.45, 1.68, 0, hub)
  add(solids, 0, 0, 0, 1.05, 3.66, 1.05, 0, hub)
  for (const s of [-1, 1]) {
    add(solids, s * 17, 0, 0, 1.53, 3.73, 1.53, 0, hub, PI / 2)
    for (let k = 0; k < 7; k++)
      add(k % 3 ? coils : solids, s * (15.78 + k * 0.383), 0, 0, 1.68, 0.251, 1.68, 0, hub, PI / 2)
    add(lights, s * 17.92, 0, 0, 1.712, 0.11, 1.712, 0, hub, PI / 2)
  }
  const near = new Map()
  coords.forEach(([x, z], i) => {
    if (Math.abs(x) < 87 && z > 0 && z < 374) near.set(i, near.size)
  })
  const batches = [
    [solids, std(0xb7c1c4, 0.39, 0.58, { map: maps.panels })],
    [coils, std(0x6b7c86, 0.24, 0.72, { map: maps.steel })],
    [lights, plain(0xff7025, 4.2)],
  ].map(([list, material]) => {
    const geo = mergeGeometries(list)
    const m = new T.InstancedMesh(geo, material, near.size)
    m.castShadow = m.receiveShadow = !!material.isMeshStandardMaterial
    m.frustumCulled = false
    g.add(m)
    return m
  })
  const piece = new T.Object3D()
  return {
    set(i, x, z, a) {
      if (!near.has(i)) return
      piece.position.set(x, 0, z)
      piece.rotation.x = a
      piece.updateMatrix()
      batches.forEach((mesh) => mesh.setMatrixAt(near.get(i), piece.matrix))
    },
    commit() {
      batches.forEach((mesh) => (mesh.instanceMatrix.needsUpdate = true))
    },
  }
}
