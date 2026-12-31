import assert from 'node:assert/strict'
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { chromium } from 'playwright-core'
import { buildQuiz } from '../build.mjs'

test('questions keep to the difficulty asked for when a subject has nowhere else to go', { timeout: 60_000 }, async () => {
  const page = join(mkdtempSync(join(tmpdir(), 'quiz-')), 'index.html')
  writeFileSync(page, await buildQuiz())
  const browser = await chromium.launch({ channel: 'chrome' })
  try {
    const tab = await browser.newPage()
    await tab.goto(`file://${page}`)
    await tab.waitForFunction('H.players.length === 5')

    const hardInEasyRounds = await tab.evaluate(() => {
      H.settings.sets = ['titanic']
      let hard = 0
      for (let game = 0; game < 20; game++) {
        Bank.used.clear()
        for (let i = 0; i < 40; i++) if (drawQuestion([1, 2]).d === 3) hard++
      }
      return hard
    })
    assert.equal(hardInEasyRounds, 0, 'quiz show')

    const offLevel = await tab.evaluate(() => {
      const chair = H.players[0]
      Object.assign(chair, { subject: 'film', level: 0 })
      H.phase = 'q'
      let off = 0
      for (let round = 0; round < 20; round++) {
        H.mm = { chair: chair.id, asked: new Set() }
        for (let i = 0; i < 10; i++) {
          const level = mmRandomLevel(chair)
          const question = drawQuestion([level])
          H.mm.asked.add(question.id)
          if (question.d !== level) off++
        }
      }
      return off
    })
    assert.equal(offLevel, 0, 'Mastermind Random')
  } finally {
    await browser.close()
  }
})
