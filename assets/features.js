let renderer

function loadRenderer() {
  renderer ??= import('./dotlottie.js').then(({ DotLottie }) => {
    DotLottie.setWasmUrl(new URL('./dotlottie-player.wasm', import.meta.url).href)
    return DotLottie
  })
  return renderer
}

function syncPlayback(canvas, player) {
  if (!player.isLoaded) return
  const { top, bottom } = canvas.getBoundingClientRect()
  if (!document.hidden && bottom > 0 && top < innerHeight) player.play()
  else player.pause()
}

const players = new Map()
const playback = new IntersectionObserver(entries => {
  for (const { target } of entries) syncPlayback(target, players.get(target))
})

const preload = new IntersectionObserver(entries => {
  for (const { target, isIntersecting } of entries) {
    if (!isIntersecting) continue
    preload.unobserve(target)
    loadRenderer().then(DotLottie => {
      const player = new DotLottie({
        canvas: target,
        src: new URL('./' + target.dataset.animation + '.lottie', import.meta.url).href,
        backgroundColor: '#ffffff',
        renderConfig: { freezeOnOffscreen: false },
        autoplay: true,
        loop: true
      })
      players.set(target, player)
      player.addEventListener('load', () => syncPlayback(target, player))
      playback.observe(target)
    }).catch(error => console.error('Could not load Teem animation', error))
  }
}, { rootMargin: '200px' })

for (const canvas of document.querySelectorAll('canvas[data-animation]')) preload.observe(canvas)

function syncVisiblePlayers() {
  for (const [canvas, player] of players) syncPlayback(canvas, player)
}

document.addEventListener('visibilitychange', syncVisiblePlayers)
window.addEventListener('pageshow', syncVisiblePlayers)
