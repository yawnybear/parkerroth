// Wires prev/next buttons to each [data-carousel] row and disables them at the ends.
// A press moves by one card.
// Rows whose cards all fit get no controls: .carousel--scrollable (which reveals
// .carousel__controls, see carousel.css) is only set while the row overflows.
// Runs again whenever soft-navigation.js swaps in new page content.
const SCROLL_TOLERANCE = 2

function setupCarousel(carousel, signal) {
  const track = carousel.querySelector('[data-carousel-track]')
  const prev = carousel.querySelector('[data-carousel-prev]')
  const next = carousel.querySelector('[data-carousel-next]')
  if (!track || !prev || !next) return

  const update = () => {
    const maxScroll = track.scrollWidth - track.clientWidth
    carousel.classList.toggle('carousel--scrollable', maxScroll > SCROLL_TOLERANCE)
    prev.disabled = track.scrollLeft <= SCROLL_TOLERANCE
    next.disabled = track.scrollLeft >= maxScroll - SCROLL_TOLERANCE
  }

  const step = () => {
    const item = track.firstElementChild
    if (!item) return track.clientWidth
    return item.getBoundingClientRect().width + (parseFloat(getComputedStyle(track).columnGap) || 0)
  }

  prev.addEventListener('click', () => track.scrollBy({ left: -step() }), { signal })
  next.addEventListener('click', () => track.scrollBy({ left: step() }), { signal })
  track.addEventListener('scroll', update, { passive: true, signal })
  const resize = new ResizeObserver(update)
  resize.observe(track)
  signal.addEventListener('abort', () => resize.disconnect())
  update()
}

PageContent.onLoad((main, signal) => {
  main.querySelectorAll('[data-carousel]').forEach(carousel => setupCarousel(carousel, signal))
})
