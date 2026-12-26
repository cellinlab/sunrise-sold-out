import { chromium } from 'playwright-core'
import { preview } from 'vite'
import assert from 'node:assert/strict'
import { duration } from '../src/film.js'
import { mkdirSync } from 'node:fs'
const server = await preview({ preview: { port: 0, host: '127.0.0.1' } })
const browser = await chromium.launch({ channel: 'chrome', headless: true })
mkdirSync('out/browser', { recursive: true })
try {
  for (const [width, height] of [
    [1220, 510],
    [390, 844],
  ]) {
    const p = await browser.newPage({ viewport: { width, height }, hasTouch: width < 600 })
    const errors = []
    p.on('pageerror', (e) => errors.push(String(e)))
    p.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text())
    })
    await p.goto(server.resolvedUrls.local[0])
    await p.waitForSelector('body[data-time]', { state: 'attached', timeout: 90000 })
    await p.locator('#intro').click()
    await p.waitForFunction(() => Number(document.body.dataset.time) > 0.3)
    await p.keyboard.press('Space')
    await p.waitForFunction(() => document.body.dataset.play === 'paused')
    await p.keyboard.press('m')
    await p.waitForFunction(() => document.body.dataset.mute === 'true')
    await p.keyboard.press('ArrowRight')
    await p.waitForFunction(() => Number(document.body.dataset.time) > 3)
    await p.keyboard.press('3')
    await p.waitForFunction(() => Number(document.body.dataset.time) > 12)
    await p.screenshot({ path: 'out/browser/' + width + '.jpg' })
    await p.keyboard.press('Home')
    await p.waitForFunction(() => Number(document.body.dataset.time) === 0)
    await p.keyboard.press('5')
    await p.waitForFunction((t) => Number(document.body.dataset.time) > t - 11, duration)
    assert.deepEqual(errors, [])
    await p.close()
    console.log('Chromium OK', width, height)
  }
} finally {
  await browser.close()
  await server.close()
}
