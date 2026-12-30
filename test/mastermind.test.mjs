import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { chromium } from 'playwright-core'
import { buildQuiz } from '../build.mjs'

test('a Mastermind game gives each player ten questions on their subject', { timeout: 240_000 }, async () => {
  const page = join(mkdtempSync(join(tmpdir(), 'quiz-')), 'index.html')
  writeFileSync(page, await buildQuiz())
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    const tab = await browser.newPage({ viewport: { width: 1180, height: 900 } })
    const errors = []
    tab.on('pageerror', (error) => errors.push(String(error)))
    await tab.goto(`file://${page}?speed=20`)
    assert.equal(await tab.getAttribute('.seg:has(button[data-set="game"])', 'aria-label'), 'Quiz Mode')
    await tab.click('button[data-set="game"][data-val="mm"]')
    await tab.waitForFunction('H.players.length === 5')
    await tab.click('#bStart')
    await tab.evaluate("H.players.forEach((p) => onHostMsg(p.id, { t: 'subject', c: 'titanic' }))")

    const phases = new Set()
    const asked = new Map()
    for (let polls = 0; polls < 4000; polls++) {
      const now = await tab.evaluate("({ phase: H.phase, chair: H.mm && H.mm.chair, question: H.q && { id: H.q.id, c: H.q.c } })")
      phases.add(now.phase)
      if (now.phase === 'final') break
      if (now.phase === 'q') asked.set(`${now.chair} ${now.question.id}`, { chair: now.chair, ...now.question })
      await tab.waitForTimeout(40)
    }

    const players = await tab.evaluate('H.players.map((p) => ({ id: p.id, name: p.name, subject: p.subject, score: p.score, right: p.mmRight, ms: p.mmMs }))')
    const stage = await tab.evaluate("document.querySelector('#screen').innerText")
    assert.deepEqual(errors, [])
    for (const phase of ['mmpick', 'intro', 'q', 'reveal', 'mmdone', 'final']) assert.ok(phases.has(phase), phase)
    assert.equal(players.filter((p) => p.subject === 'titanic').length, 4)

    const questions = [...asked.values()]
    assert.equal(new Set(questions.map((q) => q.id)).size, questions.length)
    for (const player of players) {
      const theirs = questions.filter((q) => q.chair === player.id)
      assert.equal(theirs.length, 10, player.name)
      assert.ok(theirs.every((q) => q.c === player.subject), player.name)
      assert.equal(player.score, player.right * 200, player.name)
      assert.ok(player.right >= 0 && player.right <= 10, player.name)
    }

    assert.ok(players.some((p) => p.score > 0))
    const ranked = [...players].sort((a, b) => b.score - a.score || a.ms - b.ms)
    const positions = ranked.map((p) => stage.indexOf(p.name))
    assert.ok(positions.every((at) => at >= 0))
    assert.deepEqual(positions.slice(1), [...positions.slice(1)].sort((a, b) => a - b))
    assert.ok(stage.toLowerCase().includes('titanic'))
  } finally {
    await browser.close()
  }
})

test('the practice studio has as many robots as the lobby setting says', { timeout: 60_000 }, async () => {
  const page = join(mkdtempSync(join(tmpdir(), 'quiz-')), 'index.html')
  writeFileSync(page, await buildQuiz())
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    const tab = await browser.newPage({ viewport: { width: 1180, height: 900 } })
    await tab.goto(`file://${page}?speed=20`)
    await tab.waitForFunction('H.players.length === 5')
    await tab.click('button[data-set="bots"][data-val="2"]')
    await tab.waitForTimeout(1500)
    assert.equal(await tab.evaluate('pads.filter((p) => p.bot).length'), 2)
    assert.equal(await tab.evaluate('H.players.length'), 2)
    assert.equal(await tab.evaluate('document.querySelectorAll("#pads .padcell").length'), 6)
    await tab.click('button[data-set="bots"][data-val="0"]')
    assert.equal(await tab.evaluate('pads.filter((p) => p.bot).length'), 0)
  } finally {
    await browser.close()
  }
})
