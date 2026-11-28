/*
 * Builds the brand images in public/ from the sources in docs/brand-source.
 *
 *   npm run brand
 *
 * The logo, social card and icons are drawn in HTML and rendered by headless
 * Google Chrome, so the type is crisp. The candidate cut-out was made from the
 * official portrait (muhammadnami.com/media) with macOS's subject lifting:
 *   swift scripts/cutout.swift <portrait> docs/brand-source/nami-portrait-cutout.png
 * Requires macOS with Google Chrome installed; the outputs are committed, so
 * this only needs re-running to change the artwork.
 */
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, writeFileSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import sharp from 'sharp'

const root = path.resolve(import.meta.dirname, '..')
const src = (f) => path.join(root, 'docs/brand-source', f)
const out = (f) => path.join(root, 'public', f)
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
const work = mkdtempSync(path.join(tmpdir(), 'asknami-brand-'))

const pdp = `data:image/png;base64,${readFileSync(src('pdp-logo.png')).toString('base64')}`

const C = { deep: '#0b4d2a', green: '#008848', red: '#e83030', ink: '#0b3d22' }

function render(name, html, width, height, transparent = true) {
  const file = path.join(work, `${name}.html`)
  const png = path.join(work, `${name}.png`)
  writeFileSync(file, `<!doctype html><meta charset="utf-8"><style>html,body{margin:0;width:${width}px;height:${height}px;overflow:hidden;${transparent ? 'background:transparent' : ''}}*{box-sizing:border-box}</style>${html}`)
  execFileSync(CHROME, [
    '--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=2',
    `--window-size=${width},${height}`, ...(transparent ? ['--default-background-color=00000000'] : []),
    `--screenshot=${png}`, `file://${file}`,
  ], { stdio: 'ignore' })
  return png
}

/* --- logo: 800 x 285, transparent, drawn for light backgrounds ------------------------------- */

const LOGO = `
<div style="position:relative;width:800px;height:285px;font-family:'Avenir Next','Helvetica Neue',Arial,sans-serif">
  <svg width="800" height="285" style="position:absolute;inset:0" viewBox="0 0 800 285">
    <!-- speech bubble, tail at the bottom left -->
    <path d="M42 14 H574 a22 22 0 0 1 22 22 V146 a22 22 0 0 1 -22 22 H100 L52 198 L60 168 H42 a22 22 0 0 1 -22 -22 V36 a22 22 0 0 1 22 -22 Z"
          fill="none" stroke="${C.green}" stroke-width="7" stroke-linejoin="round"/>
    <!-- signal, outside the bubble -->
    <g fill="none" stroke="${C.green}" stroke-linecap="round" stroke-width="9">
      <path d="M622 62 a24 24 0 0 1 0 40"/>
      <path d="M642 42 a50 50 0 0 1 0 80"/>
      <path d="M662 22 a76 76 0 0 1 0 120" opacity=".85"/>
    </g>
    <!-- rules and divider -->
    <path d="M50 214 H92 M508 214 H550" stroke="${C.deep}" stroke-width="3"/>
    <path d="M624 192 V278" stroke="${C.deep}" stroke-width="2.5"/>
  </svg>
  <div style="position:absolute;left:0;width:616px;top:28px;text-align:center;font-weight:800;font-size:118px;line-height:1;letter-spacing:-3px;white-space:nowrap">
    <span style="color:${C.deep}">Ask</span><span style="color:${C.green};margin-left:12px">Nami</span>
  </div>
  <div style="position:absolute;left:0;width:600px;top:198px;text-align:center;font-weight:700;font-size:25px;letter-spacing:5px;color:${C.deep}">ASK MUHAMMAD NAMI</div>
  <div style="position:absolute;left:0;width:600px;top:238px;text-align:center;font-weight:700;font-size:20px;letter-spacing:4px;color:${C.green}">CITIZEN ENGAGEMENT <span style="color:${C.red}">PLATFORM</span></div>
  <img src="${pdp}" style="position:absolute;left:642px;top:190px;width:90px;height:90px">
</div>`

const logoPng = render('logo', LOGO, 800, 285)
await sharp(logoPng).trim({ threshold: 1 }).toFile(path.join(work, 'logo-trim.png'))
const trimmed = sharp(path.join(work, 'logo-trim.png'))
const meta = await trimmed.metadata()
// Keep the 800 x 285 frame the layout expects, with the trimmed artwork centred in it.
const fitted = await sharp(path.join(work, 'logo-trim.png'))
  .resize(1560, 540, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
  .extend({ top: 15, bottom: 15, left: 20, right: 20, background: { r: 0, g: 0, b: 0, alpha: 0 } })
  .png().toBuffer()
await sharp(fitted).resize(1600, 570).png({ compressionLevel: 9, palette: true, quality: 95 }).toFile(out('brand/asknami-logo.png'))
await sharp(fitted).resize(1600, 570).webp({ quality: 92, alphaQuality: 100 }).toFile(out('brand/asknami-logo.webp'))
console.log('logo', meta.width, 'x', meta.height, '-> public/brand/asknami-logo.png (1600x570, shown at 800x285)')

/* --- candidate cut-out, cropped to the hero's proportions (439 x 620) ---------------------- */

const cut = sharp(src('nami-portrait-cutout.png'))
const cm = await cut.metadata()
const cropH = Math.round(cm.width / (439 / 620))
// Soften the outermost edge pixel so the wall colour from the original photo does not fringe the outline.
const alpha = await sharp(src('nami-portrait-cutout.png')).extractChannel('alpha').blur(1.2).linear(1.25, -0.25 * 255).toBuffer()
const rgb = await sharp(src('nami-portrait-cutout.png')).removeAlpha().toBuffer()
const clean = await sharp(rgb).joinChannel(alpha).png().toBuffer()
const candidate = sharp(clean).extract({ left: 0, top: 0, width: cm.width, height: Math.min(cropH, cm.height) })
await candidate.clone().resize(878, 1240).png({ compressionLevel: 9 }).toFile(out('img/candidate.png'))
await candidate.clone().resize(878, 1240).webp({ quality: 82, alphaQuality: 90 }).toFile(out('img/candidate.webp'))
console.log('candidate -> public/img/candidate.{png,webp} (878x1240)')

/* --- social card 1200 x 630 ---------------------------------------------------------------- */

const candData = `data:image/png;base64,${(await sharp(clean).extract({ left: 0, top: 0, width: cm.width, height: Math.min(cropH, cm.height) }).resize(600).png().toBuffer()).toString('base64')}`
const logoData = `data:image/png;base64,${readFileSync(out('brand/asknami-logo.png')).toString('base64')}`
const OG = `
<div style="position:relative;width:1200px;height:630px;overflow:hidden;font-family:'Avenir Next','Helvetica Neue',Arial,sans-serif;
  background:radial-gradient(90% 90% at 85% 10%, #e3f2e8, transparent 60%), linear-gradient(180deg,#ffffff,#eef4ee)">
  <div style="position:absolute;inset:0 0 auto 0;height:10px;background:linear-gradient(90deg,${C.green} 0 33.3%,#fff 33.3% 66.6%,${C.red} 66.6%)"></div>
  <img src="${candData}" style="position:absolute;left:20px;bottom:-30px;height:620px">
  <img src="${logoData}" style="position:absolute;right:60px;top:90px;width:640px">
  <div style="position:absolute;right:60px;top:350px;width:640px;text-align:center;color:${C.ink};font-size:34px;font-weight:600;line-height:1.3">
    Ask about his plans for Niger State.<br><span style="color:${C.green}">See where every answer comes from.</span>
  </div>
  <div style="position:absolute;right:60px;bottom:48px;width:640px;text-align:center;color:#4a5850;font-size:24px;font-weight:600;letter-spacing:1px">asknami.com · English · Hausa</div>
</div>`
const ogPng = render('og', OG, 1200, 630, false)
await sharp(ogPng).resize(1200, 630).png({ compressionLevel: 9 }).toFile(out('brand/asknami-og.png'))
console.log('social card -> public/brand/asknami-og.png')

/* --- icons --------------------------------------------------------------------------------- */

const ICON = (size, radius) => `
<div style="width:${size}px;height:${size}px;border-radius:${radius}px;background:${C.green};display:grid;place-items:center;font-family:'Avenir Next',Arial,sans-serif">
  <svg width="${size * 0.78}" height="${size * 0.78}" viewBox="0 0 100 100">
    <path d="M18 14 H82 a10 10 0 0 1 10 10 V64 a10 10 0 0 1 -10 10 H44 L24 90 L28 74 H18 a10 10 0 0 1 -10 -10 V24 a10 10 0 0 1 10 -10z" fill="#fff"/>
    <text x="50" y="58" text-anchor="middle" font-size="46" font-weight="800" fill="${C.deep}" font-family="Avenir Next, Arial, sans-serif">N</text>
    <circle cx="78" cy="22" r="6" fill="${C.red}"/>
  </svg>
</div>`
await sharp(render('icon', ICON(512, 112), 512, 512)).resize(512, 512).png().toFile(path.join(root, 'app/icon.png'))
await sharp(render('apple', ICON(180, 0), 180, 180, false)).resize(180, 180).png().toFile(path.join(root, 'app/apple-icon.png'))
console.log('icons -> app/icon.png, app/apple-icon.png')

rmSync(work, { recursive: true, force: true })
