// Optionaler Start mit dem vorhandenen lokalen Apple-Modell. Kein externer Dienst und keine Protokolle mit Inhalten.
import { createServer } from 'node:http'
import { stat } from 'node:fs/promises'
import { createReadStream } from 'node:fs'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { spawn } from 'node:child_process'
const html = fileURLToPath(new URL('../index.html', import.meta.url))
const model = 'apple-foundationmodel'
const localhost = '127.0.0.1'
async function input(req) {
  let bytes = 0,
    all = []
  for await (const b of req) {
    bytes += b.length
    if (bytes > 48000) throw Error()
    all.push(b)
  }
  return JSON.parse(Buffer.concat(all).toString())
}
async function* tokens(response) {
  if ((response.headers.get('content-type') || '').includes('application/json')) {
    yield (await response.json()).choices?.[0]?.message?.content || ''
    return
  }
  const lines = response.body.pipeThrough(new TextDecoderStream())
  let remaining = ''
  for await (const part of lines) {
    remaining += part
    if (remaining.length > 80000) throw Error()
    const block = remaining.split('\n')
    remaining = block.pop()
    for (const line of block) {
      if (!line.startsWith('data:')) continue
      const code = line.slice(5).trim()
      if (code === '[DONE]') return
      if (!code) continue
      const data = JSON.parse(code)
      if (data.error) throw Error()
      const delta = data.choices?.[0]?.delta?.content
      if (typeof delta === 'string' && delta) yield delta
    }
  }
  if (remaining.trim() && remaining.trim() !== 'data: [DONE]') throw Error()
}
export function localStudio({ file = html, service = 11434 } = {}) {
  if (!Number.isInteger(service) || service < 1 || service > 65535)
    throw Error('Ungültiger lokaler Anschluss.')
  const api = 'http://' + localhost + ':' + service + '/v1'
  let active = 0
  const server = createServer(async (req, res) => {
    const address = localhost + ':' + server.address().port
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('Referrer-Policy', 'no-referrer')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('Content-Security-Policy', "frame-ancestors 'none'")
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin')
    res.setHeader('Permissions-Policy', 'camera=(),geolocation=(),microphone=(self),display-capture=(self)')
    const fail = (status) => {
      if (res.headersSent) res.destroy()
      else {
        res.writeHead(status)
        res.end()
      }
    }
    if (req.headers.host !== address || req.socket.remoteAddress !== localhost) return fail(403)
    if ((req.url === '/' || req.url === '/index.html') && ['GET', 'HEAD'].includes(req.method)) {
      try {
        const { size } = await stat(file)
        res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8', 'Content-Length': size })
        if (req.method === 'HEAD') return res.end()
        const stream = createReadStream(file)
        res.on('close', () => stream.destroy())
        stream.on('error', () => fail(500)).pipe(res)
      } catch {
        fail(404)
      }
      return
    }
    if (req.url !== '/_studio/coach' || req.method !== 'POST') return fail(404)
    if (
      req.headers.origin !== 'http://' + address ||
      req.headers['x-interviewstudio'] !== '1' ||
      req.headers['content-type'] !== 'application/json' ||
      (req.headers['sec-fetch-site'] && req.headers['sec-fetch-site'] !== 'same-origin')
    )
      return fail(403)
    if (active >= 2) return fail(429)
    active++
    const abort = new AbortController()
    res.on('close', () => abort.abort())
    const signal = AbortSignal.any([abort.signal, AbortSignal.timeout(72000)])
    try {
      let body
      try {
        body = await input(req)
      } catch {
        return fail(400)
      }
      if (
        !body ||
        (body.probe !== true &&
          (!(typeof body.system === 'string' && body.system.length <= 1800) ||
            !(typeof body.input === 'string' && body.input.length <= 12500)))
      )
        return fail(400)
      const check = await fetch(api + '/models', {
        signal: AbortSignal.any([signal, AbortSignal.timeout(4000)]),
        redirect: 'error'
      })
      if (!check.ok || !(await check.json()).data?.some((m) => m.id === model && m.owned_by === 'apple'))
        return fail(503)
      res.setHeader('X-Interviewstudio', '1')
      if (body.probe === true) {
        res.writeHead(200, { 'Content-Type': 'application/json' })
        return res.end(JSON.stringify({ model }))
      }
      const result = await fetch(api + '/chat/completions', {
        signal,
        method: 'POST',
        redirect: 'error',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model,
          stream: true,
          max_tokens: 480,
          messages: [
            { role: 'system', content: body.system },
            { role: 'user', content: body.input }
          ]
        })
      })
      if (!result.ok) return fail(503)
      let total = 0
      for await (const text of tokens(result)) {
        if (!text) continue
        if (!total) res.writeHead(200, { 'Content-Type': 'text/plain; charset=utf-8' })
        total += text.length
        res.write(text)
        if (total >= 4500) break
      }
      if (!total) return fail(503)
      res.end()
    } catch {
      fail(503)
    } finally {
      active--
    }
  })
  server.requestTimeout = 15000
  return server
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
  const server = localStudio()
  server.on('error', (e) => {
    console.error(
      e.code === 'EADDRINUSE'
        ? 'Port 43128 ist belegt. Schließe eine frühere Sitzung oder öffne die HTML-Datei direkt.'
        : 'Der lokale Start ist fehlgeschlagen.'
    )
    process.exitCode = 1
  })
  server.listen(43128, localhost, () => {
    const url = 'http://127.0.0.1:43128/'
    console.log('Interviewstudio ist unter ' + url + ' bereit. Beende es mit Ctrl+C.')
    if (process.argv.includes('--open') && process.platform === 'darwin')
      spawn('/usr/bin/open', [url], { stdio: 'ignore' }).on('error', () =>
        console.log('Bitte öffne den Link im Browser.')
      )
  })
}
