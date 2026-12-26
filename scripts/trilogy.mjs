// Assemble the three covered exports from a single directory, retaining their video packets.
import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs'
import { join, resolve } from 'node:path'
const films = [
  ['sunrise-sold-out', '日出已售罄', 55.5],
  ['lunar-surgery', '给月亮做手术', 53.5],
  ['sky-whalefall', '鲸落', 57.5],
]
if (!process.argv[2]) throw Error('Pass the directory holding all six covered MP4 files')
const root = resolve(process.argv[2])
const ff = (...args) =>
  execFileSync('ffmpeg', ['-nostdin', '-n', '-v', 'error', '-xerror', ...args], { stdio: 'inherit' })
const tmp = mkdtempSync(join(root, 'trilogy-'))
const meta = join(tmp, 'chapters.txt')
let time = 0
const chapters = films.map(([, title, seconds]) => {
  const start = time
  time += seconds * 1000
  return ['[CHAPTER]', 'TIMEBASE=1/1000', 'START=' + start, 'END=' + time, 'title=' + title].join('\n')
})
writeFileSync(meta, [';FFMETADATA1', 'title=三部科幻短片 · 封面版', ...chapters, ''].join('\n'))
for (const res of ['HD', '4K']) {
  const target = join(root, 'trilogy-' + res + '.mp4')
  if (existsSync(target)) throw Error('Output already exists: ' + target)
  const input = [],
    list = ['ffconcat version 1.0'],
    tracks = []
  films.forEach(([id, , s], k) => {
    const file = join(root, id + '-' + res + '.mp4')
    const info = JSON.parse(execFileSync('ffprobe', ['-v', 'error', '-of', 'json', '-show_streams', file]))
    const v = info.streams.find((x) => x.codec_type === 'video')
    if (
      v.avg_frame_rate !== '24/1' ||
      Number(v.nb_frames) !== s * 24 ||
      v.width !== (res === 'HD' ? 1920 : 3840)
    )
      throw Error('Wrong cut: ' + file)
    const name = res + k + '.mp4'
    ff('-i', file, '-map', '0:v:0', '-c:v', 'copy', join(tmp, name))
    list.push('file ' + name, 'duration ' + s)
    input.push('-i', file)
    tracks.push('[' + (k + 1) + ':a]atrim=end_sample=' + s * 48000 + ',asetpts=PTS-STARTPTS[a' + k + ']')
  })
  const index = join(tmp, res + '.ffconcat')
  writeFileSync(index, list.join('\n') + '\n')
  tracks.push('[a0][a1][a2]concat=n=3:v=0:a=1[mix]')
  ff(
    '-f',
    'concat',
    '-i',
    index,
    ...input,
    '-i',
    meta,
    '-filter_complex',
    tracks.join(';'),
    '-map',
    '0:v:0',
    '-map',
    '[mix]',
    '-map_metadata',
    '4',
    '-map_chapters',
    '4',
    '-movflags',
    '+faststart',
    '-c:v',
    'copy',
    '-c:a',
    'aac',
    '-b:a',
    '288k',
    target,
  )
  console.log(res, time / 1000, 'seconds')
}
rmSync(tmp, { recursive: true })
