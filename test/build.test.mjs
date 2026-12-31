import assert from 'node:assert/strict'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { Script } from 'node:vm'
import { build, buildQuiz } from '../build.mjs'
import { bank } from '../blog/toys-src/quizbuzz/build-hook.mjs'

const root = new URL('..', import.meta.url).pathname
const quizDir = join(root, 'blog/toys-src/quizbuzz')
const dist = join(root, 'dist')

function decodeBank(encoded) {
  const key = Buffer.from('quizbuzz')
  const scrambled = Buffer.from(encoded, 'base64')
  return JSON.parse(Buffer.from(scrambled.map((byte, i) => byte ^ key[i % key.length])).toString())
}

test('quiz builds into one self-contained page', async () => {
  const html = await buildQuiz()
  assert.match(html, /^<!doctype html>/)
  assert.match(html, /<title>Quizbuzz<\/title>/)
  assert.ok(html.includes('<link rel="icon" type="image/svg+xml" href="/favicon.svg">'))
  for (const leftover of ['__BANK__', '/*__FONTS__*/', 'data-inline', '../pwa.js', 'manifest.webmanifest', 'toy-category'])
    assert.ok(!html.includes(leftover), leftover)
})

test('every script in the built quiz parses', async () => {
  const html = await buildQuiz()
  const scripts = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((match) => match[1])
  assert.ok(scripts.length >= 4)
  for (const code of scripts) assert.doesNotThrow(() => new Script(code))
})

test('quiz offers no toddler button', async () => {
  const html = await buildQuiz()
  for (const entryPoint of ['Toddler button', 'toddler’s phone</button>', '#toddler for the toddler', "'host','pad','toddler'", 'toddler button with real power'])
    assert.ok(!html.includes(entryPoint), entryPoint)
  assert.match(html, /store\.get\('qb\.settings',\{\}\),\{toddler:false\}\)/)
})

test('question bank decodes', async () => {
  const questions = decodeBank(await bank(quizDir))
  assert.ok(questions.length > 1000)
  assert.ok(questions.every((q) => q.a.length === 4 && q.a[q.k] !== undefined))
})

test('site is assembled', async () => {
  await build()
  for (const file of ['index.html', '404.html', 'styles.css', 'favicon.svg', 'robots.txt', 'fonts/archivo-latin-wdth-normal.woff2', 'quiz/index.html'])
    assert.ok(existsSync(join(dist, file)), file)
  const home = readFileSync(join(dist, 'index.html'), 'utf8')
  assert.match(home, /<h1[^>]*>[\s\S]*Ergusto[\s\S]*<\/h1>/i)
  assert.match(home, /Things I've made for the web\./)
  assert.equal(home.match(/href="\/quiz\/"/g).length, 1)
  assert.ok(!home.includes('aria-label="Main"'))
  assert.ok(!/fergus|ruston/i.test(home))
  assert.match(home, /forked from[\s\S]*<a href="https:\/\/github\.com\/Jermolene">Jermolene<\/a>/)
})

test('published quiz carries its licence notices', async () => {
  await build()
  const notices = readFileSync(join(dist, 'quiz/LICENSE.txt'), 'utf8')
  for (const holder of ['Jermolene Blog', 'Kazuhiko Arase', 'Apache License', 'SIL OPEN FONT LICENSE', 'Jost', 'Michroma', 'Shrikhand'])
    assert.ok(notices.includes(holder), holder)
})

test('themed sets are the ones this fork offers', async () => {
  const perSet = Object.groupBy(decodeBank(await bank(quizDir)), (q) => q.c)
  for (const removed of ['kids', 'beer', 'modfam', 'animals']) assert.equal(perSet[removed], undefined, removed)
  for (const added of ['titanic', 'rhw', 'friends', 'office', 'tunes']) assert.ok(perSet[added]?.length >= 60, `${added}: ${perSet[added]?.length}`)
  const source = readFileSync(join(quizDir, 'src/index.html'), 'utf8')
  const offered = JSON.parse(source.match(/const THEMES=(\[[^\]]*\])/)[1].replaceAll("'", '"'))
  assert.deepEqual(offered, ['food', 'nature', 'xmusic', 'ap', 'peep', 'titanic', 'rhw', 'friends', 'office', 'tunes'])
  for (const code of offered) assert.match(source, new RegExp(`[{,]${code}:'`), code)
})

test('quiz has a share preview', async () => {
  await build()
  const html = readFileSync(join(dist, 'quiz/index.html'), 'utf8')
  assert.ok(html.includes('<meta property="og:image" content="https://ergusto.com/quiz/og.png">'))
  assert.ok(html.includes('<meta property="og:title" content="Quizbuzz">'))
  assert.ok(html.includes('<meta name="twitter:card" content="summary_large_image">'))
  assert.ok(existsSync(join(dist, 'quiz/og.png')))
})

test('every Mastermind subject has twenty questions at each level', async () => {
  const perSubject = Object.groupBy(decodeBank(await bank(quizDir)), (q) => q.c)
  assert.equal(Object.keys(perSubject).length, 18)
  for (const [subject, questions] of Object.entries(perSubject))
    for (const level of [1, 2, 3]) {
      const count = questions.filter((q) => q.d === level).length
      assert.ok(count >= 20, `${subject} level ${level}: ${count}`)
    }
})


test('the Titanic set is about the film, not the ship', async () => {
  const titanic = decodeBank(await bank(quizDir)).filter((q) => q.c === 'titanic')
  const aboutTheShip = titanic.filter((q) => /\bthe Titanic\b|Lusitania/.test(q.q))
  assert.deepEqual(aboutTheShip.map((q) => q.q), [])
})

test('questions marked for an older audience are left out of the bank', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'bank-'))
  mkdirSync(join(dir, 'questions/verified'), { recursive: true })
  mkdirSync(join(dir, 'questions/themes'), { recursive: true })
  const general = (c, q, extra = {}) => ({ c, d: 1, q, a: ['a', 'b', 'c', 'd'], k: 0, ...extra })
  for (const c of ['hist', 'geo', 'tv', 'film', 'music', 'food', 'words', 'sci', 'xmas']) {
    const questions = [general(c, `kept ${c}`), general(c, `new ${c}`, { audience: '90s' })]
    if (c === 'tv') questions.push(general(c, 'old telly', { audience: 'older' }))
    writeFileSync(join(dir, `questions/verified/${c}.json`), JSON.stringify(questions))
  }
  const themed = (question, extra = {}) => ({ subcategory: 's', question, answer: 'a', wrong: ['b', 'c', 'd'], ...extra })
  writeFileSync(join(dir, 'questions/themes/set.json'), JSON.stringify({ code: 'set', category: 'Set', questions: [themed('kept set'), themed('old set', { audience: 'older' })] }))
  const asked = decodeBank(await bank(dir)).map((q) => q.q)
  assert.ok(asked.includes('kept tv') && asked.includes('new tv') && asked.includes('kept set'))
  assert.ok(!asked.includes('old telly') && !asked.includes('old set'))
})
