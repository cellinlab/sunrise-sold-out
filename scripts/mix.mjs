import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import { duration } from '../src/film.js'
import { fileURLToPath } from 'node:url'
process.chdir(fileURLToPath(new URL('../', import.meta.url)))
const info = {
  key: 'sun',
  music: '0.71+2.3*clip((21-t)/6,0,1)+1.0*clip((t-48.5)/.65,0,1)',
  cues: [
    [0, 0.1, 4.82, 29, 0.9, 0.22],
    [0, 5.08, 10.89, 27, 0.65, 1.3],
    [5.24, 11.68, 16.88, -3, 1.38, 0.5],
    [8, 5.25, 10.8, 31, 0.67, 1],
    [8.7, 11.1, 16.88, 4, 0.72, 1],
    [15.4, 11.82, 16.9, 5, 0.86, 0.7],
    [19.65, 11.32, 16.95, 6, 1, 0.2],
    [25.74, 17.07, 23.35, -5, 0.94, 1.3],
    [29.6, 17.32, 23.45, -7, 0.77, 1.1],
    [34.7, 11.45, 16.92, 6, 0.83, 0.35],
    [40.1, 17.36, 23.45, -12, 1.52, 0.38],
    [48.62, 5.09, 10.53, 26, 1, 0.7],
    [49.36, 23.46, 24.83, -6, 1, 0.3],
    [50, 0.23, 4.3, 30, 1.1, 0.28],
  ],
}
// Original music, location effects and (on Lunar Surgery) a dry intercom take.
// These local stems are optional. The playable mix ships with the film.
const tracks = [info.key, info.key + 'fx']
// Close perspective foley, in seconds. Pitch changes also scale the tail.
const detail = tracks.length
tracks.push('glass')
const near = [
  [0.23, 0.1, 3.85, 27, 0.88, 0.48, 'highpass=f=380'],
  [5.69, 9.27, 10.65, -8, 0.65, 0.24, 'lowpass=f=1700'],
  [25.38, 4.1, 8.63, 0, 1.05, 0.65, 'extrastereo=m=1.32'],
  [27.33, 9.18, 10.87, -1, 0.59, 0.3, 'pan=stereo|c0=0.42*c0|c1=c1'],
  [29.51, 4.15, 8.88, -3, 0.77, 1, 'extrastereo=m=1.7'],
  [31.16, 11, 12.55, -1, 0.72, 0.46, 'pan=stereo|c0=c0|c1=0.63*c1'],
  [36.65, 4.05, 8.55, -5, 0.59, 1.2, 'lowpass=f=680'],
  [48.73, 11.15, 12.4, -4, 1.16, 0.22],
]
const inputs = tracks.flatMap((key) => ['-i', 'out/stems/' + key + '.wav'])
const filters = [],
  layers = []
function layer(index, filter) {
  const name = 's' + layers.length
  filters.push('[' + index + ':a]' + filter + '[' + name + ']')
  layers.push('[' + name + ']')
}
layer(
  0,
  "volume='" + info.music + "':eval=frame,afade=t=in:d=0.1,afade=t=out:st=" + (duration - 0.65) + ':d=0.63',
)
function spot(index, [at, from, to, db, rate = 1, fade = 0.19, fx = '']) {
  const n = (to - from) / rate
  const envelope = 'afade=t=in:d=' + Math.min(0.05, fade / 2) + ',afade=t=out:st=' + (n - fade) + ':d=' + fade
  layer(
    index,
    'atrim=start=' +
      from +
      ':end=' +
      to +
      ',asetpts=PTS-STARTPTS,asetrate=' +
      Math.round(48000 * rate) +
      ',aresample=48000,' +
      (fx ? fx + ',' : '') +
      'volume=' +
      db +
      'dB,' +
      envelope +
      ',adelay=' +
      Math.round(at * 1000) +
      ':all=1',
  )
}
for (const cue of info.cues) spot(1, cue)
for (const cue of near) spot(detail, cue)
filters.push(
  layers.join('') +
    'amix=inputs=' +
    layers.length +
    ':normalize=0:duration=first,highpass=f=22,volume=1dB,alimiter=limit=0.8:attack=4:release=130:level=false:latency=true,atrim=duration=' +
    duration +
    '[mix]',
)
const out = process.argv[2] || 'public/audio/score.m4a'
if (existsSync(out)) throw Error('Output exists. Choose a new filename.')
const p = spawnSync(
  'ffmpeg',
  [
    '-nostdin',
    '-n',
    '-v',
    'error',
    ...inputs,
    '-filter_complex',
    filters.join(';'),
    '-map',
    '[mix]',
    '-c:a',
    'aac',
    '-b:a',
    '288k',
    '-ar',
    '48000',
    '-movflags',
    '+faststart',
    out,
  ],
  { stdio: 'inherit' },
)
if (p.status !== 0) process.exit(1)
const probe = spawnSync(
  'ffprobe',
  ['-v', 'error', '-select_streams', 'a:0', '-show_entries', 'stream=duration', '-of', 'csv=p=0', out],
  { encoding: 'utf8' },
)
if (probe.status !== 0 || !(Math.abs(Number(probe.stdout) - duration) < 1 / 240))
  throw Error('Mix length must match the picture')
