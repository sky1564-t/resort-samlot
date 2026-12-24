import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { basename, extname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import galleryBundled from '../app/assets/gallery-bundled.json' with { type: 'json' }

// this script generates optimized static images for the resort-samlot project using Nuxt's IPX image processing library. It reads a list of source images, processes them into various widths and formats, and saves the optimized images to the public directory. A manifest file is also created to map the original images to their optimized variants.
const root = fileURLToPath(new URL('../', import.meta.url))
const publicDir = join(root, 'public')
const outputDir = join(publicDir, 'optimized')
const require = createRequire(import.meta.url)
const requireImage = createRequire(require.resolve('@nuxt/image'))
const ipxEntry = requireImage.resolve('ipx')
const { createIPX, ipxFSStorage } = await import(pathToFileURL(ipxEntry))
const { imageMeta } = await import(pathToFileURL(requireImage.resolve('image-meta')))
const ipx = createIPX({ storage: ipxFSStorage({ dir: publicDir }) })

const roomWidths = [320, 448, 640, 960, 1080, 1600]
const resortWidths = [320, 640, 960]
const tallStoryWidths = [320, 640, 768, 960, 1280]
const images = [
  ['h1.jpeg', 92, [768, 960, 1024]],
  ['cam2.jpg', 82, roomWidths],
  ['31.jpg', 82, [224, ...roomWidths]],
  ['22.jpg', 82, roomWidths],
  ['18.jpg', 84, [320, 448, 640, 960]],
  ['19.jpg', 84, [320, 448, 640, 960]],
  ['21.jpg', 84, tallStoryWidths],
  ['11.jpg', 84, resortWidths],
  ['12.jpg', 84, resortWidths],
  ['13.jpg', 84, resortWidths],
  ['14.jpg', 84, tallStoryWidths],
  ['35.jpg', 84, resortWidths],
  ['f12.jpg', 84, resortWidths],
]
const existingImages = new Set(images.map(([name]) => name))
for (const name of galleryBundled.images) {
  if (!existingImages.has(name)) images.push([name, 82, [320, 480, 640, 960]])
}

// keep the original transparent logo for high-density displays
images.push(['samlot-diamond-logo-v1.webp', 95, [80, 120, 160], 'logo'])

await mkdir(outputDir, { recursive: true })
const manifest = {}
for (const [filename, quality, widths, folder = 'picture'] of images) {
  const source = '/' + folder + '/' + filename
  const { width: sourceWidth } = imageMeta(await readFile(join(publicDir, folder, filename)))
  if (!sourceWidth) throw new Error(`cannot read width for ${source}`)
  const variants = []
  for (const width of new Set(widths.map(width => Math.min(width, sourceWidth)))) {
    const { data } = await ipx(source, { w: width, f: 'webp', q: quality }).process()
    const { width: actualWidth } = imageMeta(data)
    if (actualWidth !== width) throw new Error(`unexpected width for ${source}: ${actualWidth}`)
    const hash = createHash('sha256').update(data).digest('hex').slice(0, 12)
    const name = `${basename(filename, extname(filename))}-${width}-${hash}.webp`
    await writeFile(join(outputDir, name), data)
    variants.push({ width, url: '/optimized/' + name })
  }
  if (folder === 'logo' && sourceWidth > variants.at(-1).width) {
    variants.push({ width: sourceWidth, url: source })
  }
  manifest[source] = variants
}

await mkdir(join(root, 'app', 'assets'), { recursive: true })
await writeFile(join(root, 'app', 'assets', 'static-images.json'), JSON.stringify(manifest, null, 2) + '\n')
console.log('generated', Object.values(manifest).flat().length, 'static image variants')
