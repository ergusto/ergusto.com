import { copyFile, cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { after, before } from './quiz-src/quizbuzz/build-hook.mjs'

const root = dirname(fileURLToPath(import.meta.url))
const quizDir = join(root, 'quiz-src/quizbuzz')
const quizSrcDir = join(quizDir, 'src')
const archivoFile = 'archivo-latin-wdth-normal.woff2'
const quizNotices = [
  ['Quizbuzz', 'quiz-src/LICENSE'],
  ['qrcode-generator', 'quiz-src/shared/vendor/LICENSE-qrcode'],
  ['jsQR', 'quiz-src/shared/vendor/LICENSE-jsqr'],
  ['Jost', 'quiz-src/quizbuzz/fonts/fontsource-jost-5.3.0/package/LICENSE'],
  ['Michroma', 'quiz-src/quizbuzz/fonts/fontsource-michroma-5.3.0/package/LICENSE'],
  ['Shrikhand', 'quiz-src/quizbuzz/fonts/fontsource-shrikhand-5.3.0/package/LICENSE'],
]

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
  return after(await inlineScripts(withBankAndFonts, quizSrcDir))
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
