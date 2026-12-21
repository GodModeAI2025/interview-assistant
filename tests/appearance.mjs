import axe from 'axe-core'
import { press, ready, openButton } from './driver.mjs'

function dimensions() {
  const root =
    document.querySelector('#guard[open]') ||
    document.querySelector('#sheet[open]') ||
    document.querySelector('#app')
  const over = [],
    small = [],
    clipped = [],
    forms = [],
    sum = {}
  const all = (sel) => [...root.querySelectorAll(sel)].filter((n) => n.getClientRects().length)
  const name = (n) =>
    [n.tagName, n.id || n.dataset?.do || n.className || '', n.textContent?.trim().slice(0, 18)].join(' ')
  for (const n of [
    document.documentElement,
    root,
    ...all(
      '.sidebar,.stage,.content,#main,.sheet-body,.sheet-inner,.sheet-inner header,.sheet-inner footer,.panel,.hero,.topbar,.tabs,.config,.session-bar,.bank-filters,.entries,.select'
    )
  ]) {
    if (n.scrollWidth > n.clientWidth + 2) over.push([name(n), n.scrollWidth - n.clientWidth])
  }
  for (const n of all('button,select,input,textarea,.github,summary')) {
    const box = n.getBoundingClientRect()
    const hit = (n.type === 'checkbox' ? n.closest('label') : n).getBoundingClientRect()
    if (hit.width < 43.9 || hit.height < 43.9)
      small.push([name(n), Math.round(hit.width), Math.round(hit.height)])
    if (box.x < -1 || box.right > innerWidth + 1) over.push([name(n), box.x, box.right - innerWidth])
    if (n.tagName === 'SELECT') {
      const st = getComputedStyle(n),
        available = box.width - parseFloat(st.paddingLeft) - parseFloat(st.paddingRight)
      const span = document.createElement('span')
      Object.assign(span.style, {
        position: 'fixed',
        visibility: 'hidden',
        left: '0',
        top: '0',
        fontFamily: st.fontFamily,
        fontWeight: st.fontWeight,
        fontSize: st.fontSize,
        letterSpacing: st.letterSpacing,
        whiteSpace: 'nowrap'
      })
      span.textContent = n.selectedOptions[0]?.textContent
      document.body.appendChild(span)
      const w = span.getBoundingClientRect().width
      if (w > available + 2) forms.push([n.id, Math.round(w - available), span.textContent])
      span.remove()
    }
    if (n.tagName !== 'BUTTON' || n.matches('.profile-chip,.profile-button')) continue
    for (const child of n.querySelectorAll('span,strong')) {
      if (child.clientWidth <= 1 || child.classList.contains('ellip')) continue
      const range = document.createRange()
      range.selectNodeContents(child)
      for (const r of range.getClientRects()) {
        if (
          r.width > 1 &&
          (r.left < box.left - 1 ||
            r.right > box.right + 1 ||
            r.top < box.top - 2 ||
            r.bottom > box.bottom + 2)
        ) {
          clipped.push([name(n), child.textContent.trim().slice(0, 30), Math.ceil(r.right - box.right)])
          break
        }
      }
    }
  }
  for (const heading of all('.page-head:has(.profile-chip) h2')) {
    if (
      heading.textContent === 'Probeinterview' &&
      heading.getBoundingClientRect().height > parseFloat(getComputedStyle(heading).lineHeight) * 1.3
    )
      clipped.push([name(heading), 'Ungetrennter Titel erwartet'])
  }
  const scroller = root.querySelector('.sheet-body') || root.querySelector('#main')
  if (scroller && scroller.clientHeight < 70 && scroller.scrollHeight > scroller.clientHeight)
    over.push(['Textbereich zu niedrig', scroller.clientHeight])
  const rgb = (color) => color.match(/[\d.]+/g).map(Number)
  const lum = (c) =>
    c.slice(0, 3).reduce((sum, v, i) => {
      const g = v / 255
      return sum + [0.2126, 0.7152, 0.0722][i] * (g <= 0.04045 ? g / 12.92 : ((g + 0.055) / 1.055) ** 2.4)
    }, 0)
  for (const n of all('*')) {
    if (n instanceof SVGElement || n.matches('.sr,.skip,option') || n.closest('svg') || n.offsetWidth < 2)
      continue
    if (
      ![...n.childNodes].some((c) => c.nodeType === 3 && c.textContent.trim()) &&
      !n.matches('textarea,input,select')
    )
      continue
    let base = n
    while (base && getComputedStyle(base).backgroundColor === 'rgba(0, 0, 0, 0)') base = base.parentElement
    if (!base) continue
    const bg = getComputedStyle(base).backgroundColor,
      fg = getComputedStyle(n).color
    if (!bg.startsWith('rgb') || !fg.startsWith('rgb')) continue
    const x = lum(rgb(fg)),
      y = lum(rgb(bg))
    const key = fg + ' / ' + bg
    sum[key] = [+((Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05)).toFixed(3), name(n)]
  }
  return { over, small, clipped, forms, pairs: sum }
}
export async function layout({ page, shot, test, save, engine }) {
  const p = await page()
  const measures = []
  const inspect = async (tag, widths) => {
    for (const [w, h = 800] of widths) {
      await p.setViewportSize({ width: w, height: h })
      const large = [320, 390, 820, 912, 1024, 1440].includes(w)
      for (const ratio of large ? [100, 135] : [100]) {
        const dark = ratio === 135 || [360, 768, 1280].includes(w)
        await p.emulateMedia({ colorScheme: dark ? 'dark' : 'light' })
        await p.evaluate((n) => {
          document.documentElement.style.fontSize = n + '%'
        }, ratio)
        const m = await p.evaluate(dimensions)
        measures.push({ tag, w, h, ratio, dark, ...m })
      }
    }
    await p.setViewportSize({ width: 1360, height: 910 })
    await p.emulateMedia({ colorScheme: 'light' })
    await p.evaluate(() => (document.documentElement.style.fontSize = ''))
  }
  const widths = [
    [320, 665],
    [360],
    [390, 844],
    [560],
    [736],
    [737],
    [768],
    [820, 970],
    [911],
    [912],
    [1024],
    [1041],
    [1180],
    [1280],
    [1440, 940],
    [812, 375]
  ]
  const small = [[320, 670], [390], [820], [912], [1024], [1440], [812, 375]]
  await inspect('Start', widths)
  await p.selectOption('#track', 'product')
  await p.selectOption('#seconds', '0')
  await p.selectOption('#count', '10')
  await inspect('Auswahl', widths)
  await press(p, 'match')
  await inspect('Stellenprofil', small)
  await press(p, 'skill-practice', '0')
  await inspect('Frage', widths)
  await p.fill('#answer', 'Ich suchte einen anderen Termin. Dadurch kamen 20 Teilnehmer zur Besprechung.')
  await press(p, 'feedback')
  await inspect('Feedback', small)
  await press(p, 'finish')
  await inspect('Bestätigen', small)
  await press(p, 'guard-yes')
  await ready(p, '.report')
  await inspect('Auswertung', widths)
  for (const r of ['history', 'bank', 'live']) {
    await press(p, 'go', r)
    await inspect(r, small)
  }
  await press(p, 'live-start')
  await p.fill('#live-text', 'Wie haben Sie in einer Krisensituation entschieden?')
  await ready(p, '.guide')
  await inspect('Live', widths)
  for (const a of ['listen', 'browser', 'sound', 'data', 'help', 'profile-new']) {
    await openButton(p, a)
    await ready(p, '#sheet[open]')
    await inspect(a, small)
    await p.keyboard.press('Escape')
    await p.locator('#sheet[open]').waitFor({ state: 'hidden' })
  }
  const sets = ['over', 'small', 'clipped', 'forms']
  const scores = Object.assign({}, ...measures.map((x) => x.pairs))
  const unique = (rows) => [...new Set(rows.map((s) => JSON.stringify(s)))].map((s) => JSON.parse(s))
  const failures = Object.fromEntries(
    sets.map((k) => [k, unique(measures.flatMap((r) => r[k].map((a) => [r.tag, r.w, r.ratio, ...a])))])
  )
  failures.contrast = Object.entries(scores).filter(([, v]) => v[0] < 4.5)
  await save(
    'diagnose.json',
    JSON.stringify(
      {
        engine,
        count: measures.length,
        failures,
        scores,
        measures: measures.map(({ tag, w, h, ratio, dark, over, clipped, small, forms }) => ({
          tag,
          w,
          h,
          ratio,
          dark,
          over,
          clipped,
          small,
          forms
        }))
      },
      null,
      2
    )
  )
  test('Alle Breiten und Ansichten gemessen', measures.length > 210)
  for (const [k, v] of Object.entries(failures)) test(k, v, [])
  await press(p, 'go', 'practice')
  await shot(p, 'training')
}
export async function accessibility({ test, page, save }) {
  const p = await page()
  await p.evaluate(axe.source + ';void 0')
  const result = []
  const scan = async (id) => {
    const report = await p.evaluate(async () => {
      const res = await window.axe.run(document, {
        runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
        resultTypes: ['violations']
      })
      return {
        pass: res.passes.length,
        manual: res.incomplete.map((x) => x.id),
        problems: res.violations.map((v) => ({
          id: v.id,
          impact: v.impact,
          count: v.nodes.length,
          examples: v.nodes.slice(0, 4).map((n) => [n.target, n.failureSummary])
        }))
      }
    })
    result.push({ id, ...report })
  }
  await scan('Training')
  for (const a of ['profile-new', 'browser', 'data', 'sound', 'help', 'match']) {
    await openButton(p, a)
    await ready(p, '#sheet[open]')
    await scan(a)
    await p.keyboard.press('Escape')
  }
  await press(p, 'start')
  await scan('Übung')
  await p.fill('#answer', 'Ein Mitglied meines Teams war krank. Ich übernahm drei Tests.')
  await press(p, 'feedback')
  await scan('Auswertung')
  await press(p, 'finish')
  await scan('Bestätigen')
  await press(p, 'guard-yes')
  await ready(p, '.report')
  await scan('Bericht')
  await p.emulateMedia({ colorScheme: 'dark' })
  await p.setViewportSize({ width: 390, height: 844 })
  for (const route of ['history', 'bank', 'live']) {
    await press(p, 'go', route)
    await scan('Mobil · ' + route)
  }
  await press(p, 'live-start')
  await p.fill('#live-text', 'Warum passt die Stelle zu Ihnen?')
  await ready(p, '.guide')
  await scan('Mobil · Live-Hilfe')
  await press(p, 'listen')
  await scan('Mobil · Ton')
  await save('axe.json', JSON.stringify({ version: axe.version, result }, null, 2))
  test('Prüfungen mit axe-core', result.length, 16)
  test(
    'Gemeldete Verstöße',
    result.flatMap((x) => x.problems.map((v) => [x.id, v.id])),
    []
  )
}

// Für die Verläufe lässt axe-core die Kontrastfrage offen. Blende allein die
// Glyphen aus und lies die Hintergrundpixel unter jedem einzelnen Textfragment.
export async function contrast({ page, test, save }) {
  const p = await page(undefined, { width: 1440, height: 1360 })
  const rows = []
  const inspect = async (state) => {
    const hero = p.locator('.hero')
    await hero.waitFor({ state: 'visible' })
    await p.mouse.move(1, 1)
    for (const width of [320, 390, 820, 1440]) {
      await p.setViewportSize({ width, height: 1360 })
      for (const ratio of [100, 135]) {
        await p.emulateMedia({ colorScheme: ratio === 100 ? 'light' : 'dark' })
        await p.evaluate((size) => {
          document.documentElement.style.fontSize = size + '%'
        }, ratio)
        await hero.scrollIntoViewIfNeeded()
        const boxes = await hero.evaluate(async (root) => {
          await document.fonts.ready
          const box = root.getBoundingClientRect()
          const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
          const boxes = []
          for (let t = walk.nextNode(); t; t = walk.nextNode()) {
            if (!t.textContent.trim() || t.parentElement.closest('svg,.sr')) continue
            // Auf sehr schmalen Geräten bleibt der Name neben dem Mischsymbol nur für Screenreader.
            if (
              t.parentElement.offsetWidth === 1 &&
              getComputedStyle(t.parentElement).clipPath === 'inset(50%)'
            )
              continue
            const range = document.createRange()
            range.selectNodeContents(t)
            const c = getComputedStyle(t.parentElement).color
            if (!c.startsWith('rgb(')) throw Error('Unerwartete Schriftfarbe ' + c)
            for (const r of range.getClientRects()) {
              if (r.width < 2 || r.height < 2) continue
              boxes.push({
                text: t.textContent.slice(0, 40),
                fg: c.match(/\d+/g).map(Number),
                x: r.x - box.x,
                y: r.y - box.y,
                right: r.right - box.x,
                bottom: r.bottom - box.y
              })
            }
          }
          return boxes
        })
        const img = await hero.screenshot({
          animations: 'disabled',
          scale: 'css',
          style: '.hero,.hero * {-webkit-text-fill-color:transparent!important;text-shadow:none!important}'
        })
        const r = await p.evaluate(
          async ({ boxes, data }) => {
            const image = new Image()
            image.src = 'data:image/png;base64,' + data
            await image.decode()
            const canvas = document.createElement('canvas')
            canvas.width = image.naturalWidth
            canvas.height = image.naturalHeight
            const ctx = canvas.getContext('2d')
            ctx.drawImage(image, 0, 0)
            const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data
            const map = Array.from({ length: 256 }, (_, i) => {
              const a = i / 255
              return a <= 0.04045 ? a / 12.92 : ((a + 0.055) / 1.055) ** 2.4
            })
            const L = (arr, i) => 0.2126 * map[arr[i]] + 0.7152 * map[arr[i + 1]] + 0.0722 * map[arr[i + 2]]
            return boxes.map((b) => {
              let min = 22,
                bg,
                points = 0
              const ink = L(b.fg, 0)
              for (let y = Math.ceil(b.y); y < Math.floor(b.bottom); y++)
                for (let x = Math.ceil(b.x); x < Math.floor(b.right); x++) {
                  if (x < 0 || y < 0 || x >= canvas.width || y >= canvas.height)
                    throw Error(
                      'Fragment außerhalb der Karte ' +
                        JSON.stringify([b, x, y, canvas.width, canvas.height])
                    )
                  const offset = (y * canvas.width + x) * 4
                  const back = L(pixels, offset)
                  const k = (Math.max(back, ink) + 0.05) / (Math.min(back, ink) + 0.05)
                  if (k < min) {
                    min = k
                    bg = Array.from(pixels.slice(offset, offset + 3))
                  }
                  points++
                }
              return { text: b.text, fg: b.fg, bg, points, min: Math.floor(min * 1000) / 1000 }
            })
          },
          { boxes, data: img.toString('base64') }
        )
        rows.push({ state, width, ratio, fragments: r })
      }
    }
    await p.evaluate(() => (document.documentElement.style.fontSize = ''))
  }
  await inspect('Training')
  await press(p, 'start')
  await inspect('Übung')
  await p.fill('#answer', 'Ich habe das Gespräch in Ruhe geführt.')
  await press(p, 'feedback')
  await inspect('Auswertung')
  await press(p, 'go', 'live')
  await inspect('Live-Hilfe')
  await save('welle.json', JSON.stringify(rows))
  test('Zustände mit Wellenhintergrund', rows.length, 32)
  test(
    'Textfragmente in allen Ansichten',
    rows.every((r) => r.fragments.length >= 2)
  )
  test(
    'Alle gemessenen Fragmente auf der Welle mindestens 4,5 zu 1',
    rows.flatMap((r) => r.fragments.filter((f) => !f.points || f.min < 4.5)),
    []
  )
}
