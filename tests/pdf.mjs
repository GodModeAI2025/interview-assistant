import { launch } from './driver.mjs'
export async function pdfFixture() {
  const b = await launch('chromium')
  try {
    const p = await b.newPage({ offline: true })
    await p.setContent(
      '<html lang="de"><head><meta charset="utf-8"></head><body><h1>Krisenplanung</h1><p>Führung von vier Teams.</p><div style="break-before:page">Zweite Seite und Ergebnis.</div></body></html>'
    )
    return await p.pdf()
  } finally {
    await b.close()
  }
}
