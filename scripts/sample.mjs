import { spawnSync } from 'node:child_process'
import { existsSync, mkdirSync, readdirSync } from 'node:fs'
import { resolve, join } from 'node:path'
import { homedir } from 'node:os'
import { fileURLToPath } from 'node:url'
import { duration } from '../src/film.js'

const root = fileURLToPath(new URL('../', import.meta.url))
const cache = join(homedir(), 'Library', 'Caches', 'asia-rt')
const host = resolve(process.env.THREERT_ROOT || join(cache, 'engine'))
const env = { ...process.env }
if (!process.env.THREERT_ROOT && existsSync(join(cache, 'cargo', 'bin', 'cargo'))) {
  env.CARGO_HOME = join(cache, 'cargo')
  env.RUSTUP_HOME = join(cache, 'rust')
  env.PATH = env.CARGO_HOME + '/bin:' + env.PATH
}
const args = process.argv.slice(2)
const full = args[0] === '--sequence'
const start = full ? Number(args[1] ?? 0) : 0,
  end = full ? Number(args[2] ?? duration) : duration
const times = full ? [] : args.length ? args.map(Number) : [0, 7, 14, 21, 28, 35, 42, duration - 2]
if (!(start >= 0 && start < end && end <= duration) || !times.every((t) => t >= 0 && t <= duration))
  throw Error('Time out of range')
const size = env.SIZE || (full ? '3840x1608' : '1152x482')
const dest = resolve(root, env.FRAMES || (full ? 'out/v2/master/seq' : 'out/proof'))
if (full && existsSync(dest) && readdirSync(dest).some((x) => x.endsWith('.png')))
  throw Error('Choose an empty FRAMES directory')
mkdirSync(dest, { recursive: true })
const out = join(root, '.threert', full ? 'film-' + start : 'sample')
function run(c, a, cwd = root) {
  const p = spawnSync(c, a, { cwd, env, stdio: 'inherit' })
  if (p.error) throw p.error
  if (p.status !== 0) throw Error('Process exited with ' + (p.status ?? p.signal))
}
if (full) env.VITE_FILM_START = String(start)
else env.VITE_TIMES = JSON.stringify(times)
run(
  process.execPath,
  ['cli/threert.ts', 'build', 'desktop', '--renderer', 'hybrid', '--project', root, '--out', out],
  host,
)
run(join(out, 'threert-hybrid'), [
  '--sequence',
  dest,
  '--mode',
  'hybrid',
  '--live',
  '--denoiser',
  'temporal',
  '--ray-scale',
  env.RAY || '0.5',
  '--render-scale',
  '1',
  '--quality',
  'medium',
  '--size',
  size,
  '--frames',
  String(full ? Math.round((end - start) * 24) : times.length),
  '--timeout',
  '3600',
])
console.log('Sequence', dest)
