import * as T from 'three/webgpu'
import { createScene } from './scene.js'
import { duration, title, anchors } from './film.js'

async function boot() {
  const renderer = new T.WebGPURenderer({ antialias: false })
  document.body.prepend(renderer.domElement)
  await renderer.init()
  const native = typeof renderer.getHybridStats === 'function'
  const params = new URLSearchParams(location.search)
  const schedule = JSON.parse(import.meta.env.VITE_TIMES || '[]')
  const offline = import.meta.env.VITE_FILM_START !== undefined || schedule.length > 0
  const level = native ? 2 : innerWidth < 720 || params.get('detail') === 'low' ? 0 : 1
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(54, 1, 0.05, 10000)
  renderer.toneMapping = T.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1
  function resize() {
    camera.aspect = innerWidth / innerHeight
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(
      native ? 1 : Math.min(devicePixelRatio || 1, Math.sqrt(3300000 / (innerWidth * innerHeight))),
    )
    renderer.setSize(innerWidth, innerHeight)
  }
  resize()
  window.addEventListener('resize', resize)
  const film = await createScene({ renderer, scene, camera, native, level })
  let frame = 0,
    t = Number(params.get('t') || 0),
    last = performance.now(),
    paused = params.has('t'),
    snd = null
  const clamp = (x) => Math.min(duration, Math.max(0, x))
  const updateTime = (s) => {
    t = clamp(s)
    if (snd) snd.currentTime = t
    renderer.pass?.resetHistory?.()
  }
  const intro = document.getElementById('intro')
  const ready = () => {
    document.body.dataset.ready = 'true'
    intro.style.display = 'none'
  }
  if (!offline && !native && !params.has('t')) {
    paused = true
    intro.textContent = '▶  ' + title
    intro.onclick = () => {
      intro.blur()
      ready()
      toggle()
    }
  } else ready()
  function toggle() {
    ready()
    if (t >= duration - 0.02) {
      updateTime(0)
      paused = true
    }
    if (paused && !snd && !native) {
      snd = new Audio('./audio/score.m4a')
      snd.addEventListener('error', () => {
        snd = null
      })
      snd.currentTime = t
    }
    paused = !paused
    if (paused) snd?.pause()
    else
      snd?.play()?.catch(() => {
        snd = null
      })
  }
  if (!offline) {
    renderer.domElement.addEventListener('click', toggle)
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Space') {
        e.preventDefault()
        toggle()
      }
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') updateTime(t + (e.key === 'ArrowRight' ? 3 : -3))
      if (e.key === 'Home') updateTime(0)
      if (e.key?.toLowerCase() === 'm' && snd) {
        snd.muted = !snd.muted
        document.body.dataset.mute = String(snd.muted)
      }
      if (/^[1-5]$/.test(e.key)) updateTime(anchors[Number(e.key) - 1])
    })
  }
  renderer.setAnimationLoop(() => {
    const now = performance.now()
    if (schedule.length) {
      t = schedule[Math.min(frame, schedule.length - 1)]
      renderer.pass?.resetHistory?.()
    } else if (offline) t = Number(import.meta.env.VITE_FILM_START) + frame / 24
    else if (!paused) t = snd ? snd.currentTime : t + Math.min(0.1, (now - last) / 1000)
    last = now
    if ((t >= duration || snd?.ended) && !offline) {
      paused = true
      t = duration
    }
    camera.userData.filmTime = t
    film.update(t)
    if (film.draw) film.draw()
    else renderer.render(scene, camera)
    if (!native) {
      document.body.dataset.time = String(t)
      document.body.dataset.play = paused ? 'paused' : 'playing'
    }
    if (frame === 0 || frame === 2 || schedule.length || frame % 120 === 0) {
      const st = renderer.getHybridStats?.()
      console.log(
        'Cinema',
        JSON.stringify({
          level,
          frame,
          t,
          active: st?.active,
          reason: st?.rasterReason,
          triangles: st?.triangles,
          calls: renderer.info.render.drawCalls,
        }),
      )
      document.body.dataset.time = String(t)
    }
    frame++
  })
}
boot().catch((e) => {
  console.error(e)
  document.getElementById('intro').textContent = String(e)
})
