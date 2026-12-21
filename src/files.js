import { unzipSync } from 'fflate'
import { getDocument, PDFWorker } from 'pdfjs-dist/build/pdf.mjs'
import { limit } from './model.js'

const utf = (bytes) => new TextDecoder('utf-8', { fatal: true }).decode(bytes)
function docx(bytes) {
  let xml
  try {
    const key = 'word/document.xml'
    let found = false
    const doc = unzipSync(bytes, {
      filter(file) {
        if (file.name !== key) return false
        if (found || !file.originalSize || file.originalSize > 4 * 1024 * 1024 || file.size > limit.bytes)
          throw Error()
        return (found = true)
      }
    })[key]
    if (!doc) throw Error()
    xml = utf(doc)
    if (/<!DOCTYPE|<!ENTITY/i.test(xml)) throw Error()
  } catch {
    throw Error(
      'Das Word-Dokument ist beschädigt, zu groß oder verschlüsselt. Kopiere den Text direkt ins Feld.'
    )
  }
  const parsed = new DOMParser().parseFromString(xml, 'application/xml')
  if (
    parsed.documentElement.localName !== 'document' ||
    parsed.getElementsByTagNameNS('*', 'parsererror').length
  )
    throw Error('Die Word-Datei ist ungültig.')
  const blocks = []
  for (const p of parsed.getElementsByTagNameNS('*', 'p')) {
    let paragraph = ''
    for (const node of p.getElementsByTagName('*')) {
      if (node.localName === 't') paragraph += node.textContent
      else if (node.localName === 'br') paragraph += '\n'
      else if (node.localName === 'tab') paragraph += '\t'
    }
    blocks.push(paragraph)
  }
  return blocks.join('\n')
}
async function pdf(bytes, max) {
  const url = URL.createObjectURL(new Blob([__PDF_WORKER__], { type: 'text/javascript' }))
  let port, worker, task, timer
  try {
    port = new Worker(url, { name: 'Interviewstudio PDF' })
    worker = new PDFWorker({ port, verbosity: 0 })
    task = getDocument({
      data: bytes,
      worker,
      verbosity: 0,
      disableFontFace: true,
      useSystemFonts: true,
      useWorkerFetch: false,
      disableWorkerRendering: true,
      useWasm: false,
      enableXfa: false,
      disableAutoFetch: true
    })
    const read = async () => {
      const doc = await task.promise
      if (doc.numPages > 80) throw RangeError('PDF hat mehr als 80 Seiten. Wähle einen Auszug.')
      const lines = []
      let size = 0
      for (let i = 1; i <= doc.numPages; i++) {
        const page = await doc.getPage(i)
        const content = await page.getTextContent()
        let last
        for (const item of content.items) {
          if (!('str' in item)) continue
          if (last && !last.hasEOL && item.str && !/^\s/.test(item.str) && !/\s$/.test(last.str)) {
            if (Math.abs(last.transform[5] - item.transform[5]) > Math.max(3, item.height * 0.6))
              lines.push('\n')
            else if (item.transform[4] - (last.transform[4] + last.width) > 1.25) lines.push(' ')
          }
          lines.push(item.str)
          if (item.hasEOL) lines.push('\n')
          last = item
          size += item.str.length
          if (size > max + 2048) throw RangeError('Die PDF enthält zu viel Text. Wähle einen Auszug.')
        }
        lines.push('\n')
        page.cleanup()
      }
      return lines.join('').replace(/\n{3,}/g, '\n\n')
    }
    return await Promise.race([
      read(),
      new Promise((_, fail) => {
        port.onerror = () => fail(Error())
        timer = setTimeout(() => fail(Error()), 20000)
      })
    ])
  } catch (err) {
    if (
      (err instanceof RangeError && err.message.startsWith('PDF')) ||
      err?.message?.startsWith('Die PDF enthält')
    )
      throw err
    if (err?.name === 'PasswordException')
      throw Error('Die PDF ist geschützt. Nutze eine ungeschützte Kopie oder füge den Text ein.')
    throw Error('Diese PDF lässt sich nicht lesen. Kopiere den Text direkt ins Feld.')
  } finally {
    clearTimeout(timer)
    try {
      void task?.destroy().catch(() => {})
      worker?.destroy()
    } catch {}
    port?.terminate()
    URL.revokeObjectURL(url)
  }
}
export async function readDocument(file, max) {
  if (file.size > limit.bytes) throw Error('Die Datei darf maximal 18 MB groß sein.')
  const bytes = new Uint8Array(await file.arrayBuffer()),
    ext = file.name.split('.').pop().toLowerCase()
  let s
  if (ext === 'pdf') s = await pdf(bytes, max)
  else if (ext === 'docx') s = docx(bytes)
  else if (['txt', 'md', 'markdown'].includes(ext)) {
    try {
      s = utf(bytes)
      if (s.includes('\0')) throw Error()
    } catch {
      throw Error('Bitte speichere den Text als UTF-8.')
    }
  } else throw Error('Wähle PDF, DOCX, Markdown oder TXT.')
  s = s.trim()
  if (!s) throw Error('Kein lesbarer Text gefunden. Ein Scan benötigt vorab eine Texterkennung.')
  if (s.length > max)
    throw Error(
      'Dieser Text ist zu lang. Das Feld erlaubt ' +
        max.toLocaleString('de-DE') +
        ' Zeichen. Wähle einen Auszug.'
    )
  return s
}
export function download(name, content, type = 'text/plain') {
  const url = URL.createObjectURL(new Blob([content], { type: type + ';charset=utf-8' }))
  const el = document.createElement('a')
  el.href = url
  el.download = name
  document.body.append(el)
  el.click()
  el.remove()
  setTimeout(() => URL.revokeObjectURL(url), 20000)
}
