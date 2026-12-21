import { esc, btn, ib, select, logo, github, icon, blank, soundArt, badge, cut } from './ui.js'
import { catalogue, tracks, languages, wording, topicLabel, titleOf } from './library.js'
import {
  current,
  countLabel,
  stats,
  sessionTitle,
  dateLabel,
  timeLabel,
  recorded,
  limit,
  entryTitle,
  earlier,
  practicePoints
} from './model.js'
import { fold, outline, evidence, focusWords, analyse } from './coach.js'
import { packSource } from './voice.js'
export const sections = {
  practice: ['Training', 'graduation-cap'],
  live: ['Live-Hilfe', 'radio'],
  bank: ['Fragen', 'book-open'],
  history: ['Verlauf', 'history']
}
const nav = (v) =>
  Object.entries(sections)
    .map(([k, [label, sym]]) => btn('go', label, sym, 'nav', k, k === v.route ? 'aria-current="page"' : ''))
    .join('')
export function profileNames(profiles) {
  const count = new Map()
  for (const p of profiles) count.set(titleOf(p), (count.get(titleOf(p)) || 0) + 1)
  return profiles.map((p, i) => {
    const part = p.demo ? 'Musterprofil' : p.company || 'Eigene Unterlagen'
    const suffix = count.get(titleOf(p)) > 1 ? ' · Nr. ' + (i + 1) : ''
    return { sub: part + suffix, full: titleOf(p) + suffix }
  })
}
const selectedProfile = (p, v, name) =>
  `<button type="button" class="profile-button" data-do="profile-use" data-id="${p.id}" ${p.id === v.p?.id ? 'aria-current="true"' : ''}><span class="avatar" aria-hidden="true">${esc(p.role.trim().slice(0, 1).toUpperCase())}</span><span class="ellip"><strong>${esc(p.role)}</strong><small>${esc(name.sub)}</small></span></button>`
export function profileList(v) {
  const names = profileNames(v.profiles)
  return v.profiles.map((p, i) => selectedProfile(p, v, names[i])).join('')
}
export const settingsMenu = () =>
  btn('sound', 'Ton und KI', 'sliders-horizontal', 'nav') +
  btn('data', 'Daten und Sicherung', 'database', 'nav') +
  btn('help', 'Hilfe und Datenschutz', 'circle-help', 'nav')
function sidebar(v) {
  return `<aside class="sidebar"><div class="brand">${logo}<span>Interviewstudio</span></div>
    <nav aria-label="Bereiche">${nav(v)}</nav>
    <div class="profile-list"><div class="row"><h2 class="overline">Profile</h2>${ib('profile-new', 'Profil anlegen', 'plus')}</div>
    <div class="profile-scroll">${profileList(v)}${v.profiles.length ? '' : btn('profile-new', 'Profil anlegen', 'user-plus', 'quiet')}</div></div>
    <div class="settings-menu">${settingsMenu()}</div>
  </aside>`
}
const heading = (v) => `<header class="topbar"><div class="inline"><div class="mobile">${logo}</div>
  <h1 tabindex="-1" id="title">${esc(sections[v.route][0])}</h1></div>
  <div class="inline head-actions">
    <span id="save-state" class="desktop"></span>
    ${v.ai ? btn('sound', 'KI aktiv', 'sparkles', 'quiet desktop') : ''}
    ${ib('browser', 'Browser testen', 'laptop', '', '', 'desktop')}
    ${github}${ib('menu', 'Profile und Einstellungen', 'menu', '', '', 'mobile')}</div></header>`
export function shell(v) {
  const inner = v.detail
    ? reportView(v, v.detail)
    : v.s
      ? liveRound(v)
      : v.route === 'practice'
        ? setup(v)
        : v.route === 'live'
          ? liveSetup(v)
          : v.route === 'bank'
            ? bank(v)
            : history(v)
  return `<a class="skip" href="#main">Zum Inhalt</a>${sidebar(v)}<div class="stage">${heading(v)}
    <div class="storage-warn" id="storage-warn" role="alert" hidden></div>
    <main id="main" tabindex="-1"><div class="content">${inner}</div></main></div>
    <nav class="tabs mobile" aria-label="Bereiche">${nav(v)}</nav>`
}
const language = (v) =>
  select('language', 'Gesprächssprache', Object.entries(languages), v.lang, 'languages')
const bookmark = (v, qid, name = '') => {
  const marked = v.stars.includes(qid)
  const label = (marked ? 'Von „Gemerkt“ entfernen' : 'Frage merken') + (name ? ' · ' + name : '')
  return ib('star', label, 'bookmark', qid, 'aria-pressed="' + marked + '"', marked ? 'marked' : '')
}
const profilePanel = (v) => {
  const p = v.p
  if (!p)
    return `<section class="panel profile"><h2>Dein Profil</h2><p>Lege eine Stelle an und ergänze deine Erfahrung für persönliche Fragen.</p>${btn('profile-new', 'Profil anlegen', 'user-plus', 'main-btn')}</section>`
  const topics = focusWords(p).slice(0, 3)
  return `<section class="panel profile">
    <div class="row"><h2 class="section-title">${icon('briefcase-business', 19)}${p.demo ? 'Musterprofil' : 'Aktives Profil'}</h2>${ib('profile-edit', p.demo ? 'Musterprofil ansehen' : 'Profil bearbeiten', p.demo ? 'file-text' : 'pencil', p.id)}</div>
    <div class="profile-title"><strong>${esc(p.role)}</strong>${p.company ? '<small>' + esc(p.company) + '</small>' : ''}</div>
    ${topics.length ? `<p class="meta">Aus der Stellenanzeige</p><div class="tokens">${topics.map((x) => badge(x.text, '')).join('')}</div>` : '<p class="meta">Ergänze die Stellenanzeige für passendere Fragen.</p>'}
    <div class="source-row">${icon(p.cv ? 'check' : 'plus', 17)}${p.cv ? 'Lebenslauf hinterlegt' : 'Lebenslauf fehlt'}</div>
    <div class="source-row">${icon(p.job ? 'check' : 'plus', 17)}${p.job ? 'Stellenanzeige hinterlegt' : 'Stellenanzeige fehlt'}</div>
    ${p.demo ? btn('profile-new', 'Eigenes Profil anlegen', 'plus', 'soft wide') : btn('profile-edit', 'Unterlagen bearbeiten', 'pencil-line', 'soft wide', p.id)}
    ${p.job.trim() ? btn('match', 'Stellenprofil prüfen', 'target', 'quiet wide') : ''}
  </section>`
}
const noProfile = () =>
  blank(
    'briefcase-business',
    'Deine nächste Stelle',
    'Lege ein Profil an. Schon die Zielrolle reicht für eine erste Übung.',
    btn('profile-new', 'Profil anlegen', 'plus', 'main-btn') +
      btn('profile-demo', 'Musterprofil nutzen', 'file-text', 'soft')
  )
function resume(v, mode) {
  const s = v.sessions.find((d) => !d.ended && d.profile === v.p?.id && d.mode === mode)
  if (!s) return ''
  return `<div class="resume"><div class="inline">${icon('history')}<span><strong>${mode === 'live' ? 'Live-Runde' : 'Training'} fortsetzen</strong><small>${esc(dateLabel(s.changed))} · Frage ${s.index + 1}</small></span></div>${btn('resume', 'Fortsetzen', 'arrow-right', 'quiet', s.id)}</div>`
}
const mobileProfile = (p) =>
  `<button type="button" class="profile-chip" data-do="profiles">${icon('briefcase-business', 16)}<span>${p.demo ? 'Musterprofil' : 'Profil'} · ${esc(p.role)}</span>${icon('chevrons-up-down', 16)}</button>`
function setup(v) {
  if (!v.p) return noProfile(v)
  const items = v.items
  const first = items[0]
  const max = items.length
  const top = `<div class="page-head"><div><h2>Probeinterview</h2><p class="desktop">Fragen für deine Bewerbung als ${esc(v.p.role)}.</p></div>${language(v)}${mobileProfile(v.p)}</div>`
  const configs = `<div class="config"><div>${select(
    'track',
    'Schwerpunkt',
    Object.entries(tracks).map(([k, [s]]) => [k, s]),
    v.track,
    'layers'
  )}</div>
    ${select(
      'count',
      'Geplante Anzahl der Fragen',
      [1, 3, 5, 8, 10].map((i) => [i, countLabel(i, 'Frage', 'Fragen')]),
      v.count,
      'list'
    )}
    ${select(
      'seconds',
      'Zeitziel je Antwort',
      [
        [0, 'Ohne Zielzeit'],
        [45, '45 Sek.'],
        [60, '1 Min.'],
        [90, '1:30 Min.'],
        [120, '2 Min.'],
        [180, '3 Min.']
      ],
      v.seconds,
      'timer'
    )}</div>`
  let card
  if (first)
    card = `<section class="hero">
    ${soundArt()}
    <div class="row"><div class="eyebrow"><span class="ord">Frage 1 von ${max}</span><i></i><span>${esc(topicLabel(first.topic))}</span></div>
    <div class="inline">${ib('read', 'Frage vorlesen', 'volume-2')}${bookmark(v, first.qid)}</div></div>
    <h3 lang="${v.lang}">${esc(first.text)}</h3>
    <div class="actions">${btn('start', 'Training starten', 'play', 'hero-btn')}${v.canMix ? btn('mix', 'Neu mischen', 'shuffle', 'hero-ghost') : ''}</div></section>`
  else
    card = blank(
      'bookmark',
      'Hier fehlt noch eine Frage',
      'Öffne die Fragenliste. Du kannst Fragen merken oder eigene in der gewählten Sprache anlegen.',
      btn('go', 'Zu den Fragen', 'book-open', 'main-btn', 'bank') +
        btn('reset-track', 'Gemischt üben', 'shuffle', 'soft')
    )
  const later = items.slice(1)
  const queue = later.length
    ? `<section class="upcoming"><div class="row"><h3>Danach in deiner Runde</h3>${btn('go', 'Alle Fragen', 'arrow-right', 'quiet reverse', 'bank')}</div><ol start="2" class="next-list">${later.map((q, i) => `<li><span class="number">${String(i + 2).padStart(2, '0')}</span><div><span class="meta">${esc(topicLabel(q.topic))}</span><p lang="${v.lang}">${esc(q.text)}</p></div>${ib('first', 'Frage ' + (i + 2) + ' zuerst üben', 'arrow-right', String(i + 1))}</li>`).join('')}</ol></section>`
    : ''
  return (
    top +
    resume(v, 'practice') +
    `<div class="cols"><div>${configs}${card}
    ${v.count > max && max ? '<p class="meta under">In dieser Auswahl stehen ' + countLabel(max, 'Frage', 'Fragen') + ' zur Verfügung.</p>' : ''}${queue}</div>
    <aside class="stack">${profilePanel(v)}<div class="panel tip">${icon('audio-lines', 25)}<h3>Antworten üben</h3><p>Sprich frei oder schreibe. Nach jeder Antwort kannst du das Feedback lesen und eine Nachfrage üben.</p>${btn('sound', packSource(v.lang) === 'fehlt' ? 'Sprachpaket wählen' : 'Ton und KI einrichten', 'sliders-horizontal', 'quiet')}</div></aside></div>`
  )
}
function liveSetup(v) {
  if (!v.p) return noProfile(v)
  return `<div class="page-head"><div><h2>Gespräch begleiten</h2><p class="desktop">Persönliche Stichpunkte für ${esc(v.p.role)}.</p></div>${language(v)}${mobileProfile(v.p)}</div>${resume(v, 'live')}
    <div class="cols"><div class="stack">
    <section class="hero"><div class="eyebrow">${icon('radio', 19)}Live-Hilfe</div>${soundArt()}<h3>Die Frage im Blick.<br>Deine Beispiele parat.</h3>
    <div class="actions">${btn('live-start', 'Live-Runde öffnen', 'arrow-right', 'hero-btn')}</div></section>
    <section class="panel plain-steps"><h3>Vor dem Gespräch</h3>
    <div>${icon('mic-off')}<p><strong>Du startest stumm.</strong> Tippe eine Frage ein oder wähle später Mikrofon oder Tab-Ton. Hole vor dem Zuhören die Zustimmung aller Beteiligten ein.</p></div>
    <div>${icon('lightbulb')}<p><strong>Eigene Erfahrungen.</strong> Die Hinweise beziehen sich auf das gewählte Profil. ${v.p.demo ? 'Ersetze das Muster vor einem echten Interview.' : 'Prüfe, welche Beispiele passen.'}</p></div>
    <div>${icon('hard-drive')}<p><strong>Nur Text bleibt im Browser.</strong> Beende die Runde für eine Zusammenfassung. Du kannst sie im Verlauf löschen.</p></div></section></div>
    <aside class="stack">${profilePanel(v)}${btn('browser', 'Browser testen', 'laptop', 'soft')}</aside></div>`
}
export function bankList(v) {
  const q = fold(v.filter).trim()
  const rows = [...v.custom.filter((i) => i.lang === v.lang), ...catalogue].filter((i) => {
    if (v.category === 'stars' && !v.stars.includes(i.id)) return false
    if (v.category === 'own' && i.kind !== 'question') return false
    if (!['stars', 'own', 'mix'].includes(v.category) && i.topic !== v.category) return false
    return !q || fold(wording(i, v.p || { role: '' }, v.lang) + ' ' + topicLabel(i.topic)).includes(q)
  })
  if (!rows.length)
    return blank(
      'search',
      'Keine passende Frage',
      'Ändere die Suche oder den Filter. Eigene Fragen und Lesezeichen findest du auch in der zugehörigen Sprache.',
      btn('clear-search', 'Alle anzeigen', 'list', 'soft')
    )
  return `<div class="row"><p class="meta" role="status">${countLabel(rows.length, 'Frage', 'Fragen')} · ${languages[v.lang]}</p></div>
    <ul class="entries">${rows
      .map((d, i) => {
        const text = wording(d, v.p || { role: '' }, v.lang),
          name = cut(text, 78) + ' · ' + (i + 1)
        return `<li><div class="entry-copy"><span class="meta">${topicLabel(d.topic)}${d.kind ? ' · Eigene Frage' : ''}</span><p lang="${v.lang}">${esc(text)}</p></div><div class="actions">
      ${d.kind ? ib('edit-q', 'Frage bearbeiten · ' + name, 'pencil', d.id) : ''}${bookmark(v, d.id, name)}
      ${btn('only', 'Üben', 'play', 'soft', d.id, 'aria-label="Üben · ' + esc(name) + '"')}</div></li>`
      })
      .join('')}</ul>`
}
function bank(v) {
  return `<div class="page-head"><div><h2>Fragenbibliothek</h2><p>Wähle eine Frage für einen einzelnen Übungsdurchlauf.</p></div>
    ${btn('new-q', 'Frage anlegen', 'plus', 'main-btn')}</div>
    <div class="config bank-filters"><label class="search">${icon('search', 18)}<input type="search" aria-label="Fragen suchen" id="filter" value="${esc(v.filter)}" placeholder="Fragen suchen"></label>
    ${select(
      'category',
      'Fragen filtern',
      Object.entries(tracks).map(([k, [name]]) => [k, k === 'mix' ? 'Alle Themen' : name]),
      v.category,
      'layers'
    )}${language(v)}</div>
    <section id="bank-list" aria-label="Gefundene Fragen">${bankList(v)}</section>`
}
export function historyList(v) {
  const rows = v.sessions.filter(
    (s) =>
      (v.hist === 'all' || s.profile === v.hist) &&
      (!v.hsearch ||
        fold([s.role, ...s.entries.map((e) => e.text + ' ' + e.answer)].join(' ')).includes(
          fold(v.hsearch).trim()
        ))
  )
  if (!rows.length)
    return v.sessions.length
      ? blank(
          'search',
          'Keine Treffer',
          'Versuche einen anderen Suchbegriff oder zeige alle Profile an.',
          btn('clear-history', 'Alles anzeigen', 'list', 'soft')
        )
      : blank(
          'history',
          'Hier erscheinen deine Gespräche',
          'Starte eine Übung. Du kannst später an derselben Stelle weitermachen.',
          btn('go', 'Zum Training', 'graduation-cap', 'main-btn', 'practice')
        )
  return `<p class="meta under" role="status">${countLabel(rows.length, 'Gespräch', 'Gespräche')}</p><ul class="entries">${rows
    .map((s, i) => {
      const info = stats(s),
        label = sessionTitle(s) + ' · ' + dateLabel(s.started) + ' · ' + (i + 1)
      return `<li><div class="entry-copy"><div class="tags">${badge(s.mode === 'practice' ? 'Training' : 'Live', s.mode === 'practice' ? 'graduation-cap' : 'radio')}${!s.ended ? badge('Offen', 'clock', 'info') : ''}<span class="meta">${dateLabel(s.started)}</span></div>
    <h3>${esc(s.role)}</h3><span class="meta">${s.demo ? 'Musterprofil · ' : ''}${languages[s.lang]} · ${timeLabel(s.elapsed)} · ${countLabel(info.n, ...(s.mode === 'practice' ? ['Antwort', 'Antworten'] : ['Frage', 'Fragen']))}</span></div>
    <div class="actions">${ib('session-delete', 'Löschen · ' + label, 'trash-2', s.id)}${s.ended ? ib('report-md', 'Bericht laden · ' + label, 'download', s.id) : ib('detail', 'Zwischenstand · ' + label, 'file-text', s.id)}
    ${s.ended ? btn('detail', 'Auswertung', 'arrow-right', 'soft reverse', s.id, 'aria-label="Auswertung · ' + esc(label) + '"') : btn('resume', 'Fortsetzen', 'play', 'soft', s.id, 'aria-label="Fortsetzen · ' + esc(label) + '"')}</div></li>`
    })
    .join('')}</ul>`
}
function history(v) {
  const names = profileNames(v.profiles)
  return `<div class="page-head"><div><h2>Deine Gespräche</h2><p>Runden fortsetzen, Antworten vergleichen und Berichte sichern.</p></div>
    ${btn('data', 'Sicherung', 'database', 'soft')}</div>
    ${
      v.sessions.length
        ? `<div class="config"><label class="search">${icon('search', 18)}<input type="search" aria-label="Gespräche suchen" id="hsearch" value="${esc(v.hsearch)}" placeholder="Fragen und Antworten durchsuchen"></label>
    ${select('hist', 'Profil filtern', [['all', 'Alle Profile'], ...v.profiles.map((p, i) => [p.id, names[i].full])], v.hist, 'user')}</div>`
        : ''
    }
    <section id="hist-list" aria-label="Gesprächsverlauf">${historyList(v)}</section>`
}
function signalList(a) {
  return `<div class="tokens">${a.stats.map((k) => badge(k.label + (k.ok ? '' : ' · offen'), k.ok ? 'check' : 'minus', k.ok ? 'positive' : '')).join('')}</div>`
}
function compareAnswer(v, s, e, a) {
  const before = earlier(s, e, v.sessions)
  if (!before || !e.answer.trim()) return ''
  const old = analyse(before.entry, s.lang)
  const changed = a.stats.filter((item) => item.ok && !old.stats.find((x) => x.key === item.key)?.ok)
  return `<details class="previous"><summary>Mit der letzten Antwort vergleichen</summary>
    <p class="meta">${esc(dateLabel(before.date))} · ${countLabel(old.wc, 'Wort', 'Wörter')} · ${timeLabel(before.entry.elapsed)}</p>
    <p lang="${s.lang}" class="pre">${esc(before.entry.answer)}</p>
    ${changed.length ? '<p><strong>Neu im Text erkannt</strong> · ' + changed.map((x) => esc(x.label)).join(', ') + '</p>' : ''}
    <p class="meta">Jetzt · ${countLabel(a.wc, 'Wort', 'Wörter')} · ${timeLabel(e.elapsed)}</p></details>`
}
function reportView(v, s) {
  const info = stats(s),
    live = s.mode === 'live'
  const entries = recorded(s),
    focus = s.ended ? practicePoints(s) : []
  const canRepeat = s.entries.some((e) => e.text.trim())
  return `<div class="row back">${btn('go', 'Zum Verlauf', 'arrow-left', 'quiet', 'history')}
    ${!s.ended ? btn('resume', 'Fortsetzen', 'play', 'soft', s.id) : canRepeat ? btn('redo', 'Noch einmal üben', 'repeat', 'soft', s.id) : ''}</div>
    <div class="page-head"><div><h2>${s.ended ? 'Auswertung' : 'Zwischenstand'}</h2><p>${esc(sessionTitle(s))} · ${dateLabel(s.started)}${s.demo ? ' · Musterprofil' : ''}</p></div></div>
    <div class="report panel"><div class="metrics">
      <div><strong>${info.n}</strong>${live ? 'Fragen' : 'Antworten'}</div><div><strong>${timeLabel(s.elapsed)}</strong>Aktive Zeit</div>
      <div><strong>${info.wc}</strong>${live ? 'Notierte Wörter' : 'Wörter'}</div>
      <div><strong>${languages[s.lang]}</strong>Sprache</div></div>
      <p>${esc(info.next)}</p>
      <div class="actions">${btn('report-md', 'Markdown', 'download', 'soft', s.id)}${btn('report-text', 'Text', 'file-down', 'soft', s.id)}${btn('print', 'Drucken / PDF', 'printer', 'soft', s.id)}</div>
    </div>
    ${
      focus.length
        ? `<section class="next-round under"><h3 class="section-title">${icon('target')}Deine nächste Übung</h3>
      <ul>${focus
        .slice(0, 3)
        .map((k) => '<li>Frage ' + k.number + ' · ' + esc(k.reason) + '</li>')
        .join('')}</ul>
      ${focus.length > 3 ? '<p class="meta">Und ' + countLabel(focus.length - 3, 'weitere Frage', 'weitere Fragen') + '</p>' : ''}
      ${btn('focus-practice', countLabel(focus.length, 'Frage', 'Fragen') + ' gezielt üben', 'play', 'main-btn', s.id)}</section>`
        : ''
    }
    ${!live ? '<p class="under meta">Die Hinweise beruhen auf Wörtern im Text. Sie sagen nichts über deine fachliche Eignung aus.</p>' : ''}
    <div class="stack under">${
      entries
        .map((e, i) => {
          const a = analyse(e, s.lang)
          return `<article class="panel transcript">
      <div class="row"><span class="meta">${i + 1} · ${esc(topicLabel(e.topic))} · ${timeLabel(e.elapsed)} · ${countLabel(a.wc, 'Wort', 'Wörter')}${e.phase === 'skip' ? ' · Übersprungen' : ''}</span>
      ${e.text.trim() ? ib('save-question', 'Frage ' + (i + 1) + ' in die Bibliothek übernehmen', 'bookmark', e.id) : ''}</div>
      <h3 lang="${s.lang}">${esc(entryTitle(e, s.lang))}</h3>${e.answer.trim() ? `<p lang="${s.lang}" class="pre">${esc(e.answer)}</p>` : '<p class="meta">' + (live ? 'Keine Notiz' : 'Keine Antwort') + '</p>'}
      ${!live && a.wc ? `${signalList(a)}<p>${esc(a.suggestion)}</p>${compareAnswer(v, s, e, a)}<p><strong>Nachfrage</strong><br><span lang="${s.lang}">${esc(e.follow || a.follow)}</span></p>` : ''}
      ${e.hint ? `<details><summary>KI-Vorschlag</summary><p class="pre">${esc(e.hint)}</p></details>` : ''}
      ${e.review ? `<p class="pre"><strong>KI-Feedback</strong><br>${esc(e.review)}</p>` : ''}
      ${e.text.trim() ? btn('rehearse', 'Frage üben', 'repeat', 'quiet', e.id, 'aria-label="Frage üben · ' + (i + 1) + '"') : ''}</article>`
        })
        .join('') || '<p class="meta">Es gab noch keine Eingabe.</p>'
    }</div>
    ${btn('session-delete', 'Gespräch löschen', 'trash-2', 'danger-text under', s.id)}`
}
export function aiBlock(v, e, feedback) {
  const key = feedback ? 'review' : 'hint',
    value = e[key]
  const busy = v.running
  return `<section class="panel ai"><div class="row"><h3 class="section-title">${icon('sparkles', 19)}${feedback ? 'KI-Feedback' : 'Antwortvorschlag'}</h3>
    ${busy ? btn('stop-ai', 'Stoppen', 'circle-stop', 'quiet') : ''}</div>
    ${value ? `<p lang="${v.s.lang}" class="pre ai-value">${esc(value)}</p>` : ''}
    <p class="pre ai-pending" id="ai-pending" ${busy ? '' : 'hidden'}>${esc(v.partial || 'Lokale KI arbeitet …')}</p>
    ${busy ? '' : v.ai ? btn(feedback ? 'review-ai' : 'suggest-ai', value ? 'Neu formulieren' : feedback ? 'Feedback holen' : 'Vorschlag erstellen', 'sparkles', 'soft wide') : '<p class="meta">Auf Wunsch formuliert eine lokale KI mit deinen Angaben einen Vorschlag.</p>' + btn('sound', 'Lokale KI einrichten', 'settings-2', 'quiet')}
    ${value ? '<p class="meta">KI-Text. Prüfe die Angaben und verwende nur eigene Erfahrungen.</p>' : ''}</section>`
}
export function hints(v, e) {
  if (!e.text.trim())
    return `<div class="panel tip"><h3 class="section-title">${icon('lightbulb')}Dein Antwortplan</h3><p>Gib eine Frage ein. Passende Stichpunkte und Beispiele aus dem Profil erscheinen hier.</p></div>`
  const p = v.p,
    lang = v.s.lang
  const facts = evidence(p, e.text).filter((x) => x.src !== 'notes' || x.weight > 0)
  return `<section class="panel guide">
    <div class="row"><h3 class="section-title">${icon('lightbulb')}Antwortplan</h3><span class="meta">${e.topic === 'story' ? 'STAR' : topicLabel(e.topic)}</span></div>
    <ol class="plan" lang="${lang}">${outline(e.topic, e.text, lang)
      .map(
        ([head, tip], i) =>
          `<li><span>${i + 1}</span><div><strong>${esc(head)}</strong><p>${esc(tip)}</p></div></li>`
      )
      .join('')}</ol>
    ${
      facts.length
        ? `<div class="proof"><h4>${p.demo ? 'Aus dem Musterprofil' : 'Aus deinen Unterlagen'}</h4>
    ${facts.map((f) => `<div><span class="meta">${{ cv: 'Lebenslauf', job: 'Stellenanzeige', notes: 'Notizen' }[f.src]}${!f.weight ? ' · Auszug' : ''}</span><p>${esc(cut(f.clip, 265))}</p></div>`).join('')}</div>`
        : '<p class="meta">Ergänze das Profil, um passende Beispiele zu sehen.</p>'
    }
    </section>`
}
const voiceControls = (v) => `<div class="voice-controls"><div class="actions">
  ${btn('listen', v.s.mode === 'practice' ? 'Antwort diktieren' : 'Frage hören', 'mic', 'soft', '', 'id="listen"')}
  ${btn('stop-mic', 'Zuhören beenden', 'circle-stop', 'danger-text', '', 'id="stop-mic" hidden')}
  <div class="meter" id="meter" hidden><span></span></div>
  <span class="meta" role="status" id="mic-state"></span></div>
    ${v.s.mode === 'live' ? '<label class="tick" id="continuous-wrap" hidden><input type="checkbox" id="continuous"><span>Ton für die nächste Frage eingeschaltet lassen</span></label>' : ''}
  <p id="interim" class="pre" hidden></p>
  </div>`
function practiceCard(v, s, e) {
  const feedback = e.phase === 'feedback',
    a = analyse(e, s.lang)
  const isLast = s.index + 1 === s.entries.length
  return `<section class="hero question-hero">${soundArt()}<div class="row">
    <div class="eyebrow"><span class="ord">Frage ${s.index + 1} von ${s.entries.length}</span><i></i><span>${topicLabel(e.topic)}</span></div>
    <div class="inline">${ib('read', 'Frage vorlesen', 'volume-2')}${e.qid && v.hasQid ? bookmark(v, e.qid) : ib('save-question', 'Frage speichern', 'bookmark', e.id)}</div></div>
    <h3 lang="${s.lang}">${esc(e.text)}</h3></section>
    ${
      feedback
        ? `<section class="panel feedback">
      <div class="row"><h3>Deine Antwort</h3>${btn('edit-answer', 'Bearbeiten', 'pencil', 'quiet')}</div>
      <p class="pre answer-read" lang="${s.lang}">${esc(e.answer)}</p>
      <div class="meta">${countLabel(a.wc, 'Wort', 'Wörter')} · ${countLabel(a.fillers, 'mögliches Füllwort', 'mögliche Füllwörter')} · ${timeLabel(e.elapsed)}</div>
      <hr><h3>Im Text erkannt</h3>${signalList(a)}<p>${esc(a.suggestion)}</p><p class="meta">Die Hinweise beruhen auf Wörtern im Text. Sie können Inhalte übersehen.</p>
      ${compareAnswer(v, s, e, a)}
      <div class="followup"><span class="section-title">${icon('messages-square', 17)}${e.follow ? 'KI-Nachfrage' : 'Mögliche Nachfrage'}</span><p lang="${s.lang}">${esc(e.follow || a.follow)}</p>
      <div class="actions">${btn('follow', 'Nachfrage üben', 'message-circle', 'soft')}${v.ai ? btn('follow-ai', 'Mit KI nachfragen', 'sparkles', 'quiet') : ''}</div></div>
      <div class="actions end">${btn('next', isLast ? 'Zur Auswertung' : 'Nächste Frage', isLast ? 'check' : 'arrow-right', 'main-btn reverse')}</div></section>`
        : `<section class="panel response">
     <div class="row"><label for="answer" class="field-title">Deine Antwort</label><span class="meta" id="word-count">${countLabel(a.wc, 'Wort', 'Wörter')}</span></div>
     <textarea id="answer" class="large ${e.topic === 'code' ? 'code' : ''}" lang="${s.lang}" maxlength="${limit.answer}" rows="5" placeholder="${e.topic === 'code' ? 'Ansatz, Code und Tests …' : 'Antwort schreiben oder diktieren …'}" spellcheck="${e.topic !== 'code'}">${esc(e.answer)}</textarea>
     ${voiceControls(v)}<div class="row">
       ${btn('skip', 'Überspringen', 'skip-forward', 'quiet')}
       ${btn('feedback', 'Feedback ansehen', 'arrow-right', 'main-btn reverse')}</div>
     <p class="meta keytip">⌘ / Strg + Eingabe für Feedback</p>
    </section>`
    }`
}
function liveCard(v, s, e) {
  const past = s.entries.slice(0, -1).reverse()
  return `<section class="panel response live-input">
    <div class="row"><label for="live-text" class="field-title">Aktuelle Frage</label><span class="meta">${languages[s.lang]} · ${s.index + 1}</span></div>
    <textarea id="live-text" class="large" lang="${s.lang}" rows="4" maxlength="${limit.text}" placeholder="Frage eingeben oder den Ton einer Quelle wählen …">${esc(e.text)}</textarea>
    ${voiceControls(v)}
    ${btn('to-guide', 'Hinweise lesen', 'arrow-down', 'quiet guide-link', '', 'id="to-guide" ' + (e.text.trim() ? '' : 'hidden'))}
    ${v.ai ? `<label class="tick"><input id="auto-ai" type="checkbox" ${v.auto ? 'checked' : ''}><span>KI-Vorschlag nach einer Sprechpause oder Eingabe automatisch anfordern</span></label>` : ''}
    <hr>
    <label for="answer" class="field-title">Meine Notiz</label><textarea id="answer" rows="3" maxlength="${limit.answer}" placeholder="Wichtige Punkte für später …">${esc(e.answer)}</textarea>
    <div class="row">${btn('save-question', 'Frage merken', 'bookmark', 'quiet', e.id)}
      ${btn('live-next', 'Neue Frage', 'plus', 'main-btn')}</div>
    <p class="meta keytip">⌘ / Strg + Eingabe wechselt zur nächsten Frage</p></section>
    ${past.length ? `<section class="panel prior-questions"><h3>Bisherige Fragen</h3>${past.map((x, i) => `<details><summary>${past.length - i} · ${esc(x.text)}</summary>${x.answer ? '<p class="pre">' + esc(x.answer) + '</p>' : ''}${x.hint ? '<p class="pre"><strong>KI-Vorschlag</strong><br>' + esc(x.hint) + '</p>' : ''}${btn('save-question', 'Frage merken', 'bookmark', 'quiet', x.id, 'aria-label="Frage merken · ' + (past.length - i) + ' · ' + esc(cut(x.text, 75)) + '"')}</details>`).join('')}</section>` : ''}`
}
function liveRound(v) {
  const s = v.s,
    e = current(s),
    live = s.mode === 'live',
    feedback = !live && e.phase === 'feedback'
  const time = live ? s.elapsed : e.elapsed
  return `<div class="session-bar">
    <div class="clock">${feedback ? icon('circle-check') : ib('pause', v.paused ? 'Zeit fortsetzen' : 'Zeit pausieren', v.paused ? 'play' : 'pause')}
      <span id="time">${timeLabel(time)}</span>
      ${!live && s.seconds ? '<span class="meta"> / ' + timeLabel(s.seconds) + '</span>' : ''}
      ${v.paused && !feedback ? '<span class="meta">Pausiert</span>' : ''}</div>
    <div class="actions">${btn('companion', v.pip ? 'Fenster schließen' : 'Lesefenster', 'picture-in-picture-2', 'soft', '', 'title="Kann bei einer Bildschirmfreigabe sichtbar sein"')}
      ${btn('finish', 'Beenden', 'flag', 'quiet')}</div>
    </div>
    <div class="session-line">${esc(s.role)}${s.demo ? ' · Musterprofil' : ''}${v.ai ? ' · KI bereit' : ''}</div>
    <div class="cols active-session">
      <div class="stack">${live ? liveCard(v, s, e) : practiceCard(v, s, e)}</div>
      <aside class="stack assist" aria-label="Hinweise zur Antwort" tabindex="-1">
       ${live ? btn('to-input', 'Zur aktuellen Frage', 'arrow-left', 'quiet guide-link') : ''}
       ${live ? '<div id="ai-slot" ' + (e.text.trim() ? '' : 'hidden') + '>' + aiBlock(v, e, feedback) + '</div>' : ''}
       <div id="plan">${hints(v, e)}</div>
       ${!live ? '<div id="ai-slot">' + aiBlock(v, e, feedback) + '</div>' : ''}
      </aside>
    </div>`
}
