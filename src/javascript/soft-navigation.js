// Opens pages without a full page load. Clicking a link to another page in the same
// section (a card, a photo tile, the X, a breadcrumb) fetches that page and swaps in
// only its <main>; the side panel and footer stay mounted. The address bar, title and
// back/forward stay in sync, and the card ⇄ detail morph runs as a same-document view
// transition (same names and CSS as the cross-document one, see page-transitions.css).
//
// Links to another section (the nav changes) and anything that fails to fetch fall
// back to a normal navigation, so every page still works on its own and without JS.
//
// Page behaviours register through PageContent.onLoad(setup): setup(main, signal) runs
// for the current page right away and again after every swap. The signal aborts when
// that content is swapped out, so listeners and observers tied to it can be removed.
// Load this script first (deferred) so the other scripts can register.
;(() => {
  const MAIN = '.page-content__main'
  const CARD_SELECTOR = 'a.card, a.media-grid__link'
  const VT_NAME = 'project-detail'

  const main = document.querySelector(MAIN)
  const setups = []
  let content = new AbortController()

  // One behaviour failing mustn't stop the others, or the page change
  const run = setup => {
    try { setup(main, content.signal) } catch (error) { reportError(error) }
  }

  // A project's panel can reach thousands of pixels past the screen, and morphing all of it
  // spends the animation on travel nobody sees. This morphs between the parts on screen
  // instead, and holds each snapshot where it was. before, after: from morphBox.
  const MORPH_MARGIN = 32 // the panel's corner radius, to keep cut corners out of sight
  const morphBox = el => {
    const { top, bottom, left, width, height } = el.getBoundingClientRect()
    const header = el.closest('.project-detail')?.querySelector('.content-header')
    return { top, bottom, left, width, height, headerTop: header?.getBoundingClientRect().top }
  }
  // The positions go to the panel-morph keyframes (page-transitions.css) as properties on
  // <html>. Call while the transition swaps the content, so they apply from its first frame.
  let morphOwner = null
  const morphProperties = new Set()
  const setMorphProperty = (name, value, unit = 'px') => {
    morphProperties.add(name)
    document.documentElement.style.setProperty(name, `${value}${unit}`)
  }
  const clearMorph = () => {
    morphOwner = null
    delete document.documentElement.dataset.panelMorph
    morphProperties.forEach(name => document.documentElement.style.removeProperty(name))
    morphProperties.clear()
  }
  function keepMorphOnScreen(transition, before, after) {
    clearMorph()
    const visible = box => {
      const top = Math.max(box.top, -MORPH_MARGIN)
      return { top, left: box.left, width: box.width, height: Math.min(box.bottom, innerHeight + MORPH_MARGIN) - top }
    }
    const from = visible(before)
    const to = visible(after)
    if (from.height === before.height && to.height === after.height) return
    if (from.height <= 0 || to.height <= 0) return

    morphOwner = transition
    Object.entries({ from, to }).forEach(([end, box]) => {
      Object.entries(box).forEach(([side, value]) => setMorphProperty(`--panel-morph-${end}-${side}`, value))
    })
    setMorphProperty('--panel-morph-old-shift', before.top - from.top)
    setMorphProperty('--panel-morph-new-shift', after.top - to.top)
    // The same, for a snapshot scaled to the panel's width
    setMorphProperty('--panel-morph-old-scroll', 100 * (before.top - from.top) / before.width, '%')
    setMorphProperty('--panel-morph-new-scroll', 100 * (after.top - to.top) / after.width, '%')
    document.documentElement.dataset.panelMorph = ''

    // Snapshots can be placed from above the page's own top (under a phone's browser bar):
    // the browser places the header itself, so any difference shows there
    transition.ready.then(() => {
      const header = getComputedStyle(document.documentElement, '::view-transition-group(project-detail-header)')
      const headerTop = before.headerTop ?? after.headerTop
      if (morphOwner !== transition || header.transform === 'none' || headerTop === undefined) return
      const offset = new DOMMatrix(header.transform).f - headerTop
      if (Math.abs(offset) > 1) setMorphProperty('--panel-morph-offset', offset)
    }).catch(() => {})
    transition.finished.catch(() => {}).then(() => { if (morphOwner === transition) clearMorph() })
  }

  // The footer fades where it is. Captured on both pages it would slide between them, so it
  // is only named on the side where it is on screen. Call before a transition, and in it.
  const footer = document.querySelector('.site-footer')
  const holdFooter = () => {
    if (footer) footer.style.viewTransitionName = footer.getBoundingClientRect().top < innerHeight ? '' : 'none'
  }

  window.PageContent = {
    onLoad(setup) {
      setups.push(setup)
      if (main) run(setup)
    },
    morphBox,
    keepMorphOnScreen,
    holdFooter,
  }
  if (!main) return

  const pathOf = url => new URL(url, location.href).pathname
  const sectionOf = doc => doc.querySelector('.nav-item--active')?.getAttribute('href') ?? null
  const section = sectionOf(document)
  let currentPath = pathOf(location.href)

  main.tabIndex = -1 // focus target after a swap

  // ---- Fetching ------------------------------------------------------------
  // One request per page, kept for the visit. The current page is seeded from the DOM
  // (before other scripts change it), so going back to it needs no request at all.
  const pages = new Map()
  const LOAD_TIMEOUT = 8000 // then the browser loads the page itself, and shows its progress
  const snapshot = (doc, m) => ({
    title: doc.title,
    html: m.innerHTML,
    section: sectionOf(doc),
    picture: m.querySelector('img.project-detail__hero, .video-embed__poster')?.getAttribute('src'),
  })
  const pristine = main.cloneNode(true)
  // page-transitions.js may already have named a card for the arriving transition
  pristine.querySelectorAll('[data-vt-named]').forEach(el => {
    el.style.viewTransitionName = ''
    if (!el.getAttribute('style')) el.removeAttribute('style')
    delete el.dataset.vtNamed
  })
  pages.set(currentPath, Promise.resolve(snapshot(document, pristine)))

  const load = url => {
    const path = pathOf(url)
    if (!pages.has(path)) {
      const page = fetch(path, { credentials: 'same-origin', signal: AbortSignal.timeout(LOAD_TIMEOUT) })
        .then(res => { if (!res.ok) throw new Error(res.status); return res.text() })
        .then(text => {
          const doc = new DOMParser().parseFromString(text, 'text/html')
          const m = doc.querySelector(MAIN)
          if (!m) throw new Error('no main')
          return snapshot(doc, m)
        })
      page.catch(() => pages.delete(path)) // retry next time
      pages.set(path, page)
    }
    return pages.get(path)
  }

  // A link this script handles: same origin, another .html page, opened in this tab
  const eligible = a => {
    if (!a || (a.target && a.target !== '_self') || a.hasAttribute('download')) return null
    const url = new URL(a.href, location.href)
    if (url.origin !== location.origin) return null
    if (!/(\.html|\/)$/.test(url.pathname)) return null
    if (url.pathname === currentPath) return null // same page (e.g. ?image=N), left to its own script
    return url.href
  }

  // ---- Positions -----------------------------------------------------------
  // Each history entry gets a key; leaving an entry saves its page scroll and carousel
  // offsets under that key, and coming back to it (back/forward) restores them.
  // Closing a page (X, breadcrumb) back to the page it was opened from restores that
  // page's position too, so you land where you were in the gallery.
  const scroller = document.querySelector('.app-body') ?? document.scrollingElement
  const positions = new Map()
  const newKey = () => Math.random().toString(36).slice(2)
  let entryKey = history.state?.key ?? newKey()
  let previous = null // the entry last left: { path, key }
  history.replaceState({ ...history.state, key: entryKey }, '')

  const tracks = () => [...main.querySelectorAll('[data-carousel-track]')]
  const savePosition = () => positions.set(entryKey, {
    top: scroller.scrollTop,
    tracks: tracks().map(t => t.scrollLeft),
  })
  const restorePosition = saved => {
    scroller.scrollTo({ top: saved?.top ?? 0, behavior: 'instant' })
    if (saved) tracks().forEach((t, i) => t.scrollTo({ left: saved.tracks[i] ?? 0, behavior: 'instant' }))
  }

  // ---- Swapping ------------------------------------------------------------
  // The card in the content of page `base` that links to `path`. Hrefs resolve against
  // that page, not location: on back/forward the address bar has already changed.
  const cardFor = (path, base) => [...main.querySelectorAll(CARD_SELECTOR)]
    .find(a => new URL(a.getAttribute('href'), new URL(base, location.href)).pathname === path)
  // Brings a card back into view when the page, or its row, is scrolled past it (e.g. after
  // stepping through a gallery's photos)
  const reveal = card => {
    const spot = card.getBoundingClientRect()
    const page = scroller.getBoundingClientRect()
    if (spot.bottom <= page.top || spot.top >= page.bottom) {
      const middle = (spot.top + spot.bottom - page.top - page.bottom) / 2
      scroller.scrollBy({ top: middle, behavior: 'instant' })
    }
    const track = card.closest('[data-carousel-track]')
    if (!track) return
    const box = card.getBoundingClientRect()
    const view = track.getBoundingClientRect()
    if (box.right > view.left && box.left < view.right) return
    const inset = parseFloat(getComputedStyle(track).paddingInlineStart) || 0
    track.scrollTo({ left: track.scrollLeft + box.left - view.left - inset, behavior: 'instant' })
  }

  // ---- Morphing ------------------------------------------------------------
  // The card in a morph takes the detail page's name. Only one element can have it, or the
  // browser drops the transition, so naming a card always lets go of the last one.
  // (data-vt-named: page-transitions.js clears it too, before a full page load.)
  const named = {}
  const nameElement = (name, el = null) => {
    if (named[name]) {
      named[name].style.viewTransitionName = ''
      delete named[name].dataset.vtNamed
    }
    named[name] = el
    if (!el) return
    el.style.viewTransitionName = name
    el.dataset.vtNamed = ''
  }
  const nameCard = card => nameElement(VT_NAME, card)

  // The card's picture and the page's are one, so it moves between them without fading away.
  // Not when the page's is scrolled out of sight: it would fly in from there.
  const namePicture = el => nameElement('project-picture', el)
  const cardPicture = card => card.querySelector('.card__media, .media-grid__item')
  const pagePicture = () => {
    const el = main.querySelector('.project-detail__hero, .video-embed')
    const box = el?.getBoundingClientRect()
    return box && box.bottom > 0 && box.top < innerHeight ? el : null
  }
  // A listing's section header sitting where a detail page's goes shares its name, so the
  // two swap instead of fading over each other
  const nameHeader = el => nameElement('project-detail-header', el)
  const headerInPlace = () => {
    const top = main.getBoundingClientRect().top + scroller.scrollTop // where a page's header starts
    return [...main.querySelectorAll('.carousel > .content-header')].find(el => {
      const box = el.getBoundingClientRect()
      return box.top < top + box.height && box.bottom > top
    })
  }
  // Until the page's large photo has loaded, the card's small one shows in its place
  const holdPicture = src => {
    const photo = main.querySelector('img.project-detail__hero, .video-embed__poster')
    if (!src || !photo || photo.complete) return
    const style = { backgroundImage: `url("${src}")`, backgroundSize: 'cover', backgroundPosition: getComputedStyle(photo).objectPosition }
    Object.assign(photo.style, style)
    photo.addEventListener('load', () => {
      Object.keys(style).forEach(property => { photo.style[property] = '' })
    }, { once: true })
  }

  // For page-transitions.css: 'open' from a card, 'close' to one
  const setDirection = direction => {
    if (direction) document.documentElement.dataset.pageTransition = direction
    else delete document.documentElement.dataset.pageTransition
  }

  const resetMorph = () => {
    nameCard(null)
    namePicture(null)
    nameHeader(null)
    setDirection(null)
  }

  // New content's pictures are blank until decoded, even from the cache. Holds the
  // transition until those on screen can be painted, but never for long.
  const PICTURE_WAIT = 150
  const picturesReady = () => {
    const view = scroller.getBoundingClientRect()
    const decoded = [...main.querySelectorAll('img')].filter(img => {
      const box = img.getBoundingClientRect()
      return box.width && box.bottom > view.top && box.top < view.bottom && box.right > view.left && box.left < view.right
    }).map(img => {
      img.loading = 'eager'
      img.decoding = 'sync'
      return img.decode().catch(() => {})
    })
    return Promise.race([Promise.all(decoded), new Promise(resolve => setTimeout(resolve, PICTURE_WAIT))])
  }

  let latest = 0
  let transition = null
  let updating = null // settles once a started transition has swapped the content

  // step: a previous / next link. It takes the current history entry's place, so Back and
  // the X still return to where the gallery was opened from, and swaps without a
  // transition, so the buttons can be pressed repeatedly.
  async function navigate(url, { push, step = null }) {
    const token = ++latest
    let page
    try {
      page = await load(url)
    } catch {
      if (token !== latest) return
      return push ? location.assign(url) : location.reload()
    }
    // An earlier transition may be about to swap its content in: start from the result
    while (updating) await updating
    if (token !== latest) return // a newer navigation started meanwhile
    if (page.section !== section) return push ? location.assign(url) : location.reload()

    const fromPath = currentPath
    const toPath = pathOf(url)
    if (fromPath === toPath) return // e.g. the same card, pressed twice

    const stepFocused = step && document.activeElement?.closest('[data-page-step]')
    let toCard = null
    const update = () => {
      let saved = null
      if (step) {
        positions.delete(entryKey)
      } else if (push) {
        savePosition()
        if (previous?.path === toPath) saved = positions.get(previous.key)
        previous = { path: fromPath, key: entryKey }
        entryKey = newKey()
      } else {
        saved = positions.get(entryKey)
      }
      content.abort()
      content = new AbortController()
      if (step) history.replaceState({ key: entryKey }, '', url)
      else if (push) history.pushState({ key: entryKey }, '', url)
      currentPath = toPath
      document.title = page.title
      main.innerHTML = page.html
      restorePosition(saved) // first, so behaviours (e.g. the floating headers) start from it
      setups.forEach(run)
      // Closing a detail page: the card it was opened from takes the morph name
      toCard = cardFor(fromPath, toPath) ?? null
      if (toCard) reveal(toCard)
    }
    const settle = () => {
      if (step) {
        // On a button: stay on the same one, or the other at either end. (Arrow keys step
        // without one focused.)
        if (!stepFocused) return main.focus({ preventScroll: true })
        const buttons = [...main.querySelectorAll('[data-page-step]')]
        const same = buttons.find(b => b.dataset.pageStep === step)
        const target = [same, ...buttons].find(b => b && !b.disabled) ?? main
        return target.focus({ preventScroll: true })
      }
      ;(toCard ?? main).focus({ preventScroll: true })
    }

    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!document.startViewTransition || reduced || step || document.hidden) {
      transition?.skipTransition()
      transition = null
      resetMorph()
      update()
      return settle()
    }

    // Opening a detail page: the clicked card takes the morph name
    const fromCard = cardFor(toPath, fromPath) ?? null
    nameCard(fromCard)
    setDirection(fromCard && 'open')
    const fromPicture = fromCard ? cardPicture(fromCard) : pagePicture()
    const fromSrc = fromCard && fromCard.querySelector('img')?.currentSrc
    namePicture(fromPicture)
    const morphing = () => named[VT_NAME] ?? main.querySelector('.project-detail__body')
    const from = morphing()
    const before = from && morphBox(from)
    const fromHeader = fromCard && headerInPlace()
    nameHeader(fromHeader)
    if (fromHeader) before.headerTop = fromHeader.getBoundingClientRect().top
    holdFooter()
    const current = transition = document.startViewTransition(async () => {
      if (token !== latest) return // e.g. Back was pressed before this began
      update()
      nameCard(toCard)
      if (toCard) setDirection('close')
      namePicture(fromPicture && (toCard ? cardPicture(toCard) : pagePicture()))
      holdPicture(fromSrc)
      nameHeader(toCard && headerInPlace())
      holdFooter()
      const to = morphing()
      if (before && to) keepMorphOnScreen(current, before, morphBox(to))
      // Keyboard users carry on from the new page straight away, not once it has settled
      main.focus({ preventScroll: true })
      await picturesReady()
    })
    const swapped = updating = current.updateCallbackDone.catch(() => {}).then(() => {
      if (updating === swapped) updating = null
    })
    // Rejects when the browser skips the animation (interrupted, resized): the content is
    // swapped all the same
    current.ready.catch(() => {})
    try {
      await current.finished
    } catch (error) {
      reportError(error)
      return location.replace(url) // the swap itself failed: load the page instead
    }
    if (transition !== current) return // a newer one took over, along with the names and focus
    transition = null
    resetMorph()
    // Unless focus has moved on during the animation
    if (token === latest && [main, document.body].includes(document.activeElement)) settle()
  }

  // ---- Events --------------------------------------------------------------
  document.addEventListener('click', event => {
    // Other scripts (nav animation, image viewer) cancel the clicks they handle
    if (event.defaultPrevented || event.button !== 0) return
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
    const link = event.target.closest('a[href]')
    const url = eligible(link)
    if (!url) return
    event.preventDefault()
    navigate(url, { push: true, step: link.dataset.pageStep })
  })

  // Start fetching as soon as a link is pointed at or focused, before the click
  const warm = event => {
    const url = eligible(event.target.closest?.('a[href]'))
    if (url) load(url).catch(() => {})
  }
  // Pressing is a surer sign than pointing, so that also fetches the page's main picture
  const warmPicture = event => {
    const url = eligible(event.target.closest?.('a[href]'))
    if (url) load(url).then(({ picture }) => { if (picture) new Image().src = picture }).catch(() => {})
  }
  document.addEventListener('pointerover', warm, { passive: true })
  document.addEventListener('pointerdown', warmPicture, { passive: true })
  document.addEventListener('focusin', warm)

  window.addEventListener('popstate', event => {
    if (pathOf(location.href) === currentPath) {
      // Same page (e.g. the image viewer's ?image=N entries): just track the entry, and
      // drop any page still loading, which the address no longer matches
      latest++
      entryKey = event.state?.key ?? entryKey
      return
    }
    savePosition()
    previous = { path: currentPath, key: entryKey }
    entryKey = event.state?.key ?? newKey()
    navigate(location.href, { push: false })
  })
})()
