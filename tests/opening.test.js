import test from 'node:test'
import assert from 'node:assert/strict'
import { shots, cue, openingFrames, frames } from '../scripts/opening.mjs'
import { duration } from '../src/film.js'
test('The three cover shots total 36 frames and the audio cue fits the film', () => {
  const sequence = frames(duration * 24)
  assert.equal(openingFrames, 36)
  assert.equal(sequence.length, 36)
  assert.equal(shots.length, 3)
  let offset = 0
  for (const { start, length } of shots) {
    assert.equal(sequence[offset], start)
    for (let i = 1; i < length; i++) assert.equal(sequence[offset + i] - sequence[offset + i - 1], 1)
    offset += length
  }
  assert.ok(cue >= 0 && cue + openingFrames / 24 <= duration)
  assert.throws(() => frames(shots[0].start), RangeError)
})
