// Previous / next links on pages that are one photo of a gallery (a[data-page-step], see
// build-pages.js). soft-navigation.js follows them; this loads the neighbouring photos
// ahead of time, so stepping shows them straight away.
PageContent.onLoad(main => {
  main.querySelectorAll('a[data-page-step][data-preload]').forEach(link => {
    new Image().src = link.dataset.preload
  })
})
