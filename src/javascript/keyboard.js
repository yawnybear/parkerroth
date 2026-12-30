// Keyboard shortcuts. Each presses a button that is already on the page:
// - Escape steps back one level in the breadcrumb, with the X: an open image closes to its
//   project (image-viewer.js), and a project or photo to its section's page
// - Left and right arrows press the < and > buttons: through a project's images while one is
//   open, otherwise through the gallery the page belongs to
// While the mobile menu is open the keys are left alone (the browser closes it on Escape).
;(() => {
  const STEPS = { ArrowLeft: 'prev', ArrowRight: 'next' }

  const buttonFor = key => {
    const main = document.querySelector('.page-content__main')
    if (key === 'Escape') return main?.querySelector('[data-close]')
    const step = STEPS[key]
    return step && main?.querySelector(
      `[data-image-steppers]:not([hidden]) [data-image-step="${step}"], [data-page-steppers]:not([hidden]) [data-page-step="${step}"]`)
  }

  document.addEventListener('keydown', event => {
    if (event.defaultPrevented || event.isComposing) return
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    if (event.key === 'Escape' && event.repeat) return
    if (document.querySelector('[popover]:popover-open')) return
    const button = buttonFor(event.key)
    if (!button) return
    event.preventDefault()
    button.click() // does nothing on a disabled button, at either end
  })
})()
