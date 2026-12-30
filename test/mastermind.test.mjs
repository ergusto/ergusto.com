import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { chromium } from 'playwright-core'
import { buildQuiz } from '../build.mjs'

test('a Mastermind game gives each player ten questions on their subject at their level', { timeout: 240_000 }, async () => {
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
    const levelScreen = await tab.evaluate('padView(H.players[0])')
    assert.equal(levelScreen.s, 'level')
    assert.deepEqual(levelScreen.levels.map((l) => l.n), ['Random', 'Easy', 'Medium', 'Hard'])
    await tab.evaluate("[3, 3, 0, 2, 1].forEach((d, i) => onHostMsg(H.players[i].id, { t: 'level', d }))")
    assert.equal(await tab.evaluate('H.players[0].level'), 3)

    const phases = new Set()
    const asked = new Map()
    const numbered = new Set()
    for (let polls = 0; polls < 4000; polls++) {
      const now = await tab.evaluate("({ phase: H.phase, chair: H.mm && H.mm.chair, question: H.q && { id: H.q.id, c: H.q.c, d: H.q.d }, number: H.qi + 1, chairPad: H.mm && H.mm.chair && H.phase === 'q' ? pads.find((p) => p.pid === H.mm.chair).el.innerText.toLowerCase() : '' })")
      phases.add(now.phase)
      if (now.phase === 'final') break
      if (now.chairPad.includes(`question ${now.number} of 10`)) numbered.add(`${now.chair} ${now.number}`)
      if (now.phase === 'q') asked.set(`${now.chair} ${now.question.id}`, { chair: now.chair, ...now.question })
      await tab.waitForTimeout(40)
    }

    const players = await tab.evaluate('H.players.map((p) => ({ id: p.id, name: p.name, subject: p.subject, level: p.level, score: p.score, right: p.mmRight, ms: p.mmMs }))')
    const stage = await tab.evaluate("document.querySelector('#screen').innerText")
    assert.deepEqual(errors, [])
    for (const phase of ['mmpick', 'intro', 'q', 'reveal', 'mmdone', 'final']) assert.ok(phases.has(phase), phase)
    const inBank = (c, d) => tab.evaluate(([c, d]) => Bank.all.filter((q) => q.c === c && (!d || q.d === d)).length, [c, d])
    for (const subject of new Set(players.map((p) => p.subject))) {
      const levels = players.filter((p) => p.subject === subject).map((p) => p.level)
      const random = levels.filter((d) => d === 0).length
      assert.ok((await inBank(subject, 0)) >= 10 * levels.length, subject)
      for (const d of [1, 2, 3]) {
        const fixed = levels.filter((level) => level === d).length
        if (fixed) assert.ok((await inBank(subject, d)) >= 10 * (fixed + random), `${subject} level ${d}`)
      }
    }

    const questions = [...asked.values()]
    assert.equal(new Set(questions.map((q) => q.id)).size, questions.length)
    for (const player of players) {
      const theirs = questions.filter((q) => q.chair === player.id)
      assert.equal(theirs.length, 10, player.name)
      for (let number = 1; number <= 10; number++) assert.ok(numbered.has(`${player.id} ${number}`), `${player.name} question ${number}`)
      assert.ok(theirs.every((q) => q.c === player.subject), player.name)
      assert.ok([0, 1, 2, 3].includes(player.level), player.name)
      if (player.level) {
        assert.ok(theirs.every((q) => q.d === player.level), player.name)
        assert.equal(player.score, player.right * player.level * 100, player.name)
      } else {
        assert.ok(player.score >= player.right * 100 && player.score <= player.right * 300 && player.score % 100 === 0, player.name)
      }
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

test('a Random level asks about 35% easy, 45% medium and 20% hard questions', { timeout: 60_000 }, async () => {
  const page = join(mkdtempSync(join(tmpdir(), 'quiz-')), 'index.html')
  writeFileSync(page, await buildQuiz())
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    const tab = await browser.newPage()
    await tab.goto(`file://${page}?speed=20`)
    await tab.waitForFunction('H.players.length === 5')
    const share = await tab.evaluate(() => {
      const chair = H.players[0]
      Object.assign(chair, { subject: 'titanic', level: 0 })
      H.mm = { chair: chair.id, asked: new Set() }
      const drawn = { 1: 0, 2: 0, 3: 0 }
      for (let i = 0; i < 6000; i++) drawn[mmRandomLevel(chair)]++
      return [1, 2, 3].map((d) => Math.round(drawn[d] / 60))
    })
    for (const [i, target] of [35, 45, 20].entries()) assert.ok(Math.abs(share[i] - target) <= 3, `${share}`)

    const onlyHardLeft = await tab.evaluate(() => {
      const chair = H.players[0]
      Bank.all.filter((q) => q.c === 'titanic' && q.d !== 3).forEach((q) => H.mm.asked.add(q.id))
      return new Set(Array.from({ length: 50 }, () => mmRandomLevel(chair))).size === 1 && mmRandomLevel(chair) === 3
    })
    assert.ok(onlyHardLeft)
  } finally {
    await browser.close()
  }
})

test('skipping in Mastermind brings skipped questions back when a subject runs dry', { timeout: 90_000 }, async () => {
  const page = join(mkdtempSync(join(tmpdir(), 'quiz-')), 'index.html')
  writeFileSync(page, await buildQuiz())
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    const tab = await browser.newPage({ viewport: { width: 1180, height: 900 } })
    const errors = []
    tab.on('pageerror', (error) => errors.push(String(error)))
    await tab.goto(`file://${page}?speed=20`)
    await tab.click('button[data-set="game"][data-val="mm"]')
    await tab.waitForFunction('H.players.length === 5')
    await tab.click('#bStart')
    await tab.waitForFunction("H.phase === 'q' && H.mm.chair", null, { timeout: 60_000 })
    const after = await tab.evaluate(() => {
      const chair = P(H.mm.chair)
      if (!Clock.paused) togglePause()
      const unasked = Bank.all.filter((q) => q.c === chair.subject && (!chair.level || q.d === chair.level) && !H.mm.asked.has(q.id))
      unasked.slice(2).forEach((q) => H.mm.asked.add(q.id))
      for (let i = 0; i < 5; i++) skipQuestion()
      return { phase: H.phase, onSubject: H.q.c === chair.subject }
    })
    assert.deepEqual(after, { phase: 'q', onSubject: true })
    assert.deepEqual(errors, [])
  } finally {
    await browser.close()
  }
})
