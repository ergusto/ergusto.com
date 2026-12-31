import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { chromium } from 'playwright-core'
import { buildQuiz } from '../build.mjs'

test('phones name the subject above each question', { timeout: 120_000 }, async () => {
  const page = join(mkdtempSync(join(tmpdir(), 'quiz-')), 'index.html')
  writeFileSync(page, await buildQuiz())
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    const tab = await browser.newPage({ viewport: { width: 1180, height: 900 } })
    await tab.goto(`file://${page}?speed=20`)
    await tab.waitForFunction('H.players.length === 5')
    await tab.evaluate("H.settings.sets = ['ap']")
    await tab.click('#bStart')
    await tab.waitForFunction("pads.some((pad) => pad.el.querySelector('.pq'))", null, { timeout: 60_000 })
    const show = await tab.evaluate("pads.find((pad) => pad.el.querySelector('.pq')).el.innerText.toLowerCase()")
    assert.match(show, /alan partridge/)

    await tab.goto(`file://${page}?speed=20`)
    await tab.click('button[data-set="game"][data-val="mm"]')
    await tab.waitForFunction('H.players.length === 5')
    await tab.click('#bStart')
    await tab.evaluate("H.players.forEach((p) => { onHostMsg(p.id, { t: 'subject', c: 'ap' }); onHostMsg(p.id, { t: 'level', d: 0 }) })")
    await tab.waitForFunction("pads.some((pad) => pad.el.querySelector('.pq'))", null, { timeout: 60_000 })
    const chair = await tab.evaluate("pads.find((pad) => pad.el.querySelector('.pq')).el.innerText.toLowerCase()")
    assert.match(chair, /alan partridge/)
    assert.match(chair, /question 1 of 10/)
  } finally {
    await browser.close()
  }
})
