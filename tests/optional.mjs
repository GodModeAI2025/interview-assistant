// Hier werden nur optionale System-APIs ersetzt. Reale Sprach-, Tab- und Modelltests stehen getrennt in media.mjs.
import { press, ready, value, text, action, seen, loadFile, delay } from './driver.mjs'

function browserFixture() {
  const local = (lang) => ({ localService: true, lang })
  const speech = new EventTarget()
  const records = (window.qaAssistant = {
    utterances: [],
    stops: 0,
    ready: false,
    model: 'downloadable',
    blocking: true,
    replies: []
  })
  speech.getVoices = () =>
    records.ready
      ? [{ lang: 'de-DE', localService: false }, local('de-DE'), local('en-US')]
      : [{ lang: 'de-DE', localService: false }]
  speech.speak = (u) => records.utterances.push({ lang: u.lang, text: u.text, local: u.voice.localService })
  speech.cancel = () => records.stops++
  Object.defineProperty(window, 'speechSynthesis', { value: speech, configurable: true })
  Object.defineProperty(window, 'SpeechSynthesisUtterance', {
    value: class {
      constructor(str) {
        this.text = str
      }
    },
    configurable: true
  })
  Object.defineProperty(window, 'LanguageModel', {
    configurable: true,
    value: {
      availability: async () => records.model,
      async create(opts) {
        if (records.blocking) throw Error('Modell nicht auf diesem Gerät')
        if (opts.monitor) {
          const m = new EventTarget()
          opts.monitor(m)
          m.dispatchEvent(Object.assign(new Event('downloadprogress'), { loaded: 1 }))
          records.model = 'available'
        }
        return {
          promptStreaming(input, { signal }) {
            records.replies.push(input)
            return new ReadableStream({
              async start(controller) {
                controller.enqueue('Ein lokales ')
                for (let i = 0; i < 20; i++) {
                  if (signal.aborted) {
                    controller.close()
                    return
                  }
                  await new Promise((resolve) => setTimeout(resolve, 25))
                }
                controller.enqueue('Beispiel für dieses Gespräch.')
                controller.close()
              }
            })
          },
          destroy() {}
        }
      }
    }
  })
}
export async function systemApis({ page, contextual, test }) {
  const c = await contextual({ init: browserFixture }),
    p = await page(c)
  const read = p.locator(action('read'))
  test('Keine Cloud-Stimme als lokale Stimme verwenden', await read.isDisabled())
  await p.evaluate(() => {
    window.qaAssistant.ready = true
    window.speechSynthesis.dispatchEvent(new Event('voiceschanged'))
  })
  await press(p, 'read')
  const intro = await text(p, '.hero h3')
  test(
    'Vorlesen ruft gewählte lokale Stimme auf',
    await p.evaluate(() => window.qaAssistant.utterances[0]),
    { lang: 'de-DE', text: intro, local: true }
  )
  test('Stopp erreichbar', await read.getAttribute('aria-label'), 'Vorlesen stoppen')
  await press(p, 'read')
  test('Stopp ausgelöst', await p.evaluate(() => window.qaAssistant.stops), 1)
  await p.selectOption('#language', 'en')
  await press(p, 'read')
  test('Stimme passend zur Frage', await p.evaluate(() => window.qaAssistant.utterances[1].lang), 'en-US')
  await press(p, 'sound')
  test('Lesen beendet vor Dialog', await p.evaluate(() => window.qaAssistant.stops), 2)
  await press(p, 'install-ai')
  await seen(p, '[data-error]', 'Modell nicht geladen')
  test('Erneuter Versuch angeboten', await p.locator(action('install-ai')).count(), 1)
  await p.evaluate(() => {
    window.qaAssistant.blocking = false
  })
  await press(p, 'install-ai')
  await press(p, 'activate-browser')
  await p.locator('#sheet[open]').waitFor({ state: 'hidden' })
  await press(p, 'start')
  await press(p, 'suggest-ai')
  await seen(p, '#ai-pending', 'Ein lokales')
  await press(p, 'stop-ai')
  await delay(p, 650)
  test('Abgebrochene Ausgabe bleibt leer', await p.locator('.ai-value').count(), 0)
  await press(p, 'suggest-ai')
  await seen(p, '.ai-value', 'Beispiel für dieses Gespräch.')
  test(
    'Textfragmente zusammengeführt',
    await text(p, '.ai-value'),
    'Ein lokales Beispiel für dieses Gespräch.'
  )
  await press(p, 'sound')
  await press(p, 'disable-ai')
  await p.reload()
  await ready(p)
  await press(p, 'resume')
  test('Aktivierung endet mit dem Fenster', await p.locator(action('suggest-ai')).count(), 0)
}
export async function memoryOnly({ page, contextual, test }) {
  const c = await contextual({
    init: () => {
      for (const key of ['indexedDB', 'localStorage', 'BroadcastChannel'])
        Object.defineProperty(window, key, { value: undefined, configurable: true })
    }
  })
  const p = await page(c)
  await seen(p, '#storage-warn', 'Kein dauerhafter Speicher')
  test('Speicherproblem als Warnung sichtbar', await p.locator('#storage-warn').isVisible())
  await press(p, 'start')
  const a = 'Die lokale Datei ist meine Sicherung.'
  await p.fill('#answer', a)
  const output = await loadFile(p, 'backup')
  test(
    'Echte Sicherung auch ohne Datenbank',
    JSON.parse(output.content).items.find((r) => r.kind === 'session').entries[0].answer,
    a
  )
  await press(p, 'go', 'practice')
  await press(p, 'resume')
  test('Text in offener Seite verfügbar', await value(p, '#answer'), a)
}
