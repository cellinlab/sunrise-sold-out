import { serviceDeck, actuators } from './mechanism.js'
import * as T from 'three/webgpu'
import { V, std, plain, PI, sin, cos, ramp, rng, texture, Batch, halo } from './kit.js'

// Hinged hexagons with three independent surfaces. The density of seams
// and screw heads is baked in panel space, so markings follow each mirror.
function etching() {
  const rand = rng(341)
  return texture(768, 768, (i, j) => {
    const x = i - 384,
      y = j - 384,
      a = Math.atan2(y, x) + PI / 6
    const rho = Math.hypot(x, y),
      sector = a - (Math.round((a * 3) / PI) * PI) / 3
    const f = rho * cos(sector),
      w = rho * sin(sector)
    const rib = Math.abs(w) < 1.5 || Math.abs(f - 309) < 2 || Math.abs(f - 321) < 2 || rho < 29
    const mark = Math.abs(f % 60) < 1.4 || Math.abs(w % 60) < 1.4
    const bolt = Math.abs(w) % 16 < 4 && Math.abs(f - 315) < 2
    const zone = Math.floor(Math.abs(w) / 30) * 0.97 + Math.floor(f / 30) * 0.71
    const grain = (rand() - 0.5) * 16 + 4 * sin(w * 0.59 + sin(f * 0.008)) + 8 * cos(zone)
    const val = (rib ? 22 : bolt ? 255 : mark ? 117 : 187 + grain) + (x + y) * 0.049
    return [val * 0.94, val * 0.987, val]
  })
}
// Merge the horizon into one indexed mesh. Four triangles per reflector
// keep distant detail stable without updating thousands of transforms.
export function horizon(extent, reach) {
  const points = [],
    indices = [],
    colors = [],
    rand = rng(420)
  for (let j = -reach; j <= 12; j++)
    for (let i = -reach; i <= reach; i++) {
      if (Math.abs(i) <= extent && j >= -extent) continue
      const x = (i + (j % 2) * 0.5) * 36.95,
        z = j * 32
      const first = points.length / 3
      const value = 0.75 + 0.22 * rand()
      for (let k = 0; k < 6; k++) {
        points.push(x + 19.96 * sin((k * PI) / 3), 1, z + 19.96 * cos((k * PI) / 3))
        colors.push(value * 0.77, value * 0.864, value)
      }
      for (let k = 1; k <= 4; k++) indices.push(first, first + k, first + k + 1)
    }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(points, 3))
  geo.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return new T.Mesh(geo, plain(0x9da5b9, 1, { vertexColors: true, side: T.DoubleSide }))
}
export function drive(t, x, z, seed) {
  const trial = (z === 288 && x > 0 && x < 60) || (z === 256 && x >= 36 && x < 100)
  const delay = z === 288 && x < 0 ? 1.18 : z === 256 && x === 0 ? 0.65 : 0
  const phase = trial
    ? t - 25.48 + (x - 18.47) * 0.009
    : t - 28.25 + (z - 140) * 0.009 - x * 0.005 + seed - delay
  const angle =
    0.038 +
    seed * 0.081 +
    0.06 * sin(x * 0.022 + z * 0.017) +
    ramp(0, 2.6, phase) * (trial ? -PI + 0.092 : PI + 0.092)
  const fire = Math.exp(-((phase - 2.33) ** 2) * 2.88)
  return { angle, fire }
}
export function mirrorField(g, maps, level) {
  const coords = [],
    rand = rng(43)
  const extent = [15, 28, 34][level]
  for (let j = -extent; j <= 12; j++)
    for (let i = -extent; i <= extent; i++) {
      const x = (i + (j % 2) * 0.5) * 36.95,
        z = j * 32
      if (x === 0 && (j === 10 || j === 2)) continue
      coords.push([x, z, rand() * 0.54])
    }
  g.add(horizon(extent, [36, 66, 74][level]))
  serviceDeck(g, maps)
  const mechanism = actuators(g, maps, coords)
  const geo = new T.CylinderGeometry(1, 1, 1, 6)
  const print = etching()
  const surface = std(0xcbe6ff, 0.178, 0.78, {
    map: print,
    emissive: 0x6391ac,
    emissiveMap: print,
    emissiveIntensity: 0.22,
  })
  const layers = [
    [std(0x607181, 0.37, 0.54, { map: maps.steel }), 19.96, 1.88, 0],
    [plain(0xffba43, 1.5), 20, 0.119, 0.47],
    [surface, 19.58, 0.092, 1.005],
    [
      std(0xfcd389, 0.17, 0.76, {
        map: print,
        emissive: 0xff8a1d,
        emissiveMap: print,
        emissiveIntensity: 0.29,
      }),
      19.3,
      0.14,
      -1,
    ],
  ]
  for (const l of layers) {
    const mesh = new T.InstancedMesh(geo, l[0], coords.length)
    mesh.frustumCulled = false
    mesh.receiveShadow = mesh.castShadow = !!l[0].isMeshStandardMaterial
    l.push(mesh)
    g.add(mesh)
  }
  const axle = std(0x72818e, 0.31, 0.65, { map: maps.steel })
  const rails = new Batch(),
    light = plain(0xff9828, 4)
  for (const [x, z] of coords) {
    if (Math.abs(x) > 246 || z < -160) continue
    for (const s of [-1, 1]) {
      rails.add(axle, V(x + s * 18.46, 0, z), 2.5, 2.49, 3.11)
      rails.add(light, V(x + s * 18.45, 1.31, z), 1.78, 0.14, 0.29)
    }
  }
  rails.finish(g)
  const dummy = new T.Object3D(),
    tone = new T.Color(),
    dawn = new T.Color(0xffcd8f),
    ice = new T.Color(0x6385aa)
  const flares = Array.from({ length: 8 }, () => halo(g, 0xffbf69, 2, 73, V()))
  return (t) => {
    let n = 0
    coords.forEach(([x, z, seed], i) => {
      const { angle, fire } = drive(t, x, z, seed)
      mechanism.set(i, x, z, angle)
      dummy.rotation.x = angle
      layers.forEach(([, r, h, offset, mesh], j) => {
        dummy.position.set(x, cos(angle) * offset, z + sin(angle) * offset)
        dummy.scale.set(r, h, r)
        dummy.updateMatrix()
        mesh.setMatrixAt(i, dummy.matrix)
        if (j === 1 || j === 3) tone.copy(dawn).multiplyScalar(0.42 + seed * 0.5 + fire * 4.1)
        else
          tone
            .copy(ice)
            .lerp(dawn, fire)
            .multiplyScalar(1.21 + seed + fire * 3.26)
        mesh.setColorAt(i, tone)
      })
      if (n < flares.length && Math.abs(x) < 101 && z < 245 && z > -2 && fire > 0.33) {
        const f = flares[n++]
        f.position.set(x, 2.2, z)
        f.material.opacity = fire * 0.77
      }
    })
    mechanism.commit()
    flares.forEach((f, i) => (f.visible = i < n))
    for (const l of layers) {
      l[4].instanceMatrix.needsUpdate = true
      l[4].instanceColor.needsUpdate = true
    }
  }
}
