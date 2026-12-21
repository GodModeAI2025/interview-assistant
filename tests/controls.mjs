import { execFile } from 'node:child_process'
import { promisify } from 'node:util'
import { join } from 'node:path'
import { artifact, press, action, ready, text, value, dump, loadFile } from './driver.mjs'

const first = (p, a, id) => p.locator(action(a, id)).first()
const tap = async (p, a, id) => {
  const layer = (await p.locator('#guard[open]').count())
    ? '#guard '
    : (await p.locator('#sheet[open]').count())
      ? '#sheet '
      : ''
  await p
    .locator(layer + action(a, id))
    .first()
    .tap()
}
const close = async (p) => {
  await p.keyboard.press('Escape')
  await p.locator('#sheet[open]').waitFor({ state: 'hidden' })
}
export async function mobile({ page, test, shot }) {
  for (const [w, h] of [
    [320, 680],
    [390, 844],
    [820, 960]
  ]) {
    const p = await page(null, { touch: true, width: w, height: h, dark: w === 320 })
    await tap(p, 'menu')
    await tap(p, 'profiles')
    await tap(p, 'profile-new')
    await p.fill('#p-role', 'Prozessplanung')
    await p.fill(
      '#p-job',
      'Abläufe analysieren. Lernmaterial entwickeln. Zielkonflikte im Team lösen. Einsatz von Python und SQL.'
    )
    await p.fill('#p-cv', 'Ich habe Lernmaterial entwickelt, Abläufe analysiert und SQL verwendet.')
    await tap(p, 'profile-save')
    await p.locator('#sheet[open]').waitFor({ state: 'hidden' })
    await ready(p, '#main .profile-title')
    test(w + ' · eigene Stelle in der Karte', await text(p, '.profile-title strong'), 'Prozessplanung')
    await tap(p, 'match')
    const questions = await p.locator('.option-box p[lang] strong').allInnerTexts()
    test(w + ' · verschiedene Ziele vorhanden', questions.length >= 2)
    await tap(p, 'skill-practice', '1')
    test(w + ' · zweite Stelle aus der Auswahl', await text(p, '.hero h3'), questions[1])
    await tap(p, 'pause')
    await p.fill('#answer', 'Ich erstellte 12 Lernblätter mit meinem Team.')
    await tap(p, 'feedback')
    await tap(p, 'next')
    await ready(p, '.report')
    await tap(p, 'go', 'practice')
    await tap(p, 'match')
    await tap(p, 'skill-round')
    test(w + ' · erste Frage der Stellenauswahl', await text(p, '.hero h3'), questions[0])
    test(
      w + ' · alle Themen geplant',
      (await text(p, '.hero .eyebrow')).toLowerCase().includes('1 von ' + questions.length)
    )
    await tap(p, 'go', 'live')
    await tap(p, 'live-start')
    await p.fill('#live-text', 'Wie haben Sie im Team einen Konflikt gelöst?')
    await ready(p, '.guide')
    if (w <= 736) {
      await tap(p, 'to-guide')
      test(
        w + ' · Hinweise im Blick',
        await p.evaluate(
          () =>
            document.activeElement?.classList.contains('assist') &&
            document.querySelector('.guide').getBoundingClientRect().top < innerHeight - 100
        )
      )
      await tap(p, 'to-input')
      test(
        w + ' · Frage weiter bearbeiten',
        await p.evaluate(() => document.activeElement?.id),
        'live-text'
      )
    }
    await p.fill('#answer', 'Übernommen · ' + w)
    await tap(p, 'save-question')
    await tap(p, 'live-next')
    await ready(p, '.live-input')
    test(w + ' · neue Frage', await value(p, '#live-text'), '')
    await tap(p, 'finish')
    await tap(p, 'guard-yes')
    await ready(p, '.report')
    await tap(p, 'go', 'history')
    test(w + ' · drei Sitzungen', await p.locator('.entries li').count(), 3)
    await tap(p, 'go', 'bank')
    await p.fill('#filter', 'im Team einen Konflikt gelöst')
    test(w + ' · markierte Frage', await p.locator('.entries [aria-pressed=true]').count(), 1)
    await shot(p, 'fragen-' + w)
    await tap(p, 'menu')
    await tap(p, 'profiles')
    await tap(p, 'profile-delete')
    await tap(p, 'guard-no')
    await close(p)
    const data = await dump(p)
    test(
      w + ' · Bericht mit richtiger Frage und Notiz',
      data.some(
        (q) =>
          q.mode === 'live' &&
          q.entries[0].answer === 'Übernommen · ' + w &&
          q.entries[0].text.includes('einen Konflikt')
      )
    )
    await tap(p, 'menu')
    await tap(p, 'profiles')
    await tap(p, 'profile-delete')
    await tap(p, 'guard-yes')
    await p.locator('#sheet[open]').waitFor({ state: 'hidden' })
    const remaining = await dump(p)
    test(
      w + ' · abhängige Gespräche entfernt, eigene Frage erhalten',
      remaining.filter((r) => r.kind === 'session').length === 0 &&
        remaining.some((r) => r.kind === 'question') &&
        remaining.some((r) => r.demo)
    )
    await p.close()
  }
}

export async function keyboard({ page, test, engine, shot }) {
  const p = await page(null, { width: 1360, height: 795 })
  const tab = engine === 'webkit' ? 'Alt+Tab' : 'Tab'
  const focus = () =>
    p.evaluate(() => {
      const n = document.activeElement
      return n.id || n.dataset.do || n.className || n.tagName
    })
  await p.keyboard.press(tab)
  test('Sprung zum Inhalt zuerst', await focus(), 'skip')
  await p.keyboard.press('Enter')
  test('Fokus im Hauptteil', await focus(), 'main')
  await p.keyboard.press(tab)
  test('Sprachwahl per Tab', await focus(), 'language')
  for (const id of ['track', 'count', 'seconds']) {
    await p.keyboard.press(tab)
    test('Fokus auf ' + id, await focus(), id)
  }
  for (let i = 0; i < 5 && (await focus()) !== 'start'; i++) await p.keyboard.press(tab)
  test('Training per Tastatur erreichbar', await focus(), 'start')
  await p.keyboard.press('Space')
  await ready(p, '#answer')
  test('Start fokussiert Überschrift', await focus(), 'title')
  await p.fill('#answer', 'Ich bereitete den Termin mit meiner Kollegin vor.')
  await p.keyboard.press('Meta+Enter')
  await ready(p, '.feedback')
  test('Kurzbefehl zum Feedback', await p.locator('.feedback').count(), 1)
  await first(p, 'finish').press('Enter')
  test('Abbruch erhält zuerst den Fokus', await focus(), 'guard-no')
  await p.keyboard.press('Escape')
  test('Abbruch führt zurück zum Ende', await focus(), 'finish')
  await first(p, 'browser').press('Enter')
  await ready(p, '#sheet[open]')
  test('Acht Funktionsprüfungen im Browser', await p.locator('.checks li').count(), 8)
  await close(p)
  test('Fokus nach Dialogschluss', await focus(), 'browser')
  await p.setViewportSize({ width: 1060, height: 480 })
  await first(p, 'sound').press('Enter')
  await ready(p, '#sheet[open]')
  await p.keyboard.press(tab)
  test('Textbereich bekommt eigenen Fokus', await focus(), 'sheet-body')
  await p.keyboard.press('End')
  await p.waitForFunction(() => document.querySelector('.sheet-body').scrollTop > 40, null, {
    timeout: 2000
  })
  test(
    'Informationsbereich per Taste verschoben',
    await p.locator('.sheet-body').evaluate((n) => n.scrollTop > 40)
  )
  await close(p)
  await p.setViewportSize({ width: 1360, height: 795 })
  await first(p, 'help').press('Enter')
  await p.locator('#sheet .sheet-body > details > summary').last().press('Enter')
  await ready(p, '.legal')
  test('Lizenzen eingebunden', (await p.locator('.legal details').count()) >= 10)
  await p.locator('.legal summary').first().press('Space')
  test('Lizenz als lesbarer Text', (await text(p, '.legal details[open] pre')).length > 300)
  test(
    'GitHub-Symbol verweist ins eigene Repository',
    await p.locator('#sheet .github').getAttribute('href'),
    'https://github.com/GodModeAI2025/interview-assistant'
  )
  await close(p)
  await first(p, 'go', 'practice').press('Enter')
  await p.selectOption('#count', '1')
  let previous = await text(p, '.hero h3')
  for (let i = 0; i < 9; i++) {
    await first(p, 'mix').press('Enter')
    const next = await text(p, '.hero h3')
    test('Mischen bei Einzelfrage ' + (i + 1), next !== previous)
    previous = next
  }
  await press(p, 'star')
  await p.selectOption('#track', 'stars')
  test('Bei nur einer gemerkten Frage kein leeres Mischen', await p.locator(action('mix')).count(), 0)
  await p.selectOption('#track', 'own')
  await press(p, 'reset-track')
  test('Leere Auswahl verlassen', await value(p, '#track'), 'mix')
  await shot(p, 'fokus')
}

export async function print({ page, contextual, test, engine, save, name }) {
  // Fange den Dialogaufruf ab und überlasse Chromium den eigentlichen PDF-Druck.
  const ctx = await contextual({
    init: () => {
      window.print = () => (window.printRequests = (window.printRequests || 0) + 1)
    }
  })
  const p = await page(ctx)
  await press(p, 'profile-new')
  await p.fill('#p-role', 'Teamleitung Betrieb')
  await p.fill('#p-cv', 'Geschützter Lebenslauf NurFürMich476')
  await p.fill('#p-notes', 'Notiz 882privat')
  await press(p, 'profile-save')
  await p.selectOption('#count', '1')
  await press(p, 'start')
  const question = await text(p, '.hero h3')
  await p.fill(
    '#answer',
    'Zum Einstieg im Team: Prüfanfang002.\n' +
      'Ich plante 35 Gespräche und verkürzte die Bearbeitung um 4 Tage.\n'.repeat(67) +
      'Zusatz708ENDE'
  )
  await press(p, 'feedback')
  await press(p, 'next')
  await ready(p, '.report')
  await press(p, 'print')
  await p.waitForFunction(() => window.printRequests === 1)
  await p.emulateMedia({ media: 'print' })
  test('Bericht für Druck sichtbar', await p.locator('#print').isVisible())
  test('Werkzeuge im Druck verborgen', await p.locator('#app').isVisible(), false)
  let result = await p.locator('#print').textContent()
  const normal = (s) => s.replace(/\s+/g, ' ')
  if (engine === 'chromium') {
    const pdf = await p.pdf({ format: 'A4', printBackground: true })
    await save('auswertung.pdf', pdf)
    test('PDF-Kopf', pdf.slice(0, 5).toString(), '%PDF-')
    const file = join(artifact, engine + '-' + name + '-auswertung.pdf')
    result = (await promisify(execFile)('pdftotext', ['-layout', file, '-'])).stdout
    test('Mehrseitige Ausgabe', result.split('\f').filter((a) => a.trim()).length >= 2)
  }
  test(
    'Erste und letzte Seite',
    result.includes('Prüfanfang002') &&
      result.includes('Zusatz708ENDE') &&
      normal(result).includes(normal(question))
  )
  test('Keine Profilfelder im Bericht', !result.includes('NurFürMich476') && !result.includes('882privat'))
  test('Keine abgeschnittene Antwort', (result.match(/35 Gespräche/g) || []).length, 67)
  await p.dispatchEvent('body', 'afterprint', { bubbles: true })
  await p.emulateMedia({ media: 'screen' })
  test('Druckinhalt anschließend gelöscht', await p.locator('#print').textContent(), '')
}

export async function coaching({ page, test, shot }) {
  const p = await page()
  await p.selectOption('#track', 'story')
  await p.selectOption('#count', '3')
  await press(p, 'start')
  const firstQuestion = await text(p, '.hero h3')
  await p.fill('#answer', 'Eine knappe Antwort.')
  await press(p, 'feedback')
  await press(p, 'next')
  await p.fill(
    '#answer',
    'Als wir im Team das Projekt planten, war mein Ziel ein früherer Termin. Ich reservierte die Räume. Dadurch sparten wir 5 Tage.'
  )
  await press(p, 'feedback')
  await press(p, 'next')
  const third = await text(p, '.hero h3')
  await press(p, 'skip')
  await ready(p, '.report')
  test('Zwei offene Stellen statt voller Runde', await p.locator('.next-round li').count(), 2)
  test('Überspringen als Grund benannt', (await text(p, '.next-round')).includes('Übersprungen'))
  await press(p, 'focus-practice')
  test('Offene Frage zuerst', await text(p, '.hero h3'), firstQuestion)
  test('Keine alte Antwort im Eingabefeld', await value(p, '#answer'), '')
  const next =
    'Im Projekt für das ganze Team lautete mein Ziel, den Termin zu halten. Ich änderte die Reihenfolge. Dadurch sparten wir 7 Tage.'
  await p.fill('#answer', next)
  await press(p, 'feedback')
  await p.locator('.previous summary').click()
  test('Vergleich zeigt eigene letzte Fassung', await text(p, '.previous .pre'), 'Eine knappe Antwort.')
  test('Zusätzliches Signal im neuen Text', (await text(p, '.previous')).includes('Eigenanteil'))
  await p.locator('.previous').scrollIntoViewIfNeeded()
  await shot(p, 'vergleich')
  await press(p, 'next')
  test('Vollständig beantwortete Frage ausgelassen', await text(p, '.hero h3'), third)
  await press(p, 'skip')
  await ready(p, '.report')
  test('Nur die übersprungene Frage erneut vorgeschlagen', await p.locator('.next-round li').count(), 1)
  await press(p, 'go', 'history')
  const old = await p
    .locator('.entries li')
    .last()
    .locator('[data-do=session-delete]')
    .getAttribute('data-id')
  await press(p, 'session-delete', old)
  await press(p, 'guard-yes')
  await p.waitForFunction(() => document.querySelectorAll('.entries li').length === 1)
  await press(p, 'detail')
  test('Kein Vergleich nach Entfernen der Quelle', await p.locator('.previous').count(), 0)
  test('Die neuere Antwort bleibt erhalten', (await text(p, '.transcript:first-child')).includes(next))
  await press(p, 'go', 'live')
  await press(p, 'live-start')
  await p.fill('#answer', 'Mein Gesprächseindruck als Notiz ohne Frage')
  await press(p, 'finish')
  await press(p, 'guard-yes')
  await ready(p, '.report')
  test('Keine Frage hinzuerfunden', await text(p, '.metrics div:first-child strong'), '0')
  test('Alle Wörter der Notiz gezählt', await text(p, '.metrics div:nth-child(3) strong'), '6')
  test(
    'Notiz ohne Frage bleibt lesbar',
    await text(p, '.transcript .pre'),
    'Mein Gesprächseindruck als Notiz ohne Frage'
  )
  test(
    'Kein Üben ohne Frage',
    await p.locator('[data-do=redo],[data-do=rehearse],[data-do=save-question]').count(),
    0
  )
  const file = await loadFile(p, 'report-md')
  test(
    'Notiz im echten Markdown-Download',
    file.content.includes('Mein Gesprächseindruck als Notiz ohne Frage')
  )
  await p.reload()
  await ready(p)
  await press(p, 'go', 'history')
  await p.fill('#hsearch', 'gesprächseindruck')
  await press(p, 'detail')
  test(
    'Notiz nach Neustart',
    await text(p, '.transcript .pre'),
    'Mein Gesprächseindruck als Notiz ohne Frage'
  )
}

export async function examples({ page, test, shot }) {
  const p = await page(null, { width: 1440, height: 1090, noMotion: false })
  await p.waitForTimeout(500)
  test('Erstes Interview erkennbar', await text(p, '.profile-title strong'), 'Product Manager')
  await shot(p, 'training')
  await p.setViewportSize({ width: 390, height: 844 })
  await p.waitForTimeout(250)
  await shot(p, 'mobil')
  await p.setViewportSize({ width: 1360, height: 1010 })
  await p.emulateMedia({ colorScheme: 'dark' })
  await press(p, 'go', 'live')
  await press(p, 'live-start')
  await p.fill(
    '#live-text',
    'Wie haben Sie zwei Teams mit widersprüchlichen Prioritäten zu einer Entscheidung geführt?'
  )
  await p.fill(
    '#answer',
    'Workshop mit beiden Teams. Welche Aufgabe bringt den größten Nutzen für die Kunden?'
  )
  await p.mouse.move(2, 2)
  await p.waitForTimeout(550)
  test('Passende Fundstelle zur Entscheidung', (await text(p, '.proof')).includes('Workshop'))
  await shot(p, 'live')
  await press(p, 'go', 'practice')
  await p.setViewportSize({ width: 320, height: 680 })
  await p.evaluate(() => (document.documentElement.style.fontSize = '135%'))
  await p.selectOption('#track', 'product')
  await p.selectOption('#seconds', '0')
  await p.waitForTimeout(450)
  await shot(p, 'gross')
}

export async function profiles({ page, test }) {
  const p = await page()
  for (const name of ['Erster Text', 'Zweiter Text']) {
    await press(p, 'profile-new')
    await p.fill('#p-role', 'Stadtplanung')
    await p.fill('#p-notes', name)
    await press(p, 'profile-save')
    await p.locator('#sheet[open]').waitFor({ state: 'hidden' })
  }
  const slots = p.locator('.sidebar .profile-button')
  const labels = await slots.allInnerTexts()
  test('Gleich beschriftete Zielrollen lassen sich unterscheiden', new Set(labels).size, 3)
  for (const [i, note] of ['Zweiter Text', 'Erster Text'].entries()) {
    const item = slots.nth(i)
    await item.click()
    if (await p.locator('#sheet[open]').count()) await close(p)
    await press(p, 'profile-edit')
    test('Profil ' + (i + 1) + ' öffnet die korrekten Notizen', await value(p, '#p-notes'), note)
    await close(p)
  }
  await press(p, 'profile-edit')
  await p.fill('#p-role', 'Bauwesen')
  await p.keyboard.press('Escape')
  await press(p, 'guard-no')
  test('Offene Änderung bleibt erhalten', await value(p, '#p-role'), 'Bauwesen')
  await p.keyboard.press('Escape')
  await press(p, 'guard-yes')
  test('Verwerfen lässt Profil unverändert', await text(p, '.profile-title strong'), 'Stadtplanung')
}
