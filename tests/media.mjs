import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import {
  file,
  launch,
  press,
  text,
  inputFile,
  saved,
  ready,
  value,
  dump,
  action,
  openButton,
  delay,
  seen
} from './driver.mjs'

const dir = process.env.QA_AUDIO
const models = { de: 'vosk-model-small-de-0.15.zip', en: 'vosk-model-small-en-us-0.15.zip' }
async function enable(p, lang, test) {
  await openButton(p, 'sound')
  const need = await p.locator(action('set-pack', lang)).count()
  if (need) {
    const name = models[lang]
    if (!process.env.MODELS_DIR) throw Error('Für die kompakte HTML-Datei MODELS_DIR angeben.')
    await inputFile(p, 'set-pack', lang, {
      name,
      mimeType: 'application/zip',
      buffer: Buffer.from('Falscher Inhalt')
    })
    await seen(p, '[data-error]', name)
    test('Falsche Sprachdatei abgefangen · ' + lang, await p.locator('[data-error]').isVisible())
    await inputFile(p, 'set-pack', lang, join(process.env.MODELS_DIR, name))
    await p.locator(action('set-pack', lang)).waitFor({ state: 'hidden', timeout: 14500 })
  }
  await press(p, 'close')
}
export async function voice({ page, test, shot, save }) {
  if (!dir) throw Error('QA_AUDIO fehlt.')
  const p = await page()
  const transcript = {}
  for (const lang of ['de', 'en']) {
    await p.selectOption('#language', lang)
    await enable(p, lang, test)
    await press(p, 'start')
    await press(p, 'listen')
    await inputFile(p, 'capture', 'file', join(dir, lang + '.wav'))
    await ready(p, '#stop-mic')
    await p.locator('#listen').waitFor({ state: 'visible', timeout: 37000 })
    const t = await value(p, '#answer')
    transcript[lang] = t
    test(
      'Tatsächliche Spracherkennung · ' + lang,
      lang === 'de'
        ? /arbeit im team/i.test(t) && /konflikt/i.test(t)
        : /last project/i.test(t) && /conflict/i.test(t)
    )
    await saved(p)
    await shot(p, 'diktat-' + lang)
    await press(p, 'go', 'practice')
  }
  const exportRows = await dump(p)
  for (const key of ['de', 'en'])
    test(
      'Erkannter Text im Download · ' + key,
      exportRows.some(
        (s) => s.kind === 'session' && s.lang === key && s.entries[0].answer === transcript[key]
      )
    )
  await save('spracherkennung.json', JSON.stringify(transcript))
}
export async function mic({ test, shot, engine, proof }) {
  if (engine !== 'chromium' || !dir) throw Error('Chromium und QA_AUDIO erforderlich.')
  // Ein eigener Browser mit ausschließlich virtuellen Geräten. Keine reale Quelle wird geöffnet.
  const b = await launch('chromium', [
    '--use-fake-device-for-media-stream',
    '--use-fake-ui-for-media-stream',
    '--use-file-for-fake-audio-capture=' + join(dir, 'de.wav')
  ])
  try {
    const c = await b.newContext({ permissions: ['microphone'] })
    const p = await c.newPage()
    p.setDefaultTimeout(7500)
    const errors = []
    p.on('pageerror', (err) => errors.push(err.message.slice(0, 125)))
    p.on('console', (e) => {
      if (e.type() === 'error') proof.errors.push(e.text().slice(0, 165))
      if (e.type() === 'debug' && e.text().startsWith('QA_UI '))
        proof.actions.push(JSON.parse(e.text().slice(6)))
    })
    await p.addInitScript(() => {
      if (!navigator.mediaDevices) return
      addEventListener(
        'click',
        (event) => {
          const node = event.target.closest('button[data-do]')
          if (node && event.isTrusted)
            console.debug('QA_UI ' + JSON.stringify(['click', node.dataset.do, node.textContent]))
        },
        true
      )
      window.testTracks = []
      const previous = navigator.mediaDevices.getUserMedia.bind(navigator.mediaDevices)
      navigator.mediaDevices.getUserMedia = async (opts) => {
        const tracks = await previous(opts)
        window.testTracks.push(...tracks.getTracks())
        return tracks
      }
    })
    await p.goto(file, { timeout: 35000 })
    await enable(p, 'de', test)
    await press(p, 'start')
    await press(p, 'listen')
    test('Keine Freigabe vor Tastendruck', await p.evaluate(() => window.testTracks.length), 0)
    await press(p, 'capture', 'mic')
    await p.waitForFunction(
      () =>
        document.querySelector('#mic-state').textContent.includes('aktiv') ||
        document.querySelector('#toast').textContent.includes('erkenn') ||
        document.querySelector('#stop-mic').hidden,
      null,
      { timeout: 13000 }
    )
    test(
      'Mikrofon gestartet',
      (await text(p, '#mic-state')) || (await text(p, '#toast')),
      'Mikrofon aktiv · lokal'
    )
    test(
      'Eine aktive Audiospur',
      await p.evaluate(() => window.testTracks.map((t) => [t.kind, t.readyState])),
      [['audio', 'live']]
    )
    await seen(p, '#answer', 'konflikt', 25000)
    await shot(p, 'mikrofon')
    await press(p, 'stop-mic')
    await ready(p, '#listen')
    const t = await value(p, '#answer')
    test('Mikrofontext aus Test-WAV', t.includes('team') && t.includes('konflikt'))
    test(
      'Audioquelle nach Stopp beendet',
      await p.evaluate(() => window.testTracks.every((t) => t.readyState === 'ended'))
    )
    await press(p, 'listen')
    await press(p, 'capture', 'mic')
    await ready(p, '#stop-mic')
    await press(p, 'go', 'history')
    await ready(p, '.entries')
    test(
      'Auch beim Bereichswechsel beendet',
      await p.evaluate(() => window.testTracks.every((t) => t.readyState === 'ended'))
    )
    test('Keine unaufgefangenen Fehler', errors.length, 0)
  } finally {
    await b.close()
  }
}
// Ein kontrollierter Medienlieferant liefert eine reale MediaStream-Spur mit synthetischer Sprache.
// Der Test bedient keine Systemfreigabe und hat keinen Zugriff auf Fensterinhalte des Rechners.
function tabFixture() {
  if (!navigator.mediaDevices) return
  const state = (window.demoState = { streams: [], mode: 'missing' })
  Object.defineProperty(navigator.mediaDevices, 'getDisplayMedia', {
    value: async (constraints) => {
      if (!constraints.video || !constraints.audio) throw Error('Unerwartete Freigabe')
      state.calls = (state.calls || 0) + 1
      const canvas = document.createElement('canvas')
      canvas.width = 16
      canvas.height = 16
      canvas.getContext('2d').fillRect(0, 0, 4, 4)
      const stream = canvas.captureStream(1)
      const video = stream.getVideoTracks()[0]
      video.getSettings = () => ({ displaySurface: state.mode === 'screen' ? 'monitor' : 'browser' })
      state.streams.push(stream)
      if (state.mode === 'audio') {
        const ctx = new AudioContext()
        await ctx.resume()
        const dest = ctx.createMediaStreamDestination()
        stream.addTrack(dest.stream.getAudioTracks()[0])
        state.ctx = ctx
        state.speak = async (encoded) => {
          const bytes = Uint8Array.from(atob(encoded), (c) => c.charCodeAt(0))
          const audio = await ctx.decodeAudioData(bytes.buffer)
          const node = ctx.createBufferSource()
          node.buffer = audio
          node.connect(dest)
          node.start()
        }
      }
      return stream
    }
  })
}
export async function share({ page, contextual, test, shot, engine }) {
  if (!dir || engine !== 'chromium') throw Error('QA_AUDIO und Chromium erforderlich.')
  const c = await contextual({ init: tabFixture })
  const p = await page(c)
  await enable(p, 'de', test)
  await press(p, 'go', 'live')
  await press(p, 'live-start')
  await press(p, 'listen')
  await press(p, 'capture', 'tab')
  await seen(p, '[data-error]', 'Einwilligung')
  test('Keine Quelle vor Einwilligung', await p.evaluate(() => window.demoState.calls || 0), 0)
  const open = async (mode) => {
    await p.evaluate((m) => {
      window.demoState.mode = m
    }, mode)
    if (!(await p.locator('#agreement').isVisible())) await press(p, 'listen')
    await p.check('#agreement')
    await press(p, 'capture', 'tab')
  }
  const allDone = () =>
    p.evaluate(() =>
      window.demoState.streams.flatMap((s) => s.getTracks()).every((t) => t.readyState === 'ended')
    )
  await open('missing')
  await seen(p, '#toast', 'Kein Tab-Ton')
  test('Fehlender Ton beendet auch Bild', await allDone())
  await open('screen')
  await seen(p, '#toast', 'Wähle im Freigabedialog')
  test('Bildschirm statt Tab abgewiesen', await allDone())
  await open('audio')
  await seen(p, '#mic-state', 'Tab-Ton aktiv', 16000)
  test(
    'Bild deaktiviert',
    await p.evaluate(() => window.demoState.streams.at(-1).getVideoTracks()[0].enabled),
    false
  )
  const speech = (await readFile(join(dir, 'de.wav'))).toString('base64')
  await p.evaluate((s) => window.demoState.speak(s), speech)
  await seen(p, '#live-text', 'konflikt', 20000)
  await seen(p, '#plan', 'STAR')
  await shot(p, 'tab-ton')
  await p.check('#continuous')
  await press(p, 'live-next')
  await seen(p, '.live-input', '· 2')
  test('Quelle bleibt nur auf Wunsch aktiv', !(await allDone()))
  test('Kein alter Satz in neuer Frage', await value(p, '#live-text'), '')
  await p.evaluate((s) => window.demoState.speak(s), speech)
  await seen(p, '#live-text', 'konflikt', 20000)
  await p.uncheck('#continuous')
  await press(p, 'live-next')
  await seen(p, '.live-input', '· 3')
  test('Quelle bei normalem Fragewechsel aus', await allDone())
  test('Zwei getrennte Einträge', await p.locator('.active-session details').count(), 2)
  await saved(p)
  const rows = await dump(p)
  const entries = rows.find((d) => d.kind === 'session').entries
  test(
    'Genaue Trennung beider Stimmen',
    entries[0].text.includes('team') && entries[1].text.includes('konflikt') && entries[2].text === ''
  )
  await p.evaluate(() => window.demoState.ctx.close())
}
export async function apple({ page, test, proof, shot, save }) {
  if (process.env.TEST_APPLE !== '1')
    throw Error('Dieser optionale Test benötigt die ausdrückliche Auswahl des lokalen Mac-Modells.')
  const p = await page()
  const transcript = {}
  const wait = async () => {
    await delay(p, 145)
    await p.waitForFunction(
      () =>
        !document.querySelector('[data-do=stop-ai]') &&
        !document.querySelector('[data-do=generate-q]:disabled'),
      null,
      { timeout: 85000 }
    )
  }
  await press(p, 'start')
  test('Keine Anfrage beim Start', proof.requests.length, 0)
  await press(p, 'sound')
  await press(p, 'activate-mac')
  await p.locator('#sheet').waitFor({ state: 'hidden', timeout: 8500 })
  test('Nur Bereitschaft geprüft', proof.requests.length, 1)
  await press(p, 'suggest-ai')
  await wait()
  transcript.suggestion = await text(p, '.ai-value')
  test('Individueller Vorschlag', transcript.suggestion.length > 32)
  await p.fill(
    '#answer',
    'Ich sollte die Anmeldung einfacher machen. Nach zwölf Gesprächen mit Kunden entwickelte ich einen kürzeren Einstieg.'
  )
  await press(p, 'feedback')
  await press(p, 'review-ai')
  await wait()
  transcript.review = await text(p, '.ai-value')
  test(
    'Rückmeldung zur Antwort',
    transcript.review.length > 22 && transcript.review !== transcript.suggestion
  )
  await press(p, 'follow-ai')
  await wait()
  transcript.follow = await text(p, '.followup p')
  test(
    'Eine KI-Rückfrage mit Fragezeichen',
    (await text(p, '.followup')).includes('KI-Nachfrage') && /^[^?]+\?$/.test(transcript.follow)
  )
  await press(p, 'follow')
  test('Rückfrage im echten Training', await text(p, '.hero h3'), transcript.follow)
  await press(p, 'go', 'bank')
  await press(p, 'new-q')
  await press(p, 'generate-q')
  await wait()
  transcript.newQuestion = await value(p, '#q-text')
  test('Frage generiert', /^[^?]+\?$/.test(transcript.newQuestion))
  await press(p, 'q-save')
  test('Frage landet in Bibliothek', await text(p, '.entries li p'), transcript.newQuestion)
  await press(p, 'go', 'live')
  await press(p, 'live-start')
  await p.fill('#live-text', 'Wie haben Sie die Anmeldung vereinfacht?')
  await p.check('#auto-ai')
  await ready(p, action('stop-ai'))
  await wait()
  transcript.live = await text(p, '.ai-value')
  test('Automatischer Live-Vorschlag', transcript.live.length > 25)
  await shot(p, 'live-ki')
  await p.uncheck('#auto-ai')
  await p.fill('#live-text', 'Was reizt Sie an unserer Produktstrategie?')
  await press(p, 'suggest-ai')
  await ready(p, action('stop-ai'))
  await p.fill('#live-text', 'Wie priorisieren Sie?')
  await delay(p, 3700)
  test('Kein veralteter Vorschlag nach Änderung', await p.locator('.ai-value').count(), 0)
  await press(p, 'sound')
  await press(p, 'disable-ai')
  test('KI ausgeschaltet', await p.locator('#auto-ai').count(), 0)
  await saved(p)
  const rows = await dump(p)
  const a = rows.find((d) => d.mode === 'practice').entries[0]
  test(
    'Antwortvorschlag und Feedback gespeichert',
    a.hint.trim() === transcript.suggestion.trim() && a.review.trim() === transcript.review.trim()
  )
  await save('model.json', JSON.stringify(transcript, null, 2))
}

// Ein zweiter, isolierter Testtab gibt ausschließlich das künstliche Sprachbeispiel wieder.
// Der Chrome-Testschalter wählt nur diesen eindeutigen Tabtitel im frischen, kopflosen Browser.
export async function tabFile(ctx) {
  if (!ctx.base.startsWith('file:')) throw Error('Für diese Prüfung die lokale Datei verwenden.')
  return tab(ctx)
}
export async function liveAI(ctx) {
  if (process.env.TEST_APPLE !== '1') throw Error('Für diesen Integrationstest TEST_APPLE=1 setzen.')
  return tab(ctx, true)
}
export async function tab({ base, engine, test, shot, save, proof }, withAI = false) {
  if (engine !== 'chromium' || !dir) throw Error('Chromium und QA_AUDIO erforderlich.')
  const title = 'Stimme-' + crypto.randomUUID()
  const b = await launch('chromium', [
    '--disable-audio-output',
    '--disable-audio-input',
    '--auto-select-tab-capture-source-by-title=' + title
  ])
  try {
    const c = await b.newContext({ locale: 'de-DE' })
    await c.route('**/*', (r) => {
      const url = r.request().url()
      if (url === base || url.startsWith('blob:')) return r.continue()
      if (withAI && url === base + '_studio/coach') {
        proof.requests.push('Lokaler Coach')
        return r.continue()
      }
      proof.requests.push('Gesperrt · Testtab')
      return r.abort()
    })
    const audio = await c.newPage()
    await audio.setContent('<title>' + title + '</title><button>Testsatz</button>')
    await audio.evaluate(
      (s) => {
        document.querySelector('button').onclick = async () => {
          const ctx = new AudioContext()
          await ctx.resume()
          const voice = ctx.createBufferSource()
          voice.buffer = await ctx.decodeAudioData(Uint8Array.from(atob(s), (x) => x.charCodeAt(0)).buffer)
          voice.connect(ctx.destination)
          voice.start(ctx.currentTime + 0.3)
          window.sourceState = 'läuft'
          voice.onended = () => {
            window.sourceState = 'beendet'
            ctx.close()
          }
        }
      },
      (await readFile(join(dir, 'de.wav'))).toString('base64')
    )
    const p = await c.newPage()
    p.setDefaultTimeout(7500)
    await p.addInitScript(() => {
      const m = navigator.mediaDevices
      const capture = m.getDisplayMedia.bind(m)
      addEventListener(
        'click',
        (event) => {
          if (!event.isTrusted) return
          const n = event.target.closest('button[data-do]')
          if (n)
            console.debug(
              'QA_UI ' +
                JSON.stringify(['click', n.dataset.do, n.getAttribute('aria-label') || n.textContent])
            )
        },
        true
      )
      window.qaTab = []
      m.getDisplayMedia = async (opts) => {
        const tracks = await capture(opts)
        window.qaTab.push(...tracks.getTracks())
        return tracks
      }
    })
    p.on('pageerror', (e) => proof.errors.push(e.message.slice(0, 160)))
    p.on('console', (e) => {
      if (e.type() === 'debug' && e.text().startsWith('QA_UI '))
        proof.actions.push(JSON.parse(e.text().slice(6)))
      if (e.type() !== 'error') return
      if (e.text().includes('Permissions policy violation: camera is not allowed'))
        proof.cameraPolicy = e.text().slice(0, 140)
      else proof.errors.push(e.text().slice(0, 160))
    })
    await p.goto(base, { timeout: 45000 })
    await ready(p, '#main')
    await enable(p, 'de', test)
    if (withAI) {
      await press(p, 'sound')
      await press(p, 'activate-mac')
      await p.locator('#sheet[open]').waitFor({ state: 'hidden' })
    }
    await press(p, 'go', 'live')
    await press(p, 'live-start')
    if (withAI) await p.check('#auto-ai')
    await press(p, 'listen')
    test('Vor Einwilligung keine Medien', await p.evaluate(() => window.qaTab.length), 0)
    await p.check('#agreement')
    await press(p, 'capture', 'tab')
    await p.waitForFunction(
      () =>
        document.querySelector('#mic-state').textContent.includes('aktiv') ||
        document.querySelector('#stop-mic').hidden,
      null,
      { timeout: 18000 }
    )
    test(
      'Browser-Tab mit deaktivierter Bildspur',
      await p.evaluate(
        () =>
          window.qaTab.find((t) => t.kind === 'video')?.getSettings()?.displaySurface === 'browser' &&
          window.qaTab.find((t) => t.kind === 'video')?.enabled === false
      )
    )
    test(
      'Echte Tab-Tonspur',
      await p.evaluate(() => window.qaTab.some((t) => t.kind === 'audio' && t.readyState === 'live'))
    )
    if (base.startsWith('file:')) {
      const suppress = await p.evaluate(
        () =>
          window.qaTab.find((t) => t.kind === 'audio').getSettings?.().suppressLocalAudioPlayback ??
          'unbekannt'
      )
      proof.suppressLocalAudioPlayback = suppress
      if (suppress !== 'unbekannt') test('Wiedergabe laut Chrome nicht stummgeschaltet', suppress, false)
    }
    await p.evaluate(() => {
      window.maxLevel = 0
      new MutationObserver(() => {
        window.maxLevel = Math.max(
          window.maxLevel,
          Number(document.querySelector('#meter span').style.transform.slice(7, -1))
        )
      }).observe(document.querySelector('#meter span'), { attributes: true })
    })
    await audio.locator('button').click()
    await p.bringToFront()
    await audio.waitForFunction(() => window.sourceState === 'beendet', null, { timeout: 15000 })
    const heard = await p.evaluate(() => [
      window.maxLevel,
      document.querySelector('#mic-state').textContent,
      document.querySelector('#interim').textContent,
      document.querySelector('#live-text').value
    ])
    console.log(
      'Tonprobe',
      JSON.stringify(heard),
      await p.evaluate(() =>
        window.qaTab.map((t) => [
          t.kind,
          t.enabled,
          t.muted,
          document.querySelector('#meter span').style.transform
        ])
      )
    )
    test('Hörbarer Pegel', heard[0] > 0.05)
    await seen(p, '#live-text', 'konflikt', 12500)
    await seen(p, '#plan', 'STAR')
    test(
      'Ausgabe aus dem zweiten Tab',
      await value(p, '#live-text').then((s) => s.includes('konflikt') && s.includes('team'))
    )
    let suggestion
    if (withAI) {
      await p.locator('.ai-value').waitFor({ state: 'visible', timeout: 85000 })
      suggestion = await text(p, '.ai-value')
      test('Automatische Antwort auf den gerade erkannten Satz', suggestion.length > 24)
      await save(
        'training.json',
        JSON.stringify({ question: await value(p, '#live-text'), suggestion }, null, 2)
      )
    }
    await p.mouse.move(2, 2)
    const question = await value(p, '#live-text')
    await shot(p, 'ton')
    await press(p, 'sound')
    await ready(p, '#sheet[open]')
    test(
      'Freigabe hinter Dialog beendet',
      await p.evaluate(() => window.qaTab.every((t) => t.readyState === 'ended'))
    )
    await press(p, 'close')
    await saved(p)
    const rows = await dump(p)
    const entry = rows.find((q) => q.mode === 'live').entries[0]
    test('Erkannte Frage nach Ende im Export', entry.text, question)
    if (withAI) test('Vorschlag gehört zur richtigen Frage', entry.hint, suggestion)
  } finally {
    await b.close()
  }
}
