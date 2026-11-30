// Mobile menu. The browser opens and closes it: the side panel's toggle button has
// popovertarget, __menu is the popover (see side-panel.css), and Escape, aria-expanded
// and returning focus come with that. This only adds what HTML can't:
// - the page behind is inert while the menu is open (a popover isn't modal)
// - the menu closes when the window grows past the mobile breakpoint, where it is
//   part of the sidebar, when the wordmark is followed (soft-navigation.js may swap the
//   page in place), and when the page is restored from the back/forward cache
;(() => {
  const panel = document.querySelector('.side-panel')
  const menu = panel?.querySelector('[popover]')
  const page = document.querySelector('.app-body')
  if (!menu?.hidePopover || !page) return

  const close = () => { if (menu.matches(':popover-open')) menu.hidePopover() }

  // beforetoggle (not toggle) so the page is focusable again before focus is returned
  menu.addEventListener('beforetoggle', event => { page.inert = event.newState === 'open' })

  // Nav items load a new page, so they keep the menu up for their animation
  panel.addEventListener('click', event => {
    if (event.target.closest('a[href]:not(.nav-item)')) close()
  })

  window.matchMedia('(width <= 768px)').addEventListener('change', event => {
    if (!event.matches) close()
  })

  window.addEventListener('pageshow', event => {
    if (event.persisted) close()
  })
})()
