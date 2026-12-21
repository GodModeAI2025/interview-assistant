import { pcmWave } from './pcm.js'
export const models = {
  de: {
    root: 'vosk-model-small-de-0.15',
    size: 46499967,
    sha: 'b7e53c90b1f0a38456f4cd62b366ecd58803cd97cd42b06438e2c131713d5e43'
  },
  en: {
    root: 'vosk-model-small-en-us-0.15',
    size: 41205931,
    sha: '30f26242c4eb449f948e42cb302dd7a686cb29a3423a8367f99ff41780942498'
  }
}
export const modelLink = (lang) => 'https://alphacephei.com/vosk/models/' + models[lang].root + '.zip'
const loaded = new Map()
const script = (key) => document.getElementById('pack-' + key)
export const packSource = (key) =>
  script(key)?.textContent.length > 100 ? 'enthalten' : loaded.has(key) ? 'geladen' : 'fehlt'
export const readyForAudio = (key) =>
  packSource(key) !== 'fehlt' &&
  !!(window.crypto?.subtle && window.WebAssembly && window.Worker && window.AudioContext)
export async function verifyPack(key, buffer) {
  const m = models[key]
  const fail = Error('Wähle unverändert die Originaldatei „' + m.root + '.zip“.')
  if (buffer.byteLength !== m.size) throw fail
  const hash = await crypto.subtle.digest('SHA-256', buffer)
  if (Array.from(new Uint8Array(hash), (c) => c.toString(16).padStart(2, '0')).join('') !== m.sha)
    throw fail
}
export async function setPack(key, file) {
  if (file.size !== models[key].size) throw Error('Benötigt wird „' + models[key].root + '.zip“.')
  const buffer = await file.arrayBuffer()
  await verifyPack(key, buffer)
  loaded.set(key, file)
}
async function pack(key) {
  let bytes
  if (loaded.has(key)) bytes = await loaded.get(key).arrayBuffer()
  else {
    const code = script(key)?.textContent.trim()
    if (!code) throw Error('Lade zuerst das passende Offline-Sprachpaket.')
    if (Uint8Array.fromBase64) bytes = Uint8Array.fromBase64(code).buffer
    else {
      const binary = atob(code),
        array = new Uint8Array(binary.length)
      for (let i = 0; i < binary.length; i++) array[i] = binary.charCodeAt(i)
      bytes = array.buffer
    }
  }
  await verifyPack(key, bytes)
  return bytes
}
const blob = (code) => URL.createObjectURL(new Blob([code], { type: 'text/javascript' }))
const stopTracks = (stream) => stream?.getTracks().forEach((t) => t.stop())
const audioError = (e) =>
  ({
    NotAllowedError: 'Freigabe abgebrochen oder nicht erlaubt. Du kannst direkt ins Textfeld schreiben.',
    NotFoundError: 'Keine passende Audioquelle gefunden. Prüfe das Eingabegerät.',
    NotReadableError: 'Die Audioquelle kann gerade nicht gelesen werden.',
    InvalidStateError: 'Aktiviere das Fenster und starte die Freigabe erneut.',
    EncodingError: 'Dieses Audioformat kann der Browser nicht lesen.'
  })[e?.name] ||
  (e instanceof Error && e.name === 'Error'
    ? e.message
    : 'Die lokale Spracherkennung konnte nicht starten. Verwende die Texteingabe.')
export class Speech {
  constructor(callbacks) {
    this.ui = callbacks
  }
  get active() {
    return !!this.run
  }
  async open(lang, source, file) {
    if (this.run) return
    if (!readyForAudio(lang))
      throw Error('Prüfe das Sprachpaket und die Browserfunktionen unter Ton und KI.')
    if (file && (!file.size || file.size > 48 * 1024 * 1024))
      throw Error('Die Audiodatei darf bis zu 48 MB groß sein und muss Ton enthalten.')
    const state = (this.run = { lang, source, queued: 0, waiting: [], counter: 0 })
    const current = () => this.run === state && !state.stopping
    try {
      const ctx = (state.ctx = new AudioContext({ latencyHint: 'interactive' }))
      const playback = ctx.resume()
      playback.catch(() => {})
      let media
      if (source === 'mic') {
        media = navigator.mediaDevices.getUserMedia({
          video: false,
          audio: { echoCancellation: true, noiseSuppression: true, channelCount: 1 }
        })
      } else if (source === 'tab') {
        media = navigator.mediaDevices.getDisplayMedia({
          video: { displaySurface: 'browser' },
          audio: true,
          systemAudio: 'exclude',
          selfBrowserSurface: 'exclude',
          surfaceSwitching: 'exclude'
        })
      }
      this.ui.status(source === 'file' ? 'Audiodatei wird gelesen …' : 'Freigabe ausstehend …')
      if (media) {
        const stream = await media
        if (!current()) {
          stopTracks(stream)
          return
        }
        state.stream = stream
        const video = stream.getVideoTracks()[0]
        if (video) {
          video.enabled = false
          const kind = video.getSettings?.().displaySurface
          if (kind && kind !== 'browser')
            throw Error('Wähle im Freigabedialog einen Browser-Tab mit aktiviertem Tab-Ton.')
        }
        const track = stream.getAudioTracks()[0]
        if (!track)
          throw Error(
            'Kein Tab-Ton freigegeben. Wähle einen Browser-Tab und aktiviere im Dialog auch die Tonfreigabe.'
          )
        for (const t of stream.getTracks())
          t.addEventListener('ended', () => {
            if (current()) this.stop('Die Freigabe wurde beendet.')
          })
        await playback
        if (!current()) return
        this.ui.status('Lokale Erkennung wird geladen …')
        const backlog = []
        const input = (state.input = ctx.createMediaStreamSource(new MediaStream([track])))
        const volume = (state.volume = ctx.createGain())
        volume.gain.value = 0
        const consume = (data) => {
          if (this.run !== state) return
          if (!data) {
            state.drained?.()
            return
          }
          if (state.queued > 130) {
            this.fail(state, 'Die Erkennung hält nicht mit. Die Audioquelle wurde getrennt.')
            return
          }
          let power = 0
          for (const sample of data) power += sample * sample
          this.ui.meter(Math.min(1, Math.sqrt(power / data.length) * 6))
          if (state.ready) this.send(state, data)
          else if (backlog.length < 240) backlog.push(data)
          else this.fail(state, 'Laden der Spracherkennung dauert zu lange. Bitte versuche es erneut.')
        }
        // Chromium kann aus lokalen Dateien kein Modul von blob:null laden.
        // Der Ersatzpfad reicht dieselben Mono-Blöcke an den Erkennungsworker weiter.
        if (ctx.audioWorklet && window.AudioWorkletNode) {
          const url = blob(__CAPTURE__)
          try {
            await ctx.audioWorklet.addModule(url)
            if (!current()) return
            const node = (state.node = new AudioWorkletNode(ctx, 'interview-capture'))
            node.port.onmessage = ({ data }) => consume(data)
            node.onprocessorerror = () => this.fail(state, 'Der Browser hat die Tonverarbeitung beendet.')
          } catch {
          } finally {
            URL.revokeObjectURL(url)
          }
        }
        if (!current()) return
        if (!state.node) {
          if (!ctx.createScriptProcessor)
            throw Error(
              'Dieser Browser kann keine Live-Quelle verarbeiten. Wähle eine Audiodatei oder schreibe direkt.'
            )
          const node = (state.node = ctx.createScriptProcessor(4096, 1, 1))
          node.onaudioprocess = (e) => {
            if (current()) consume(e.inputBuffer.getChannelData(0).slice())
          }
        }
        input.connect(state.node).connect(volume).connect(ctx.destination)
        await this.init(state, ctx.sampleRate)
        if (!current()) return
        for (const data of backlog) this.send(state, data)
        backlog.length = 0
        this.ui.status(source === 'mic' ? 'Mikrofon aktiv · lokal' : 'Tab-Ton aktiv · lokal', true)
      } else {
        const bytes = await file.arrayBuffer()
        const audio = pcmWave(bytes) || (await ctx.decodeAudioData(bytes))
        if (!current()) return
        if (audio.duration > 12 * 60) throw Error('Verwende einen Ausschnitt von höchstens 12 Minuten.')
        this.ui.status('Lokale Erkennung wird geladen …')
        await this.init(state, audio.sampleRate)
        if (!current()) return
        const ch = Array.from({ length: audio.numberOfChannels }, (_, i) => audio.getChannelData(i))
        for (let i = 0; i < audio.length; i += 32768) {
          if (!current()) return
          const data = new Float32Array(Math.min(32768, audio.length - i))
          for (const c of ch) for (let k = 0; k < data.length; k++) data[k] += c[i + k] / ch.length
          this.ui.status('Audiodatei · ' + Math.floor((100 * i) / audio.length) + ' %')
          this.send(state, data)
          if (state.queued >= 5) await new Promise((resolve) => (state.drainFile = resolve))
        }
        if (current()) await this.stop()
      }
    } catch (e) {
      if (current()) this.fail(state, audioError(e))
    }
  }
  send(state, data) {
    state.queued++
    state.worker.postMessage({ kind: 'chunk', id: state.counter++, audio: data }, [data.buffer])
  }
  async init(state, rate) {
    const buffer = await pack(state.lang)
    if (this.run !== state || state.stopping) return
    const url = (state.url = blob(__VOICE_WORKER__))
    const worker = (state.worker = new Worker(url, { name: 'Interviewstudio · Sprache' }))
    return new Promise((resolve) => {
      state.initialise = resolve
      const failed = () =>
        this.fail(
          state,
          'Die lokale Spracherkennung ist nicht verfügbar. Prüfe den freien Arbeitsspeicher oder verwende Text.'
        )
      state.watch = setTimeout(failed, 25000)
      worker.onerror = failed
      worker.onmessage = ({ data }) => {
        if (this.run !== state) return
        switch (data.kind) {
          case 'loaded':
            worker.postMessage({ kind: 'start', rate })
            break
          case 'ready':
            state.ready = true
            clearTimeout(state.watch)
            resolve()
            break
          case 'ack':
            state.queued--
            state.drainFile?.()
            state.drainFile = null
            break
          case 'text':
            this.ui.text(data.text)
            break
          case 'interim':
            this.ui.interim(data.text)
            break
          case 'split':
            state.splitDone?.()
            state.splitDone = null
            break
          case 'done':
            this.release(state)
            break
          case 'failed':
            failed()
        }
      }
      worker.postMessage({ kind: 'init', buffer, root: models[state.lang].root }, [buffer])
    })
  }
  async split() {
    const state = this.run
    if (!state?.ready || state.source === 'file' || state.stopping) return this.stop()
    if (state.splitDone) return state.split
    state.split = new Promise((resolve) => {
      const wait = setTimeout(
        () => this.fail(state, 'Der Wechsel zur nächsten Frage hat zu lange gedauert. Der Ton ist aus.'),
        10000
      )
      state.splitDone = () => {
        clearTimeout(wait)
        resolve()
      }
      state.worker.postMessage({ kind: 'split' })
    })
    return state.split
  }
  async stop(message) {
    const state = this.run
    if (!state) return
    if (state.stopping) return state.finished
    state.stopping = true
    state.finished = new Promise((resolve) => (state.finish = resolve))
    stopTracks(state.stream)
    if (!state.ready) {
      this.release(state)
      return
    }
    this.ui.status('Text wird abgeschlossen …')
    if (state.node?.port)
      await new Promise((resolve) => {
        state.drained = resolve
        state.node.port.postMessage('end')
        setTimeout(resolve, 200)
      })
    if (this.run !== state) return
    state.worker.postMessage({ kind: 'end' })
    state.watch = setTimeout(
      () => this.fail(state, 'Zeitlimit erreicht. Bitte prüfe die letzten Wörter.'),
      12000
    )
    await state.finished
    if (message) this.ui.notice(message)
  }
  fail(state, msg) {
    if (this.run !== state) return
    this.release(state)
    this.ui.notice(msg)
  }
  cancel() {
    if (this.run) this.release(this.run)
  }
  release(state) {
    if (this.run !== state) return
    this.run = null
    clearTimeout(state.watch)
    stopTracks(state.stream)
    state.input?.disconnect()
    state.node?.disconnect()
    if (state.node?.port) state.node.port.close()
    else if (state.node) state.node.onaudioprocess = null
    state.volume?.disconnect()
    state.worker?.terminate()
    if (state.url) URL.revokeObjectURL(state.url)
    if (state.ctx?.state !== 'closed') state.ctx?.close().catch(() => {})
    state.initialise?.()
    state.drainFile?.()
    state.drained?.()
    state.finish?.()
    state.splitDone?.()
    this.ui.end()
  }
}
export function localVoices(lang) {
  return (
    window.speechSynthesis
      ?.getVoices()
      .filter((v) => v.localService && v.lang.toLowerCase().startsWith(lang)) || []
  )
}
export function speak(question, lang, onend) {
  const voices = localVoices(lang)
  if (!voices.length)
    throw Error(
      'Für diese Sprache ist noch keine lokale Vorlesestimme verfügbar. Prüfe die installierten Systemstimmen.'
    )
  const utterance = new SpeechSynthesisUtterance(question)
  utterance.voice = voices.find((v) => v.default) || voices[0]
  utterance.lang = utterance.voice.lang
  utterance.rate = 0.98
  utterance.onend = onend
  utterance.onerror = (e) => onend(e.error)
  speechSynthesis.speak(utterance)
  return utterance
}
