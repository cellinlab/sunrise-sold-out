import { formats, videoOptions } from './formats.mjs'
import { spawnSync } from 'node:child_process'
import { mkdirSync, readdirSync, statSync, readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join } from 'node:path'
import { duration, title } from '../src/film.js'

process.chdir(fileURLToPath(new URL('../', import.meta.url)))
const { name } = JSON.parse(readFileSync('package.json', 'utf8'))
const folder = process.env.FRAMES || 'out/v2/master/seq'
const dest = process.env.DEST || 'out/v2/master/delivery'
const frames = readdirSync(folder)
  .filter((file) => file.endsWith('.png'))
  .sort()
if (
  frames.length !== 24 * duration ||
  frames.some((f, i) => f !== String(i).padStart(5, '0') + '.png' || statSync(join(folder, f)).size < 1000)
)
  throw Error('Expected a complete 24 fps PNG sequence, starting from 00000.png')
mkdirSync(dest, { recursive: true })
const opts = ['-framerate', '24', '-i', join(folder, '%05d.png'), '-i', 'public/audio/score.m4a']
for (const [id, width, crf] of formats) {
  if (process.argv[2] && process.argv[2] !== id) continue
  const encoded = spawnSync(
    'ffmpeg',
    [
      '-n',
      '-v',
      'error',
      '-xerror',
      '-nostdin',
      ...opts,
      '-map',
      '0:v:0',
      '-map',
      '1:a:0',
      '-c:a',
      'copy',
      ...videoOptions(width, crf),
      '-movflags',
      '+faststart',
      '-metadata',
      'title=' + title,
      join(dest, name + '-' + id + '.mp4'),
    ],
    { stdio: 'inherit' },
  )
  if (encoded.status !== 0) throw Error('Could not encode ' + id)
  console.log(title, id, 'OK')
}
