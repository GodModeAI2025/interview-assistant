import { build } from 'esbuild'
import { staticAdapters } from './static-embind.mjs'
import { createHash } from 'node:crypto'
import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import * as icons from '../node_modules/lucide/dist/esm/lucide.mjs'
import { models } from '../src/voice.js'
const root = fileURLToPath(new URL('../', import.meta.url))
const load = async (path) => readFile(root + path, 'utf8')
const digest = (s, encoding = 'hex') => createHash('sha256').update(s).digest(encoding)
const escape = (s) =>
  s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
const libs = [
  ['lucide', 'Lucide', 'ISC und MIT', 'https://github.com/lucide-icons/lucide'],
  ['@primer/octicons', 'Octicons · GitHub-Zeichen', 'MIT', 'https://github.com/primer/octicons'],
  ['fflate', 'fflate · DOCX und Sprachdateien', 'MIT', 'https://github.com/101arrowz/fflate'],
  ['pdfjs-dist', 'PDF.js · Mozilla Foundation', 'Apache-2.0', 'https://github.com/mozilla/pdf.js'],
  [
    'legal/kaldi.txt',
    'Kaldi',
    'Apache-2.0',
    'https://github.com/alphacep/kaldi/tree/6417ac1dece94783e80dfbac0148604685d27579'
  ],
  ['legal/openfst.txt', 'OpenFst · Lizenzhinweis', 'Apache-2.0', 'https://www.openfst.org/'],
  ['legal/clapack.txt', 'CLAPACK 3.2.1', 'BSD', 'https://www.netlib.org/clapack/'],
  [
    'legal/libarchive.txt',
    'libarchive 3.5.1',
    'BSD und weitere',
    'https://github.com/libarchive/libarchive/tree/v3.5.1'
  ],
  ['legal/zlib.txt', 'zlib 1.2.13', 'zlib', 'https://github.com/madler/zlib/tree/v1.2.13'],
  ['legal/emscripten.txt', 'Emscripten', 'MIT oder NCSA', 'https://github.com/emscripten-core/emscripten'],
  [
    'legal/Peilin-Wu.txt',
    'Apple Design Skill · Gestaltungshilfe',
    'MIT',
    'https://github.com/dickwu/apple-design-skill/tree/eb3fb3a0dccdd957c53a48a28c258cd9163d942b'
  ],
  [
    'legal/Emil-Kowalski.txt',
    'Apple Design · Gestaltungshilfe',
    'MIT',
    'https://github.com/emilkowalski/skills/tree/82d613b20ae1ef6e8c1951232d8f8edabf784f95/skills/apple-design'
  ]
]
const refs = [
  ['InterviewBee', 'https://interviewbee.ai/'],
  ['LockedIn AI', 'https://www.lockedinai.com/'],
  ['Final Round AI', 'https://www.finalroundai.com/']
]
const sources = [
  [
    'Vosk-Browser 0.0.8 · Ciaran O’Reilly',
    'https://github.com/ccoreilly/vosk-browser/tree/adf09505c686e1be31dd3bcf1e1ab7604c27b4b9'
  ],
  ['Vosk API', 'https://github.com/alphacep/vosk-api'],
  ['Vosk-Modelle · Copyright 2020 Alpha Cephei Inc.', 'https://alphacephei.com/vosk/models'],
  ['Sprachmodell Deutsch 0.15', 'https://alphacephei.com/vosk/models/vosk-model-small-de-0.15.zip'],
  ['Sprachmodell Englisch 0.15', 'https://alphacephei.com/vosk/models/vosk-model-small-en-us-0.15.zip']
]
const intro =
  'Interviewstudio ist eine eigenständige HTML-Anwendung. Die Fragen, das Beispielprofil und das App-Symbol wurden für dieses Projekt entwickelt. Die Produktseiten dienten zum Vergleich von Funktionen.'
const voice =
  'Die Sprachkomponenten und die beiden optionalen Originalmodelle verwenden Apache-2.0. Der vollständige Lizenztext steht bei PDF.js. Aus dem Vosk-Browser-Paket wird ausschließlich die WebAssembly-Laufzeit mit ihrer Bindung eingebunden. Für Interviewstudio wurde am 21.12.2026 die dynamische Erzeugung von JavaScript-Funktionen durch statische Adapter ersetzt und das WebAssembly-Modul direkt aus der Datei geladen. Ein eigener Worker verarbeitet das Modell im Arbeitsspeicher. Die Pakete können in der HTML-Datei enthalten sein oder unverändert als ZIP gewählt werden.'
const links = (items) =>
  items
    .map(
      ([t, url]) => '<a target="_blank" rel="noopener noreferrer" href="' + url + '">' + escape(t) + '</a>'
    )
    .join(' · ')
const md = (items) => items.map(([t, url]) => '[' + t + '](' + url + ')').join(' · ')
let legal =
  '<p>' +
  intro +
  '</p><p>' +
  links(refs) +
  '</p><h3>Offline-Sprache</h3><p>' +
  voice +
  '</p><p>' +
  links(sources) +
  '</p>'
let notices =
  '# Quellen und Lizenzen\n\n' +
  intro +
  '\n\n' +
  md(refs) +
  '\n\n## Offline-Sprache\n\n' +
  voice +
  '\n\n' +
  md(sources) +
  '\n'
for (const [pkg, name, license, url] of libs) {
  const file = pkg.startsWith('legal/')
  const version = file ? '' : ' ' + JSON.parse(await load('node_modules/' + pkg + '/package.json')).version
  const text = (await load(file ? pkg : 'node_modules/' + pkg + '/LICENSE'))
    .replace(/\r\n/g, '\n')
    .trimEnd()
  notices += '\n## [' + name + version + '](' + url + ') · ' + license + '\n\n~~~text\n' + text + '\n~~~\n'
  legal +=
    '<details><summary>' +
    escape(name + version + ' · ' + license) +
    '</summary>' +
    links([['Quelle öffnen', url]]) +
    '<pre>' +
    escape(text) +
    '</pre></details>'
}
const library = {}
const names = (await load('src/icons.txt')).trim().split(/\s+/)
for (const name of names) {
  const icon = icons[name.replace(/(^|-)(\w)/g, (_, s, l) => l.toUpperCase())]
  if (!Array.isArray(icon)) throw Error('Fehlendes Symbol ' + name)
  library[name] = icon
    .map(
      ([tag, props]) =>
        '<' +
        tag +
        ' ' +
        Object.entries(props)
          .map(([k, v]) => k + '="' + escape(String(v)) + '"')
          .join(' ') +
        '/>'
    )
    .join('')
}
library.github = JSON.parse(await load('node_modules/@primer/octicons/build/data.json'))[
  'mark-github'
].heights[16].path
const logo = 'data:image/svg+xml;base64,' + Buffer.from(await load('src/logo.svg')).toString('base64')
const config = {
  absWorkingDir: root,
  write: false,
  logLevel: 'error',
  bundle: true,
  platform: 'browser',
  charset: 'utf8',
  minify: true,
  legalComments: 'none',
  target: 'es2022'
}
const original = await load('node_modules/vosk-browser/dist/vosk.js')
if (digest(original) !== '29504515526e974f4cb053cf08811c4de5fb2a74007c0a5a957db50eaa8d5d0c')
  throw Error('Prüfe die Version der Sprachlaufzeit.')
const raw = Buffer.from(
  original.match(/createBase64WorkerFactory\('([a-zA-Z0-9+/=]+)'/)[1],
  'base64'
).toString()
const runtime = raw
  .slice(raw.indexOf('var LoadVosk ='), raw.indexOf('module.exports = LoadVosk;'))
  .replace(
    /function createNamedFunction\(name,body\)\{.*?\(body\)\}/,
    'function createNamedFunction(name,body){return function(){return body.apply(this,arguments)}}'
  )
if (!runtime || runtime.includes('new Function(')) throw Error('Die Sprachlaufzeit ist nicht kompatibel.')
const worker = await build({
  ...config,
  entryPoints: ['src/voice-worker.js'],
  plugins: [
    {
      name: 'lokale-sprache',
      setup(b) {
        b.onResolve({ filter: /^vosk-runtime$/ }, () => ({ path: 'wasm', namespace: 'vosk' }))
        b.onLoad({ filter: /.*/, namespace: 'vosk' }, () => ({
          contents: staticAdapters(runtime) + ';export default LoadVosk;',
          loader: 'js'
        }))
      }
    }
  ]
})
const processor = await build({ ...config, entryPoints: ['src/capture.js'] })
const pdf = (
  await build({ ...config, entryPoints: ['node_modules/pdfjs-dist/build/pdf.worker.mjs'], format: 'iife' })
).outputFiles[0].text
const app = await build({
  ...config,
  entryPoints: ['src/app.js'],
  metafile: true,
  define: {
    __ICONS__: JSON.stringify(library),
    __LOGO_URL__: JSON.stringify(logo),
    __VOICE_WORKER__: JSON.stringify(worker.outputFiles[0].text),
    __CAPTURE__: JSON.stringify(processor.outputFiles[0].text),
    __PDF_WORKER__: JSON.stringify(pdf)
  }
})
const css = await build({ ...config, entryPoints: ['src/style.css'] })
for (const file of Object.keys(app.metafile.inputs))
  if (
    !file.startsWith('<define:') &&
    !file.startsWith('src/') &&
    !file.startsWith('node_modules/fflate/') &&
    !file.startsWith('node_modules/pdfjs-dist/')
  )
    throw Error('Prüfe die zusätzliche Quelle ' + file)
// PDF.js enthält in Konstanten echte Steuerzeichen. Im Inline-Skript bleiben sie als JS-Escapes erhalten.
const script = app.outputFiles[0].text
  .trim()
  .replace(/[\x00-\x08\x0b-\x1f\x7f]/g, (c) => '\\x' + c.charCodeAt(0).toString(16).padStart(2, '0'))
if (/<\/script|[\x00-\x08\x0b-\x1f\x7f]/i.test(script)) throw Error('Skript enthält ungeeignete Zeichen.')
const replacements = {
  LOGO: logo,
  HASH: 'sha256-' + digest(script, 'base64'),
  SCRIPT: script,
  STYLE: css.outputFiles[0].text.trim(),
  LEGAL: legal,
  DE: '',
  EN: ''
}
const dest = process.env.STUDIO_HTML
if (dest) {
  if (!dest.startsWith('/') || dest.startsWith(root) || !dest.endsWith('.html'))
    throw Error('Wähle einen absoluten HTML-Zielpfad außerhalb des Projekts.')
  for (const key of (process.env.PACKS || 'de,en').split(',')) {
    const pack = models[key]
    const bytes = await readFile(process.env.MODELS_DIR + '/' + pack.root + '.zip')
    if (digest(bytes) !== pack.sha) throw Error('Ungültiges Sprachpaket ' + key)
    replacements[key.toUpperCase()] = bytes.toString('base64')
  }
}
const html = (await load('src/shell.html')).replace(
  /__(SCRIPT|STYLE|HASH|LOGO|LEGAL|DE|EN)__/g,
  (_, k) => replacements[k]
)
const verify = process.argv.includes('--check')
const files = dest
  ? [[dest, html]]
  : [
      [root + 'index.html', html],
      [root + 'THIRD_PARTY_NOTICES.md', notices]
    ]
for (const [file, data] of files) {
  if (verify) {
    if ((await readFile(file, 'utf8')) !== data) throw Error('Neu bauen · ' + file)
  } else await writeFile(file, data)
}
console.log(verify ? 'Bestätigt' : 'Erstellt', Buffer.byteLength(html), 'Bytes · SHA-256', digest(html))
