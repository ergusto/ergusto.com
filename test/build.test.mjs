import assert from 'node:assert/strict'
import { test } from 'node:test'
import { buildQuiz } from '../build.mjs'
import { bank } from '../quiz-src/quizbuzz/build-hook.mjs'

const quizDir = new URL('../quiz-src/quizbuzz', import.meta.url).pathname

function decodeBank(encoded) {
  const key = Buffer.from('quizbuzz')
  const scrambled = Buffer.from(encoded, 'base64')
  return JSON.parse(Buffer.from(scrambled.map((byte, i) => byte ^ key[i % key.length])).toString())
}

test('quiz builds into one self-contained page', async () => {
  const html = await buildQuiz()
  assert.match(html, /^<!doctype html>/)
  assert.match(html, /<title>Quizbuzz<\/title>/)
  for (const leftover of ['__BANK__', '/*__FONTS__*/', 'data-inline', '../pwa.js', 'manifest.webmanifest', 'toy-category'])
    assert.ok(!html.includes(leftover), leftover)
})

test('question bank decodes', async () => {
  const questions = decodeBank(await bank(quizDir))
  assert.ok(questions.length > 1000)
  assert.ok(questions.every((q) => q.a.length === 4 && q.a[q.k] !== undefined))
})
