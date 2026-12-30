import { copyFile, cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { after, before } from './quiz-src/quizbuzz/build-hook.mjs'

const root = dirname(fileURLToPath(import.meta.url))
const quizDir = join(root, 'quiz-src/quizbuzz')
const quizSrcDir = join(quizDir, 'src')
const archivoFile = 'archivo-latin-wdth-normal.woff2'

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

export async function build() {
  const dist = join(root, 'dist')
  await rm(dist, { recursive: true, force: true })
  await cp(join(root, 'site'), dist, { recursive: true })
  await mkdir(join(dist, 'fonts'))
  await mkdir(join(dist, 'quiz'))
  await copyFile(
    join(root, 'node_modules/@fontsource-variable/archivo/files', archivoFile),
    join(dist, 'fonts', archivoFile),
  )
  await writeFile(join(dist, 'quiz/index.html'), await buildQuiz())
}

if (process.argv[1] === fileURLToPath(import.meta.url)) await build()
