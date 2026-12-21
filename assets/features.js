import { DotLottie, DotLottieWorker } from './dotlottie.js'

const originalWasmUrl = new URL('./dotlottie-player.wasm', import.meta.url).href

async function prepareEngine() {
  let wasmUrl = originalWasmUrl
  if (typeof DecompressionStream === 'function') {
    try {
      const response = await fetch(new URL('./dotlottie-player.wasm.gz', import.meta.url))
      if (!response.ok) throw new Error('Could not download Teem animation engine')
      const stream = response.body.pipeThrough(new DecompressionStream('gzip'))
      const bytes = await new Response(stream).arrayBuffer()
      wasmUrl = URL.createObjectURL(new Blob([bytes], { type: 'application/wasm' }))
    } catch (error) {
      console.warn('Using the uncompressed animation engine', error)
    }
  }
  DotLottie.setWasmUrl(wasmUrl)
  DotLottieWorker.setWasmUrl(wasmUrl)
}

const engineReady = prepareEngine()

const useWorker = typeof OffscreenCanvas !== 'undefined' &&
  typeof HTMLCanvasElement.prototype.transferControlToOffscreen === 'function'
const entries = Array.from(document.querySelectorAll('canvas[data-animation]'), canvas => ({
  canvas,
  player: null,
  // Start every download immediately, independently of scrolling and player creation.
  data: fetch(new URL('./' + canvas.dataset.animation + '.lottie', import.meta.url))
    .then(response => {
      if (!response.ok) throw new Error('Could not download Teem animation')
      return response.arrayBuffer()
    })
}))

// Each download is reported by initializeAll, even if it fails before its turn.
for (const entry of entries) entry.data.catch(() => {})

function syncPlayback(entry) {
  const player = entry.player
  if (!player?.isLoaded) return
  const { top, bottom } = entry.canvas.getBoundingClientRect()
  const visible = !document.hidden && bottom > 0 && top < innerHeight
  Promise.resolve(visible ? player.play() : player.pause()).catch(console.error)
}

const observed = new WeakMap()
const visibility = new IntersectionObserver(records => {
  for (const { target } of records) syncPlayback(observed.get(target))
})

function prepare(entry, data, worker) {
  return new Promise((resolve, reject) => {
    const Player = worker ? DotLottieWorker : DotLottie
    const player = new Player({
      canvas: entry.canvas,
      data,
      backgroundColor: '#ffffff',
      renderConfig: { freezeOnOffscreen: false },
      autoplay: false,
      loop: true,
      ...(worker ? { workerId: 'teem-features' } : {})
    })
    entry.player = player
    const timeout = setTimeout(() => reject(new Error('Animation initialization timed out')), 45000)
    player.addEventListener('loadError', event => {
      clearTimeout(timeout)
      reject(event.error || new Error('Animation initialization failed'))
    })
    player.addEventListener('load', () => {
      clearTimeout(timeout)
      entry.canvas.dataset.renderer = worker ? "worker" : "main"
      observed.set(entry.canvas, entry)
      visibility.observe(entry.canvas)
      syncPlayback(entry)
      resolve()
    })
  })
}

async function initialize(entry) {
  const [data] = await Promise.all([entry.data, engineReady])
  try {
    await prepare(entry, data, useWorker)
  } catch (error) {
    if (!useWorker) throw error
    await Promise.resolve(entry.player?.destroy()).catch(console.error)
    // An OffscreenCanvas transfer cannot be reversed. Replace only its canvas on fallback.
    const replacement = entry.canvas.cloneNode()
    entry.canvas.replaceWith(replacement)
    entry.canvas = replacement
    await prepare(entry, data, false)
  }
}

async function initializeAll() {
  for (const entry of entries) {
    await initialize(entry).catch(console.error)
    // Give input and layout a turn between players, including on the main-thread fallback.
    await new Promise(resolve => setTimeout(resolve, 0))
  }
}

function syncAll() {
  for (const entry of entries) syncPlayback(entry)
}

document.addEventListener('visibilitychange', syncAll)
window.addEventListener('pageshow', syncAll)
initializeAll()
