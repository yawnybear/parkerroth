// Swaps a [data-vimeo] poster for the Vimeo player when pressed, so a page loads nothing
// from Vimeo until then. dnt=1 asks Vimeo not to track the viewer.
// Opening one of the project's images hides the player without unloading it, so it is
// paused; leaving the page removes it.
// Runs again whenever soft-navigation.js swaps in new page content.
PageContent.onLoad((main, signal) => {
  main.querySelectorAll('[data-vimeo]').forEach(poster => {
    poster.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return
      event.preventDefault()

      const player = document.createElement('iframe')
      player.className = 'video-embed__player'
      player.src = `https://player.vimeo.com/video/${poster.dataset.vimeo}?autoplay=1&dnt=1&title=0&byline=0&portrait=0`
      player.title = poster.dataset.title
      player.allow = 'autoplay; fullscreen; picture-in-picture; encrypted-media'
      player.referrerPolicy = 'strict-origin-when-cross-origin'

      const embed = document.createElement('div')
      embed.className = 'video-embed'
      embed.style.cssText = poster.style.cssText // its ratio
      embed.append(player)
      poster.replaceWith(embed)
      player.focus({ preventScroll: true })

      const hidden = new ResizeObserver(() => {
        if (embed.offsetWidth) return
        player.contentWindow?.postMessage(JSON.stringify({ method: 'pause' }), 'https://player.vimeo.com')
      })
      hidden.observe(embed)
      signal.addEventListener('abort', () => hidden.disconnect())
    }, { signal })
  })
})
