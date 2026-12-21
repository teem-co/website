import { DotLottie } from './dotlottie.js'

DotLottie.setWasmUrl(new URL('./dotlottie-player.wasm', import.meta.url).href)

for (const canvas of document.querySelectorAll('canvas[data-animation]')) {
  const player = new DotLottie({
    canvas,
    src: new URL('./' + canvas.dataset.animation + '.lottie', import.meta.url).href,
    backgroundColor: '#ffffff',
    renderConfig: { freezeOnOffscreen: false },
    autoplay: true,
    loop: true
  })

  // Loading, scrolling and restoring a cached page can happen in any order.
  function syncPlayback() {
    if (!player.isLoaded) return
    const bounds = canvas.getBoundingClientRect()
    const visible = !document.hidden && bounds.bottom > 0 && bounds.top < innerHeight
    if (visible) player.play()
    else player.pause()
  }

  player.addEventListener('load', syncPlayback)
  const observer = new IntersectionObserver(syncPlayback)
  observer.observe(canvas)
  document.addEventListener('visibilitychange', syncPlayback)
  window.addEventListener('pageshow', syncPlayback)
}
