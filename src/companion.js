import { current } from './model.js'
import { outline, evidence } from './coach.js'
import { esc } from './ui.js'

export class NotesWindow {
  scale = 1
  constructor(update) {
    this.update = update
  }
  get open() {
    return !!this.w && !this.w.closed
  }
  close() {
    if (this.open) this.w.close()
    this.w = null
  }
  async show(v) {
    if (this.open) {
      this.close()
      return
    }
    const floating = window.documentPictureInPicture?.requestWindow
    const opts = { width: 484, height: 425 }
    const w = floating
      ? await window.documentPictureInPicture.requestWindow(opts)
      : window.open('', '_blank', 'popup=yes,width=524,height=510,resizable=yes')
    if (!w || w.closed) throw Error('Das Lesefenster wurde blockiert. Erlaube Pop-ups für die App.')
    this.w = w
    const doc = w.document
    doc.documentElement.lang = 'de'
    doc.title = 'Interviewstudio · Lesefenster'
    const style = doc.createElement('style')
    style.textContent = `
    :root{color-scheme:light dark;font:100% -apple-system,BlinkMacSystemFont,system-ui,sans-serif;background:#f6faf8;color:#142f29;overflow-wrap:anywhere}
    body{margin:0 16px 18px}nav{display:flex;align-items:center;gap:6px;position:sticky;top:0;padding:8px 0;background:#f6faf8}
    strong{margin-right:auto}button{background:#dcece6;color:#18463d;border:0;border-radius:12px;min-width:44px;min-height:44px;padding:8px 12px;font-weight:600;cursor:pointer}button:focus-visible{outline:3px solid #008379}
    article{font-size:calc(1.05rem * var(--s,1));line-height:1.45}h1{font-size:1.24em;line-height:1.25;margin:.2em 0 .85em;letter-spacing:-.02em}p{white-space:pre-wrap}ol{padding-left:22px}li{margin:8px 0}
    @media(prefers-color-scheme:dark){:root,nav{background:#112420;color:#edfcf7}}`
    doc.head.append(style)
    doc.body.innerHTML = `<nav><strong>Lesefenster</strong><button aria-label="Kleiner">A−</button><button aria-label="Größer">A+</button><button>Schließen</button></nav><article></article>`
    const [less, more, close] = doc.querySelectorAll('button')
    const set = (n) => {
      this.scale = Math.min(2, Math.max(0.8, Math.round(n * 10) / 10))
      doc.documentElement.style.setProperty('--s', this.scale)
      more.disabled = this.scale >= 2
      less.disabled = this.scale <= 0.8
    }
    less.onclick = () => set(this.scale - 0.1)
    more.onclick = () => set(this.scale + 0.1)
    close.onclick = () => w.close()
    w.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') w.close()
    })
    w.addEventListener(
      'pagehide',
      () => {
        if (this.w === w) {
          this.w = null
          this.update()
        }
      },
      { once: true }
    )
    set(this.scale)
    this.sync(v)
  }
  sync(v) {
    if (!this.open) return
    if (!v.s || !v.p) {
      this.close()
      return
    }
    const el = this.w.document.querySelector('article')
    const e = current(v.s)
    const text = e.text.trim()
    const plan = text ? outline(e.topic, text, v.s.lang) : []
    const fact = text ? evidence(v.p, text).find((x) => x.src === 'cv') : null
    const response = v.partial || e.hint
    el.innerHTML = `<h1 lang="${v.s.lang}">${esc(text || 'Bereit für deine nächste Frage.')}</h1>
      ${response ? `<strong>KI-Vorschlag</strong><p>${esc(response)}</p>` : ''}
      ${plan.length ? `<ol lang="${v.s.lang}">${plan.map(([title, tip]) => `<li><b>${esc(title)}</b> · ${esc(tip)}</li>`).join('')}</ol>` : ''}
      ${fact ? `<strong>${v.p.demo ? 'Musterprofil' : 'Lebenslauf'}</strong><p>${esc(fact.clip.slice(0, 350))}</p>` : ''}`
    if (this.last !== e.id) this.w.scrollTo(0, 0)
    this.last = e.id
  }
}
