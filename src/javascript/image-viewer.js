// Opens a project's images in place (see .project-detail__viewer in project-detail.css).
//
// Every grid image in a detail page is a link to "?image=N". Opening one replaces the
// body's content with that image and adds a breadcrumb level, its number ("Product /
// Project / 2"); the project crumb and the X step back out to the project.
// The URL is kept in sync, so back/forward and shared links work (without JS the link
// reloads to the same page). Changes morph the image between its container and the
// viewer with a same-document view transition where supported.
// While an image is open, the previous / next buttons beside the X step through the
// project's images, in place of any that step between projects. A step takes the open
// image's place in the history (Back still returns to the project) and swaps without a
// morph, so it can be pressed repeatedly.
// Runs again whenever soft-navigation.js swaps in new page content.
PageContent.onLoad((main, signal) => {
  const VT_NAME = 'project-image'
  const body = main.querySelector('.project-detail__body')
  const crumbs = main.querySelector('.project-detail .breadcrumbs')
  if (!body || !crumbs) return

  const sources = [...body.querySelectorAll('[data-image-index]')]
  if (!sources.length) return

  const stepperGroup = main.querySelector('[data-image-steppers]')
  const pageStepperGroup = main.querySelector('[data-page-steppers]')
  const steppers = [...main.querySelectorAll('[data-image-step]')]
  const closeLink = main.querySelector('[data-close]')
  const closeHref = closeLink?.getAttribute('href')
  const projectCrumbs = crumbs.innerHTML
  const projectTitle = crumbs.querySelector('[aria-current]')?.textContent.trim() ?? document.title
  const projectHref = location.pathname.split('/').pop() || 'index.html'

  let viewer = null
  let current = null
  let target = null // the image asked for: ahead of current until a transition has rendered it
  let transition = null
  let updatePending = false
  let closing = false // waiting for history.back()
  // Scroll position of the project content, restored when stepping back out
  const scroller = body.closest('.app-body') ?? document.scrollingElement
  let projectScroll = 0

  const imageFromUrl = () => {
    const n = parseInt(new URLSearchParams(location.search).get('image'), 10)
    return sources.some(s => Number(s.dataset.imageIndex) === n) ? n : null
  }
  const sourceFor = n => sources.find(s => Number(s.dataset.imageIndex) === n)
  const containerOf = link => link.firstElementChild ?? link

  // The image a stepper leads to, or undefined at either end
  const neighbour = (n, step) => {
    const i = sources.findIndex(s => Number(s.dataset.imageIndex) === n)
    return sources[i + (step === 'next' ? 1 : -1)]
  }

  function updateSteppers(n) {
    const focused = document.activeElement
    if (stepperGroup) stepperGroup.hidden = n === null
    if (pageStepperGroup) pageStepperGroup.hidden = n !== null
    steppers.forEach(button => {
      const to = n === null ? null : neighbour(n, button.dataset.imageStep)
      button.disabled = !to
      if (to?.dataset.imageSrc) new Image().src = to.dataset.imageSrc // ready for the next press
    })
    // The focused button reached its end: keep focus in the pair
    if (focused?.disabled && steppers.includes(focused)) steppers.find(b => !b.disabled)?.focus({ preventScroll: true })
  }

  // The X closes the open image; with none open, it closes the project. A page with
  // nothing to close (About) has no href on its X, which hides until an image is open.
  function updateClose(n) {
    if (!closeLink) return
    const href = n === null ? closeHref : projectHref
    if (href) closeLink.setAttribute('href', href)
    else closeLink.removeAttribute('href')
    closeLink.hidden = !href
    closeLink.setAttribute('aria-label', n === null ? 'Close' : 'Close image')
  }

  function render(n) {
    const wasOpen = current !== null
    updateSteppers(n)
    updateClose(n)
    viewer?.remove()
    viewer = null
    current = target = n

    if (n === null) {
      body.classList.remove('project-detail__body--viewing')
      crumbs.innerHTML = projectCrumbs
      if (wasOpen) scroller.scrollTop = projectScroll
      return
    }

    if (!wasOpen) projectScroll = scroller.scrollTop

    // Lay the content out again to measure the container (hidden while an image is open)
    body.classList.remove('project-detail__body--viewing')
    const source = containerOf(sourceFor(n))
    const box = source.getBoundingClientRect()
    // A photo opens at its own shape; a placeholder at its container's
    const { imageSrc, imageRatio } = sourceFor(n).dataset
    const ratio = Number(imageRatio) || (box.width && box.height ? box.width / box.height : 1)

    viewer = document.createElement('div')
    viewer.className = 'project-detail__viewer'
    const image = document.createElement('div')
    image.className = 'project-detail__viewer-image'
    image.style.setProperty('--_project-detail-viewer-ratio', ratio.toFixed(4))
    image.setAttribute('role', 'img')
    image.setAttribute('aria-label', `${projectTitle}, image ${n}`)
    // Keep any real content (e.g. an image) from the source container
    image.append(...[...source.children].map(child => child.cloneNode(true)))
    // The thumbnail shows until the large photo has loaded
    const photo = imageSrc && image.querySelector('img')
    if (photo) {
      photo.className = 'project-detail__viewer-photo'
      photo.loading = 'eager'
      photo.decoding = 'sync' // painted before a transition captures it
      const large = new Image()
      large.src = imageSrc
      if (large.complete) photo.src = imageSrc
      else large.onload = () => { photo.src = imageSrc }
    }
    viewer.append(image)
    body.append(viewer)
    body.classList.add('project-detail__body--viewing')

    // Keep the page's trail (e.g. "Product / Project"), turn the current crumb
    // into a link back to the project, and add the image as the new current level
    crumbs.innerHTML = projectCrumbs
    const projectCrumb = crumbs.querySelector('[aria-current]')
    const projectLink = document.createElement('a')
    projectLink.className = 'breadcrumbs__link'
    projectLink.href = projectHref
    projectLink.textContent = projectTitle
    projectCrumb.replaceWith(projectLink)
    crumbs.insertAdjacentHTML('beforeend', `
      <span class="breadcrumbs__separator" aria-hidden="true">/</span>
      <span class="breadcrumbs__text" aria-current="page">${n}</span>`)
    // Start the opened image at the top of the page so the header stays attached
    // (not floating) and the image begins right under it. This runs inside the view
    // transition, so the thumbnail morphs straight into place.
    scroller.scrollTop = 0
  }

  const clearNames = () => {
    body.querySelectorAll('[style*="view-transition-name"]').forEach(el => { el.style.viewTransitionName = '' })
  }

  // Morph between the image's container and the viewer
  function transitionTo(n) {
    if (n === target) return
    target = n
    if (updatePending) return // about to render: it picks up the new target
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!document.startViewTransition || reduced || document.hidden) return render(n)

    const previous = current
    // Opening: thumbnail -> viewer. Closing: viewer -> the thumbnail it came from.
    const from = previous === null ? containerOf(sourceFor(n)) : viewer.firstElementChild
    clearNames()
    from.style.viewTransitionName = VT_NAME
    // Lets page-transitions.css keep the body as one container that only swaps content
    document.documentElement.dataset.imageTransition = n === null ? 'close' : 'open'
    const before = PageContent.morphBox(body)
    PageContent.holdFooter()
    updatePending = true
    const started = transition = document.startViewTransition(() => {
      updatePending = false
      if (signal.aborted || target === previous) return // left the page, or changed back
      from.style.viewTransitionName = ''
      render(target)
      PageContent.holdFooter()
      PageContent.keepMorphOnScreen(started, before, PageContent.morphBox(body))
      const to = target === null ? containerOf(sourceFor(previous)) : viewer.firstElementChild
      to.style.viewTransitionName = VT_NAME
    })
    started.ready.catch(() => {}) // the animation was skipped
    started.finished.catch(reportError).finally(() => {
      if (transition !== started) return // a newer one is using the names
      transition = null
      clearNames()
      delete document.documentElement.dataset.imageTransition
    })
  }

  function go(n) {
    if (n === target) return
    history.pushState({ ...history.state, image: n, openedFromProject: n !== null }, '', n === null ? projectHref : `?image=${n}`)
    transitionTo(n)
  }

  // Open an image
  body.addEventListener('click', event => {
    const link = event.target.closest('[data-image-index]')
    if (!link || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return
    event.preventDefault()
    go(Number(link.dataset.imageIndex))
  }, { signal })

  // Step to the previous / next image
  steppers.forEach(button => button.addEventListener('click', () => {
    if (current === null || target === null || closing) return
    const to = neighbour(current, button.dataset.imageStep)
    if (!to) return
    const n = Number(to.dataset.imageIndex)
    history.replaceState({ ...history.state, image: n }, '', `?image=${n}`)
    render(n)
  }, { signal }))

  // Close the image with the X. Opened from the project, that is the history entry before
  // it; opened directly (a shared link), the project takes the image's place.
  closeLink?.addEventListener('click', event => {
    if (current === null) return
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return
    event.preventDefault()
    if (closing || target === null) return // pressed again: one step back is enough
    if (history.state?.openedFromProject) {
      closing = true
      return history.back()
    }
    history.replaceState({ ...history.state, image: null }, '', projectHref)
    transitionTo(null)
  }, { signal })

  // Step back out to the project via its crumb (only while an image is open).
  // The category crumb is a normal link.
  crumbs.addEventListener('click', event => {
    if (current === null) return
    const link = event.target.closest('a')
    if (!link || link.getAttribute('href') !== projectHref) return
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return
    event.preventDefault()
    go(null)
  }, { signal })

  // Back / forward between this project's images (other pages are soft-navigation.js's)
  window.addEventListener('popstate', () => {
    closing = false
    if ((location.pathname.split('/').pop() || 'index.html') === projectHref) transitionTo(imageFromUrl())
  }, { signal })

  // Deep link (?image=N) on load: show it straight away, no transition
  const initial = imageFromUrl()
  if (initial !== null) render(initial)
})
