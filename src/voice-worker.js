// Vosk läuft in einem einzigen Worker. Nur verifizierte Modellinhalte landen im flüchtigen WASM-Dateisystem.
import { unzipSync } from 'fflate'
import loadVosk from 'vosk-runtime'
let api,
  model,
  stt,
  addr = 0,
  ratio = 1,
  sum = 0,
  weight = 0,
  samples = 0,
  last = '',
  at = 0
const capacity = 16384
function loadFiles(zip, root) {
  const files = unzipSync(new Uint8Array(zip), {
    filter: (f) =>
      f.name.startsWith(root + '/') && /\/(am|conf|ivector|graph)\//.test(f.name) && !f.name.endsWith('/')
  })
  const dirs = new Set(['/model'])
  api.FS.mkdir('/model')
  for (const [name, data] of Object.entries(files)) {
    if (!/^[-a-zA-Z0-9._/]+$/.test(name) || name.includes('..')) throw Error()
    const pieces = name.split('/').slice(1)
    let dir = '/model'
    for (const part of pieces.slice(0, -1)) {
      dir += '/' + part
      if (!dirs.has(dir)) {
        api.FS.mkdir(dir)
        dirs.add(dir)
      }
    }
    api.FS.writeFile(dir + '/' + pieces.at(-1), data)
  }
}
function result(raw) {
  const text = JSON.parse(raw).text?.trim()
  last = ''
  if (text) postMessage({ kind: 'text', text })
}
function feed(n) {
  if (!n) return
  samples += n
  if (stt.AcceptWaveform(addr, n)) result(stt.Result())
  else if (samples - at > 2000) {
    const value = JSON.parse(stt.PartialResult()).partial?.trim() || ''
    if (value !== last) {
      last = value
      postMessage({ kind: 'interim', text: value })
    }
    at = samples
  }
}
function consume(data) {
  let n = 0
  // Integriere auch Bruchteile von Samples bei 44,1 kHz. Die Phase bleibt zwischen Paketen erhalten.
  for (let i = 0; i < data.length; i++) {
    let left = 1
    while (left > 1e-8) {
      const frac = Math.min(left, ratio - weight)
      sum += data[i] * frac
      weight += frac
      left -= frac
      if (weight >= ratio - 1e-8) {
        api.HEAPF32[addr / 4 + n++] = Math.max(-32768, Math.min(32767, (32768 * sum) / ratio))
        sum = weight = 0
        if (n === capacity) {
          feed(n)
          n = 0
        }
      }
    }
  }
  feed(n)
}
self.onmessage = async ({ data }) => {
  try {
    if (data.kind === 'init') {
      api = await loadVosk({ print: () => {}, printErr: () => {} })
      api.SetLogLevel(-1)
      loadFiles(data.buffer, data.root)
      model = new api.Model('/model')
      addr = api._malloc(capacity * 4)
      if (!addr) throw Error()
      postMessage({ kind: 'loaded' })
    } else if (data.kind === 'start') {
      if (!model || !Number.isFinite(data.rate) || data.rate < 4000 || data.rate > 384000) throw Error()
      ratio = data.rate / 16000
      sum = weight = samples = at = 0
      last = ''
      if (stt) stt.delete()
      stt = new api.Recognizer(model, 16000)
      postMessage({ kind: 'ready' })
    } else if (data.kind === 'chunk') {
      consume(data.audio)
      postMessage({ kind: 'ack', id: data.id })
    } else if (data.kind === 'end' || data.kind === 'split') {
      if (stt) {
        if (weight > 0) {
          api.HEAPF32[addr / 4] = (32767 * sum) / weight
          feed(1)
        }
        result(stt.FinalResult())
        stt.delete()
        stt = null
      }
      if (data.kind === 'split') {
        sum = weight = samples = at = 0
        last = ''
        stt = new api.Recognizer(model, 16000)
        postMessage({ kind: 'split' })
      } else postMessage({ kind: 'done' })
    }
  } catch {
    postMessage({ kind: 'failed' })
  }
}
