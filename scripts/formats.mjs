export const formats = [
  ['4K', 3840, 15],
  ['HD', 1920, 18],
]
// Keep the title sequence and master compatible for a stream-copy splice.
export function videoOptions(width, crf) {
  const vf =
    'scale=' +
    width +
    ':-2:flags=lanczos:in_range=full:out_range=tv:out_color_matrix=bt709,format=yuv420p,setsar=1'

  return [
    '-vf',
    vf,
    '-c:v',
    'libx264',
    '-threads',
    '9',
    '-preset',
    'fast',
    '-crf',
    String(crf),
    '-g',
    '96',
    '-pix_fmt',
    'yuv420p',
    '-colorspace',
    'bt709',
    '-color_trc',
    'iec61966-2-1',
    '-color_primaries',
    'bt709',
    '-color_range',
    'tv',
  ]
}
