import test from 'node:test'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { catalogue, topics, sample, wording } from '../src/library.js'
import {
  analyse,
  detect,
  evidence,
  matchDetail,
  outline,
  questionSet,
  interviewPrompt
} from '../src/coach.js'
import {
  turn,
  sessionFor,
  limit,
  bundle,
  parseBackup,
  earlier,
  report,
  practicePoints,
  uid,
  timeLabel
} from '../src/model.js'
import { pcmWave } from '../src/pcm.js'

const make = (profile = sample) => ({
  ...sessionFor({
    profile,
    mode: 'practice',
    lang: 'de',
    track: 'mix',
    seconds: 90,
    items: [{ topic: 'story', text: 'Wie haben Sie einen Konflikt gelöst?' }]
  }),
  changed: 2
})
test('Eingebettete Anwendung ist genau durch den Skript-Hash freigegeben', async () => {
  const html = await readFile(new URL('../index.html', import.meta.url), 'utf8')
  const scripts = [...html.matchAll(/<script>([\s\S]+?)<\/script>/gi)]
  assert.equal(scripts.length, 1)
  const hash = createHash('sha256').update(scripts[0][1]).digest('base64')
  assert.ok(html.slice(0, 2000).includes("script-src 'sha256-" + hash + "'"))
  assert.doesNotMatch(html, /<script[^>]+src=|<link[^>]+href="https?:/i)
  assert.ok(html.includes('https://github.com/GodModeAI2025/interview-assistant'))
})
test('Eindeutige Übersetzungen und Pläne für alle sieben Themen', () => {
  assert.equal(catalogue.length, 59)
  assert.equal(new Set(catalogue.map((q) => q.id)).size, catalogue.length)
  for (const lang of ['de', 'en']) {
    assert.equal(new Set(catalogue.map((q) => q[lang])).size, catalogue.length)
    for (const entry of catalogue) {
      const text = wording(entry, sample, lang)
      assert.ok(text && !text.includes('{role}'))
      assert.ok(outline(entry.topic, text, lang).every((row) => row[0].length && row[1].length))
      assert.ok(analyse({ ...turn(entry), text }, lang).follow.includes('?'))
    }
    for (const track of [...topics, 'mix']) {
      const rows = questionSet({ p: sample, lang, track, count: 10 }, () => 0.5)
      assert.ok(rows.length >= 1 && rows.length <= 10)
      assert.equal(new Set(rows.map((r) => r.text)).size, rows.length)
      assert.ok(rows.every((r) => track === 'mix' || r.topic === track))
    }
  }
})
test('Eigene Fragen in eigenen Sprachen, ein Lesezeichen und leere Auswahl', () => {
  const custom = [{ kind: 'question', topic: 'story', lang: 'de', text: 'Wie war das?', id: 'custom0' }]
  const set = (track, lang, stars = []) => questionSet({ p: sample, lang, track, count: 5, custom, stars })
  assert.equal(set('own', 'de').length, 1)
  assert.equal(set('own', 'en').length, 0)
  assert.deepEqual(
    set('stars', 'de', ['custom0']).map((q) => q.qid),
    ['custom0']
  )
  assert.deepEqual(set('stars', 'en', ['custom0']), [])
})
test('Thema, Auszug, geänderte Unterlagen und fehlender Beleg', () => {
  assert.equal(detect('Wie haben Sie einen Konflikt gelöst?'), 'story')
  const text = 'Welche Erfahrung haben Sie mit Schulungen?'
  const p = {
    ...sample,
    cv: 'Ich gab Schulungen zu Buchungen. Der Einkauf betreute den Versand.',
    job: 'Schulungen und Materialplanung für eine Werkstatt.',
    notes: 'Kontakt: intern@example.invalid'
  }
  assert.match(evidence(p, text)[0].clip, /Schulungen/)
  assert.ok(!evidence(p, text).some((r) => r.clip.includes('@')))
  const found = matchDetail(p, 'de')
  assert.ok(found.find((i) => i.text === 'Schulungen').example)
  assert.ok(!found.find((i) => i.text === 'Materialplanung').example)
  p.cv = 'Ich koordinierte neue Auszubildende.'
  assert.match(evidence(p, text)[0].clip, /koordinierte/)
})
test('Der KI-Dialog zum Feedback bleibt auf Frage und Antwort begrenzt', () => {
  const entry = { ...turn(), text: 'Welches Ergebnis?', answer: 'Das Ergebnis ist gut.' }
  const p = { ...sample, cv: 'Wert901133', notes: 'Privat556677' }
  for (const kind of ['review', 'follow']) {
    const { input } = interviewPrompt({ kind, lang: 'de', p, entry })
    assert.match(input, /Welches Ergebnis/)
    assert.match(input, /Ergebnis ist gut/)
    assert.doesNotMatch(input, /Wert901133|Privat556677/)
  }
})
test('Zielzeit, offene Signale und getrennter Antwortvergleich', () => {
  const a = make(),
    b = make()
  a.ended = 300
  a.entries[0].answer = 'Mein Beispiel war die Kasse.'
  assert.equal(earlier(b, b.entries[0], [a])?.date, 300)
  for (const diff of [
    { lang: 'en' },
    { profile: 'x' },
    { ended: 0 },
    { mode: 'live' },
    { ended: Date.now() + 1000 }
  ]) {
    assert.equal(earlier(b, b.entries[0], [{ ...a, ...diff }]), null)
  }
  assert.ok(practicePoints(a)[0].reason.includes('offen'))
  a.entries[0].elapsed = 91
  assert.ok(practicePoints(a)[0].reason.includes('Zielzeit'))
  assert.equal(timeLabel(3722), '62:02')
})
test('Sicherung verbindet Kopien samt eigenen und festen Lesezeichen neu', () => {
  const q = { id: uid(), kind: 'question', topic: 'story', text: 'Frage 2', lang: 'de', changed: 2 }
  const s = make()
  s.entries[0].qid = q.id
  s.entries[0].answer = 'Mehrere\nZeilen mit < und & und [Link](https://example.invalid).'
  s.entries[0].review = 'Feedback'
  const fav = (id) => ({ id: 'star-' + id, qid: id, kind: 'star', changed: 1 })
  const [p2, s2, q2, f2, f3] = parseBackup(bundle([sample, s, q, fav(q.id), fav('start-0')]))
  assert.notEqual(p2.id, sample.id)
  assert.notEqual(q2.id, q.id)
  assert.equal(s2.profile, p2.id)
  assert.equal(s2.entries[0].qid, q2.id)
  assert.equal(f2.qid, q2.id)
  assert.equal(f3.qid, 'start-0')
  assert.ok(report(s2, false).includes(s.entries[0].answer))
  assert.ok(!report(s2, true).includes('[Link]('))
  assert.equal(s2.entries[0].review, 'Feedback')
})
test('Fehlerhafte Sicherungen bleiben außerhalb des Bestands', () => {
  const s = make()
  for (const text of [
    '<html>',
    bundle([s]),
    bundle([s, s]),
    bundle([{ ...sample, id: 'bad id' }]),
    bundle([{ ...sample, role: ' '.repeat(limit.role + 1) }]),
    bundle([sample, { ...s, index: 5 }]),
    bundle([sample, { ...s, elapsed: -1 }]),
    bundle([sample, { ...s, entries: [] }]),
    bundle([{ id: 'star-q', kind: 'star', qid: 'none', changed: 3 }])
  ]) {
    assert.throws(() => parseBackup(text))
  }
})
test('WAV-Stereomischung mit kanalgetrennten Impulsen und ungültiger Länge', () => {
  const b = Buffer.alloc(52)
  b.write('RIFF')
  b.writeUInt32LE(44, 4)
  b.write('WAVEfmt ', 8)
  b.writeUInt32LE(16, 16)
  b.writeUInt16LE(1, 20)
  b.writeUInt16LE(2, 22)
  b.writeUInt32LE(44100, 24)
  b.writeUInt32LE(176400, 28)
  b.writeUInt16LE(4, 32)
  b.writeUInt16LE(16, 34)
  b.write('data', 36)
  b.writeUInt32LE(8, 40)
  b.writeInt16LE(8192, 44)
  b.writeInt16LE(-16384, 50)
  const wav = pcmWave(b.buffer)
  assert.deepEqual([...wav.getChannelData(0)], [0.125, -0.25])
  assert.equal(wav.sampleRate, 44100)
  b.writeUInt32LE(42, 40)
  assert.equal(pcmWave(b.buffer), null)
})
