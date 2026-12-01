// Makes the web-sized copies of the original photos that the pages use:
//   assets/photos/documentary/<project>/*.jpg   (originals, not in git)
//   → assets/images/documentary/<project>/<name>.webp        up to 1800px
//     assets/images/documentary/<project>/<name>-small.webp  up to 800px
// and of the video stills, from assets/videos to assets/images/videos (only the wide
// ones: those in 16-9 folders, after-action and rivals-reunited; the other
// crops aren't used on the site),
// and lists them with their sizes in assets/images/photos.json, which build-pages.js
// reads. Metadata (camera, dates) is left out of the copies.
//
// Run `npm run images` after adding, changing or removing photos (it needs ImageMagick:
// `brew install imagemagick`), then `npm run build`. Copies that are up to date are kept.
const fs = require('fs')
const os = require('os')
const path = require('path')
const { promisify } = require('util')
const execFile = promisify(require('child_process').execFile)

const ROOT = path.join(__dirname, '..')
const SOURCES = [
  { dir: path.join(ROOT, 'assets/photos'), prefix: '', wanted: () => true },
  { dir: path.join(ROOT, 'assets/videos'), prefix: 'videos', wanted: file => file.includes('/16-9/') || /^(after-action|rivals-reunited)\//.test(file) },
]
const OUTPUT = path.join(ROOT, 'assets/images')
const MANIFEST = path.join(OUTPUT, 'photos.json')
const LARGE = 1800
const SMALL = 800
const QUALITY = 76

const isPhoto = name => /\.(jpe?g|png|tiff?|webp)$/i.test(name)
const byName = (a, b) => a.localeCompare(b, 'en', { numeric: true })
const walk = dir => fs.readdirSync(dir, { withFileTypes: true }).flatMap(entry => {
  const full = path.join(dir, entry.name)
  return entry.isDirectory() ? walk(full) : isPhoto(entry.name) ? [full] : []
})
const modified = file => (fs.existsSync(file) ? fs.statSync(file).mtimeMs : 0)

const posix = file => file.split(path.sep).join('/')

async function convert({ source, relative }) {
  const base = path.join(OUTPUT, path.dirname(relative), path.parse(relative).name.toLowerCase())
  const large = `${base}.webp`
  const small = `${base}-small.webp`
  if (Math.min(modified(large), modified(small)) < modified(source)) {
    fs.mkdirSync(path.dirname(large), { recursive: true })
    await execFile('magick', [source, '-auto-orient', '-strip', '-quality', String(QUALITY),
      '-resize', `${LARGE}x${LARGE}>`, '-write', large, '-resize', `${SMALL}x${SMALL}>`, small])
  }
  const { stdout } = await execFile('magick', ['identify', '-ping', '-format', '%w %h', large])
  const [width, height] = stdout.trim().split(' ').map(Number)
  const url = file => posix(path.relative(ROOT, file))
  return { folder: posix(path.dirname(relative)), large: url(large), small: url(small), width, height }
}

async function main() {
  // Both are needed: copies of photos that aren't there are removed
  for (const { dir } of SOURCES) {
    if (!fs.existsSync(dir)) throw new Error(`${path.relative(ROOT, dir)} is missing: the originals are needed to make the web copies`)
  }
  const sources = SOURCES.flatMap(({ dir, prefix, wanted }) => walk(dir).sort(byName)
    .filter(source => wanted(posix(path.relative(dir, source))))
    .map(source => ({ source, relative: path.join(prefix, path.relative(dir, source)) })))
  const photos = new Array(sources.length)
  let next = 0
  const worker = async () => {
    while (next < sources.length) {
      const i = next++
      photos[i] = await convert(sources[i])
    }
  }
  await Promise.all(Array.from({ length: Math.max(1, Math.floor(os.cpus().length / 2)) }, worker))

  const outputs = photos.flatMap(p => [p.large, p.small])
  if (new Set(outputs).size !== outputs.length) throw new Error('two photos in a folder share a name')
  // Copies of photos that are no longer there
  const keep = new Set(outputs)
  walk(OUTPUT).map(f => path.relative(ROOT, f).split(path.sep).join('/')).filter(f => !keep.has(f))
    .forEach(f => { fs.unlinkSync(path.join(ROOT, f)); console.log('removed', f) })

  const folders = {}
  for (const { folder, ...photo } of photos) (folders[folder] ??= []).push(photo)
  fs.writeFileSync(MANIFEST, JSON.stringify(folders, null, 1) + '\n')
  Object.entries(folders).forEach(([folder, list]) => console.log(folder, list.length))
}

main().catch(error => { console.error(error.message); process.exit(1) })
