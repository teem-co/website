const image = document.querySelector('img[data-phone-slideshow]')

if (image) {
  const slides = Array.from({ length: 6 }, (_, index) => {
    const frame = index + 1
    const url = width => new URL('./phone-slides/' + frame + '-' + width + '.webp', import.meta.url).href
    const src = url(914)
    const srcset = [480, 720, 914].map(width => url(width) + ' ' + width + 'w').join(', ')
    const preload = index === 0 ? image : image.cloneNode(false)
    if (index > 0) {
      preload.decoding = 'async'
      preload.fetchPriority = 'low'
      preload.srcset = srcset
      preload.src = src
      preload.dataset.phoneFrame = String(frame)
    }
    return preload
  })

  let displayed = image
  let current = 0
  let timer
  let revision = 0
  let ready = false

  function schedule() {
    clearTimeout(timer)
    if (ready && !document.hidden) timer = setTimeout(() => advance(revision), 3000)
  }

  async function advance(expectedRevision) {
    const next = (current + 1) % slides.length
    const slide = slides[next]
    try {
      // Keep the current frame visible until the next bitmap is fully decoded.
      await slide.decode()
    } catch {
      if (revision === expectedRevision) schedule()
      return
    }
    if (document.hidden || revision !== expectedRevision) return
    displayed.replaceWith(slide)
    displayed = slide
    current = next
    schedule()
  }

  document.addEventListener('visibilitychange', () => {
    revision++
    schedule()
  })

  image.decode().then(() => {
    ready = true
    schedule()
  }).catch(console.error)
}
