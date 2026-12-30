// Generates the static listing and detail pages from the CATEGORIES table below (and the
// photos listed in assets/images/photos.json, see build-images.js), so the
// shared side panel, header and footer stay identical everywhere. Run `npm run build` after
// editing this file and commit the output. (components.html is maintained by hand and
// lists the same stylesheets.)
const fs = require('fs')
const path = require('path')
const FEATHER = require('feather-icons/dist/icons.json')
const ROOT = path.join(__dirname, '..')
const PHOTOS = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/images/photos.json'), 'utf8'))

// Every page's meta description, and the About page's text
const DESCRIPTION = 'Crafting thoughtful design, documenting authentic moments, and sharing stories in everything I do.'

const LOREM = 'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.'
const LOREM_LONG = 'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.'

// The nav's icons, from Lucide (lucide.dev); colored in media-icon.css
const ICONS = {
  design: 'pen-tool',
  video: 'video',
  photo: 'camera',
  story: 'file-text',
}

const NAV = [
  { key: 'design', label: 'Design', icon: 'design', href: 'index.html' },
  { key: 'video', label: 'Video', icon: 'video', href: 'video.html' },
  { key: 'photo', label: 'Photo', icon: 'photo', href: 'photo.html' },
  { key: 'about', label: 'About', icon: 'story', href: 'about.html' },
]

const indent = (str, n) => str.split('\n').map(l => (l ? ' '.repeat(n) + l : l)).join('\n')

const mediaIcon = type => {
  const file = require.resolve(`lucide-static/icons/${ICONS[type]}.svg`)
  const [, shapes] = fs.readFileSync(file, 'utf8').match(/<svg[^>]*>([\s\S]*)<\/svg>/)
  return `<span class="media-icon media-icon--${type}" aria-hidden="true"><svg class="media-icon__image" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" focusable="false">${shapes.trim().replace(/\s*\n\s*/g, '')}</svg></span>`
}

// A Feather icon (feathericons.com), inlined so it needs no icon font or extra request. Its
// size comes from the button it's in (button.css). The nav's own icons are mediaIcon().
const icon = (name, className = '') => {
  if (!FEATHER[name]) throw new Error(`no Feather icon "${name}"`)
  return `<span class="icon icon--svg${className && ` ${className}`}" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" focusable="false">${FEATHER[name]}</svg></span>`
}

// The site's one header: a sidebar on desktop; on mobile a pinned bar whose button opens
// __menu (the description and nav), a native popover (side-panel.css, menu.js)
// The logo is out of the tab order: it goes where the Design nav item does.
const sidePanel = active => `<header class="side-panel">
  <a class="brand side-panel__brand" href="index.html" tabindex="-1">
    <span class="brand__line">Parker</span>
    <span class="brand__line">Douglas</span>
    <span class="brand__line">Roth</span>
  </a>
  <button class="btn btn--icon side-panel__toggle" type="button" popovertarget="site-menu" aria-label="Menu">
    ${icon('menu', 'side-panel__icon--open')}
    ${icon('x', 'side-panel__icon--close')}
  </button>
  <div class="side-panel__menu" id="site-menu" popover>
    <p class="side-panel__intro">${DESCRIPTION}</p>
    <nav class="side-panel__footer" aria-label="Primary">
${NAV.map(item => {
  const isActive = item.key === active
  return `      <a class="nav-item nav-item--${item.icon}${isActive ? ' nav-item--active' : ''}" href="${item.href}"${isActive ? ' aria-current="page"' : ''}>
        ${mediaIcon(item.icon)}
        <span class="nav-item__label">${item.label}</span>
      </a>`
}).join('\n')}
    </nav>
  </div>
</header>`

// A project's tags (its roles), on its card and its page
const PLACEHOLDER_TAGS = ['Tag 1', 'Tag 1']
const tagList = (className, tags) => tags.length ? `<ul class="${className}">
${tags.map(tag => `  <li class="tag">${tag}</li>`).join('\n')}
</ul>` : ''

// A card's picture: the project's cover photo, or a blank placeholder
const cardMedia = (cover, size = 'small') => cover
  ? `<img class="card__media" src="${cover[size]}" alt="">`
  : '<div class="card__media"></div>'

// summary: shorter copy for the card, when the description is too long for it
const projectCard = ({ name, href, cover, description = LOREM, summary = description, large = false, tags = [] }) => `<a class="card${large ? ' card--large' : ''}" href="${href}">
  ${cardMedia(cover, large ? 'large' : 'small')}
  <div class="card__details">
    <div class="card__heading">
      <h3 class="card__title">${name}</h3>
      <p class="card__description">${summary}</p>
    </div>
${tags.length ? indent(tagList('card__tags', tags), 4) + '\n' : ''}  </div>
</a>`

// Small cards show no visible title; the name is the link's accessible label instead.
const smallCard = ({ name, href, cover }) => `<a class="card card--small" href="${href}" aria-label="${name}">
  ${cardMedia(cover)}
</a>`

// A section's label, then the buttons that show while it scrolls sideways (carousel.js) or,
// for a gallery, which doesn't scroll, how many projects it holds
const sectionHeader = (label, count) => `  <header class="content-header">
    <div class="breadcrumbs">
      <h2 class="breadcrumbs__label">${label}</h2>
    </div>
${count ? `    <div class="content-header__aside">
      <span class="tag tag--large">${count}<span class="sr-only"> ${count === 1 ? 'project' : 'projects'}</span></span>
    </div>` : `    <div class="content-header__aside carousel__controls">
      <button class="btn btn--icon" type="button" data-carousel-prev aria-label="Previous ${label}">${icon('chevron-left')}</button>
      <button class="btn btn--icon" type="button" data-carousel-next aria-label="Next ${label}">${icon('chevron-right')}</button>
    </div>`}
  </header>`

// A labelled row of cards. Its track is out of the tab order, as is .app-body: Firefox makes
// anything that scrolls a tab stop of its own. stacked: the first is large, and the others pair up beside it.
const carousel = ({ label, cards, stacked }) => `<section class="carousel carousel--full-bleed${stacked ? ' carousel--stacked' : ''}" data-carousel aria-label="${label}">
${sectionHeader(label)}
  <ul class="carousel__track" data-carousel-track tabindex="-1">
${cards.map(card => `    <li class="carousel__item">\n${indent(card, 6)}\n    </li>`).join('\n')}
  </ul>
</section>`

// A square container for an image, cropped to fill it, or a blank placeholder
const gridItem = (photo, size = 'small') => `<span class="media-grid__item">${photo ? `<img class="media-grid__image" src="${photo[size]}" alt="" loading="lazy" decoding="async">` : ''}</span>`

// A labelled grid of photo tiles, in a container like a project page's
const gallery = ({ label, projects }) => `<section class="carousel carousel--gallery" style="--carousel-gallery-count: ${projects.length}" aria-label="${label}">
${sectionHeader(label, projects.length)}
  <ul class="media-grid media-grid--gallery media-grid--inset">
${projects.map(({ href, name, cover }) => `    <li><a class="media-grid__link" href="${href}" aria-label="${name}">${gridItem(cover)}</a></li>`).join('\n')}
  </ul>
</section>`

// Its logo is out of the tab order too, as in the side panel
const siteFooter = `<footer class="site-footer page-content__footer">
  <a class="brand brand--initials" href="index.html" tabindex="-1" aria-label="Parker Douglas Roth">PdR</a>
  <div class="site-footer__credits">
    <p class="site-footer__credit">Designed by a human</p>
    <p class="site-footer__credit">In Greenville, South Carolina</p>
    <p class="site-footer__credit">Copyright, 2026</p>
  </div>
</footer>`

// Speculation rules (Chrome/Edge; ignored elsewhere): prerender nav items on hover, so
// switching sections (a full page load) doesn't wait on the network and the view
// transition can start immediately. Cards, photo tiles, the X and breadcrumbs don't
// need it: soft-navigation.js swaps those pages in without a page load.
const speculationRules = `  <script type="speculationrules">${JSON.stringify({
  prerender: [{ where: { selector_matches: 'a.nav-item' }, eagerness: 'moderate' }],
})}</script>\n`

// Behaviour scripts, in order. Every page loads all of them, because soft-navigation.js
// can swap in any page's content; it goes first so the others can register with it.
const SCRIPTS = ['soft-navigation', 'nav-select', 'menu', 'carousel', 'floating-header', 'image-viewer', 'video-embed', 'page-stepper', 'keyboard']

// Stylesheets in cascade order. Each is its own <link>, so the browser fetches them in
// parallel (CSS @import would chain the requests and delay every page change).
const STYLESHEETS = [
  // Optics core (no icon font: icons are inline SVGs, see icon() and mediaIcon())
  'node_modules/@rolemodel/optics/dist/css/optics+no_icons.css',
  // Project tokens + Optics token overrides, base element styles
  'src/stylesheets/tokens.css',
  'src/stylesheets/base.css',
  // Optics components, customized through their public API
  ...['card', 'tag', 'button', 'breadcrumbs', 'content-header', 'side-panel'].map(f => `src/stylesheets/optics-overrides/${f}.css`),
  // Project blocks with no Optics equivalent
  ...['media-icon', 'nav-item', 'brand', 'site-footer', 'page-content', 'carousel', 'media-grid', 'project-detail', 'video-embed'].map(f => `src/stylesheets/components/${f}.css`),
  // Card ⇄ detail page transitions
  'src/stylesheets/page-transitions.css',
]

// Browser tab text: the site, then the section, or the project on detail pages
// ("Parker Roth / Design", "Parker Roth / Project")
const SITE_TITLE = 'Parker Roth'
const pageTitle = name => `${SITE_TITLE} / ${name}`
const sectionLabel = key => NAV.find(item => item.key === key).label
const sectionTitle = key => pageTitle(sectionLabel(key))
const pageHeading = key => `<h1 class="sr-only">${sectionLabel(key)}</h1>\n`

const page = ({ title, active, main }) => `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title}</title>
  <meta name="description" content="${DESCRIPTION}">
  <link rel="icon" href="assets/favicon.svg" type="image/svg+xml">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&display=swap">
${STYLESHEETS.map(href => `  <link rel="stylesheet" href="${href}">`).join('\n')}
  <link rel="expect" href="#page-end" blocking="render">
  <script src="src/javascript/page-transitions.js"></script>
${SCRIPTS.map(name => `  <script src="src/javascript/${name}.js" defer></script>`).join('\n')}
${speculationRules}</head>
<body data-section="${active}">
  <div class="app-with-sidebar">
${indent(sidePanel(active), 4)}
    <div class="app-body" tabindex="-1">
      <div class="page-content">
        <main class="page-content__main">
${indent(main, 10)}
        </main>
${indent(siteFooter, 8)}
      </div>
    </div>
  </div>
  <span id="page-end" hidden></span>
</body>
</html>
`


// Breadcrumb trail for a detail view: category, then the project
// ("Product / Project"); deeper views add levels ("… / 2"). Each earlier
// crumb links one step back; the last crumb is the current page.
const breadcrumbTrail = trail => trail.map((crumb, i) => i === trail.length - 1
  ? `      <span class="breadcrumbs__text" aria-current="page">${crumb.label}</span>`
  : `      <a class="breadcrumbs__link" href="${crumb.href}">${crumb.label}</a>
      <span class="breadcrumbs__separator" aria-hidden="true">/</span>`).join('\n')

// Previous / next buttons beside the X
const STEPS = { prev: ['Previous', 'chevron-left'], next: ['Next', 'chevron-right'] }

const stepperGroup = (buttons, attributes = '') => `<div class="project-detail__steppers" role="group" aria-label="Gallery"${attributes}>
${buttons.map(button => `  ${button}`).join('\n')}
</div>`

// A project's images: image-viewer.js shows these while an image is open and wires them
const imageSteppers = () => stepperGroup(Object.entries(STEPS).map(([step, [label, iconName]]) =>
  `<button class="btn btn--icon" type="button" data-image-step="${step}" aria-label="${label} image">${icon(iconName)}</button>`), ' data-image-steppers hidden')

// A page opened from a gallery: links to its neighbours there, disabled at the ends. If the
// page has images of its own, their buttons take these ones' place while one is open.
const pageSteppers = ({ noun, ...neighbours }) => stepperGroup(Object.entries(STEPS).map(([step, [label, iconName]]) => {
  const to = neighbours[step]
  const preload = to?.video?.poster ?? to?.cover
  return to
    ? `<a class="btn btn--icon" href="${to.href}" data-page-step="${step}"${preload ? ` data-preload="${preload.large}"` : ''} aria-label="${label} ${noun}">${icon(iconName)}</a>`
    : `<button class="btn btn--icon" type="button" data-page-step="${step}" aria-label="${label} ${noun}" disabled>${icon(iconName)}</button>`
}), ' data-page-steppers')

// name: the page's (hidden) heading, when its body has none
const detail = ({ name, trail, closeHref, body, neighbours }) => {
  const steppers = [
    neighbours && pageSteppers(neighbours),
    body.includes('data-image-index') && imageSteppers(),
  ].filter(Boolean).join('\n')
  return `<article class="project-detail">
${body.includes('<h1') ? '' : `  <h1 class="sr-only">${name}</h1>\n`}  <header class="content-header content-header--sticky" data-floating-header>
    <nav class="breadcrumbs" aria-label="Breadcrumb">
${breadcrumbTrail(trail)}
    </nav>
    <div class="content-header__aside">
${steppers ? indent(steppers, 6) + '\n' : ''}      <a class="btn btn--icon" href="${closeHref}" data-close aria-label="Close">${icon('x')}</a>
    </div>
  </header>
  <div class="project-detail__body">
    <div class="project-detail__content">
${indent(numberImages(body), 6)}
    </div>
  </div>
</article>`
}

// Structured like a card's details: a heading (title and text), then the tags
const copy = ({ name, year, description = LOREM_LONG, tags = [] }) => `<div class="project-detail__details">
  <div class="project-detail__heading">
${name ? `    <h1 class="project-detail__title">${year ? `<span class="project-detail__name">${name}</span> <span class="project-detail__year">${year}</span>` : name}</h1>\n` : ''}    <p class="project-detail__text">${description}</p>
  </div>
${tags.length ? indent(tagList('project-detail__tags', tags), 2) + '\n' : ''}</div>`

// Image links carry a __IMG__ placeholder; detail() numbers them in page order
// ("Image 1", "Image 2", …). Opening one shows it in place (image-viewer.js).
const IMG = '__IMG__'
const imageLinkAttrs = `href="?image=${IMG}" data-image-index="${IMG}" aria-label="Image ${IMG}"`

// The banner image is static (not openable)
const hero = () => '<div class="project-detail__hero"></div>'
const heroPhoto = (photo, name) => `<img class="project-detail__hero" src="${photo.large}" alt="${name}">`
// A Vimeo video in the banner's place: its poster, until video-embed.js swaps in the player
// (so nothing loads from Vimeo before that). Without JS it links to Vimeo.
// ratio: the video's own, when it isn't 2:1
const vimeo = ({ id, poster, ratio }, name) => `<a class="video-embed"${ratio ? ` style="--_video-embed-ratio: ${ratio}"` : ''} href="https://vimeo.com/${id}" data-vimeo="${id}" data-title="${name}" aria-label="Play ${name}">
  <img class="video-embed__poster" src="${poster.large}" width="${poster.width}" height="${poster.height}" alt="">
  <span class="btn btn--icon btn--large video-embed__play" aria-hidden="true">${icon('play', 'video-embed__triangle')}</span>
</a>`
// A video that can't be embedded: opens its page on another site in a new tab,
// so its button is an arrow rather than a play triangle.
const externalVideo = ({ url, site, poster }, name) => `<a class="video-embed" href="${url}" target="_blank" rel="noopener" aria-label="Play ${name} on ${site} (opens in a new tab)">
${poster ? `  <img class="video-embed__poster" src="${poster.large}" width="${poster.width}" height="${poster.height}" alt="">\n` : ''}  <span class="btn btn--icon btn--large video-embed__play" aria-hidden="true">${icon('arrow-up-right')}</span>
</a>`
// Uncropped, for pages that are a single photo. The ratio holds its space before it loads,
// so transitions into the page know its final size.
const fullPhoto = (photo, name) => `<img class="project-detail__hero project-detail__hero--full" src="${photo.large}" width="${photo.width}" height="${photo.height}" style="--_project-detail-hero-ratio: ${photo.width} / ${photo.height}" alt="${name}">`

// A project's gallery is made of rows, each named for the widths of its images. In a mixed
// row the narrow images are square and the wide one matches their height. Every row
// fills the full width.
const GALLERY_ROWS = {
  '1-1-1-1': ['quarter', 'quarter', 'quarter', 'quarter'],
  '2-1-1': ['half fill', 'quarter', 'quarter'],
  '1-1-2': ['quarter', 'quarter', 'half fill'],
  '2-1': ['two-thirds fill', 'third'],
  '1-2': ['third', 'two-thirds fill'],
  '1-1': ['half', 'half'],
}
// The order rows come in, over and over, when a gallery doesn't list its own
const GALLERY_RHYTHM = ['2-1', '1-1-1-1', '1-1-2', '1-2', '1-1-1-1', '2-1-1', '1-1']

// On very large screens (media-grid.css) the same photos regroup into rows six squares wide
const WIDE_ROWS = {
  '2-1-1-1-1': ['double fill', 'single', 'single', 'single', 'single'],
  '1-1-1-1-1-1': ['single', 'single', 'single', 'single', 'single', 'single'],
  '1-1-2-2': ['single', 'single', 'double fill', 'double fill'],
  '1-1-1-1-2': ['single', 'single', 'single', 'single', 'double fill'],
  '2-1-1-2': ['double fill', 'single', 'single', 'double fill'],
  '2-2-2': ['double', 'double', 'double'],
}
const WIDE_RHYTHM = ['2-1-1-1-1', '1-1-1-1-1-1', '1-1-2-2', '1-1-1-1-2', '2-1-1-2', '2-2-2']

// Picks rows that use up all the photos exactly, with no portrait photo in a wide space
const galleryRows = (photos, shapes = GALLERY_ROWS, rhythm = GALLERY_RHYTHM) => {
  const shortest = Math.min(...Object.values(shapes).map(tiles => tiles.length))
  const fits = (row, start) => {
    const tiles = shapes[row]
    const left = photos.length - start - tiles.length
    return (left === 0 || left >= shortest) && tiles.every((tile, i) => {
      const photo = photos[start + i]
      return !photo || !/fill|double/.test(tile) || photo.width >= photo.height
    })
  }
  const rows = []
  for (let start = 0, turn = 0; start < photos.length; turn++) {
    const next = rhythm.map((_, i) => rhythm[(turn + i) % rhythm.length])
    const row = next.find(name => fits(name, start))
    if (!row) throw new Error(`no gallery row fits photo ${start + 1} of ${photos.length}`)
    rows.push(row)
    start += shapes[row].length
  }
  return rows
}

// photos: null for a blank placeholder. rows: names from GALLERY_ROWS, to lay it out by hand.
// image-viewer.js opens a photo's large copy at its own shape.
const photoGrid = (photos, rows = galleryRows(photos)) => {
  const tiles = rows.flatMap(row => GALLERY_ROWS[row])
  if (tiles.length !== photos.length) throw new Error(`gallery rows ${rows.join(', ')} hold ${tiles.length} photos, not ${photos.length}`)
  const wideTiles = galleryRows(photos, WIDE_ROWS, WIDE_RHYTHM).flatMap(row => WIDE_ROWS[row])
  const classNames = (tile, prefix) => tile.split(' ').map(name => `media-grid__tile--${prefix}${name}`)
  return `<ul class="project-detail__gallery media-grid media-grid--rows media-grid--inset">
${photos.map((photo, i) => {
  const classes = [...classNames(tiles[i], ''), ...classNames(wideTiles[i], 'wide-')].join(' ')
  const data = photo ? ` data-image-src="${photo.large}" data-image-ratio="${(photo.width / photo.height).toFixed(4)}"` : ''
  const size = tiles[i] === 'quarter' && wideTiles[i] === 'single' ? 'small' : 'large'
  return `  <li class="${classes}"><a class="media-grid__link" ${imageLinkAttrs}${data}>${gridItem(photo, size)}</a></li>`
}).join('\n')}
</ul>`
}
const grid = (...rows) => photoGrid(rows.flatMap(row => GALLERY_ROWS[row]).map(() => null), rows)

const numberImages = html => {
  let n = 0
  // each link has exactly three placeholders (href, data attribute, label)
  return html.replace(new RegExp(`href="\\?image=${IMG}" data-image-index="${IMG}" aria-label="Image ${IMG}"`, 'g'),
    () => { n += 1; return `href="?image=${n}" data-image-index="${n}" aria-label="Image ${n}"` })
}

// ---- Pages ----------------------------------------------------------------
// Placeholder content, except photos: every project is titled "Project". Each card opens
// its own detail page, named by category and position (e.g. product-01.html).

const TITLE = 'Project'
const pad = n => String(n).padStart(2, '0')

// Photo projects: one per folder in assets/photos/documentary, named after the folder.
// Names that aren't just the folder's words capitalized go in NAMES. A project's cover
// (its card and banner) is its first photo unless COVERS names another.
const NAMES = { 'charles-mccairn': 'Charles McCairn' }
const COVERS = { 'emma-hartman': 'dscf0224', 'jason-knight': 'dscf7974', 'kevin-clinton': 'dscf7654' }
const titleCase = slug => slug.split('-').map(word => word[0].toUpperCase() + word.slice(1)).join(' ')

const documentaryProjects = Object.keys(PHOTOS).filter(folder => folder.startsWith('documentary/')).map(folder => {
  const slug = path.basename(folder)
  const photos = PHOTOS[folder]
  const cover = COVERS[slug] ? photos.find(photo => path.basename(photo.large, '.webp') === COVERS[slug]) : photos[0]
  if (!cover) throw new Error(`COVERS: no photo "${COVERS[slug]}" in ${folder}`)
  return { name: NAMES[slug] ?? titleCase(slug), href: `photo-documentary-${slug}.html`, tags: ['Photographer'], cover, photos }
})

// Street: every photo is its own page, numbered in the breadcrumb
const streetProjects = PHOTOS.street.map((photo, i) => ({ name: `Photo ${i + 1}`, crumb: String(i + 1), href: `photo-${pad(i + 1)}.html`, cover: photo }))

// Video projects: a Vimeo video, or a link to one elsewhere, and its stills (assets/videos)
const findPhoto = file => {
  const photo = Object.values(PHOTOS).flat().find(p => p.large === `assets/images/videos/${file}.webp`)
  if (!photo) throw new Error(`no still "${file}"`)
  return photo
}
const originSummary = 'A tenth-generation potter who rediscovers his craft, a painter who uncovers ancient lineage through his art, and a sculpture artist who regenerates legacy in everything she creates.'
const origin = {
  name: 'Origin: Creators of the Carolinas',
  href: 'documentary-origin.html',
  summary: originSummary,
  description: `${originSummary} Generations in the making, experience stories of origin from Brandon Ray Cole, Onicas Gaddis, and Yuri Tsuzuki.`,
  year: '2024',
  tags: ['Director', 'Producer', 'Editor'],
  cover: findPhoto('origin_cotc/brandon-ray-cole/16-9/origin_poster_2-1'),
  video: { id: '901367541', poster: findPhoto('origin_cotc/brandon-ray-cole/16-9/origin_poster_2-1_alt') },
  photos: ['brandon-ray-cole', 'onicas-gaddis', 'yuri-tsuzuki'].flatMap(artist =>
    PHOTOS[`videos/origin_cotc/${artist}/16-9`].filter(photo => photo.large.includes('_still_'))),
}

// On ESPN, which has no embeddable player
const rivals = {
  name: 'Coach K &amp; Roy Williams: Rivals Reunited',
  href: 'documentary-rivals-reunited.html',
  description: 'Two of the most successful NCAA basketball coaches in history, Mike Krzyzewski and Roy Williams, meet for a rare in-depth conversation, something they never did together during their coaching careers at Duke and North Carolina.',
  year: '2024',
  tags: ['Assistant Editor'],
  cover: findPhoto('rivals-reunited/rivals-reunited'),
  video: { url: 'https://www.espn.com/watch/player/_/id/4289687', site: 'ESPN', poster: findPhoto('rivals-reunited/rivals-reunited') },
}

const afterAction = {
  name: 'After Action',
  href: 'documentary-after-action.html',
  description: 'Hosted by Air Force combat veteran Stacy Pearsall, “After Action” reveals the experiences of 21 diverse veterans from across the country. Conversations about life before, during and after action provide a deeper appreciation for those who’ve served.',
  year: '2023',
  tags: ['Editor'],
  cover: findPhoto('after-action/evok5rr-background-ybb0xqj'),
  video: { url: 'https://www.afteractionshow.org/', site: 'afteractionshow.org', poster: findPhoto('after-action/evok5rr-background-ybb0xqj') },
}

// Its video plays on the site's own page. No stills yet: add a cover and a video.poster.
const breakaway = {
  name: 'NHL Breakaway',
  href: 'documentary-nhl-breakaway.html',
  year: '2023',
  tags: ['Editor'],
  video: { url: 'https://nhlbreakaway.com/onboarding', site: 'nhlbreakaway.com' },
}

// Placeholder content for now
const propertyIntel = { name: 'PropertyIntel', href: 'product-propertyintel.html' }

// On Vimeo; the still is its thumbnail there, and the year its upload's
const hitPlay = {
  name: 'Hit Play',
  href: 'experimental-hit-play.html',
  description: 'A struggling father. An estranged daughter. A vengeful friend. Their lives mysteriously torn apart, just to come crashing together again. Advisory: This film contains language, violence, and some alcohol use.',
  year: '2019',
  tags: ['Writer', 'Director', 'Editor'],
  cover: findPhoto('experimental/16-9/hit-play'),
  video: { id: '350512336', ratio: '1920 / 817', poster: findPhoto('experimental/16-9/hit-play') },
}

// Experimental films on Vimeo (vimeo.com/parkerroth), newest first, after Hit Play; their
// stills are Vimeo's thumbnails. The year is when the film was published there.
const experimental = [
  { slug: 'drive', id: '498835577', year: '2021', ratio: '1920 / 816',
    description: 'Experimental film shot in Greenville, SC. Captured with Fujifilm X-T4. Edited with Premiere Pro. Graded with FilmConvert.' },
  { slug: 'drift', id: '292044295', year: '2018', ratio: '16 / 9',
    description: 'Experimental film shot in Peoria, IL. Captured with Canon C100 and Phantom 4 Pro. Edited with Premiere Pro. Graded with FilmConvert.' },
  { slug: 'bloom', id: '270793954', year: '2018', ratio: '16 / 9',
    description: 'Experimental film shot in Morton, IL. Captured with Canon C100. Edited with Premiere Pro. Graded with FilmConvert.' },
  { slug: 'light', id: '236871303', year: '2017', ratio: '16 / 9',
    description: 'Experimental film shot in Peoria, IL. Captured with Canon C100. Edited with Premiere Pro. Graded with FilmConvert.' },
  { slug: 'magnify', id: '185271509', year: '2016', ratio: '16 / 9',
    description: 'Filmed in Milwaukee, Wisconsin.' },
].map(({ slug, id, year, ratio, description }) => {
  const still = findPhoto(`experimental/16-9/${slug}`)
  return { name: titleCase(slug), href: `experimental-${slug}.html`, description, year, cover: still, video: { id, ratio, poster: still } }
})

const placeholders = (key, count) =>
  Array.from({ length: count }, (_, i) => ({ name: TITLE, href: `${key}-${pad(i + 1)}.html` }))

// label: section label + breadcrumb category; page: the listing it lives on.
// card: 'default' or 'small' (just a picture) in a row, whose first default card is large, or 'tile' in a gallery; tags: which cards show placeholder tags.
// count: placeholder projects, or projects: real ones ({ name, href, cover, photos };
// summary: the card's own copy; tags: its roles; year: shown on its page).
// noun: what the previous / next buttons between a gallery's pages call them, if not projects.
// body: the detail page's layout, given the project.
const CATEGORIES = [
  { key: 'product', label: 'Product', page: 'index.html', nav: 'design', projects: [propertyIntel, ...placeholders('product', 3)], card: 'default', tags: [4],
    body: project => [hero(), copy(project), grid('2-1-1'), copy({}), grid('1-1-2')] },
  { key: 'brand', label: 'Brand', page: 'index.html', nav: 'design', count: 5, card: 'tile',
    body: project => [hero(), copy(project), grid('2-1-1')] },
  { key: 'design-experimental', label: 'Experimental', page: 'index.html', nav: 'design', count: 5, card: 'default',
    body: project => [hero(), copy(project), grid('2-1-1')] },
  { key: 'documentary', label: 'Documentary', page: 'video.html', nav: 'video', projects: [origin, afterAction, rivals, breakaway], card: 'default',
    body: project => [
      project.video.id ? vimeo(project.video, project.name) : externalVideo(project.video, project.name),
      copy(project),
      ...(project.photos ? [photoGrid(project.photos)] : []),
    ] },
  { key: 'experimental', label: 'Experimental', page: 'video.html', nav: 'video', projects: [hitPlay, ...experimental], card: 'tile',
    body: project => [vimeo(project.video, project.name), copy(project)] },
  { key: 'photo-documentary', label: 'Documentary', page: 'photo.html', nav: 'photo', projects: documentaryProjects, card: 'default',
    body: project => [heroPhoto(project.cover, project.name), copy(project), photoGrid(project.photos)] },
  { key: 'photo', label: 'Street', page: 'photo.html', nav: 'photo', projects: streetProjects, card: 'tile', noun: 'photo',
    body: ({ name, cover }) => [fullPhoto(cover, name)] },
]

const hasTags = (category, i) => category.tags === 'all' || (category.tags || []).includes(i)
const projectsOf = category => (category.projects ?? placeholders(category.key, category.count)).map((project, i) =>
  ({ ...project, tags: project.tags ?? (hasTags(category, i + 1) ? PLACEHOLDER_TAGS : []) }))

const cardsFor = category => projectsOf(category).map((project, i) =>
  category.card === 'small' ? smallCard(project) : projectCard({ ...project, large: i === 0 }))
// A listing's sections, in the order of the table: a gallery for tiles, otherwise a row of cards
const sectionsFor = page => CATEGORIES.filter(c => c.page === page).map(c => c.card === 'tile'
  ? gallery({ label: c.label, projects: projectsOf(c) })
  : carousel({ label: c.label, cards: cardsFor(c), stacked: c.card === 'default' })).join('\n')

const pages = {
  'index.html': page({
    title: sectionTitle('design'),
    active: 'design',
    main: pageHeading('design') + sectionsFor('index.html'),
  }),

  'video.html': page({
    title: sectionTitle('video'),
    active: 'video',
    main: pageHeading('video') + sectionsFor('video.html'),
  }),

  'photo.html': page({
    title: sectionTitle('photo'),
    active: 'photo',
    main: pageHeading('photo') + sectionsFor('photo.html'),
  }),

  // One panel, laid out like a project page. It isn't opened from a listing, so its X
  // (no href) only shows while one of its images is open (image-viewer.js).
  'about.html': page({
    title: sectionTitle('about'),
    active: 'about',
    main: `<article class="project-detail">
  <header class="content-header">
    <nav class="breadcrumbs" aria-label="Breadcrumb">
      <span class="breadcrumbs__label" aria-current="page">About</span>
    </nav>
    <div class="content-header__aside">
${indent(imageSteppers(), 6)}
      <a class="btn btn--icon project-detail__close" data-close hidden aria-label="Close">${icon('x')}</a>
    </div>
  </header>
  <div class="project-detail__body">
    <div class="project-detail__content">
${indent(numberImages([hero(), copy({ name: 'Parker Douglas Roth', description: DESCRIPTION }), grid('2-1', '1-1-1-1')].join('\n')), 6)}
    </div>
  </div>
</article>`,
  }),
}

for (const category of CATEGORIES) {
  const projects = projectsOf(category)
  for (const [i, project] of projects.entries()) {
    pages[project.href] = page({
      title: pageTitle(project.name),
      active: category.nav,
      main: detail({
        name: project.name,
        trail: [{ label: category.label, href: category.page }, { label: project.crumb ?? project.name }],
        closeHref: category.page,
        body: category.body(project).join('\n'),
        // A card's page stays focused on its project
        neighbours: category.card === 'tile'
          ? { noun: category.noun ?? 'project', prev: projects[i - 1], next: projects[i + 1] }
          : null,
      }),
    })
  }
}

for (const [file, html] of Object.entries(pages)) {
  fs.writeFileSync(path.join(ROOT, file), html)
  console.log('wrote', file)
}
