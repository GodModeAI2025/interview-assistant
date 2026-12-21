import { chromium, webkit, firefox } from 'playwright'
import { createHash } from 'node:crypto'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { resolve, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { isDeepStrictEqual } from 'node:util'
import { once } from 'node:events'
import { localStudio } from '../tools/studio.mjs'

const root = fileURLToPath(new URL('../', import.meta.url))
const input = resolve(process.env.QA_INPUT || join(root, 'index.html'))
export const artifact = resolve(process.env.QA_OUT || join(root, 'artifacts'))
export const source = await readFile(input)
export const hash = createHash('sha256').update(source).digest('hex')
export const engines = { chromium, webkit, firefox }
export const file = pathToFileURL(input).href
export const server = localStudio({ file: input })
export let http
export async function setup() {
  await mkdir(artifact, { recursive: true })
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  http = 'http://127.0.0.1:' + server.address().port + '/'
  const res = await fetch(http)
  if (!res.ok || !source.equals(Buffer.from(await res.arrayBuffer())))
    throw Error('Andere Datei ausgeliefert')
}
export const safe = (str) =>
  String(str)
    .replaceAll(input, 'index.html')
    .replaceAll(root, '/app/')
    .replaceAll(artifact, '/tests/')
    .replaceAll(process.env.HOME || '/absent-home', '~')
    .replace(/https?:\/\/(?:localhost|127\.0\.0\.1):\d+/g, 'http://localhost')
    .slice(0, 840)
export const action = (n, id) =>
  '[data-do="' + n + '"]' + (id == null ? '' : '[data-id="' + id + '"]') + ':visible'
export const press = async (p, a, id) => p.locator(action(a, id)).first().click()
export const value = (p, sel) => p.locator(sel).inputValue()
export const text = (p, sel) => p.locator(sel).innerText()
export const ready = (p, sel = '#main') => p.locator(sel).first().waitFor({ state: 'visible' })
export async function seen(p, sel, q, timeout = 5000) {
  await p.waitForFunction(
    ([sel, q]) => {
      const n = document.querySelector(sel)
      return !!n && (n.value ?? n.innerText ?? '').includes(q)
    },
    [sel, q],
    { timeout }
  )
}
export async function saved(p) {
  await p.waitForFunction(
    () => document.querySelector('#save-state')?.textContent === 'Lokal gespeichert',
    null,
    { timeout: 4000 }
  )
}
export const delay = (p, ms = 120) => p.waitForTimeout(ms)
export async function fillDialog(p, doIt, file) {
  const [ch] = await Promise.all([p.waitForEvent('filechooser'), doIt()])
  await ch.setFiles(file)
}
export async function inputFile(p, actionName, id, file) {
  return fillDialog(p, () => press(p, actionName, id), file)
}
export async function loadFile(p, a, id) {
  const [event] = await Promise.all([p.waitForEvent('download'), press(p, a, id)])
  const b = await readFile(await event.path())
  return { name: event.suggestedFilename(), content: b.toString('utf8'), bytes: b.length }
}
export async function openButton(p, a) {
  if (!(await p.locator(action(a)).count())) await press(p, 'menu')
  await press(p, a)
}
export async function dump(p) {
  if (!(await p.locator('dialog[open] [data-do=backup]').count())) await openButton(p, 'data')
  const raw = await loadFile(p, 'backup')
  await press(p, 'close')
  return JSON.parse(raw.content).items
}
export async function launch(engine, extra = []) {
  const options =
    engine === 'chromium'
      ? {
          executablePath: process.env.CHROME || undefined,
          ignoreDefaultArgs: extra.includes('--disable-audio-output') ? ['--mute-audio'] : [],
          args: ['--disable-background-networking', '--no-default-browser-check', ...extra]
        }
      : {}
  return engines[engine].launch({ headless: true, ...options })
}
export function runTools(browser, engine, name, base = file) {
  const proof = {
    engine,
    name,
    scheme: base === http ? 'http' : 'file',
    checks: [],
    actions: [],
    images: [],
    requests: [],
    errors: []
  }
  const out = join(artifact, engine + '-' + name)
  const contexts = []
  function test(label, actual, expected = true) {
    const ok = isDeepStrictEqual(actual, expected)
    proof.checks.push({ label, ok, actual, expected })
    if (!ok) throw Error(label + ' ' + safe(JSON.stringify({ actual, expected })))
  }
  async function contextual({
    width = 1360,
    height = 910,
    dark = false,
    touch = false,
    noMotion = true,
    offline = base === file,
    init,
    permissions
  } = {}) {
    const c = await browser.newContext({
      viewport: { width, height },
      offline,
      colorScheme: dark ? 'dark' : 'light',
      hasTouch: touch,
      reducedMotion: noMotion ? 'reduce' : 'no-preference',
      locale: 'de-DE',
      acceptDownloads: true,
      permissions
    })
    c.setDefaultTimeout(5600)
    contexts.push(c)
    await c.route('**/*', async (r) => {
      const url = r.request().url()
      if (url === file || url.startsWith('blob:') || url === http) return r.continue()
      if (url === http + '_studio/coach' && process.env.TEST_APPLE === '1' && name === 'apple') {
        proof.requests.push('Lokaler Coach')
        return r.continue()
      }
      proof.requests.push('Gesperrt · ' + safe(url.slice(0, 100)))
      return r.abort()
    })
    await c.addInitScript(() => {
      // Record only control identity and displayed label for trusted events. No field contents.
      const track = (event) => {
        if (!event.isTrusted || !(event.target instanceof Element)) return
        const n = event.target.closest(
          event.type === 'change' ? 'select,input[type="checkbox"]' : 'button,summary'
        )
        if (!n) return
        const label = n.getAttribute('aria-label') || n.closest('label')?.textContent || n.textContent
        console.debug(
          'QA_UI ' +
            JSON.stringify([event.type, n.dataset.do || n.id || n.tagName, label.trim().slice(0, 100)])
        )
      }
      addEventListener('click', track, true)
      addEventListener('change', track, true)
    })
    c.on('page', (p) => {
      p.on('pageerror', (e) => proof.errors.push(safe(e.stack || e.message)))
      p.on('console', (e) => {
        if (e.type() === 'error') proof.errors.push(safe(e.text()))
        if (e.type() === 'debug' && e.text().startsWith('QA_UI '))
          proof.actions.push(JSON.parse(e.text().slice(6)))
      })
    })
    if (init) await c.addInitScript(init)
    return c
  }
  async function page(ctx, opts) {
    const c = ctx || (await contextual(opts)),
      p = await c.newPage()
    await p.goto(base, { waitUntil: 'load', timeout: 45000 })
    await ready(p)
    return p
  }
  const shot = async (p, id) => {
    const dest = out + '-' + id + '.png'
    await p.screenshot({ path: dest, animations: 'disabled', timeout: 7000 })
    proof.images.push(dest.slice(artifact.length + 1))
  }
  const save = async (id, data) => writeFile(out + '-' + id, data)
  async function finish(failure) {
    if (failure) {
      proof.error = safe(failure.stack || failure)
      for (const c of contexts)
        for (const p of c.pages())
          if (!p.isClosed()) {
            try {
              await shot(p, 'failure' + proof.images.length)
            } catch {}
          }
    }
    for (const c of contexts) await c.close().catch(() => {})
    proof.ok =
      !failure &&
      !proof.errors.length &&
      !proof.requests.some((i) => i.startsWith('Gesperrt')) &&
      proof.checks.every((c) => c.ok)
    await writeFile(out + '.json', JSON.stringify(proof, null, 2))
    return proof
  }
  return { test, engine, name, proof, contextual, page, shot, save, finish, browser, base }
}
