import { $, esc, btn, ib, select, field, link, github, icon, badge, cut } from './ui.js'
import { languages, topics, topicLabel, titleOf } from './library.js'
import { dateLabel, countLabel, limit } from './model.js'
import { focusWords } from './coach.js'
import { models, modelLink, packSource, readyForAudio, localVoices } from './voice.js'
import { settingsMenu, profileNames } from './views.js'
import { bridge } from './ai.js'
export function sheet(title, body, foot = '', cls = '') {
  return `<div class="sheet-inner ${cls}"><header><h2 id="sheet-title">${esc(title)}</h2>${ib('close', 'Schließen', 'x')}</header>
   <div class="sheet-body" tabindex="0" role="region" aria-labelledby="sheet-title">${body}<p class="error" data-error role="alert" hidden></p></div>
   ${foot ? '<footer>' + foot + '</footer>' : ''}</div>`
}
export const menu = () =>
  sheet(
    'Interviewstudio',
    `<div class="menu-items">${btn('profiles', 'Profil wechseln', 'briefcase-business', 'nav')}${settingsMenu()}${btn('browser', 'Browser testen', 'laptop', 'nav')}</div>`
  )
export function profiles(v) {
  const names = profileNames(v.profiles)
  return sheet(
    'Profile',
    `<p>Jede Stelle hat eigene Unterlagen. Deine Gesprächsverläufe bleiben dem jeweiligen Profil zugeordnet.</p>
    <div class="profile-scroll">${v.profiles
      .map(
        (p, i) => `<div class="entry-profile">
      <button type="button" class="profile-button" data-do="profile-use" data-id="${p.id}" ${p.id === v.p?.id ? 'aria-current="true"' : ''}><span class="avatar" aria-hidden="true">${i + 1}</span><span class="ellip"><strong>${esc(p.role)}</strong><small>${esc(names[i].sub)}</small></span></button>
      ${ib('profile-edit', (p.demo ? 'Ansehen' : 'Bearbeiten') + ' · ' + (i + 1) + ' · ' + titleOf(p), p.demo ? 'file-text' : 'pencil', p.id)}${ib('profile-delete', 'Löschen · ' + (i + 1) + ' · ' + titleOf(p), 'trash-2', p.id)}
    </div>`
      )
      .join('')}</div>
    ${v.drafts.length ? '<h3>Ungesicherte Entwürfe</h3>' + v.drafts.map((d, i) => `<div class="row"><span>${esc(d.title || 'Profil')}<small>${dateLabel(d.at)}</small></span>${btn('draft', 'Öffnen', 'pencil', 'soft', String(i), 'aria-label="Entwurf öffnen · ' + (i + 1) + '"')}${ib('drop-draft', 'Entwurf verwerfen · ' + (i + 1), 'trash-2', String(i))}</div>`).join('') : ''}`,
    (!v.profiles.some((p) => p.demo) ? btn('profile-demo', 'Musterprofil', 'file-text', 'quiet') : '') +
      btn('profile-new', 'Profil anlegen', 'plus', 'main-btn')
  )
}
export function gapInfo(p) {
  const words = focusWords(p)
  if (!words.length) return ''
  return `<div class="hint-box"><h3>Begriffe aus der Anzeige</h3>
    <p>${p.cv ? 'Das Häkchen zeigt ähnliche Wörter in deinem Lebenslauf oder deinen Notizen. Prüfe, wo ein Beispiel helfen könnte.' : 'Ergänze deinen Lebenslauf für den Wortvergleich.'}</p>
    <div class="tokens">${words.map((k) => badge(k.text, k.found ? 'check' : '', k.found ? 'positive' : '')).join('')}</div></div>`
}
export function editProfile(p, isDraft = false) {
  const demo = p.demo
  const txt = (
    field,
    label,
    place,
    rows
  ) => `<div class="field"><div class="row"><label for="p-${field}">${label}</label>${demo ? '' : btn('read-file', 'Datei laden', 'file-up', 'quiet', field, 'aria-label="Datei laden · ' + label + '"')}</div>
   <textarea id="p-${field}" name="${field}" data-profile maxlength="${limit[field]}" rows="${rows}" placeholder="${place}" ${demo ? 'readonly' : ''}>${esc(p[field])}</textarea></div>`
  return sheet(
    demo ? 'Musterprofil' : isDraft ? 'Entwurf fortsetzen' : p.rev ? 'Profil bearbeiten' : 'Profil anlegen',
    `<p>${demo ? 'Diese erfundenen Angaben zeigen, wie Hinweise entstehen. Lege für dein eigenes Gespräch ein leeres Profil an.' : 'Die Zielrolle genügt. Ergänze für persönliche Hinweise Text oder importiere PDF, DOCX, Markdown oder TXT bis 18 MB. Entferne vorher vertrauliche Angaben.'}</p>
    <div class="split-fields">
      ${field('p-role', 'Zielrolle', p.role, { max: limit.role, placeholder: 'z. B. Projektleitung', extra: 'data-profile required ' + (demo ? 'readonly' : '') })}
      ${field('p-company', 'Arbeitgeber (optional)', p.company, { max: limit.company, placeholder: 'Name oder Kürzel', extra: 'data-profile ' + (demo ? 'readonly' : '') })}
    </div>
    ${txt('job', 'Stellenanzeige', 'Aufgaben, Anforderungen und Ziele …', 4)}
    ${txt('cv', 'Lebenslauf', 'Stationen, eigene Beiträge und Ergebnisse …', 5)}
    ${txt('notes', 'Notizen und Beispiele', 'Konflikte, Lernerfahrungen, Motivation und eigene Rückfragen …', 3)}
    <div id="gap-info">${gapInfo(p)}</div><p class="meta" role="status" id="draft-note"></p>`,
    (p.rev ? ib('profile-delete', 'Profil löschen', 'trash-2', p.id, '', 'danger-text') : '') +
      (demo
        ? btn('profile-new', 'Eigenes Profil anlegen', 'user-plus', 'main-btn')
        : btn('close', 'Abbrechen', '', 'quiet') +
          btn('profile-save', 'Profil speichern', 'check', 'main-btn')),
    'broad'
  )
}
export function questionForm(item, ai = false) {
  return sheet(
    item.id ? 'Frage bearbeiten' : 'Eigene Frage',
    `<div class="config">${select('q-lang', 'Sprache', Object.entries(languages), item.lang, 'languages')}${select(
      'q-topic',
      'Thema',
      topics.map((k) => [k, topicLabel(k)]),
      item.topic,
      'layers'
    )}</div>
    <label class="field" for="q-text">Interviewfrage<textarea id="q-text" rows="5" maxlength="${limit.text}" placeholder="Welche Frage möchtest du üben?" required>${esc(item.text)}</textarea></label>
    ${ai ? btn('generate-q', 'Aus dem Profil vorschlagen', 'sparkles', 'soft') + '<p class="meta" role="status" id="q-note">Die lokale KI verwendet Auszüge des aktuellen Profils.</p>' : ''}`,
    (item.id ? ib('q-delete', 'Eigene Frage löschen', 'trash-2', item.id, '', 'danger-text') : '') +
      btn('close', 'Abbrechen', '', 'quiet') +
      btn('q-save', 'Frage speichern', 'check', 'main-btn')
  )
}
const support = () => ({
  media: !!navigator.mediaDevices?.getUserMedia,
  tab: !!navigator.mediaDevices?.getDisplayMedia,
  worklet:
    !!window.AudioContext &&
    ((!!window.AudioWorkletNode && 'audioWorklet' in AudioContext.prototype) ||
      !!AudioContext.prototype.createScriptProcessor)
})
export function sound(v) {
  return sheet(
    'Ton und KI',
    `<div class="settings-section">
    <h3>Offline-Spracherkennung</h3><p>Sprache wird in diesem Fenster in Text umgewandelt. Audiodaten verlassen den Rechner nicht. Ein gewähltes Zusatzpaket gilt bis zum Schließen.</p>
    ${Object.keys(models)
      .map(
        (l) => `<div class="row settings-pair">
      <div><strong>${languages[l]}</strong><small>${packSource(l) === 'fehlt' ? 'ZIP · ' + Math.ceil(models[l].size / 1e6) + ' MB' : 'Sprachpaket ' + packSource(l)}</small></div>
      ${packSource(l) === 'fehlt' ? `<div class="actions">${link(modelLink(l), 'ZIP laden', 'btn quiet')}${btn('set-pack', 'Öffnen', 'folder-open', 'soft', l, 'aria-label="Sprachpaket öffnen · ' + languages[l] + '"')}</div>` : badge('Lokal', 'check', 'positive')}</div>`
      )
      .join('')}
    ${['de', 'en'].some((l) => packSource(l) === 'fehlt') ? '<p class="meta">„ZIP laden“ führt zum Anbieter Alpha Cephei. Öffne anschließend die unveränderte ZIP-Datei hier.</p>' : ''}
    </div><div class="settings-section" id="ai-settings"><h3>Lokale KI</h3>
    <p>Antwortpläne und Feedback zu Textsignalen funktionieren immer. Mit KI kannst du zusätzlich Formulierungen und Nachfragen aus den Unterlagen, der Frage und deiner Antwort erstellen. Prüfe jeden Vorschlag.</p>
    <div class="option-box"><h4>${icon('laptop', 18)}Browser-Modell</h4>
       <p id="browser-model" role="status">Bereitschaft wird geprüft …</p>
       <div id="browser-action"></div></div>
    <div class="option-box"><h4>${icon('sparkles', 18)}Mac-Modell mit Apfel</h4>
      ${bridge ? '<p>Die lokale Startdatei verbindet sich auf diesem Rechner mit dem Apple-Modell über Apfel. Verwendete Textauszüge gehen an diesen lokalen Dienst.</p>' + btn('activate-mac', 'Mac-Modell aktivieren', 'power', 'soft') : '<p>Öffne aus dem Projektpaket „Mit lokaler KI starten.command“. Dafür brauchst du Node.js und einen laufenden lokalen Apfel-Dienst. Übertrage deine Profile bei Bedarf per Sicherung in dieses eigene Browserfenster.</p>'}
    </div>
    <p class="meta" id="model-state" role="status">${v.ai ? 'Aktiv für dieses Fenster · ' + (v.ai === 'mac' ? 'Mac-Modell' : 'Browser-Modell') : 'KI ist ausgeschaltet.'}</p></div>`,
    (v.ai ? btn('disable-ai', 'KI ausschalten', 'circle-stop', 'quiet') : '') +
      btn('close', 'Fertig', 'check', 'main-btn')
  )
}
export function listen(v) {
  const live = v.s.mode === 'live',
    lang = v.s.lang,
    has = readyForAudio(lang)
  const { media, tab, worklet } = support()
  const privacy = live
    ? 'Verwende nur erlaubte Hilfsmittel. Hole die Zustimmung aller Beteiligten ein, bevor du Ton in Text umwandelst.'
    : 'Diktiere deine eigene Antwort oder nutze eine vorhandene Audiodatei.'
  const body = `<p>${privacy}</p><p class="meta">Die Erkennung läuft lokal auf ${languages[lang]}. Es bleibt nur der bearbeitbare Text im Verlauf. ${live ? 'Standardmäßig endet die Erkennung beim Fragewechsel. Für ein fortlaufendes Gespräch kannst du die Quelle eingeschaltet lassen.' : 'Prüfe die Wörter vor dem Feedback.'}</p>
    ${
      has
        ? `${live ? '<label class="tick confirm"><input type="checkbox" id="agreement"><span>Alle Beteiligten stimmen der Transkription und der Verwendung der Hilfe zu.</span></label>' : ''}
     <div class="picker-list">
      ${media && worklet ? btn('capture', 'Mikrofon starten', 'mic', 'soft wide', 'mic') : '<p>Das Mikrofon steht hier nicht zur Verfügung.</p>'}
      ${live ? (tab && worklet ? btn('capture', 'Browser-Tab mit Ton wählen', 'monitor-speaker', 'soft wide', 'tab') + '<p class="meta">Wähle nur den Gesprächs-Tab und aktiviere den Ton. Der Browser fragt auch nach Bildfreigabe. Die App deaktiviert die Bildspur und wertet sie nicht aus. Ein geöffnetes Lesefenster kann bei Bildschirmfreigaben sichtbar sein.</p>' : '<p class="meta">Tab-Ton erfordert einen Browser mit Freigabe und Audiounterstützung. In Chromium kannst du einen Gesprächs-Tab wählen.</p>') : ''}
      ${btn('capture', 'Audiodatei öffnen', 'file-audio', 'soft wide', 'file')}<p class="meta">Bis 12 Minuten und 48 MB, je nach Browser z. B. WAV oder MP3. Der erkannte Text wird angehängt.</p>
     </div>`
        : `<div class="hint-box"><p>${packSource(lang) === 'fehlt' ? 'Es fehlt das Sprachpaket. Wähle die ZIP-Datei in „Ton und KI“ oder nutze die Ausgabe mit Sprachpaketen.' : 'Dieser Browser unterstützt die lokale Erkennung hier nicht.'}</p>${btn('sound', 'Ton und KI öffnen', 'settings-2', 'soft')}</div>`
    }`
  return sheet(
    live ? 'Frage transkribieren' : 'Antwort diktieren',
    body,
    btn('close', 'Beim Text bleiben', '', 'quiet')
  )
}
export function browser(v) {
  const flags = support()
  const check = (name, ok, yes, no) =>
    `<li>${icon(ok ? 'circle-check' : 'circle-alert', 19)}<div><strong>${esc(name)}</strong><small>${esc(ok ? yes : no)}</small></div></li>`
  return sheet(
    'Browser testen',
    `<p>Dieser Test prüft die verfügbaren Funktionen im aktuellen Fenster. Er fordert keine Freigabe an.</p>
   <ul class="checks">
    ${check('Lokal speichern', v.stored, 'Datenbank geöffnet', 'Verwende die Dateisicherung vor dem Schließen.')}
    ${check('PDF und Word', !!(window.Worker && window.DOMParser && window.TextDecoder), 'Textimport möglich', 'Kopiere den Text direkt in die Unterlagen.')}
    ${check('Spracherkennung · ' + languages[v.lang], readyForAudio(v.lang), 'Offline-Paket verfügbar', packSource(v.lang) === 'fehlt' ? 'Sprachpaket unter Ton und KI einlesen.' : 'WebAssembly und lokale Verarbeitung erforderlich.')}
    ${check('Mikrofon', flags.media && flags.worklet, 'Schnittstelle verfügbar. Berechtigung erst beim Start.', 'Nutze eine Audiodatei oder Text.')}
    ${check('Freigabe', flags.tab && flags.worklet, 'Freigabedialog verfügbar. Ob er Tab-Ton anbietet, zeigt sich bei der Auswahl.', 'Tab-Freigabe fehlt. Versuche Chromium am Desktop.')}
    ${check('Lokales Vorlesen', !!localVoices(v.lang).length, 'Lokale Stimme für ' + languages[v.lang] + ' gefunden', 'Keine passende lokale Systemstimme gefunden.')}
    ${check('Lesefenster', !!window.documentPictureInPicture?.requestWindow, 'Schwebendes Fenster möglich', 'Separates Fenster über die Pop-up-Funktion.')}
    ${check('Lokale KI', !!v.ai, 'Für dieses Fenster aktiviert', 'Optional. Die Verfügbarkeit prüfst du unter Ton und KI.')}
   </ul>`,
    btn('sound', 'Ton und KI', 'sliders-horizontal', 'quiet') + btn('close', 'Fertig', 'check', 'main-btn')
  )
}
export function data(v) {
  return sheet(
    'Daten und Sicherung',
    `<div class="settings-section">
    <h3>In diesem Browser</h3><p>${countLabel(v.profiles.length, 'Profil', 'Profile')} · ${countLabel(v.sessions.length, 'Gespräch', 'Gespräche')} · ${countLabel(v.custom.length, 'eigene Frage', 'eigene Fragen')}</p>
    <p>Die Sicherung enthält gespeicherte Unterlagen, Fragen, Lesezeichen, Antworten und KI-Texte im Klartext. Sie enthält keine Audiodateien oder Sprachpakete. Bewahre sie geschützt auf.</p>
    ${v.drafts.length ? `<p>${countLabel(v.drafts.length, 'Profilentwurf', 'Profilentwürfe')} noch nicht darin enthalten.</p>${btn('profiles', 'Entwürfe prüfen', 'user', 'quiet')}` : ''}
    <div class="actions">${btn('backup', 'Sicherung laden', 'download', 'main-btn')}${btn('restore', 'Datei einlesen', 'file-up', 'soft')}</div>
    <p class="meta">Einlesen fügt eine Kopie der Profile und Gespräche hinzu. Bestehende Daten bleiben erhalten.</p>
    </div>
    ${
      v.recovery.length
        ? `<div class="settings-section"><h3>Zwischenstände prüfen</h3><p>Diese Antworten stammen aus unterbrochenen oder noch geöffneten Fenstern. Prüfe, ob die letzte Eingabe fehlt.</p>
      ${v.recovery
        .map(
          (
            { row, at },
            i
          ) => `<div class="option-box"><h4>${esc(row.role)} · ${dateLabel(at)}</h4><p>${esc(cut(row.entries[row.index]?.answer || row.entries[row.index]?.text || '', 168))}</p>
      <div class="actions">${btn('recover', 'Als Kopie öffnen', 'files', 'soft', String(i), 'aria-label="Als Kopie öffnen · ' + (i + 1) + '"')}${ib('drop-recovery', 'Zwischenstand verwerfen · ' + (i + 1), 'trash-2', String(i))}</div></div>`
        )
        .join('')}</div>`
        : ''
    }
    <div class="settings-section"><h3>Speicherort</h3>
    <p>Lokale Datei, andere Browser und der optionale lokale Start können getrennte Speicherbereiche verwenden. Private Fenster und das Löschen von Websitedaten können deine Angaben entfernen.</p>
    ${btn('erase', 'Lokale Daten löschen', 'trash-2', 'danger-text')}</div>`,
    btn('close', 'Fertig', 'check', 'soft')
  )
}
export function help() {
  return sheet(
    'Hilfe und Datenschutz',
    `<h3>In drei Schritten</h3>
    <ol class="manual"><li>Lege unter <strong>Profile</strong> eine Stelle an. Verwende nur Informationen, die du im Gespräch teilen möchtest.</li><li>Wähle Thema, Anzahl und Zielzeit. Sprich oder schreibe deine Antwort und prüfe das Feedback. Eine Nachfrage fügt eine weitere Frage in die Runde ein.</li><li>Nach „Beenden“ kannst du einzelne Fragen erneut üben, Notizen exportieren oder die Auswertung als PDF drucken.</li></ol>
    <details><summary>Live-Hilfe und Lesefenster</summary>
      <p>Öffne eine Live-Runde und gib die aktuelle Frage ein. Über „Frage hören“ kannst du mit Einwilligung ein Mikrofon oder einen Browser-Tab mit Ton wählen. „Neue Frage“ schließt den bisherigen Text ab. Wenn du „Ton für die nächste Frage eingeschaltet lassen“ auswählst, kannst du ohne erneute Auswahl des Gesprächs-Tabs fortfahren.</p><p>Das Lesefenster zeigt den aktuellen Antwortplan neben einer anderen Anwendung. Es kann bei einer Bildschirmfreigabe sichtbar sein.</p></details>
    <details><summary>Hinweise, Textsignale und KI</summary><p>Die lokalen Regeln gleichen Wörter, Wortanfänge und verwandte Begriffe ab. STAR hilft dir, Situation, Aufgabe, Handlung und Ergebnis zu schildern. Fehlende Wörter bedeuten nicht, dass der Inhalt fehlt. Füllwörter können bei der Erkennung verloren gehen.</p><p>Die optionale KI erhält Auszüge aus dem gewählten Profil und der Runde. Die Modellausgabe kann falsch sein. Prüfe sie vor der Verwendung.</p></details>
    <details><summary>Antworten vergleichen und erneut üben</summary><p>In der Auswertung kannst du übersprungene Fragen, Antworten über der Zielzeit und Fragen mit offenen Textsignalen gezielt wiederholen. Wenn du dieselbe Frage im selben Profil, Thema und in derselben Sprache noch einmal beantwortest, kannst du im Feedback deine letzte abgeschlossene Fassung einblenden. Der Vergleich entfällt, wenn du das ältere Gespräch löschst.</p></details>
    <details><summary>Tastatur</summary><p>Mit ⌘ oder Strg und der Eingabetaste erhältst du Feedback oder wechselst im Live-Modus zur nächsten Frage. Escape schließt Dialoge. Mit Tab erreichst du alle Schaltflächen.</p></details>
    <details><summary>Wie werden Daten geschützt?</summary><p>Die App speichert Text in der lokalen Browserdatenbank und Zwischenstände im lokalen Webspeicher. Die Daten sind dort unverschlüsselt. Verwende auf gemeinsam genutzten Geräten ein eigenes Browserprofil. Du kannst im Bereich „Daten und Sicherung“ eine Kopie laden oder die lokalen Daten dieser App löschen.</p><p>Es gibt keine Kontoanmeldung oder Telemetrie. Weblinks, zusätzliche Sprachpakete und die Installation eines Browser-Modells können Internetzugang erfordern. Nur wenn du die Mac-KI aktivierst, verwendet die App den lokalen Dienst auf deinem Rechner. Es werden keine Audio- oder Bilddateien hochgeladen.</p></details>
    <details><summary>Quellen und Lizenzen</summary><div class="legal">${$('#licences').innerHTML}</div></details>
    <div class="row"><small>Interviewstudio · Version 1.0.0</small>${github}</div>`,
    btn('browser', 'Browser testen', 'laptop', 'soft') + btn('close', 'Fertig', 'check', 'main-btn')
  )
}
export function match(v, items) {
  return sheet(
    'Stellenprofil prüfen',
    `<p>${esc(titleOf(v.p))} · ${languages[v.lang]}</p><p>Vergleiche die Begriffe aus der Anzeige mit deinem Lebenslauf und deinen Notizen. Ähnliche Wortanfänge sind ein Suchhinweis. Die Einschätzung, ob sie fachlich passen, liegt bei dir.</p>${
      items
        .map(
          (item, i) => `
    <div class="option-box"><div class="row"><h3>${esc(item.text)}</h3>${item.example ? badge('Fundstelle', 'check', 'positive') : badge('Offen', 'search')}</div>
    <p>${esc(cut(item.job, 270))}</p>
    ${item.example ? '<strong>' + item.src + '</strong><p>' + esc(cut(item.example, 280)) + '</p>' : ''}
    <p lang="${v.lang}"><strong>${esc(item.question)}</strong></p>
    ${btn('skill-practice', 'Dazu üben', 'play', 'soft', String(i), 'aria-label="Dazu üben · ' + esc(item.text) + '"')}</div>`
        )
        .join('') || '<p>Ergänze in der Anzeige konkrete Aufgaben in ganzen Sätzen für eine Auswertung.</p>'
    }`,
    btn('close', 'Schließen', '', 'quiet') +
      (items.length > 1 ? btn('skill-round', 'Alle üben', 'play', 'main-btn') : ''),
    'broad'
  )
}
