import { copyFile, cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { before } from './blog/toys-src/quizbuzz/build-hook.mjs'

const root = dirname(fileURLToPath(import.meta.url))
const quizDir = join(root, 'blog/toys-src/quizbuzz')
const quizSrcDir = join(quizDir, 'src')
const archivoFile = 'archivo-latin-wdth-normal.woff2'
const quizNotices = [
  ['Quizbuzz', 'blog/LICENSE'],
  ['qrcode-generator', 'licences/qrcode-generator.txt'],
  ['jsQR', 'blog/toys-src/shared/vendor/LICENSE-jsqr'],
  ['Jost', 'blog/toys-src/quizbuzz/fonts/fontsource-jost-5.3.0/package/LICENSE'],
  ['Michroma', 'blog/toys-src/quizbuzz/fonts/fontsource-michroma-5.3.0/package/LICENSE'],
  ['Shrikhand', 'blog/toys-src/quizbuzz/fonts/fontsource-shrikhand-5.3.0/package/LICENSE'],
]
const quizTitle = '<title>Quizbuzz</title>\n'
const quizHead = `<meta name="description" content="A family quiz show: a 1960s TV studio on the big screen, a buzzer on everyone's phone, joined by QR code over the same Wi-Fi">
<meta name="theme-color" content="#1d1411">
<meta property="og:type" content="website">
<meta property="og:url" content="https://ergusto.com/quiz/">
<meta property="og:title" content="Quizbuzz">
<meta property="og:description" content="A family quiz show: a 1960s TV studio on the big screen and a buzzer on everyone's phone">
<meta property="og:image" content="https://ergusto.com/quiz/og.png">
<meta property="og:image:alt" content="The Quizbuzz studio: a 1960s TV set with five contestants' podiums">
<meta name="twitter:card" content="summary_large_image">
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
`

// "</script" inside an inline script would end it early; "<\/script" means the same to JavaScript
const scriptSafe = (js) => js.replace(/<\/(script)/gi, '<\\/$1')

async function inlineScripts(html, baseDir) {
  const tags = [...html.matchAll(/<script data-inline src="([^"]+)"><\/script>/g)]
  const sources = await Promise.all(tags.map(([, src]) => readFile(resolve(baseDir, src), 'utf8')))
  return tags.reduce(
    (page, [tag], i) => page.replace(tag, () => `<script>${scriptSafe(sources[i].trimEnd())}</script>`),
    html,
  )
}

export async function buildQuiz() {
  const source = await readFile(join(quizSrcDir, 'index.html'), 'utf8')
  const withBankAndFonts = await before(source, { dir: quizDir })
  return asDocument(await inlineScripts(withBankAndFonts, quizSrcDir))
}

// The quiz source is a page body with no <html>, and the fork's own build adds jermolene.com's
// service worker and manifest, so this site wraps the body and adds its own head tags instead.
function asDocument(body) {
  if (!body.includes(quizTitle)) throw new Error('no <title> in the quiz to put the head tags after')
  return `<!doctype html>\n<html lang="en-GB">\n${body.replace(quizTitle, quizTitle + quizHead)}\n</html>\n`
}

async function buildQuizNotices() {
  const texts = await Promise.all(quizNotices.map(([, file]) => readFile(join(root, file), 'utf8')))
  return quizNotices.map(([name], i) => `${name}\n${'='.repeat(name.length)}\n\n${texts[i].trim()}\n`).join('\n\n')
}

export async function build() {
  const dist = join(root, 'dist')
  await rm(dist, { recursive: true, force: true })
  await cp(join(root, 'site'), dist, { recursive: true })
  await mkdir(join(dist, 'fonts'))
  await mkdir(join(dist, 'quiz'), { recursive: true })
  await copyFile(
    join(root, 'node_modules/@fontsource-variable/archivo/files', archivoFile),
    join(dist, 'fonts', archivoFile),
  )
  await writeFile(join(dist, 'quiz/index.html'), await buildQuiz())
  await writeFile(join(dist, 'quiz/LICENSE.txt'), await buildQuizNotices())
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await build()
