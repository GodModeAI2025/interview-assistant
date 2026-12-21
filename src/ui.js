export const $ = (s, root = document) => root.querySelector(s)
export const $$ = (s, root = document) => Array.from(root.querySelectorAll(s))
export const esc = (x) =>
  String(x ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
export const cut = (s, n) => (s.length > n ? s.slice(0, n).trimEnd() + '…' : s)
const shapes = __ICONS__
export function icon(name, size = 20) {
  if (!name) return ''
  if (!shapes[name]) throw Error('Fehlendes Symbol ' + name)
  const attrs =
    name === 'github'
      ? 'viewBox="0 0 16 16" fill="currentColor"'
      : 'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.85" stroke-linecap="round" stroke-linejoin="round"'
  return `<svg width="${size}" height="${size}" aria-hidden="true" focusable="false" ${attrs}>${shapes[name]}</svg>`
}
export const logo = `<img width="38" height="38" alt="" src="${__LOGO_URL__}">`
export const link = (url, label, cls = '') =>
  `<a class="${cls}" target="_blank" rel="noopener noreferrer" href="${esc(url)}">${label}</a>`
export const github = `<a class="icon-btn github" target="_blank" rel="noopener noreferrer" href="https://github.com/GodModeAI2025/interview-assistant" title="Privates Projekt auf GitHub" aria-label="Privates Projekt auf GitHub öffnen">${icon('github', 23)}</a>`
export function btn(action, label, symbol = '', classes = '', key = '', extra = '') {
  return `<button type="button" class="btn ${classes}" data-do="${action}"${key !== '' ? ' data-id="' + esc(key) + '"' : ''} ${extra}>${icon(symbol, 18)}<span>${esc(label)}</span></button>`
}
export function ib(action, label, symbol, key = '', extra = '', cls = '') {
  return `<button type="button" class="icon-btn ${cls}" data-do="${action}" aria-label="${esc(label)}" title="${esc(label)}"${key !== '' ? ' data-id="' + esc(key) + '"' : ''} ${extra}>${icon(symbol)}</button>`
}
export const field = (id, label, content, options = {}) =>
  `<label class="field" for="${id}"><span>${esc(label)}</span><input id="${id}" name="${id}" type="${options.type || 'text'}" ${options.max ? 'maxlength="' + options.max + '"' : ''} placeholder="${esc(options.placeholder)}" value="${esc(content)}" autocomplete="off" ${options.extra || ''}></label>`
export function select(id, title, list, value, symbol = '', classes = '') {
  return `<label class="select ${classes}">${icon(symbol, 17)}<span class="sr">${esc(title)}</span><select id="${id}" aria-label="${esc(title)}">${list.map(([val, l]) => `<option value="${esc(val)}"${value == val ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>${icon('chevron-down', 15)}</label>`
}
export function badge(value, symbol, cls = '') {
  return `<span class="badge ${cls}">${icon(symbol, 15)}${esc(value)}</span>`
}
export const blank = (symbol, title, copy, buttons = '') =>
  `<div class="blank"><span class="stamp">${icon(symbol, 29)}</span><h2>${esc(title)}</h2><p>${esc(copy)}</p>${buttons}</div>`
export function toast(message) {
  const n = $('#toast')
  if (!message) return
  n.hidden = false
  n.textContent = message
  clearTimeout(toast.timer)
  toast.timer = setTimeout(
    () => {
      n.hidden = true
      n.textContent = ''
    },
    Math.max(3000, Math.min(8500, message.length * 55))
  )
}
export function announce(message) {
  $('#notice').textContent = message
}
export function tell(message) {
  const error = $('#sheet[open] [data-error]')
  if (error) {
    error.textContent = message
    error.hidden = false
    error.scrollIntoView({ block: 'nearest' })
  } else toast(message)
}
export function remember() {
  const el = document.activeElement
  if (!el || el === document.body) return null
  return {
    el,
    id: el.id,
    action: el.dataset.do,
    key: el.dataset.id,
    p: el.selectionStart,
    q: el.selectionEnd
  }
}
export function restore(prev, fallback) {
  let el
  if (prev?.el?.isConnected) el = prev.el
  if (!el && prev?.id) el = document.getElementById(prev.id)
  if (!el && prev?.action)
    el = $$('button[data-do]').find(
      (b) => b.dataset.do === prev.action && b.dataset.id === prev.key && b.offsetWidth
    )
  if (!el?.offsetWidth) el = fallback
  if (el) {
    el.focus({ preventScroll: true })
    if (typeof prev?.p === 'number' && el.setSelectionRange) el.setSelectionRange(prev.p, prev.q)
  }
}
let signal = ''
export function soundArt() {
  if (signal) return signal
  const lines = []
  for (let i = 0; i < 32; i++) {
    const t = i / 31
    const points = []
    for (let x = 0; x <= 820; x += 4) {
      const u = x / 820
      const peak = (p, w) => Math.exp(-((u - p) ** 2) / w)
      const y =
        122 -
        15 * t +
        30 * Math.sin(u * 6 - 1 + 2 * t) * peak(0.22, 0.19) +
        17 * peak(0.41 + 0.03 * t, 0.013) -
        62 * peak(0.61 + 0.11 * t, 0.035) +
        67 * peak(0.72 + 0.13 * t, 0.012) -
        102 * peak(0.92 - 0.08 * t, 0.019) +
        28 * Math.sin(u * 13 + t * 3.4) * peak(0.91, 0.18)
      points.push((x ? 'L' : 'M') + x + ' ' + y.toFixed(1))
    }
    const c = `rgb(${Math.round(75 + t * 103)},${Math.round(212 + t * 30)},${Math.round(222 - t * 58)})`
    lines.push(
      `<path stroke="${c}" stroke-opacity="${(0.28 + 0.55 * (1 - Math.abs(t - 0.45))).toFixed(2)}" d="${points.join('')}"/>`
    )
  }
  signal = `<svg aria-hidden="true" class="sound" fill="none" viewBox="0 0 820 170" preserveAspectRatio="none" stroke-width=".92">${lines.join('')}</svg>`
  return signal
}
