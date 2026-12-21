import { zipSync, strToU8 } from 'fflate'
import {
  press,
  action,
  ready,
  text,
  value,
  seen,
  saved,
  delay,
  inputFile,
  loadFile,
  dump,
  openButton
} from './driver.mjs'
const role = 'Projektleitung Software'
const cv =
  'Bei einer Lieferkrise koordinierte ich vier Teams und sparte 24 Stunden. Stichwort Geheimauszug926.'
const job = 'Krisenkommunikation und Projektplanung. Leitung von vier Teams für Logistikprozesse.'
const answer =
  'Als unser Projekt stockte, sollte ich die Lieferzeit reduzieren. Ich organisierte eine zweite Schicht. Dadurch sank die Wartezeit um 18 Stunden.'
const example = async (p) => {
  await press(p, 'profile-new')
  await p.fill('#p-role', role)
  await p.fill('#p-job', job)
  await p.fill('#p-cv', cv)
  await p.fill('#p-notes', 'Meine bevorzugte Teamgröße liegt zwischen vier und acht Mitarbeitern.')
  await press(p, 'profile-save')
  await ready(p, '#track')
  await saved(p)
}
const choose = (p, a, v) => p.selectOption('#' + a, String(v))
export async function journey({ page, test, shot, save }) {
  const p = await page()
  test('Musterprofil aktiv', await text(p, '.profile-title strong'), 'Product Manager')
  test(
    'GitHub-Ziel',
    await p.getAttribute('.topbar a.github', 'href'),
    'https://github.com/GodModeAI2025/interview-assistant'
  )
  await example(p)
  test('Eigenes Profil sichtbar', await text(p, '.profile-title strong'), role)
  await choose(p, 'track', 'story')
  await choose(p, 'count', 3)
  await choose(p, 'seconds', 45)
  const q2 = await text(p, '.next-list li:first-child p')
  await press(p, 'first', '1')
  test('Gewählte Frage nach vorne geholt', await text(p, '.hero h3'), q2)
  await press(p, 'star')
  test('Stern gesetzt', await p.getAttribute('[data-do=star]', 'aria-pressed'), 'true')
  await press(p, 'start')
  test('Reihenfolge übernommen', await text(p, '.hero h3'), q2)
  test('Vier STAR-Schritte', await p.locator('.plan li').count(), 4)
  test('Eigene Quelle', (await text(p, '.proof')).includes('Lieferkrise'))
  test('Keine Demowerte', (await text(p, '.proof')).includes('61 auf 74'), false)
  await delay(p, 1200)
  await press(p, 'pause')
  const t = await text(p, '#time')
  test('Timer läuft', t !== '00:00')
  await delay(p, 1230)
  test('Pause stabil', await text(p, '#time'), t)
  await press(p, 'pause')
  await press(p, 'feedback')
  test('Leere Antwort wird abgefangen', await p.locator('#answer').isVisible())
  await p.fill('#answer', answer)
  await saved(p)
  await p.reload()
  await ready(p)
  await press(p, 'resume')
  test('Antwort nach Neuladen', await value(p, '#answer'), answer)
  await press(p, 'pause')
  await p.locator('#answer').press('Control+Enter')
  test('STAR-Signale nach Tastaturkontakt', await p.locator('.feedback .tokens .positive').count(), 4)
  await press(p, 'edit-answer')
  await p.fill('#answer', answer + ' Die Rückmeldungen der Teams waren gut.')
  await press(p, 'feedback')
  const follow = await text(p, '.followup p')
  await shot(p, 'feedback')
  await press(p, 'follow')
  test('Nachfrage tatsächlich übernommen', await text(p, '.hero h3'), follow)
  test('Eine Zusatzfrage', (await text(p, '.hero .eyebrow')).toLowerCase().includes('2 von 4'))
  await p.fill('#answer', 'Nächstes Mal würde ich die Leitungen früh an der Zeitplanung beteiligen.')
  await press(p, 'skip')
  await press(p, 'guard-no')
  test('Überspringen abgebrochen', await text(p, '.hero h3'), follow)
  await press(p, 'feedback')
  await press(p, 'next')
  await press(p, 'skip')
  await p.fill('#answer', 'Letzter Prüfpunkt mit Rückfrage.')
  await press(p, 'feedback')
  await press(p, 'next')
  await ready(p, '.report')
  test('Übersprungene Frage im Bericht', await p.locator('.transcript').count(), 4)
  test('Drei beantwortet', await text(p, '.metrics div:first-child strong'), '3')
  for (const kind of ['md', 'text']) {
    const report = await loadFile(p, 'report-' + kind)
    test(
      'Vollständiger Bericht · ' + kind,
      report.content.includes('Letzter Prüfpunkt') &&
        report.content.includes('Rückmeldungen der Teams') &&
        report.content.includes('Übersprungen')
    )
    test('Kein kompletter Lebenslauf im Bericht · ' + kind, !report.content.includes('Geheimauszug926'))
    test('Endung · ' + kind, report.name.endsWith(kind === 'md' ? '.md' : '.txt'))
    await save('bericht.' + (kind === 'md' ? 'md' : 'txt'), report.content)
  }
  await press(p, 'go', 'history')
  await p.fill('#hsearch', 'letzter prüfpunkt')
  test('Verlauf in Antworten auffindbar', await p.locator('.entries li').count(), 1)
  await p.fill('#hsearch', 'niegefunden963')
  await press(p, 'clear-history')
  await press(p, 'detail')
  await press(p, 'rehearse')
  test('Richtige Frage erneut üben', await text(p, '.hero h3'), q2)
  await press(p, 'finish')
  await press(p, 'guard-no')
  test('Ende abgebrochen', await p.locator('#answer').isVisible())
  await press(p, 'finish')
  await press(p, 'guard-yes')
  await ready(p, '.report')
  await press(p, 'session-delete')
  await press(p, 'guard-yes')
  await saved(p)
  const rows = await dump(p)
  test('Nur leere Wiederholung gelöscht', rows.filter((d) => d.kind === 'session').length, 1)
  test(
    'Quellen im eigenen Backup vollständig',
    rows.some((d) => d.cv === cv && d.job === job)
  )
  test(
    'Gespeicherte Nachfrage am richtigen Ort',
    rows.find((d) => d.kind === 'session').entries[1].text,
    follow
  )
}
export async function bank({ page, test, shot }) {
  const p = await page()
  await press(p, 'go', 'bank')
  test('Fragen anfangs', await p.locator('.entries li').count(), 59)
  await choose(p, 'language', 'en')
  await choose(p, 'category', 'tech')
  test('Englisches Systemdesign', await p.locator('.entries li').count(), 8)
  await p.fill('#filter', 'cache')
  test('Passende Frage', await p.locator('.entries li').count(), 1)
  await press(p, 'star')
  const q = await text(p, '.entries li p')
  await choose(p, 'category', 'stars')
  await press(p, 'only')
  test('Gewählter englischer Text', await text(p, '.hero h3'), q)
  test('Englische Hinweise', await text(p, '.plan li:first-child strong'), 'Requirements')
  await press(p, 'go', 'bank')
  await press(p, 'star')
  await press(p, 'clear-search')
  await press(p, 'new-q')
  await choose(p, 'q-lang', 'de')
  await choose(p, 'q-topic', 'product')
  const raw = 'Wie erklären Sie <img src="xx" onerror="alert(1)"> und 92 %?'
  await p.fill('#q-text', raw)
  await press(p, 'q-save')
  test('Sonderzeichen und Text unverändert', await text(p, '.entries li p'), raw)
  test('Kein HTML aus Eingabe', await p.locator('.entries img').count(), 0)
  await press(p, 'edit-q')
  await p.fill('#q-text', 'Wie priorisieren Sie ein digitales Produkt?')
  await press(p, 'q-save')
  await press(p, 'star')
  await press(p, 'go', 'practice')
  await choose(p, 'track', 'own')
  test('Eigene Runde', await text(p, '.hero h3'), 'Wie priorisieren Sie ein digitales Produkt?')
  await choose(p, 'track', 'stars')
  test('Gemerkt verfügbar', await text(p, '.hero h3'), 'Wie priorisieren Sie ein digitales Produkt?')
  await press(p, 'go', 'bank')
  await press(p, 'edit-q')
  await press(p, 'q-delete')
  await press(p, 'guard-no')
  test('Noch geöffnet', await value(p, '#q-text'), 'Wie priorisieren Sie ein digitales Produkt?')
  await press(p, 'q-delete')
  await press(p, 'guard-yes')
  await saved(p)
  const rows = await dump(p)
  test(
    'Frage und Lesezeichen entfernt',
    rows.some((i) => ['star', 'question'].includes(i.kind)),
    false
  )
  await press(p, 'new-q')
  await p.fill('#q-text', 'Zusatz')
  await p.keyboard.press('Escape')
  await press(p, 'guard-no')
  test('Entwurf geschützt', await value(p, '#q-text'), 'Zusatz')
  await p.keyboard.press('Escape')
  await press(p, 'guard-yes')
  await press(p, 'clear-search')
  await p.fill('#filter', 'konflikt')
  await shot(p, 'suche')
}
export async function files({ page, test, save }) {
  const p = await page()
  const file = (name, buffer, type = 'text/plain') => ({ name, mimeType: type, buffer })
  await press(p, 'profile-new')
  await p.fill('#p-role', 'Testprofil')
  await inputFile(p, 'read-file', 'job', file('Stelle.md', Buffer.from(job)))
  await seen(p, '#p-job', job)
  test('Markdown als Text', await value(p, '#p-job'), job)
  await inputFile(p, 'read-file', 'job', file('leer.txt', Buffer.from('')))
  await seen(p, '[data-error]', 'lesbarer')
  test('Leere Datei ersetzt keinen Inhalt', await value(p, '#p-job'), job)
  await inputFile(p, 'read-file', 'job', file('Weitere.txt', Buffer.from('Neuer Inhalt')))
  await press(p, 'guard-no')
  test('Abbruch erhält Eingabe', await value(p, '#p-job'), job)
  const doc = `<?xml version="1.0" encoding="UTF-8"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body><w:p><w:r><w:t>Leitung &amp; </w:t></w:r><w:r><w:t>Überblick</w:t></w:r></w:p><w:p><w:r><w:t>Projekt Nummer 5</w:t></w:r></w:p></w:body></w:document>`
  const word = zipSync({ 'word/document.xml': strToU8(doc), '[Content_Types].xml': strToU8('<Types/>') })
  await inputFile(
    p,
    'read-file',
    'notes',
    file(
      'Notizen.docx',
      Buffer.from(word),
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
    )
  )
  await seen(p, '#p-notes', 'Überblick')
  test('Word-Absätze', await value(p, '#p-notes'), 'Leitung & Überblick\nProjekt Nummer 5')
  const { pdfFixture } = await import('./pdf.mjs')
  const pdf = await pdfFixture()
  await inputFile(p, 'read-file', 'cv', file('Lebenslauf.pdf', pdf, 'application/pdf'))
  await seen(p, '#p-cv', 'Krisenplanung', 18000)
  const content = await value(p, '#p-cv')
  test('PDF mit Umlaut und zweiter Seite', content.includes('Führung') && content.includes('Zweite Seite'))
  await inputFile(p, 'read-file', 'cv', file('kaputt.pdf', Buffer.from('keine PDF'), 'application/pdf'))
  await seen(p, '[data-error]', 'PDF', 15000)
  test('Defektes PDF ersetzt keine Angaben', await value(p, '#p-cv'), content)
  await press(p, 'profile-save')
  await saved(p)
  await p.reload()
  await ready(p)
  await p.locator('.profile [data-do=profile-edit]').first().click()
  test('PDF-Text überlebt Neuladen', await value(p, '#p-cv'), content)
  await press(p, 'close')
  const rows = await dump(p)
  const me = rows.find((x) => x.role === 'Testprofil')
  test(
    'Unterlagen in der Sicherung',
    me.cv.includes('Krisenplanung') && me.job === job && me.notes.includes('Projekt Nummer 5')
  )
  await save('unterlagen.txt', me.cv)
}
export async function live({ page, test, shot }) {
  const p = await page()
  await press(p, 'go', 'live')
  await press(p, 'live-start')
  await p.fill('#live-text', 'Wie gehen Sie mit einem Konflikt im Team um?')
  await seen(p, '#plan', 'STAR')
  test('STAR und relevanter Eintrag', (await text(p, '.proof')).includes('Teams'))
  await p.fill('#answer', 'Vorbereitung auf Runde 2.')
  await press(p, 'save-question')
  await press(p, 'companion')
  const companion = p
    .context()
    .pages()
    .find((q) => q !== p)
  await seen(companion, 'article', 'Konflikt')
  test(
    'Lesefenster enthält keine private Notiz',
    !(await text(companion, 'body')).includes('Vorbereitung auf')
  )
  await companion.locator('button').nth(1).click()
  test(
    'Schrift wächst',
    await companion.locator('article').evaluate((n) => parseFloat(getComputedStyle(n).fontSize) > 17)
  )
  await p.bringToFront()
  await p.locator('#answer').press('Control+Enter')
  await seen(companion, 'article', 'Bereit für')
  await p.fill('#live-text', 'Mit welcher Gehaltsvorstellung gehen Sie ins Gespräch?')
  await seen(companion, 'article', 'Spanne')
  test('Lesefenster aktualisiert', !(await text(companion, 'article')).includes('Konflikt'))
  await press(p, 'companion')
  await delay(p)
  test('Lesefenster geschlossen', companion.isClosed())
  await shot(p, 'live')
  await press(p, 'live-next')
  await press(p, 'live-next')
  test('Keine leere Frage angefügt', await p.locator('section details').count(), 2)
  await p.fill('#live-text', 'Wie skalieren Sie ein System?')
  await p.fill('#answer', 'Ausfallstrategie.')
  await saved(p)
  await p.reload()
  await ready(p)
  await press(p, 'go', 'live')
  await press(p, 'resume')
  test('Frage erhalten', await value(p, '#live-text'), 'Wie skalieren Sie ein System?')
  test('Notiz erhalten', await value(p, '#answer'), 'Ausfallstrategie.')
  await press(p, 'finish')
  await press(p, 'guard-yes')
  await ready(p, '.report')
  test('Drei Protokolleinträge', await p.locator('.transcript').count(), 3)
  const f = await loadFile(p, 'report-text')
  test(
    'Mitschrift mit beiden Notizen und leerer zweiter Antwort',
    f.content.includes('Vorbereitung auf Runde 2.') &&
      f.content.includes('Ausfallstrategie.') &&
      f.content.includes('Gehaltsvorstellung')
  )
  await press(p, 'redo')
  test(
    'Live-Fragen als Training',
    await text(p, '.hero h3'),
    'Wie gehen Sie mit einem Konflikt im Team um?'
  )
}
export async function persistence({ test, page, contextual, engine }) {
  const c = await contextual()
  let p = await page(c)
  await press(p, 'profile-new')
  await p.fill('#p-role', 'Kommunikation')
  await p.fill('#p-notes', 'Hier bleibt ein noch offener Profilentwurf.')
  await p.reload()
  await ready(p, action('rescue'))
  await press(p, 'rescue')
  await press(p, 'draft')
  test('Unterbrochener Entwurf', await value(p, '#p-notes'), 'Hier bleibt ein noch offener Profilentwurf.')
  await press(p, 'profile-save')
  await press(p, 'start')
  await p.fill('#answer', answer)
  await saved(p)
  if (engine === 'chromium') {
    const crash = await p.context().newCDPSession(p)
    const gone = p.waitForEvent('crash', { timeout: 5000 })
    void crash.send('Page.crash').catch(() => {})
    await gone
    test('Echter Prozessabbruch beobachtet', true)
  }
  await p.close()
  p = await page(c)
  await press(p, 'resume')
  test('Bestätigte Antwort nach neuer Seite', await value(p, '#answer'), answer)
  const marker = 'Letztes Wort vor dem Schließen'
  await p.fill('#answer', marker)
  await p.close()
  p = await page(c)
  if (await p.locator(action('rescue')).count()) {
    await press(p, 'rescue')
    if (await p.locator(action('recover')).count()) {
      await press(p, 'recover')
      await ready(p, '#answer')
    } else await press(p, 'close')
  }
  if (!(await p.locator('#answer').count())) await press(p, 'resume')
  test('Letzte Eingabe nach sofortigem Schließen erreichbar', await value(p, '#answer'), marker)
}
export async function data({ test, page, shot }) {
  const p = await page()
  await example(p)
  await press(p, 'go', 'bank')
  await press(p, 'new-q')
  await p.fill('#q-text', 'Wie erhalten Sie eine konsistente Datensicherung?')
  await press(p, 'q-save')
  await press(p, 'star')
  await press(p, 'only')
  await p.fill('#answer', answer)
  await saved(p)
  await press(p, 'go', 'practice')
  await openButton(p, 'data')
  const download = await loadFile(p, 'backup')
  test('JSON-Dateiname', download.name.endsWith('.json'))
  const bundle = JSON.parse(download.content)
  test(
    'Schema und aktive Runde',
    bundle.items.find((row) => row.kind === 'session').entries[0].answer,
    answer
  )
  test('Fünf Einträge inklusive Lesezeichen', bundle.items.length, 5)
  const file = (content) => ({
    name: 'Sicherung.json',
    mimeType: 'application/json',
    buffer: Buffer.from(content)
  })
  await inputFile(p, 'restore', null, file('{"format":"Interviewstudio","items":[]}'))
  await seen(p, '[data-error]', 'Sicherung')
  test('Fehler abgefangen', await p.locator('[data-error]').isVisible())
  await inputFile(p, 'restore', null, file(download.content))
  await press(p, 'guard-no')
  test('Abbruch erhält Bestand', JSON.parse((await loadFile(p, 'backup')).content).items.length, 5)
  await inputFile(p, 'restore', null, file(download.content))
  await press(p, 'guard-yes')
  await ready(p, '.entries')
  await saved(p)
  const rows = await dump(p)
  test('Kopie ohne Überschreiben', rows.length, 10)
  const qs = rows.filter((q) => q.kind === 'question'),
    ss = rows.filter((q) => q.kind === 'session')
  test('Kopien mit zwei verschiedenen Kennungen', qs.length === 2 && qs[0].id !== qs[1].id)
  test(
    'Kopierte Frage und Profil verknüpft',
    ss.every(
      (s) =>
        qs.some((q) => q.id === s.entries[0].qid) && rows.some((p) => p.id === s.profile && p.role === role)
    ) && ss[0].profile !== ss[1].profile
  )
  test(
    'Lesezeichen passen zu den Kopien',
    rows.filter((d) => d.kind === 'star').every((s) => qs.some((q) => q.id === s.qid))
  )
  await openButton(p, 'data')
  await press(p, 'erase')
  await press(p, 'guard-no')
  test('Löschen verworfen', JSON.parse((await loadFile(p, 'backup')).content).items.length, 10)
  await press(p, 'erase')
  await press(p, 'guard-yes')
  await ready(p, '.blank')
  await saved(p)
  await p.reload()
  await ready(p, '.blank')
  test('Keine Profile verbleiben', await p.locator('.sidebar .profile-button').count(), 0)
  await shot(p, 'leer')
  await p.locator('main [data-do=profile-demo]').click()
  test('Musterprofil aktivierbar', await text(p, '.profile-title strong'), 'Product Manager')
}
async function twoWindows({ page, test, contextual }) {
  const c = await contextual()
  const a = await page(c)
  await example(a)
  const b = await page(c)
  await press(b, 'profile-new')
  await b.fill('#p-role', 'Eigener Entwurf B')
  await b.fill('#p-company', 'Test-60')
  await a.bringToFront()
  await press(a, 'go', 'bank')
  await press(a, 'new-q')
  await a.fill('#q-text', 'Was ist eine Kontrollgruppe?')
  await press(a, 'q-save')
  await saved(a)
  await b.bringToFront()
  await delay(b, 1440)
  test('Profilentwurf in B nach Speicherung in A erhalten', await value(b, '#p-company'), 'Test-60')
  await press(b, 'profile-save')
  const rows = await dump(b)
  test(
    'Neue Frage von A in Export B',
    rows.some((q) => q.text === 'Was ist eine Kontrollgruppe?')
  )
  test(
    'Neues Profil B in Export B',
    rows.some((p) => p.role === 'Eigener Entwurf B')
  )
  await a.bringToFront()
  await seen(a, '.profile-scroll', 'Eigener Entwurf B')
  const rowsA = await dump(a)
  test(
    'A sieht beide Änderungen ohne Neuladen',
    rowsA.some((p) => p.company === 'Test-60') &&
      rowsA.some((q) => q.text === 'Was ist eine Kontrollgruppe?')
  )
  await press(a, 'go', 'practice')
  await a.locator('.profile [data-do=profile-edit]').first().click()
  await a.fill('#p-notes', 'Version A · parallel')
  await b.bringToFront()
  const original = rowsA.find((p) => p.role === role)
  await press(b, 'profile-use', original.id)
  await b.locator('.profile [data-do=profile-edit]').first().click()
  await b.fill('#p-notes', 'Version B · parallel')
  await press(b, 'profile-save')
  await saved(b)
  await a.bringToFront()
  await delay(a, 1470)
  test('Bearbeitung in A noch offen', await value(a, '#p-notes'), 'Version A · parallel')
  await press(a, 'profile-save')
  await seen(a, '#guard-title', 'geändert')
  await press(a, 'guard-yes')
  await saved(a)
  const finalA = await dump(a)
  await b.bringToFront()
  await seen(b, '.profile-scroll', 'Kopie')
  const finalB = await dump(b)
  for (const [label, records] of [
    ['A', finalA],
    ['B', finalB]
  ])
    test(
      'Beide konkurrierenden Fassungen in ' + label,
      records.some((p) => p.notes === 'Version A · parallel') &&
        records.some((p) => p.notes === 'Version B · parallel')
    )
}
export const syncfile = twoWindows
export const syncweb = twoWindows
export const http = journey

export async function conflict({ contextual, page, test, shot }) {
  const c = await contextual(),
    a = await page(c)
  await press(a, 'start')
  await press(a, 'pause')
  await a.fill('#answer', 'Gemeinsamer Anfang')
  await saved(a)
  const b = await page(c)
  await press(b, 'resume')
  test('Gleiche Ausgangsantwort', await value(b, '#answer'), 'Gemeinsamer Anfang')
  const texts = ['Fassung A mit einer Idee', 'Fassung B mit einer anderen Idee']
  await Promise.all([a.fill('#answer', texts[0]), b.fill('#answer', texts[1])])
  const conflictPage = await Promise.any(
    [a, b].map(async (p) => {
      await ready(p, action('resolve'))
      return p
    })
  )
  const other = conflictPage === a ? b : a
  test(
    'Konkurrierende Fassung offen',
    await value(conflictPage, '#answer'),
    texts[conflictPage === a ? 0 : 1]
  )
  test('Konflikt mit Erklärung', (await text(conflictPage, '#storage-warn')).includes('zweiten Fenster'))
  await shot(conflictPage, 'konflikt')
  await press(conflictPage, 'resolve')
  await ready(conflictPage, '#hist-list')
  await saved(conflictPage)
  const verify = async (p, id) => {
    await p.bringToFront()
    await p.waitForTimeout(1400)
    const rows = await dump(p)
    test(
      id + ' · beide Antworten in eigenen Gesprächen',
      rows
        .filter((d) => d.kind === 'session')
        .map((d) => d.entries[0].answer)
        .sort(),
      texts
    )
    test(id + ' · genau ein zugehöriges Profil', rows.filter((d) => d.kind === 'profile').length, 1)
  }
  await verify(other, 'Ausgangsfenster')
  await verify(conflictPage, 'Kopie')
  await a.close()
  await b.close()
  await verify(await page(c), 'Erneut geöffnet')
}

export async function drafts({ page, test, engine }) {
  const p = await page()
  await press(p, 'profile-new')
  await p.fill('#p-role', 'Zu verwerfender Entwurf')
  await p.reload()
  await ready(p, action('rescue'))
  await press(p, 'rescue')
  await press(p, 'drop-draft', '0')
  await press(p, 'guard-no')
  test(
    'Abbruch erhält ungesicherten Entwurf',
    (await text(p, '#sheet')).includes('Zu verwerfender Entwurf')
  )
  await press(p, 'drop-draft', '0')
  await press(p, 'guard-yes')
  test('Nur gewählter Entwurf verworfen', await p.locator(action('drop-draft')).count(), 0)
  await press(p, 'close')
  await p.reload()
  await ready(p)
  test('Kein veralteter Hinweis nach Neuladen', await p.locator(action('rescue')).count(), 0)
  if (engine !== 'chromium') return
  const c = p.context()
  const draft = 'Letzte Eingabe vor dem sofortigen Prozessabbruch'
  await press(p, 'start')
  await saved(p)
  const crash = await c.newCDPSession(p)
  const gone = p.waitForEvent('crash', { timeout: 5700 })
  await p.fill('#answer', draft)
  void crash.send('Page.crash').catch(() => {})
  await gone
  await p.close()
  const next = await page(c)
  if (await next.locator(action('rescue')).count()) {
    await press(next, 'rescue')
    if (await next.locator(action('recover')).count()) {
      await press(next, 'drop-recovery')
      await press(next, 'guard-no')
      await press(next, 'recover')
      await ready(next, '#answer')
    } else await press(next, 'close')
  }
  if (!(await next.locator('#answer').count())) await press(next, 'resume')
  test('Letzte Eingabe beim Prozessabbruch erreichbar', await value(next, '#answer'), draft)
  const archive = await dump(next)
  test(
    'Wiederhergestellte Fassung wirklich im Download',
    archive.some((d) => d.kind === 'session' && d.entries[0].answer === draft)
  )
}
