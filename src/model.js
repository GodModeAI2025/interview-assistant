import { catalogue, topics, titleOf, topicLabel } from './library.js'
import { analyse } from './coach.js'
export const limit = {
  role: 110,
  company: 100,
  cv: 50000,
  job: 40000,
  notes: 16000,
  text: 3000,
  answer: 18000,
  ai: 4000,
  entries: 100,
  rows: 1500,
  bytes: 18 * 1024 * 1024
}
export const uid = () =>
  globalThis.crypto.randomUUID?.() ||
  Array.from(crypto.getRandomValues(new Uint32Array(4)), (x) => x.toString(16).padStart(8, '0')).join('')
export const iso = () => new Date().toISOString().slice(0, 10)
export const dateLabel = (ms) =>
  Intl.DateTimeFormat('de-DE', { dateStyle: 'medium', timeStyle: 'short' }).format(ms)
export const timeLabel = (sec) =>
  Math.floor(Math.max(0, sec) / 60)
    .toString()
    .padStart(2, '0') +
  ':' +
  (Math.floor(Math.max(0, sec)) % 60).toString().padStart(2, '0')
export const countLabel = (n, s, p) => n + ' ' + (n === 1 ? s : p)
export const safeName = (str) =>
  (str || 'Gespräch')
    .normalize('NFC')
    .replace(/[^\p{L}\d\-_. ]+/gu, ' ')
    .trim()
    .slice(0, 72) || 'Interview'
export const makeProfile = () => ({
  id: uid(),
  kind: 'profile',
  role: '',
  company: '',
  cv: '',
  job: '',
  notes: '',
  demo: false
})
export const turn = ({ qid = '', topic = 'start', text = '' } = {}) => ({
  id: uid(),
  qid,
  topic,
  text,
  answer: '',
  elapsed: 0,
  phase: 'edit',
  hint: '',
  review: '',
  follow: ''
})
export function sessionFor({ profile, mode, lang, track, seconds, items }) {
  return {
    id: uid(),
    kind: 'session',
    profile: profile.id,
    role: titleOf(profile),
    demo: !!profile.demo,
    mode,
    lang,
    track,
    seconds,
    started: Date.now(),
    ended: 0,
    elapsed: 0,
    index: 0,
    entries: items.map(turn)
  }
}
export const sessionTitle = (s) => [s.mode === 'live' ? 'Live' : 'Training', s.role].join(' · ')
export const current = (s) => s.entries[s.index]
export const isDone = (e) => e.phase === 'done' || e.phase === 'skip'
export const completed = (s) =>
  s.entries.filter((e) => e.text.trim() && (s.mode === 'live' || e.answer.trim()))
export const recorded = (s) =>
  s.entries.filter((e) =>
    s.mode === 'live'
      ? e.text.trim() || e.answer.trim()
      : e.text.trim() && (e.phase !== 'edit' || e.answer.trim() || e.hint)
  )
export const entryTitle = (e, lang) =>
  e.text.trim() ? e.text : lang === 'en' ? 'Note without a question' : 'Notiz ohne Frage'
export function practicePoints(s) {
  if (s.mode !== 'practice') return []
  const picks = []
  for (const [i, e] of recorded(s).entries()) {
    const gaps = analyse(e, s.lang).stats.filter((check) => !check.ok)
    const reason =
      e.phase === 'skip'
        ? 'Übersprungen'
        : s.seconds && e.elapsed > s.seconds
          ? 'Über der Zielzeit'
          : gaps.length
            ? 'Textsignal offen · ' + gaps[0].label
            : ''
    if (reason) picks.push({ entry: e, number: i + 1, reason })
  }
  return picks
}
// Resolve on demand so the earlier answer disappears here when its source is removed.
export function earlier(s, e, all) {
  if (!s || s.mode !== 'practice' || !e.text.trim()) return null
  let before = null
  for (const row of all) {
    if (
      row.mode !== 'practice' ||
      row.profile !== s.profile ||
      row.lang !== s.lang ||
      row.id === s.id ||
      !row.ended ||
      row.ended > s.started ||
      before?.date >= row.ended
    )
      continue
    const entry = row.entries.findLast(
      (it) => it.topic === e.topic && it.text.trim() === e.text.trim() && it.answer.trim()
    )
    if (entry) before = { date: row.ended, entry }
  }
  return before
}
export function stats(s) {
  const relevant = completed(s),
    analysis = relevant.filter((e) => e.answer.trim()).map((e) => analyse(e, s.lang))
  const wc =
    s.mode === 'live'
      ? recorded(s).reduce((sum, e) => sum + analyse(e, s.lang).wc, 0)
      : analysis.reduce((sum, a) => sum + a.wc, 0)
  const missing = new Map()
  for (const a of analysis)
    for (const check of a.stats)
      if (!check.ok) missing.set(check.label, (missing.get(check.label) || 0) + 1)
  const top = Array.from(missing.entries()).sort((a, b) => b[1] - a[1])[0]
  return {
    n: relevant.length,
    wc,
    top,
    avg: analysis.length ? Math.round(wc / analysis.length) : 0,
    next:
      s.mode === 'live'
        ? relevant.length
          ? 'Markiere eine schwierige Frage und übe sie anschließend noch einmal.'
          : 'Du kannst deine Notizen hier als Text sichern.'
        : !analysis.length
          ? 'Beantworte für die Auswertung eine Frage.'
          : top
            ? 'Übe den Punkt „' +
              top[0] +
              '“ gezielt. Dazu fehlen in ' +
              countLabel(top[1], 'Antwort', 'Antworten') +
              ' sprachliche Hinweise.'
            : 'Probiere dieselben Beispiele noch einmal in einer etwas kürzeren Fassung.'
  }
}
export function report(s, markdown = true) {
  const h = (level, str) => (markdown ? '#'.repeat(level) + ' ' + str : str)
  const info = stats(s),
    raw = (value) => (markdown ? String(value).replace(/[\\`*_{}\[\]()<>#+!|~&-]/g, '\\$&') : String(value))
  const lines = [
    h(1, raw(sessionTitle(s))),
    dateLabel(s.started) +
      ' · ' +
      (s.lang === 'de' ? 'Deutsch' : 'Englisch') +
      ' · ' +
      timeLabel(s.elapsed) +
      (s.ended ? '' : ' · Zwischenstand'),
    s.demo ? 'Musterprofil' : '',
    countLabel(
      info.n,
      s.mode === 'live' ? 'Frage' : 'Antwort',
      s.mode === 'live' ? 'Fragen' : 'Antworten'
    ) +
      ' · ' +
      countLabel(info.wc, 'Wort', 'Wörter'),
    info.next
  ]
  for (const [i, e] of recorded(s).entries()) {
    lines.push(
      h(2, i + 1 + '. ' + raw(entryTitle(e, s.lang))),
      (e.text.trim() ? topicLabel(e.topic) + ' · ' : '') + timeLabel(e.elapsed)
    )
    if (e.phase === 'skip' && e.answer.trim()) lines.push('Übersprungen · Antwortentwurf')
    if (e.answer.trim()) {
      lines.push(h(3, s.mode === 'live' ? 'Meine Notizen' : 'Meine Antwort'), raw(e.answer))
      if (s.mode !== 'live') {
        const a = analyse(e, s.lang)
        lines.push(
          h(3, 'Textsignale'),
          a.stats.map((k) => k.label + (k.ok ? ' ✓' : ' – offen')).join(' · '),
          a.suggestion,
          h(3, 'Nachfrage'),
          raw(e.follow || a.follow)
        )
      }
    } else if (s.mode === 'practice') lines.push(e.phase === 'skip' ? 'Übersprungen' : 'Unbeantwortet')
    if (e.hint) lines.push(h(3, 'KI-Vorschlag'), raw(e.hint))
    if (e.review) lines.push(h(3, 'KI-Feedback'), raw(e.review))
  }
  if (s.mode === 'practice')
    lines.push(
      'Textsignale basieren auf Wörtern im Text. Fachliche Richtigkeit und persönliche Eignung bleiben offen.'
    )
  return lines.filter(Boolean).join('\n\n') + '\n'
}
export function bundle(rows) {
  return JSON.stringify(
    { format: 'Interviewstudio', version: 1, created: new Date().toISOString(), items: rows },
    null,
    2
  )
}
const str = (v, n) => {
  if (typeof v !== 'string' || v.length > n || v.includes('\0')) throw Error('Ungültiger Text.')
  return v
}
const id = (v) => {
  if (typeof v !== 'string' || !/^[a-zA-Z0-9_-]{1,85}$/.test(v)) throw Error('Ungültige Kennung.')
  return v
}
const choice = (s, arr) => {
  if (!arr.includes(s)) throw Error('Unbekannter Wert.')
  return s
}
const int = (n, max = 10000000000000) => {
  if (!Number.isSafeInteger(n) || n < 0 || n > max) throw Error('Ungültige Zahl.')
  return n
}
export function parseBackup(text) {
  let root
  try {
    root = JSON.parse(text.replace(/^\uFEFF/, ''))
  } catch {
    throw Error('Diese Datei ist keine gültige JSON-Sicherung.')
  }
  if (
    root?.format !== 'Interviewstudio' ||
    root.version !== 1 ||
    !Array.isArray(root.items) ||
    !root.items.length ||
    root.items.length > limit.rows
  )
    throw Error('Bitte wähle eine passende Interviewstudio-Sicherung.')
  const ids = new Map(),
    types = new Map()
  for (const row of root.items) {
    if (!row || ids.has(id(row.id))) throw Error('Fehlende oder doppelte Einträge.')
    ids.set(row.id, uid())
    types.set(row.id, row.kind)
  }
  const link = (q) =>
    types.get(q) === 'question' ? ids.get(q) : catalogue.some((item) => item.id === q) ? q : ''
  return root.items.map((d) => {
    const row = { id: ids.get(d.id), kind: d.kind, changed: int(d.changed) }
    if (d.kind === 'profile') {
      for (const field of ['role', 'company', 'cv', 'job', 'notes'])
        row[field] = str(d[field], limit[field])
      if (!row.role.trim()) throw Error('Eine Rolle fehlt.')
      row.demo = d.demo === true
    } else if (d.kind === 'star') {
      const q = link(id(d.qid))
      if (!q) throw Error('Ein Lesezeichen hat kein Ziel.')
      row.qid = q
      row.id = 'star-' + q
    } else if (d.kind === 'question') {
      row.lang = choice(d.lang, ['de', 'en'])
      row.topic = choice(d.topic, topics)
      row.text = str(d.text, limit.text)
      if (!row.text.trim()) throw Error('Eine Frage ist leer.')
    } else if (d.kind === 'session') {
      if (
        !Array.isArray(d.entries) ||
        !d.entries.length ||
        d.entries.length > limit.entries ||
        types.get(d.profile) !== 'profile'
      )
        throw Error('Unvollständige Runde.')
      Object.assign(row, {
        profile: ids.get(d.profile),
        role: str(d.role, 250),
        demo: d.demo === true,
        mode: choice(d.mode, ['live', 'practice']),
        lang: choice(d.lang, ['de', 'en']),
        track: str(d.track, 20),
        started: int(d.started),
        ended: int(d.ended),
        seconds: int(d.seconds, 3600),
        elapsed: int(d.elapsed, 315360000),
        index: int(d.index, d.entries.length - 1)
      })
      row.entries = d.entries.map((e) => {
        const item = {
          id: uid(),
          qid: link(str(e.qid, 85)),
          topic: choice(e.topic, topics),
          elapsed: int(e.elapsed, 315360000),
          phase: choice(e.phase, ['edit', 'feedback', 'skip', 'done'])
        }
        for (const field of ['text', 'answer', 'hint', 'review', 'follow'])
          item[field] = str(e[field], limit[field] || limit.ai)
        if (row.mode === 'practice' && !item.text.trim()) throw Error('Leere Trainingsfrage.')
        return item
      })
    } else throw Error('Ein Eintrag ist unbekannt.')
    return row
  })
}
