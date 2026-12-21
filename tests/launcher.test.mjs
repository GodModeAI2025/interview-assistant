import test from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { once } from 'node:events'
import { localStudio } from '../tools/studio.mjs'

const listen = async (s, t) => {
  s.listen(0, '127.0.0.1')
  await once(s, 'listening')
  t.after(() => {
    s.close()
    s.closeAllConnections()
  })
  return 'http://127.0.0.1:' + s.address().port
}
test('Startseite und lokale Modellschnittstelle bleiben getrennt', async (t) => {
  const received = []
  let apple = false
  const simulated = createServer(async (req, res) => {
    received.push(req.url)
    if (req.url === '/v1/models') {
      res.writeHead(200, { 'Content-Type': 'application/json' })
      res.end(JSON.stringify({ data: apple ? [{ id: 'apple-foundationmodel', owned_by: 'apple' }] : [] }))
      return
    }
    const parts = []
    for await (const part of req) parts.push(part)
    received.push(JSON.parse(Buffer.concat(parts).toString()))
    res.writeHead(200, { 'Content-Type': 'text/event-stream' })
    for (const text of ['Eine ', 'Rückfrage.']) {
      const event = Buffer.from(
        'data: ' + JSON.stringify({ choices: [{ delta: { content: text } }] }) + '\n\n'
      )
      res.write(event.subarray(0, 23))
      res.write(event.subarray(23))
    }
    res.end('data: [DONE]\n\n')
  })
  await listen(simulated, t)
  const origin = await listen(localStudio({ service: simulated.address().port }), t)
  const submit = (payload, headers = {}) =>
    fetch(origin + '/_studio/coach', {
      method: 'POST',
      headers: { origin, 'content-type': 'application/json', 'x-interviewstudio': '1', ...headers },
      body: JSON.stringify(payload)
    })
  const meta = await fetch(origin + '/', { method: 'HEAD' })
  assert.equal(meta.status, 200)
  assert.equal(meta.headers.get('cache-control'), 'no-store')
  assert.match(meta.headers.get('content-type'), /^text\/html/)
  assert.match(meta.headers.get('permissions-policy'), /camera=\(\)/)
  assert.equal((await fetch(origin + '/tools/studio.mjs')).status, 404)
  assert.equal((await fetch(origin + '/_studio/coach')).status, 404)
  for (const headers of [
    { origin: 'null' },
    { origin: 'https://example.invalid' },
    { 'x-interviewstudio': '' },
    { 'content-type': 'text/plain' }
  ]) {
    assert.equal((await submit({ probe: true }, headers)).status, 403)
  }
  for (const invalid of [
    {},
    { probe: 'yes' },
    { system: '', input: 28 },
    { system: 'Bitte', input: 'x'.repeat(12501) }
  ]) {
    assert.equal((await submit(invalid)).status, 400)
  }
  assert.deepEqual(received, [])
  assert.equal((await submit({ probe: true })).status, 503)
  apple = true
  const probe = await submit({ probe: true })
  assert.deepEqual(await probe.json(), { model: 'apple-foundationmodel' })
  const result = await submit({ system: 'Frage', input: 'Kontext' })
  assert.equal(result.headers.get('x-interviewstudio'), '1')
  assert.equal(await result.text(), 'Eine Rückfrage.')
  assert.deepEqual(received.slice(0, 4), ['/v1/models', '/v1/models', '/v1/models', '/v1/chat/completions'])
  assert.deepEqual(received[4].messages, [
    { role: 'system', content: 'Frage' },
    { role: 'user', content: 'Kontext' }
  ])
  assert.equal(received[4].model, 'apple-foundationmodel')
  assert.equal(received[4].stream, true)
})
