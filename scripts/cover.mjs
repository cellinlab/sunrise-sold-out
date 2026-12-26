import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import {
  constants,
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  writeFileSync,
  renameSync,
  rmSync,
} from 'node:fs'
import { resolve, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { duration, title } from '../src/film.js'
import { formats, videoOptions } from './formats.mjs'
import { shots, cue, gain, frames, openingFrames } from './opening.mjs'

process.chdir(fileURLToPath(new URL('../', import.meta.url)))
const { name } = JSON.parse(readFileSync('package.json'))
const output = resolve(process.env.COVERS || 'out/v2/covers')
const masters = resolve(process.env.DEST || 'out/v2/master/delivery')
const seq = resolve(process.env.FRAMES || 'out/v2/master/seq')
const png = (n) => join(seq, String(n).padStart(5, '0') + '.png')
const fps = 24,
  time = openingFrames / fps
const intro = frames(duration * fps)
const ff = (...args) =>
  execFileSync('ffmpeg', ['-nostdin', '-n', '-v', 'error', '-xerror', ...args], { stdio: 'inherit' })
const hash = (file) => createHash('sha256').update(readFileSync(file)).digest('hex')
const variants = formats.filter(([format]) => !process.argv[2] || process.argv[2] === format)
if (!variants.length) throw Error('Expected HD or 4K')
const source = (id) => join(masters, name + '-' + id + '.mp4')
function check(file, width, seconds) {
  const probe = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-show_streams', '-of', 'json', file]))
  const v = probe.streams.find((s) => s.codec_type === 'video')
  const a = probe.streams.find((s) => s.codec_type === 'audio')
  if (
    !v ||
    !a ||
    v.width !== width ||
    v.height !== (width * 67) / 160 ||
    v.codec_name !== 'h264' ||
    v.avg_frame_rate !== '24/1' ||
    Number(v.nb_frames) !== seconds * fps ||
    a.sample_rate !== '48000' ||
    a.channels !== 2 ||
    [v, a].some((t) => Number(t.start_time) !== 0 || Math.abs(Number(t.duration) - seconds) > 0.001)
  )
    throw Error('Expected the original 24 fps film and matching 48 kHz soundtrack: ' + file)
}
for (const [id, width] of variants) check(source(id), width, duration)
for (const n of intro) if (!existsSync(png(n))) throw Error('Missing render frame ' + n)
if (existsSync(output)) throw Error('COVERS must point to a new folder')
mkdirSync(resolve(output, '..'), { recursive: true })
const stage = mkdtempSync(resolve(output, '..') + '/opening-')
const work = join(stage, 'scratch')
mkdirSync(work)
const frameName = (n) => join(work, String(n).padStart(2, '0') + '.png')
intro.forEach((n, i) => copyFileSync(png(n), frameName(i), constants.COPYFILE_FICLONE))
const stills = shots.map(({ start, length }, i) => {
  const file = name + '-cover-' + (i + 1) + '.jpg'
  ff('-i', png(start), '-frames:v', '1', '-q:v', '1', '-pix_fmt', 'yuvj444p', join(stage, file))
  return {
    file,
    start,
    length,
    seconds: start / fps,
    sourceSHA256: hash(png(start)),
    sha256: hash(join(stage, file)),
  }
})
const manifest = { name, fps, openingFrames, stills, masters: [] }
for (const [id, width, crf] of variants) {
  const prefix = join(work, 'prefix-' + id + '.mp4')
  const main = join(work, 'main-' + id + '.mp4')
  const movie = join(stage, name + '-' + id + '.mp4')
  ff(
    '-framerate',
    '24',
    '-i',
    join(work, '%02d.png'),
    '-frames:v',
    String(openingFrames),
    ...videoOptions(width, crf),
    prefix,
  )
  // Video-only files keep AAC encoder delay out of the concat timestamps.
  ff('-i', source(id), '-map', '0:v:0', '-c:v', 'copy', main)
  const list = join(work, id + '.ffconcat')
  writeFileSync(
    list,
    'ffconcat version 1.0\nfile prefix-' + id + '.mp4\nduration ' + time + '\nfile main-' + id + '.mp4\n',
  )
  const mix =
    '[1:a]atrim=start=' +
    cue +
    ':duration=' +
    time +
    ',asetpts=PTS-STARTPTS,volume=' +
    gain +
    'dB,afade=t=in:d=0.045,afade=t=out:st=' +
    (time - 0.32) +
    ':d=0.32[head];' +
    '[1:a]atrim=end_sample=' +
    duration * 48000 +
    ',asetpts=PTS-STARTPTS[main];[head][main]concat=n=2:v=0:a=1[mix]'
  ff(
    '-f',
    'concat',
    '-i',
    list,
    '-i',
    source(id),
    '-filter_complex',
    mix,
    '-map',
    '0:v:0',
    '-map',
    '[mix]',
    '-c:v',
    'copy',
    '-c:a',
    'aac',
    '-ar',
    '48000',
    '-b:a',
    '288k',
    '-metadata',
    'title=' + title,
    '-movflags',
    '+faststart',
    movie,
  )
  check(movie, width, duration + time)
  manifest.masters.push({ id, sourceSHA256: hash(source(id)), sha256: hash(movie) })
  console.log(title, id, secondsLabel(duration + time))
}
function secondsLabel(s) {
  return s + 's · ' + s * fps + ' frames'
}
writeFileSync(join(stage, 'frames.json'), JSON.stringify(manifest, null, 2) + '\n')
// All scratch files were created by this invocation. Keep them on failure.
rmSync(work, { recursive: true })
renameSync(stage, output)
