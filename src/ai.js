import { interviewPrompt } from './coach.js'
import { limit } from './model.js'
export const bridge = location.hostname === '127.0.0.1' && location.protocol === 'http:'
const endpoint = '/_studio/coach'
const options = (lang) => ({
  expectedInputs: [{ type: 'text', languages: lang === 'de' ? ['de', 'en'] : ['en', 'de'] }],
  expectedOutputs: [{ type: 'text', languages: [lang] }]
})
async function request(payload, signal) {
  if (!bridge) throw Error('Für das Mac-Modell öffne „Mit lokaler KI starten.command“ aus dem Paket.')
  const res = await fetch(endpoint, {
    method: 'POST',
    credentials: 'omit',
    cache: 'no-store',
    redirect: 'error',
    headers: { 'Content-Type': 'application/json', 'X-Interviewstudio': '1' },
    body: JSON.stringify(payload),
    signal
  })
  if (!res.ok || res.headers.get('X-Interviewstudio') !== '1')
    throw Error('Das lokale Mac-Modell antwortet nicht. Prüfe, ob Apfel läuft und das Modell bereit ist.')
  return res
}
export async function available(lang) {
  const llm = window.LanguageModel
  if (!llm?.availability || !llm.create) return 'unavailable'
  try {
    return await llm.availability(options(lang))
  } catch {
    return 'unavailable'
  }
}
export async function checkMac() {
  const res = await request({ probe: true }, AbortSignal.timeout(6000))
  if ((await res.json()).model !== 'apple-foundationmodel')
    throw Error('Lokales Mac-Modell nicht gefunden.')
}
export async function installBrowserModel(lang, signal, progress) {
  const model = await window.LanguageModel.create({
    ...options(lang),
    signal,
    monitor: (m) => m.addEventListener('downloadprogress', (e) => progress(Math.round(e.loaded * 100)))
  })
  model.destroy()
}
export class Assistant {
  provider = ''
  async run(payload, output) {
    if (!this.provider) throw Error('Aktiviere für diesen Schritt zuerst eine lokale KI.')
    this.stop()
    const { system, input } = interviewPrompt(payload)
    const control = (this.control = new AbortController())
    const signal = AbortSignal.any([control.signal, AbortSignal.timeout(75000)])
    let model,
      value = ''
    const update = (chunk) => {
      signal.throwIfAborted()
      if (!chunk) return
      value = (value + chunk).slice(0, limit.ai)
      output(value)
    }
    try {
      if (this.provider === 'mac') {
        const res = await request({ system, input }, signal)
        if (!res.body) throw Error()
        const reader = res.body.pipeThrough(new TextDecoderStream()).getReader()
        while (value.length < limit.ai) {
          const item = await reader.read()
          if (item.done) break
          update(item.value)
        }
        if (value.length >= limit.ai) await reader.cancel()
      } else {
        if ((await available(payload.lang)) !== 'available')
          throw Error('Das Modell ist für diese Sprache noch nicht bereit. Prüfe Ton und KI.')
        model = await window.LanguageModel.create({
          ...options(payload.lang),
          signal,
          initialPrompts: [{ role: 'system', content: system }]
        })
        if (model.promptStreaming) {
          const reader = model.promptStreaming(input, { signal }).getReader()
          while (value.length < limit.ai) {
            const item = await reader.read()
            if (item.done) break
            update(item.value)
          }
          if (value.length >= limit.ai) await reader.cancel()
        } else update(await model.prompt(input, { signal }))
      }
      signal.throwIfAborted()
      value = value.trim().replace(/\*\*([^*\n]{1,140})\*\*/g, '$1')
      if (payload.kind === 'follow' || payload.kind === 'question') {
        const first = value
          .split('?')[0]
          .split(/[\n.!]\s*/)
          .filter(Boolean)
          .at(-1)
          ?.replace(/^(?:Frage|Question|Nachfrage|Follow-up)\s*[:–-]\s*/i, '')
          .replace(/^[„"“'*•\-–\s]+/, '')
          .trim()
        if (!value.includes('?') || !first || first.length < 8 || first.length > 600)
          throw Error(
            'Keine eindeutige Interviewfrage erhalten. Versuche es erneut oder nutze eine vorbereitete Frage.'
          )
        value = first + '?'
      }
      if (!value) throw Error('Die lokale KI hat keinen Text zurückgegeben.')
      return value
    } catch (error) {
      if (control.signal.aborted) return null
      if (signal.aborted)
        throw Error('Die KI hat zu lange gebraucht. Die lokalen Hinweise bleiben verfügbar.')
      if (error.name === 'Error' && error.message) throw error
      throw Error(
        'Keine Antwort von der lokalen KI. Prüfe die Verbindung unter Ton und KI, oder kürze die Eingabe.'
      )
    } finally {
      model?.destroy()
      if (this.control === control) this.control = null
    }
  }
  stop() {
    this.control?.abort()
    this.control = null
  }
}
