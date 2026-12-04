import { chromium } from '@playwright/test'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'

const ui = join(import.meta.dir, '..')
const repo = join(ui, '../..')

const PAPER = '#fefcf8'
const WHITE = '#ffffff'
const INK = '#15171c'
const MUTED = 'oklch(0.505 0.012 265)'
const RULE = 'oklch(0.915 0.006 265)'

const svg = (name: string): string =>
  `data:image/svg+xml;base64,${readFileSync(join(ui, 'src/brand/svg', name)).toString('base64')}`
const font = (pkg: string, file: string): string =>
  `data:font/woff2;base64,${readFileSync(join(ui, 'node_modules/@fontsource-variable', pkg, 'files', file)).toString('base64')}`

const FONTS = `
@font-face { font-family: 'Newsreader'; font-style: normal; font-weight: 200 800; src: url(${font('newsreader', 'newsreader-latin-wght-normal.woff2')}) format('woff2'); }
@font-face { font-family: 'Newsreader'; font-style: italic; font-weight: 200 800; src: url(${font('newsreader', 'newsreader-latin-wght-italic.woff2')}) format('woff2'); }
@font-face { font-family: 'Hanken Grotesk'; font-weight: 100 900; src: url(${font('hanken-grotesk', 'hanken-grotesk-latin-wght-normal.woff2')}) format('woff2'); }`

const MARK = svg('pencilt-mark.svg')
const LOCKUP = svg('pencilt-lockup.svg')

interface Art {
  out: string[]
  width: number
  height: number
  format: 'png' | 'retina-png' | 'bmp'
  background: string
  body: string
}

const centred = (inner: string, style = ''): string =>
  `<div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;${style}">${inner}</div>`

const ARTS: Art[] = [
  {
    out: ['apps/website/static/brand/og-image.png', 'apps/web/static/brand/og-image.png'],
    width: 1200,
    height: 630,
    format: 'png',
    background: PAPER,
    body: centred(
      `<img src="${LOCKUP}" style="width:500px" alt="">
       <p style="margin:0;font-family:Newsreader;font-size:58px;font-weight:500;letter-spacing:-0.02em;color:${INK}">Write in plain text. Read it like a <i>book</i>.</p>`,
      'gap:52px'
    )
  },
  {
    out: ['apps/desktop/src-tauri/installer/dmg-background.png'],
    width: 660,
    height: 400,
    format: 'retina-png',
    background: PAPER,
    body: `<img src="${LOCKUP}" style="position:absolute;top:30px;left:264px;width:132px" alt="">
      <svg style="position:absolute;left:270px;top:178px" width="120" height="24" viewBox="0 0 120 24" fill="none" stroke="${MUTED}" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12h110M104 4l10 8-10 8"/></svg>
      <p style="position:absolute;left:0;right:0;top:318px;margin:0;text-align:center;font-size:13px;color:${MUTED}">Drag Pencilt into Applications</p>`
  },
  {
    out: ['apps/desktop/src-tauri/installer/wix-banner.bmp'],
    width: 493,
    height: 58,
    format: 'bmp',
    background: WHITE,
    body: `<img src="${MARK}" style="position:absolute;right:14px;top:9px;width:40px" alt="">`
  },
  {
    out: ['apps/desktop/src-tauri/installer/wix-dialog.bmp'],
    width: 493,
    height: 312,
    format: 'bmp',
    background: WHITE,
    body: `<div style="position:absolute;left:0;top:0;bottom:0;width:164px;background:${PAPER};border-right:1px solid ${RULE}"></div>
      <img src="${MARK}" style="position:absolute;left:46px;top:56px;width:72px" alt="">`
  },
  {
    out: ['apps/desktop/src-tauri/installer/nsis-header.bmp'],
    width: 150,
    height: 57,
    format: 'bmp',
    background: WHITE,
    body: centred(`<img src="${MARK}" style="width:38px" alt="">`)
  },
  {
    out: ['apps/desktop/src-tauri/installer/nsis-sidebar.bmp'],
    width: 164,
    height: 314,
    format: 'bmp',
    background: PAPER,
    body: `<img src="${MARK}" style="position:absolute;left:46px;top:56px;width:72px" alt="">`
  }
]

function html(art: Art): string {
  return `<!doctype html><html><head><style>${FONTS}
html,body{margin:0;width:${art.width}px;height:${art.height}px;background:${art.background};overflow:hidden}
body{position:relative;font-family:'Hanken Grotesk',sans-serif;color:${INK}}
img{display:block}
</style></head><body>${art.body}</body></html>`
}

function bmp(width: number, height: number, rgba: Uint8Array): Uint8Array {
  const rowSize = Math.ceil((width * 3) / 4) * 4
  const file = new Uint8Array(54 + rowSize * height)
  const view = new DataView(file.buffer)
  file.set([0x42, 0x4d])
  view.setUint32(2, file.length, true)
  view.setUint32(10, 54, true)
  view.setUint32(14, 40, true)
  view.setInt32(18, width, true)
  view.setInt32(22, height, true)
  view.setUint16(26, 1, true)
  view.setUint16(28, 24, true)
  view.setUint32(34, rowSize * height, true)
  view.setInt32(38, 2835, true)
  view.setInt32(42, 2835, true)
  for (let y = 0; y < height; y++) {
    const row = 54 + (height - 1 - y) * rowSize
    for (let x = 0; x < width; x++) {
      const from = (y * width + x) * 4
      const to = row + x * 3
      file[to] = rgba[from + 2] ?? 0
      file[to + 1] = rgba[from + 1] ?? 0
      file[to + 2] = rgba[from] ?? 0
    }
  }
  return file
}

function withDensity(png: Uint8Array, dpi: number): Uint8Array {
  const perMetre = Math.round(dpi / 0.0254)
  const data = new Uint8Array(13)
  const view = new DataView(data.buffer)
  data.set([0x70, 0x48, 0x59, 0x73])
  view.setUint32(4, perMetre)
  view.setUint32(8, perMetre)
  data[12] = 1
  const chunk = new Uint8Array(4 + data.length + 4)
  const chunkView = new DataView(chunk.buffer)
  chunkView.setUint32(0, 9)
  chunk.set(data, 4)
  chunkView.setUint32(4 + data.length, Bun.hash.crc32(data) >>> 0)
  const afterHeader = 8 + 25
  return new Uint8Array([...png.subarray(0, afterHeader), ...chunk, ...png.subarray(afterHeader)])
}

function ico(images: { size: number; png: Uint8Array }[]): Uint8Array {
  const start = 6 + images.length * 16
  const file = new Uint8Array(start + images.reduce((total, image) => total + image.png.length, 0))
  const view = new DataView(file.buffer)
  view.setUint16(2, 1, true)
  view.setUint16(4, images.length, true)
  let offset = start
  images.forEach((image, index) => {
    const entry = 6 + index * 16
    file[entry] = image.size % 256
    file[entry + 1] = image.size % 256
    view.setUint16(entry + 4, 1, true)
    view.setUint16(entry + 6, 32, true)
    view.setUint32(entry + 8, image.png.length, true)
    view.setUint32(entry + 12, offset, true)
    file.set(image.png, offset)
    offset += image.png.length
  })
  return file
}

const favicon = ico(
  [16, 32].map((size) => ({ size, png: readFileSync(join(repo, `apps/web/static/brand/favicon-${size}.png`)) }))
)
for (const target of ['apps/web/static/favicon.ico', 'apps/website/static/favicon.ico']) {
  writeFileSync(join(repo, target), favicon)
  console.log(`wrote ${target}`)
}

const browser = await chromium.launch()
for (const art of ARTS) {
  const scale = art.format === 'retina-png' ? 2 : 1
  const page = await browser.newPage({ viewport: { width: art.width, height: art.height }, deviceScaleFactor: scale })
  await page.setContent(html(art))
  await page.evaluate(() => document.fonts.ready)
  let output: Uint8Array = await page.screenshot({ type: 'png' })
  if (art.format === 'retina-png') output = withDensity(output, 144)
  if (art.format === 'bmp') {
    const base64 = Buffer.from(output).toString('base64')
    const rgba = await page.evaluate(async (png) => {
      const bitmap = await createImageBitmap(await (await fetch(`data:image/png;base64,${png}`)).blob())
      const canvas = new OffscreenCanvas(bitmap.width, bitmap.height)
      const context = canvas.getContext('2d')
      if (!context) throw new Error('No 2D context')
      context.drawImage(bitmap, 0, 0)
      return Array.from(context.getImageData(0, 0, bitmap.width, bitmap.height).data)
    }, base64)
    output = bmp(art.width, art.height, Uint8Array.from(rgba))
  }
  for (const target of art.out) {
    const path = join(repo, target)
    mkdirSync(dirname(path), { recursive: true })
    writeFileSync(path, output)
    console.log(`wrote ${target}`)
  }
  await page.close()
}
await browser.close()
