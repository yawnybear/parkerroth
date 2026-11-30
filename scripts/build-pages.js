// Generates the static listing and detail pages from the CATEGORIES table below (and the
// photos listed in assets/images/photos.json, see build-images.js), so the
// shared side panel, header and footer stay identical everywhere. Run `npm run build` after
// editing this file and commit the output. (components.html is maintained by hand and
// lists the same stylesheets.)
const fs = require('fs')
const path = require('path')
const ROOT = path.join(__dirname, '..')
const PHOTOS = JSON.parse(fs.readFileSync(path.join(ROOT, 'assets/images/photos.json'), 'utf8'))

// The side panel's intro, and every page's meta description
const DESCRIPTION = 'Crafting thoughtful design, documenting authentic moments, and sharing stories in everything I do.'

const LOREM = 'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.'
const LOREM_LONG = 'Lorem ipsum dolor sit amet, consectetur adipiscing elit, sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.'

// Intrinsic size of each media icon (see media-icon.css)
const ICONS = {
  design: ['design.svg', '33.0337', '26.4886'],
  video: ['video.svg', '38.8075', '25.9164'],
  photo: ['photo.svg', '39.9305', '26.3003'],
}

const NAV = [
  { key: 'design', label: 'Design', icon: 'design', href: 'index.html' },
  { key: 'video', label: 'Video', icon: 'video', href: 'video.html' },
  { key: 'photo', label: 'Photo', icon: 'photo', href: 'photo.html' },
]

const indent = (str, n) => str.split('\n').map(l => (l ? ' '.repeat(n) + l : l)).join('\n')

const mediaIcon = type => {
  const [src, w, h] = ICONS[type]
  return `<span class="media-icon media-icon--${type}" aria-hidden="true"><img class="media-icon__image" src="assets/icons/${src}" width="${w}" height="${h}" alt=""></span>`
}

// The site's one header: a sidebar on desktop; on mobile a pinned bar whose button opens
// __menu (description + nav), a native popover (side-panel.css, menu.js)
const sidePanel = active => `<header class="side-panel">
  <a class="brand side-panel__brand" href="index.html">
    <span class="brand__line">Parker</span>
    <span class="brand__line">Douglas</span>
    <span class="brand__line">Roth</span>
  </a>
  <button class="btn side-panel__toggle" type="button" popovertarget="site-menu" aria-label="Menu">
    <span class="side-panel__icon side-panel__icon--open" aria-hidden="true">☰</span>
    <span class="side-panel__icon side-panel__icon--close" aria-hidden="true">X</span>
  </button>
  <div class="side-panel__menu" id="site-menu" popover>
    <p class="side-panel__intro side-panel__intro--muted">${DESCRIPTION}</p>
    <nav class="side-panel__footer" aria-label="Primary">
${NAV.map(item => {
  const isActive = item.key === active
  return `      <a class="nav-item nav-item--${item.icon}${isActive ? ' nav-item--active' : ''}" href="${item.href}"${isActive ? ' aria-current="page"' : ''}>
        <svg class="nav-item__outline" aria-hidden="true" focusable="false"><rect class="nav-item__outline-path"/></svg>
        ${mediaIcon(item.icon)}
        <span class="nav-item__label">${item.label}</span>
      </a>`
}).join('\n')}
    </nav>
  </div>
</header>`

const tags = () => `<ul class="card__tags">
  <li class="tag">Tag 1</li>
  <li class="tag">Tag 1</li>
  <li class="tag">Tag 1</li>
</ul>`

// A card's picture: the project's cover photo, or a blank placeholder
const cardMedia = (cover, size = 'small') => cover
  ? `<img class="card__media" src="${cover[size]}" alt="">`
  : '<div class="card__media"></div>'

const projectCard = ({ name, href, cover, description = LOREM, large = false, withTags = false }) => `<a class="card card--project${large ? ' card--large' : ''}" href="${href}">
  ${cardMedia(cover, large ? 'large' : 'small')}
  <div class="card__details">
    <div class="card__heading">
      <h3 class="card__title">${name}</h3>
      <p class="card__description">${description}</p>
    </div>
${withTags ? indent(tags(), 4) + '\n' : ''}  </div>
</a>`

// Small cards show no visible title; the name is the link's accessible label instead.
const stackedCard = ({ name, href, cover, withTags = false }) => `<a class="card card--project card--stacked" href="${href}" aria-label="${name}">
  ${cardMedia(cover)}
${withTags ? `  <div class="card__details">
${indent(tags(), 4)}
  </div>
` : ''}</a>`

// A labelled row of cards; its header floats once it scrolls out of view. With a large
// (2x2) card, it is two rows: regular cards stack in pairs beside it.
const carousel = ({ label, cards }) => `<section class="carousel carousel--full-bleed${cards.some(c => c.large) ? ' carousel--two-row' : ''}" data-carousel aria-label="${label}">
  <header class="content-header content-header--sticky" data-floating-header>
    <nav class="breadcrumbs" aria-label="Section">
      <span class="breadcrumbs__label">${label}</span>
    </nav>
    <div class="content-header__aside carousel__controls">
      <button class="btn" type="button" data-carousel-prev aria-label="Previous ${label}">&lt;</button>
      <button class="btn" type="button" data-carousel-next aria-label="Next ${label}">&gt;</button>
    </div>
  </header>
  <ul class="carousel__track" data-carousel-track>
${cards.map(c => `    <li class="carousel__item${c.large ? ' carousel__item--large' : ''}">\n${indent(c.html, 6)}\n    </li>`).join('\n')}
  </ul>
</section>`

// A square container for an image, cropped to fill it, or a blank placeholder
const gridItem = photo => `<span class="media-grid__item">${photo ? `<img class="media-grid__image" src="${photo.small}" alt="" loading="lazy" decoding="async">` : ''}</span>`

// A labelled grid of photo tiles. The section bounds its floating header, so only one
// header is stuck at a time.
const gallery = ({ label, projects }) => `<section class="page-content__section" aria-label="${label}">
  <header class="content-header content-header--sticky" data-floating-header>
    <nav class="breadcrumbs" aria-label="Section">
      <span class="breadcrumbs__label">${label}</span>
    </nav>
  </header>
  <ul class="media-grid media-grid--gallery">
${projects.map(({ href, name, cover }) => `    <li><a class="media-grid__link" href="${href}" aria-label="${name}">${gridItem(cover)}</a></li>`).join('\n')}
  </ul>
</section>`

const siteFooter = `<footer class="site-footer page-content__footer">
  <a class="brand brand--initials" href="index.html" aria-label="Parker Douglas Roth">PdR</a>
  <div class="site-footer__credits">
    <p class="site-footer__credit">Designed by a human</p>
    <p class="site-footer__credit">In Greenville, South Carolina</p>
    <p class="site-footer__credit site-footer__credit--muted">Copyright, 2026</p>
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
  // Optics core (no icon font: this project uses its own SVG media icons)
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
const sectionTitle = key => pageTitle(NAV.find(item => item.key === key).label)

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
<body>
  <div class="app-with-sidebar">
${indent(sidePanel(active), 4)}
    <div class="app-body">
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

// Previous / next buttons beside the X. The chevrons are the carousel's, turned.
const STEPS = { prev: ['Previous', '&lt;'], next: ['Next', '&gt;'] }
const stepIcon = glyph => `<span class="project-detail__step-icon" aria-hidden="true">${glyph}</span>`

const stepperGroup = (buttons, attributes = '') => `<div class="project-detail__steppers" role="group" aria-label="Gallery"${attributes}>
${buttons.map(button => `  ${button}`).join('\n')}
</div>`

// A project's images: image-viewer.js shows these while an image is open and wires them
const imageSteppers = () => stepperGroup(Object.entries(STEPS).map(([step, [label, glyph]]) =>
  `<button class="btn" type="button" data-image-step="${step}" aria-label="${label} image">${stepIcon(glyph)}</button>`), ' data-image-steppers hidden')

// A gallery where each photo is its own page: links to its neighbours, disabled at the ends
const pageSteppers = neighbours => stepperGroup(Object.entries(STEPS).map(([step, [label, glyph]]) => {
  const to = neighbours[step]
  return to
    ? `<a class="btn" href="${to.href}" data-page-step="${step}" data-preload="${to.cover.large}" aria-label="${label} photo">${stepIcon(glyph)}</a>`
    : `<button class="btn" type="button" data-page-step="${step}" aria-label="${label} photo" disabled>${stepIcon(glyph)}</button>`
}))

const detail = ({ trail, closeHref, body, neighbours, imageOnly = false }) => {
  const steppers = neighbours ? pageSteppers(neighbours) : body.includes('data-image-index') ? imageSteppers() : ''
  return `<article class="project-detail">
  <header class="content-header content-header--sticky" data-floating-header>
    <nav class="breadcrumbs" aria-label="Breadcrumb">
${breadcrumbTrail(trail)}
    </nav>
    <div class="content-header__aside">
${steppers ? indent(steppers, 6) + '\n' : ''}      <a class="btn" href="${closeHref}" data-close aria-label="Close">X</a>
    </div>
  </header>
  <div class="project-detail__body${imageOnly ? ' project-detail__body--image-only' : ''}">
    <div class="project-detail__content">
${indent(numberImages(body), 6)}
    </div>
  </div>
</article>`
}

const copy = (title, text = LOREM_LONG) => `<div class="project-detail__copy">
${title ? `  <h1 class="project-detail__title">${title}</h1>\n` : ''}  <p class="project-detail__text">${text}</p>
</div>`

// Image links carry a __IMG__ placeholder; detail() numbers them in page order
// ("Image 1", "Image 2", …). Opening one shows it in place (image-viewer.js).
const IMG = '__IMG__'
const imageLinkAttrs = `href="?image=${IMG}" data-image-index="${IMG}" aria-label="Image ${IMG}"`

// The banner image is static (not openable)
const hero = () => '<div class="project-detail__hero"></div>'
const heroPhoto = (photo, name) => `<img class="project-detail__hero" src="${photo.large}" alt="${name}">`
// A Vimeo video in the banner's place: its poster, until video-embed.js swaps in the player
// (so nothing loads from Vimeo before that). Without JS it links to Vimeo.
const vimeo = ({ id, poster }, name) => `<a class="video-embed" href="https://vimeo.com/${id}" data-vimeo="${id}" data-title="${name}" aria-label="Play ${name}">
  <img class="video-embed__poster" src="${poster.large}" width="${poster.width}" height="${poster.height}" alt="">
  <span class="btn btn--large video-embed__play" aria-hidden="true">Play</span>
</a>`
// Uncropped, for pages that are a single photo. The ratio holds its space before it loads,
// so transitions into the page know its final size.
const fullPhoto = (photo, name) => `<img class="project-detail__hero project-detail__hero--full" src="${photo.large}" width="${photo.width}" height="${photo.height}" style="--_project-detail-hero-ratio: ${photo.width} / ${photo.height}" alt="${name}">`

const grid = (count, modifiers = []) => `<ul class="media-grid media-grid--inset${modifiers.map(m => ' media-grid--' + m).join('')} project-detail__gallery">
${Array.from({ length: count }, () => `  <li><a class="media-grid__link" ${imageLinkAttrs}><span class="media-grid__item"></span></a></li>`).join('\n')}
</ul>`

// Like grid(), with photos; image-viewer.js opens the large copy at its own shape
const photoGrid = (photos, modifiers = []) => `<ul class="media-grid media-grid--inset${modifiers.map(m => ' media-grid--' + m).join('')} project-detail__gallery">
${photos.map(photo => `  <li><a class="media-grid__link" ${imageLinkAttrs} data-image-src="${photo.large}" data-image-ratio="${(photo.width / photo.height).toFixed(4)}">${gridItem(photo)}</a></li>`).join('\n')}
</ul>`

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
  return { name: NAMES[slug] ?? titleCase(slug), href: `photo-documentary-${slug}.html`, cover, photos }
})

// Film: every photo is its own page, numbered in the breadcrumb
const filmProjects = PHOTOS.film.map((photo, i) => ({ name: `Photo ${i + 1}`, crumb: String(i + 1), href: `photo-${pad(i + 1)}.html`, cover: photo }))

// Video projects: a Vimeo video and its stills (assets/videos)
const findPhoto = file => {
  const photo = Object.values(PHOTOS).flat().find(p => p.large === `assets/images/videos/${file}.webp`)
  if (!photo) throw new Error(`no still "${file}"`)
  return photo
}
const origin = {
  name: 'Origin: Creators of the Carolinas',
  href: 'documentary-origin.html',
  description: 'A tenth-generation potter who rediscovers his craft, a painter who uncovers ancient lineage through his art, and a sculpture artist who regenerates legacy in everything she creates. Generations in the making, experience stories of origin from Brandon Ray Cole, Onicas Gaddis, and Yuri Tsuzuki.',
  large: true,
  cover: findPhoto('brandon-ray-cole/16-9/origin_poster_2-1'),
  video: { id: '901367541', poster: findPhoto('brandon-ray-cole/16-9/origin_poster_2-1_alt') },
  photos: ['brandon-ray-cole', 'onicas-gaddis', 'yuri-tsuzuki'].flatMap(artist =>
    PHOTOS[`videos/${artist}/16-9`].filter(photo => photo.large.includes('_still_'))),
}

const placeholders = (key, count) =>
  Array.from({ length: count }, (_, i) => ({ name: TITLE, href: `${key}-${pad(i + 1)}.html` }))

// label: section label + breadcrumb category; page: the listing it lives on.
// card: 'inline' (large) or 'stacked' (small) in a row, or 'tile' in a gallery; tags: which cards show tags.
// count: placeholder projects, or projects: real ones ({ name, href, cover, photos }; large: a 2x2 card).
// body: the detail page's layout, given the project; imageOnly: it is just one image.
const CATEGORIES = [
  { key: 'product', label: 'Product', page: 'index.html', nav: 'design', count: 3, card: 'inline', tags: [3],
    body: () => [hero(), copy(TITLE), grid(3), copy(null), grid(3)] },
  { key: 'brand', label: 'Brand', page: 'index.html', nav: 'design', count: 5, card: 'stacked',
    body: () => [hero(), copy(TITLE), grid(3)] },
  { key: 'documentary', label: 'Documentary', page: 'video.html', nav: 'video', projects: [origin, ...placeholders('documentary', 3)], card: 'inline', tags: [4],
    body: ({ name, description, video, photos }) => video
      ? [vimeo(video, name), copy(name, description), photoGrid(photos, ['cinema'])]
      : [hero(), copy(name), grid(9, ['widescreen'])] },
  { key: 'experimental', label: 'Experimental', page: 'video.html', nav: 'video', count: 5, card: 'stacked', tags: 'all',
    body: () => [hero(), copy(TITLE), grid(3, ['widescreen'])] },
  { key: 'photo-documentary', label: 'Documentary', page: 'photo.html', nav: 'photo', projects: documentaryProjects, card: 'inline',
    body: ({ name, cover, photos }) => [heroPhoto(cover, name), copy(name), photoGrid(photos)] },
  { key: 'photo', label: 'Film', page: 'photo.html', nav: 'photo', projects: filmProjects, card: 'tile',
    body: ({ name, cover }) => [fullPhoto(cover, name)], imageOnly: true },
]

const projectsOf = category => category.projects ?? placeholders(category.key, category.count)
const hasTags = (category, i) => category.tags === 'all' || (category.tags || []).includes(i)

const cardsFor = category => projectsOf(category).map((project, i) => {
  const card = category.card === 'stacked' ? stackedCard : projectCard
  return { large: project.large, html: card({ ...project, withTags: hasTags(category, i + 1) }) }
})
const rowsFor = page => CATEGORIES.filter(c => c.page === page && c.card !== 'tile').map(c => ({ label: c.label, cards: cardsFor(c) }))
const galleriesFor = page => CATEGORIES.filter(c => c.page === page && c.card === 'tile').map(c => ({ label: c.label, projects: projectsOf(c) }))

const pages = {
  'index.html': page({
    title: sectionTitle('design'),
    active: 'design',
    main: rowsFor('index.html').map(carousel).join('\n'),
  }),

  'video.html': page({
    title: sectionTitle('video'),
    active: 'video',
    main: rowsFor('video.html').map(carousel).join('\n'),
  }),

  'photo.html': page({
    title: sectionTitle('photo'),
    active: 'photo',
    main: [...rowsFor('photo.html').map(carousel), ...galleriesFor('photo.html').map(gallery)].join('\n'),
  }),
}

for (const category of CATEGORIES) {
  const projects = projectsOf(category)
  for (const [i, project] of projects.entries()) {
    pages[project.href] = page({
      title: pageTitle(project.name),
      active: category.nav,
      main: detail({
        trail: [{ label: category.label, href: category.page }, { label: project.crumb ?? project.name }],
        closeHref: category.page,
        body: category.body(project).join('\n'),
        imageOnly: category.imageOnly,
        neighbours: category.card === 'tile' ? { prev: projects[i - 1], next: projects[i + 1] } : null,
      }),
    })
  }
}

for (const [file, html] of Object.entries(pages)) {
  fs.writeFileSync(path.join(ROOT, file), html)
  console.log('wrote', file)
}
