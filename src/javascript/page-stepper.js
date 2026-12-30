// Previous / next links between a gallery's pages (a[data-page-step]). soft-navigation.js
// follows them; this preloads the neighbouring pages' photos.
PageContent.onLoad(main => {
  main.querySelectorAll('a[data-page-step][data-preload]').forEach(link => {
    new Image().src = link.dataset.preload
  })
})
