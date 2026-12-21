import { $, esc, btn, icon, remember, restore, toast, tell, announce } from './ui.js'
import { catalogue, topics, topicLabel, titleOf, languages, wording, sample } from './library.js'
import { matchDetail, words, questionSet, detect, analyse } from './coach.js'
import {
  limit,
  turn,
  uid,
  makeProfile,
  sessionFor,
  current,
  sessionTitle,
  recorded,
  practicePoints,
  timeLabel,
  countLabel,
  report,
  bundle,
  parseBackup,
  safeName,
  iso
} from './model.js'
import { readDocument, download } from './files.js'
import { Repository, pref } from './storage.js'
import { Speech, speak, localVoices, setPack } from './voice.js'
import { Assistant, checkMac, available, installBrowserModel } from './ai.js'
import { NotesWindow } from './companion.js'
import { sections, shell, bankList, historyList, hints, aiBlock } from './views.js'
import * as modal from './dialogs.js'

const repo = new Repository(),
  assistant = new Assistant()
const root = $('#app'),
  sheet = $('#sheet'),
  guard = $('#guard')
const prefLang = pref.get('lang')
const state = {
  route: 'practice',
  s: null,
  detail: null,
  profile: pref.get('profile', 'sample'),
  lang: prefLang === 'en' ? 'en' : 'de',
  track: 'mix',
  count: 5,
  seconds: 90,
  items: [],
  canMix: false,
  filter: '',
  category: 'mix',
  hist: 'all',
  hsearch: '',
  paused: false,
  auto: false,
  continuous: false,
  running: null,
  partial: ''
}
const active = () => state.s && current(state.s)
const person = () => repo.get(state.profile)
const findQuestion = (id) =>
  catalogue.find((q) => q.id === id) || repo.list('question').find((q) => q.id === id)
const ownSince = 'profile-draft.'
const drafts = () =>
  pref
    .keys(ownSince)
    .map((key) => ({ key, ...pref.get(key, {}) }))
    .filter((d) => d.p && d.at)
    .sort((a, b) => b.at - a.at)
const vm = () => ({
  ...state,
  p: person(),
  profiles: repo.list('profile'),
  custom: repo.list('question'),
  stars: repo.list('star').map((i) => i.qid),
  sessions: repo.list('session'),
  pip: notes.open,
  ai: assistant.provider,
  stored: !!repo.db && !repo.failure,
  hasQid: !!findQuestion(active()?.qid),
  lang: state.s?.lang || state.lang
})
const notes = new NotesWindow(() => {
  const b = $('[data-do="companion"] span')
  if (b) b.textContent = 'Lesefenster'
})
let dialog = '',
  context = null,
  origin = null,
  resolveGuard,
  voiceRead = null,
  draftKey = '',
  profileTimer,
  liveTimer,
  installRequest
let clockBase = 0,
  clockRemainder = 0,
  dialogSerial = 0,
  questionDirty = false,
  profileDirty = false,
  aiSerial = 0
let lastTimeSaved = 0,
  audioActive = false,
  sourceMessage = '',
  partialText = '',
  appReady = false
const roleOrFirst = () => {
  const all = repo.list('profile')
  if (!all.some((p) => p.id === state.profile)) state.profile = all[0]?.id || ''
  if (state.hist !== 'all' && !repo.get(state.hist)) state.hist = 'all'
}
function selectProfile(id) {
  state.profile = id
  pref.set('profile', id)
  refreshDeck()
}
function refreshDeck(vary = false) {
  if (!person()) {
    state.items = []
    return
  }
  const v = vm()
  const seen = v.sessions
    .filter((s) => s.profile === state.profile && s.mode === 'practice')
    .slice(0, 2)
    .flatMap((s) => recorded(s).map((e) => e.qid))
  const previous = state.items[0]?.text
  const options = questionSet({ ...v, seen, vary, count: Math.max(state.count, 2) })
  state.canMix = options.length > 1
  if (vary && options[0]?.text === previous && state.canMix) options.push(options.shift())
  state.items = options.slice(0, state.count)
}
function storageStatus() {
  if (!appReady) return
  const label = $('#save-state'),
    banner = $('#storage-warn')
  const saving = repo.queue.size || repo.working
  if (label) {
    const text = repo.failure ? 'Speicher prüfen' : saving ? 'Speichert …' : 'Lokal gespeichert'
    if (label.textContent !== text)
      label.innerHTML =
        icon(repo.failure ? 'circle-alert' : saving ? 'clock' : 'circle-check', 16) + esc(text)
  }
  if (banner) {
    const recover = !!state.pending
    banner.hidden = !repo.failure && !recover
    if (repo.failure) {
      banner.innerHTML =
        '<span>' +
        esc(repo.failure) +
        '</span><div class="actions">' +
        btn('backup', 'Sichern', 'download', 'soft') +
        (repo.db ? btn('resolve', 'Kopie behalten', 'files', 'soft') : '') +
        '</div>'
    } else if (recover)
      banner.innerHTML =
        '<span>Es gibt einen unterbrochenen Entwurf.</span>' + btn('rescue', 'Prüfen', 'history', 'soft')
    else banner.replaceChildren()
  }
}
function draw({ focus = '', top = false, keep = false } = {}) {
  const before = keep ? remember() : null,
    scroll = $('#main')?.scrollTop || 0
  const left = $('.sidebar .profile-scroll')?.scrollTop || 0
  const v = vm()
  root.innerHTML = shell(v)
  const main = $('#main')
  if (!top) main.scrollTop = scroll
  const list = $('.sidebar .profile-scroll')
  if (list) list.scrollTop = left
  storageStatus()
  voiceUI()
  tick()
  notes.sync(v)
  showRead(!!voiceRead)
  if (sheet.open || guard.open) return
  if (before) restore(before, $('#title'))
  else if (focus) {
    const el = $(focus)
    el?.focus({ preventScroll: true })
    if (el && focus !== '#title' && !atSight(el)) el.scrollIntoView({ block: 'nearest' })
  }
}
function atSight(el) {
  const r = el.getBoundingClientRect(),
    m = $('#main').getBoundingClientRect()
  return r.top >= m.top && r.bottom <= m.bottom
}
function remote(type, old) {
  if (type === 'status') {
    storageStatus()
    return
  }
  if (!appReady) return
  roleOrFirst()
  if (state.s) {
    const fresh = repo.get(state.s.id)
    if (!fresh || fresh.ended || !repo.get(state.s.profile)) {
      leaveSession(false)
      state.route = 'history'
      toast('Dieses Gespräch wurde in einem anderen Fenster beendet oder gelöscht.')
    } else if (fresh.rev !== old.get(fresh.id)?.rev) {
      cancelAI()
      speech.cancel()
      stopRead()
      state.s = structuredClone(fresh)
      state.paused = true
      clockBase = 0
      toast('Änderungen aus dem anderen Fenster übernommen. Die Zeit ist pausiert.')
    }
  }
  if (state.detail) state.detail = repo.get(state.detail.id) || null
  if (
    old.get(state.profile)?.rev !== person()?.rev ||
    repo.list('question').some((q) => old.get(q.id)?.rev !== q.rev) ||
    state.items.some((q) => q.qid && !findQuestion(q.qid)) ||
    ['own', 'stars'].includes(state.track)
  )
    refreshDeck()
  if (dialog === 'data') showData()
  if (dialog === 'profiles') showProfiles()
  draw({ keep: true })
}
function tick() {
  const s = state.s
  if (!s) return
  const entry = current(s),
    live = s.mode === 'live',
    now = performance.now()
  if (!state.paused && entry.phase === 'edit') {
    if (clockBase) clockRemainder += Math.max(0, now - clockBase)
    const sec = Math.floor(clockRemainder / 1000)
    if (sec) {
      clockRemainder -= sec * 1000
      entry.elapsed += sec
      s.elapsed += sec
      if (!live && s.seconds && entry.elapsed >= s.seconds && entry.elapsed - sec < s.seconds)
        announce('Zielzeit erreicht. Du kannst deine Antwort beenden.')
      if (now - lastTimeSaved >= 8000 && !repo.failure) {
        lastTimeSaved = now
        saveSession()
      }
    }
    clockBase = now
  } else clockBase = 0
  const clock = $('#time')
  if (clock) {
    const elapsed = live ? s.elapsed : entry.elapsed
    const text = timeLabel(elapsed)
    if (clock.textContent !== text) clock.textContent = text
    clock.classList.toggle('late', !!(!live && s.seconds && elapsed >= s.seconds))
  }
}
function saveSession(quick = true) {
  if (!state.s) return
  repo.put(state.s, quick)
}
function show(kind, markup, data = null, first = '') {
  if (!sheet.open) origin = remember()
  dialogSerial++
  installRequest?.abort()
  installRequest = null
  dialog = kind
  context = data
  sheet.innerHTML = markup
  if (!sheet.open) sheet.showModal()
  $('.sheet-body', sheet).scrollTop = 0
  if (first) $(first, sheet)?.focus({ preventScroll: true })
}
function dismiss(focus = true) {
  if (!sheet.open) return
  if (dialog === 'question') cancelAI()
  installRequest?.abort()
  installRequest = null
  clearTimeout(profileTimer)
  dialog = ''
  context = null
  dialogSerial++
  profileDirty = questionDirty = false
  sheet.close()
  sheet.replaceChildren()
  if (focus) restore(origin, $('#title'))
  origin = null
}
function confirmChoice(title, copy, approve, negative = 'Abbrechen', danger = false) {
  if (guard.open) return Promise.resolve(false)
  guard.innerHTML = `<h2 id="guard-title">${esc(title)}</h2><p id="guard-copy">${esc(copy)}</p><div class="actions end">${btn('guard-no', negative, '', 'soft')}${btn('guard-yes', approve, '', danger ? 'danger-btn' : 'main-btn')}</div>`
  guard.showModal()
  return new Promise((resolve) => (resolveGuard = resolve))
}
function closeGuard(ok) {
  guard.close()
  guard.replaceChildren()
  resolveGuard?.(ok)
  resolveGuard = null
}
async function closeDialog() {
  if (dialog === 'profile' && profileDirty) {
    if (
      !(await confirmChoice(
        'Änderungen verwerfen?',
        'Deine bisherigen Angaben im gespeicherten Profil bleiben unverändert.',
        'Verwerfen',
        'Weiter bearbeiten',
        true
      ))
    )
      return
    pref.del(draftKey)
  }
  if (
    dialog === 'question' &&
    questionDirty &&
    !(await confirmChoice(
      'Frage verwerfen?',
      'Die Änderung geht verloren.',
      'Verwerfen',
      'Weiter bearbeiten',
      true
    ))
  )
    return
  dismiss()
  checkPending()
}
function checkPending() {
  state.pending = drafts().length ? 'profiles' : repo.recoverable().length ? 'data' : null
  storageStatus()
}
function showProfiles() {
  const v = { ...vm(), drafts: drafts() }
  show('profiles', modal.profiles(v), v)
}
function showData() {
  const v = { ...vm(), drafts: drafts(), recovery: repo.recoverable() }
  show('data', modal.data(v), v)
}
function profileForm(p = makeProfile(), isDraft = false, key = '') {
  profileDirty = isDraft
  draftKey = key || ownSince + uid()
  show('profile', modal.editProfile(p, isDraft), p, p.demo ? '' : '#p-role')
}
function formProfile() {
  const p = { ...context }
  for (const name of ['role', 'company', 'job', 'cv', 'notes']) p[name] = $('#p-' + name).value
  return p
}
function updateDraft() {
  if (context.demo) return
  profileDirty = true
  const p = formProfile()
  const saved = pref.set(draftKey, { p, at: Date.now(), title: p.role.trim() })
  $('#draft-note').textContent = saved
    ? 'Entwurf lokal vorgemerkt. Übernimm ihn mit „Profil speichern“.'
    : 'Zu wenig Speicher für den Entwurf. Bitte speichere das Profil direkt.'
  clearTimeout(profileTimer)
  profileTimer = setTimeout(() => {
    if (dialog === 'profile') $('#gap-info').innerHTML = modal.gapInfo(p)
  }, 200)
}
async function saveProfile() {
  let p = formProfile()
  p.role = p.role.trim()
  p.company = p.company.trim()
  if (!p.role) {
    $('#p-role').focus()
    throw Error('Wie heißt deine Zielrolle?')
  }
  if (context.demo) return
  if (p.rev && repo.get(p.id)?.rev !== p.rev) {
    if (
      !(await confirmChoice(
        'Profil wurde inzwischen geändert',
        'Öffne diesen Entwurf als eigenes Profil, um beide Fassungen zu behalten.',
        'Als Kopie anlegen'
      ))
    )
      return
    p.id = uid()
    p.role = p.role.slice(0, 98) + ' · Kopie'
  }
  repo.put(p, false)
  await repo.flush()
  if (!repo.failure) pref.del(draftKey)
  dismiss(false)
  leaveSession()
  selectProfile(p.id)
  state.detail = null
  state.route = 'practice'
  checkPending()
  draw({ top: true, focus: '#title' })
  toast(repo.failure ? 'Profil ist in diesem Fenster verfügbar.' : 'Profil übernommen.')
}
async function removeProfile(id) {
  const p = repo.get(id)
  if (!p) return
  const linked = repo.list('session').filter((s) => s.profile === id)
  if (
    !(await confirmChoice(
      'Profil löschen?',
      titleOf(p) +
        ' und ' +
        countLabel(linked.length, 'zugehöriges Gespräch', 'zugehörige Gespräche') +
        ' werden in diesem Browser gelöscht.',
      'Löschen',
      'Abbrechen',
      true
    ))
  )
    return
  if (p.rev !== repo.get(id)?.rev || linked.some((s) => repo.get(s.id)?.rev !== s.rev))
    throw Error('Das Profil hat sich geändert. Prüfe es vor dem Löschen erneut.')
  if (state.s?.profile === id) leaveSession(false)
  if (state.detail?.profile === id) state.detail = null
  for (const d of drafts()) if (d.p.id === id) pref.del(d.key)
  for (const d of repo.recoverable()) if (d.row.profile === id) pref.del(d.key)
  repo.update([], [id, ...linked.map((s) => s.id)])
  dismiss(false)
  roleOrFirst()
  refreshDeck()
  checkPending()
  draw({ top: true, focus: '#title' })
  toast('Profil entfernt.')
}
function chooseFile(accept, handle) {
  const input = document.createElement('input')
  input.type = 'file'
  input.accept = accept
  const serial = dialogSerial
  input.onchange = async () => {
    if (!input.files.length || serial !== dialogSerial) return
    try {
      await handle(input.files[0], serial)
    } catch (e) {
      if (serial === dialogSerial || !sheet.open) tell(e.message)
    }
  }
  input.click()
}
function importField(name) {
  chooseFile('.docx,.pdf,.txt,.md,.markdown', async (file, serial) => {
    const node = $('#p-' + name)
    const button = $('[data-do="read-file"][data-id="' + name + '"]')
    if (button.disabled) return
    button.disabled = true
    const error = $('[data-error]', sheet)
    error.hidden = true
    $('#draft-note').textContent = 'Text wird aus der Datei gelesen …'
    try {
      const data = await readDocument(file, limit[name])
      if (serial !== dialogSerial) return
      if (
        node.value.trim() &&
        !(await confirmChoice(
          'Text ersetzen?',
          'Der bisherige Inhalt dieses Feldes wird im Entwurf ersetzt. Die Originaldatei bleibt unverändert.',
          'Ersetzen'
        ))
      )
        return
      if (serial !== dialogSerial) return
      node.value = data
      updateDraft()
      node.focus()
      node.setSelectionRange(0, 0)
      node.scrollTop = 0
      $('#draft-note').textContent = 'Text übernommen. Bitte prüfe ihn vor dem Speichern.'
    } finally {
      button.disabled = false
      if (serial === dialogSerial && $('#draft-note').textContent.startsWith('Text wird'))
        $('#draft-note').textContent = ''
    }
  })
}
function showQuestion(
  item = {
    id: '',
    topic: topics.includes(state.category) ? state.category : 'story',
    text: '',
    lang: state.lang
  }
) {
  questionDirty = false
  show('question', modal.questionForm(item, assistant.provider && person()), item, '#q-text')
}
function addQuestion(text, topic, lang) {
  const found = [...repo.list('question'), ...catalogue].find(
    (q) => (q.lang || lang) === lang && wording(q, person() || {}, lang) === text.trim()
  )
  if (found) return found.id
  const q = { id: uid(), kind: 'question', text: text.trim(), topic, lang }
  repo.put(q, false)
  return q.id
}
function star(qid, keep = false) {
  if (!findQuestion(qid)) throw Error('Diese Frage ist nicht mehr in der Bibliothek.')
  const id = 'star-' + qid
  if (repo.get(id) && !keep) {
    repo.update([], [id])
    announce('Lesezeichen entfernt.')
  } else if (!repo.get(id)) {
    repo.put({ kind: 'star', qid, id }, false)
    announce('Frage gemerkt.')
  }
  if (state.track === 'stars' && !state.s) refreshDeck()
  draw({ keep: true })
}
async function saveQuestion() {
  const topic = $('#q-topic').value,
    lang = $('#q-lang').value,
    text = $('#q-text').value.trim()
  if (!text) {
    $('#q-text').focus()
    throw Error('Die Frage ist noch leer.')
  }
  if (context.id && repo.get(context.id)?.rev !== context.rev) {
    if (
      !(await confirmChoice(
        'Frage wurde geändert',
        'Beide Fassungen als eigene Fragen behalten?',
        'Als Kopie anlegen'
      ))
    )
      return
    context = { ...context, id: uid() }
  }
  repo.put({ id: context.id || uid(), kind: 'question', topic, text, lang }, false)
  state.category = 'own'
  state.lang = lang
  pref.set('lang', lang)
  state.filter = ''
  dismiss(false)
  refreshDeck()
  draw({ top: true, focus: '#title' })
  toast('Frage übernommen.')
}
async function removeQuestion() {
  const { id, rev } = context
  if (
    !(await confirmChoice(
      'Frage löschen?',
      'Sie verschwindet aus der Bibliothek. In bestehenden Gesprächen bleibt sie erhalten.',
      'Löschen',
      'Abbrechen',
      true
    ))
  )
    return
  if (repo.get(id)?.rev !== rev) throw Error('Diese Frage wurde inzwischen geändert.')
  repo.update([], [id, 'star-' + id])
  dismiss(false)
  refreshDeck()
  draw({ focus: '#title' })
}
function leaveSession(persist = true) {
  clearTimeout(liveTimer)
  cancelAI()
  speech.cancel()
  notes.close()
  stopRead()
  if (state.s && persist) {
    tick()
    saveSession(false)
  }
  state.s = null
  state.paused = false
  state.auto = false
  clockBase = clockRemainder = 0
}
async function navigate(route) {
  if (!sections[route]) return
  if (speech.active) await speech.stop()
  leaveSession()
  if (sheet.open) dismiss(false)
  state.detail = null
  state.route = route
  if (route === 'practice') refreshDeck()
  draw({ top: true, focus: '#title' })
}
function openSession(s, resume = false) {
  if (state.s) leaveSession()
  stopRead()
  state.route = s.mode
  state.s = structuredClone(s)
  state.detail = null
  selectProfile(s.profile)
  state.lang = s.lang
  state.paused = resume
  clockBase = performance.now()
  lastTimeSaved = clockBase
  clockRemainder = 0
  if (!resume) saveSession(false)
  draw({ top: true, focus: '#title' })
  if (resume) toast('Dein Zwischenstand ist geöffnet. Starte die Zeit, wenn du bereit bist.')
}
function begin(items, mode = 'practice', lang = state.lang) {
  if (!person()) return profileForm()
  if (!items.length) throw Error('Wähle mindestens eine Frage.')
  if (sheet.open) dismiss(false)
  openSession(
    sessionFor({
      profile: person(),
      lang,
      mode,
      seconds: mode === 'live' ? 0 : state.seconds,
      track: state.track,
      items
    })
  )
}
function resume(id) {
  const s = repo.get(id)
  if (!s || s.kind !== 'session' || s.ended)
    throw Error('Dieses Gespräch ist bereits abgeschlossen oder nicht mehr vorhanden.')
  openSession(s, true)
}
function detail(id) {
  const s = repo.get(id)
  if (!s) return
  leaveSession()
  state.route = 'history'
  state.detail = s
  draw({ top: true, focus: '#title' })
}
async function endSession(ask = true) {
  const s = state.s
  if (!s) return
  if (speech.active) await speech.stop()
  if (state.s !== s) return
  if (
    ask &&
    !(await confirmChoice(
      'Gespräch beenden?',
      'Deine bisherigen Eingaben werden im Verlauf abgelegt. Für eine Unterbrechung kannst du stattdessen den Bereich wechseln.',
      'Beenden',
      'Weiter'
    ))
  )
    return
  if (state.s !== s) return
  tick()
  const e = active()
  if (e.phase !== 'skip' && (e.answer.trim() || s.mode === 'live')) e.phase = 'done'
  s.ended = Date.now()
  saveSession(false)
  leaveSession(false)
  state.hist = 'all'
  state.hsearch = ''
  detail(s.id)
}
async function step(action) {
  const s = state.s,
    e = active()
  if (!s) return
  if (speech.active) {
    if (action === 'live-next' && state.continuous) {
      await speech.split()
      partialText = ''
    } else await speech.stop()
  }
  if (state.s !== s || active() !== e) return
  tick()
  stopRead()
  cancelAI()
  if (action === 'feedback') {
    if (!e.answer.trim()) {
      $('#answer').focus()
      throw Error('Schreibe oder diktiere zuerst eine Antwort. Du kannst die Frage auch überspringen.')
    }
    e.phase = 'feedback'
    state.paused = false
  } else if (action === 'edit-answer') {
    e.phase = 'edit'
  } else {
    if (action === 'live-next' && !e.text.trim()) {
      $('#live-text').focus()
      throw Error('Trage zuerst die aktuelle Frage ein.')
    }
    if (
      action === 'skip' &&
      e.answer.trim() &&
      !(await confirmChoice(
        'Frage überspringen?',
        'Deine bisherige Antwort bleibt im Bericht erhalten.',
        'Überspringen'
      ))
    )
      return
    if (state.s !== s) return
    if (action === 'follow' || action === 'live-next') {
      if (s.entries.length >= limit.entries)
        throw Error('Bis zu 100 Fragen je Runde. Beende diese Runde und öffne eine neue.')
      const add =
        action === 'follow'
          ? turn({ text: (e.follow || analyse(e, s.lang).follow).slice(0, limit.text), topic: e.topic })
          : turn()
      s.entries.splice(s.index + 1, 0, add)
    }
    e.phase = action === 'skip' ? 'skip' : 'done'
    if (s.index + 1 >= s.entries.length) return endSession(false)
    s.index++
    state.paused = false
    clockRemainder = 0
  }
  clockBase = 0
  saveSession(false)
  draw({
    top: true,
    focus: action === 'edit-answer' ? '#answer' : action === 'live-next' ? '#live-text' : '#title'
  })
}
async function pause() {
  const s = state.s
  tick()
  if (speech.active) await speech.stop()
  if (state.s !== s || !s) return
  state.paused = !state.paused
  clockBase = 0
  if (state.paused) stopRead()
  saveSession(false)
  draw({ keep: true })
  announce(state.paused ? 'Zeit pausiert' : 'Zeit läuft')
}
async function deleteSession(id) {
  const s = repo.get(id)
  if (!s) return
  if (
    !(await confirmChoice(
      'Gespräch löschen?',
      sessionTitle(s) + ' wird mit allen Antworten und Hinweisen aus diesem Browser entfernt.',
      'Löschen',
      'Abbrechen',
      true
    ))
  )
    return
  if (s.rev !== repo.get(id)?.rev)
    throw Error('Dieses Gespräch hat sich geändert. Prüfe es vor dem Löschen erneut.')
  if (state.s?.id === id) leaveSession(false)
  for (const d of repo.recoverable()) if (d.row.id === id) pref.del(d.key)
  repo.update([], [id])
  state.detail = null
  checkPending()
  draw({ focus: '#title' })
  toast('Gespräch gelöscht.')
}
async function writeReport(id, kind) {
  await repo.flush()
  await repo.refresh()
  const s = repo.get(id)
  if (!s) throw Error('Dieses Gespräch ist nicht mehr im Verlauf.')
  if (kind === 'print') {
    $('#print').textContent = report(s, false)
    window.print()
    return
  }
  const md = kind === 'report-md'
  download(
    'Interview-' + safeName(s.role) + '-' + iso() + (md ? '.md' : '.txt'),
    report(s, md),
    md ? 'text/markdown' : 'text/plain'
  )
}
async function backup() {
  await repo.flush()
  await repo.refresh()
  const rows = repo.list()
  if (!rows.length) throw Error('Es gibt keine gespeicherten Einträge.')
  const data = bundle(rows)
  download('Interviewstudio-' + iso() + '.json', data, 'application/json')
}
function restoreBackup() {
  chooseFile('.json', async (file, serial) => {
    if (file.size > 96 * 1024 * 1024) throw Error('Die Sicherung überschreitet 96 MB.')
    const list = parseBackup(await file.text())
    if (serial !== dialogSerial) return
    const profiles = list.filter((i) => i.kind === 'profile'),
      sessions = list.filter((i) => i.kind === 'session')
    if (
      !(await confirmChoice(
        'Sicherung hinzufügen?',
        countLabel(profiles.length, 'Profil', 'Profile') +
          ', ' +
          countLabel(sessions.length, 'Gespräch', 'Gespräche') +
          ' und ' +
          countLabel(list.filter((l) => l.kind === 'question').length, 'eigene Frage', 'eigene Fragen') +
          ' als Kopie übernehmen?',
        'Hinzufügen'
      ))
    )
      return
    if (serial !== dialogSerial) return
    leaveSession()
    repo.update(list, [], false, true)
    await repo.flush()
    dismiss(false)
    if (profiles.length) selectProfile(profiles[0].id)
    state.detail = null
    state.hist = 'all'
    state.hsearch = ''
    state.route = sessions.length ? 'history' : 'practice'
    refreshDeck()
    draw({ top: true, focus: '#title' })
    if (!repo.failure) toast('Sicherung eingelesen. Bestehende Daten sind erhalten.')
  })
}
async function erase() {
  if (
    !(await confirmChoice(
      'Alle lokalen Daten löschen?',
      'Alle Profile, Gespräche, eigenen Fragen und Entwürfe der App in diesem Browser werden gelöscht. Bereits exportierte Dateien bleiben bestehen.',
      'Alles löschen',
      'Abbrechen',
      true
    ))
  )
    return
  leaveSession(false)
  assistant.provider = ''
  $('#print').replaceChildren()
  repo.update(
    [],
    repo.list().map((r) => r.id)
  )
  await repo.flush()
  if (repo.db && repo.failure)
    throw Error('Die Änderung konnte nicht vollständig gespeichert werden. Prüfe andere Fenster.')
  for (const key of pref.keys('')) pref.del(key)
  state.profile = ''
  state.detail = null
  state.items = []
  state.route = 'practice'
  state.hist = 'all'
  state.filter = state.hsearch = ''
  state.category = state.track = 'mix'
  state.lang = 'de'
  dismiss(false)
  checkPending()
  draw({ top: true, focus: '#title' })
  toast('Lokale Einträge gelöscht.')
}
async function recover(index, keep) {
  const d = context.recovery[index]
  if (!d) return
  if (
    !keep &&
    !(await confirmChoice(
      'Zwischenstand verwerfen?',
      'Nur diese ungesicherte Fassung entfernen?',
      'Verwerfen',
      'Abbrechen',
      true
    ))
  )
    return
  if (keep) {
    const row = { ...d.row, id: uid(), ended: 0 }
    repo.put(row, false)
    await repo.flush()
    if (repo.failure) throw Error('Nicht gespeichert. Die ursprüngliche Fassung bleibt erhalten.')
    pref.del(d.key)
    dismiss(false)
    resume(row.id)
  } else {
    pref.del(d.key)
    showData()
  }
  checkPending()
}
async function keepCopies() {
  leaveSession(false)
  const map = await repo.asCopies()
  if (map?.has(state.profile)) state.profile = map.get(state.profile)
  roleOrFirst()
  state.detail = null
  state.route = 'history'
  state.hist = 'all'
  refreshDeck()
  checkPending()
  draw({ top: true, focus: '#title' })
  if (!repo.failure)
    toast('Offene Änderungen als Kopie gesichert. Prüfe die Einträge im Verlauf und unter Profile.')
}
function showRead(on) {
  const button = $('[data-do="read"]')
  if (!button) return
  const enabled = on || (!speech.active && localVoices(state.s?.lang || state.lang).length > 0)
  const label = on
    ? 'Vorlesen stoppen'
    : enabled
      ? 'Frage vorlesen'
      : speech.active
        ? 'Vorlesen pausiert während der Spracherkennung'
        : 'Vorlesen benötigt eine lokale Stimme für ' + languages[state.s?.lang || state.lang]
  button.disabled = !enabled
  button.setAttribute('aria-label', label)
  button.title = label
  button.innerHTML = icon(on ? 'circle-stop' : 'volume-2')
}
function stopRead() {
  if (!voiceRead) return
  voiceRead = null
  window.speechSynthesis?.cancel()
  showRead(false)
}
function readQuestion() {
  if (voiceRead) return stopRead()
  if (speech.active) throw Error('Beende zuerst die Spracherkennung.')
  const text = active()?.text || state.items[0]?.text
  if (!text) return
  const token = uid()
  const utter = speak(text, state.s?.lang || state.lang, (err) => {
    if (token !== voiceRead?.token) return
    voiceRead = null
    showRead(false)
    if (err && !['canceled', 'interrupted'].includes(err))
      toast('Die Stimme konnte nicht vorgelesen werden. Prüfe die installierten Systemstimmen.')
  })
  voiceRead = { token, utter }
  showRead(true)
}
const speech = new Speech({
  meter(level) {
    const n = $('#meter span')
    if (n) n.style.transform = 'scaleX(' + Math.max(0.04, level) + ')'
  },
  status(text, isLive = false) {
    sourceMessage = text
    audioActive = isLive
    voiceUI()
  },
  interim(text) {
    partialText = text
    voiceUI()
  },
  text(text) {
    if (!state.s) return
    const node = state.s.mode === 'live' ? $('#live-text') : $('#answer')
    if (!node) return
    partialText = ''
    const next = node.value.trimEnd() + (node.value.trim() ? ' ' : '') + text
    if (next.length > node.maxLength) {
      speech.cancel()
      toast('Das Textfeld ist voll. Weitere Sprache wird nicht übernommen.')
      return
    }
    node.value = next
    node.scrollTop = node.scrollHeight
    edited(node)
    voiceUI()
  },
  end() {
    sourceMessage = ''
    partialText = ''
    audioActive = false
    state.continuous = false
    voiceUI()
  },
  notice(message) {
    toast(message)
  }
})
function voiceUI() {
  if (!$('#listen')) return
  const on = speech.active
  showRead(!!voiceRead)
  $('#listen').hidden = on
  $('#stop-mic').hidden = !on
  $('#meter').hidden = !audioActive
  if ($('#continuous-wrap')) {
    $('#continuous-wrap').hidden = !audioActive
    $('#continuous').checked = state.continuous
  }
  $('#mic-state').textContent = sourceMessage
  $('#interim').hidden = !partialText
  $('#interim').textContent = partialText
}
function capture(source) {
  if (!state.s || speech.active) return
  if (state.s.mode === 'live' && !$('#agreement')?.checked)
    throw Error('Bestätige die Einwilligung aller Beteiligten oder verwende die manuelle Texteingabe.')
  const beginSource = (file) => {
    if (!state.s) return
    stopRead()
    dismiss(false)
    if (state.paused) {
      state.paused = false
      clockBase = 0
      draw()
    }
    speech.open(state.s.lang, source, file).catch((e) => toast(e.message))
    if (speech.active) $('#stop-mic')?.focus()
  }
  if (source === 'file') chooseFile('audio/*,.wav,.mp3,.m4a,.webm,.ogg', beginSource)
  else beginSource()
}
function edited(node) {
  const s = state.s,
    e = active()
  if (!s || !e) return
  if (node.id === 'answer') {
    e.answer = node.value
    if (s.mode === 'practice') {
      cancelAI()
      e.review = e.follow = ''
      const output = $('#word-count')
      if (output) output.textContent = countLabel(words(e.answer).length, 'Wort', 'Wörter')
    }
  } else if (node.id === 'live-text' && s.mode === 'live') {
    e.text = node.value
    e.topic = detect(e.text)
    e.hint = ''
    cancelAI()
    prepareLive(e)
  }
  saveSession()
}
function prepareLive(e) {
  const v = vm()
  $('#plan').innerHTML = hints(v, e)
  $('#to-guide').hidden = !e.text.trim()
  $('#ai-slot').hidden = !e.text.trim()
  $('#ai-slot').innerHTML = aiBlock(v, e, false)
  notes.sync(v)
  clearTimeout(liveTimer)
  if (assistant.provider && state.auto && words(e.text).length >= 3)
    liveTimer = setTimeout(() => {
      if (active() === e && state.auto && !state.running && !sheet.open)
        askAI('answer').catch((e) => toast(e.message))
    }, 1150)
}
function cancelAI() {
  clearTimeout(liveTimer)
  aiSerial++
  assistant.stop()
  const running = state.running
  state.running = null
  state.partial = ''
  if (running && state.s && $('#ai-slot')) {
    $('#ai-slot').innerHTML = aiBlock(vm(), active(), active()?.phase === 'feedback')
    notes.sync(vm())
  }
}
async function askAI(kind) {
  const s = state.s,
    e = active()
  if (!s || !e?.text.trim()) throw Error('Bitte gib zuerst eine Frage ein.')
  const serial = ++aiSerial
  clearTimeout(liveTimer)
  state.running = kind
  state.partial = ''
  const feedback = e.phase === 'feedback'
  $('#ai-slot').innerHTML = aiBlock(vm(), e, feedback)
  if (!atSight($('#ai-slot')) && kind !== 'answer') $('#ai-slot').scrollIntoView({ block: 'center' })
  try {
    const value = await assistant.run(
      { kind, lang: s.lang, p: person(), entry: e, previous: s.entries.slice(0, s.index) },
      (text) => {
        if (serial !== aiSerial || e !== active()) return
        state.partial = text
        const slot = $('#ai-pending')
        if (slot) slot.textContent = text
        notes.sync(vm())
      }
    )
    if (!value || serial !== aiSerial || e !== active()) return
    if (kind === 'follow') e.follow = value.slice(0, limit.text)
    else if (kind === 'review') e.review = value
    else e.hint = value
    saveSession(false)
    announce('KI-Vorschlag bereit. Prüfe den Inhalt.')
  } finally {
    if (serial === aiSerial && e === active()) {
      state.running = null
      state.partial = ''
      if (kind === 'follow') draw({ keep: true })
      else {
        $('#ai-slot').innerHTML = aiBlock(vm(), e, feedback)
        notes.sync(vm())
      }
    }
  }
}
async function generatedQuestion() {
  const lang = $('#q-lang').value,
    topic = $('#q-topic').value
  const field = $('#q-text'),
    old = field.value
  if (
    old.trim() &&
    !(await confirmChoice(
      'Weiteren Vorschlag erstellen?',
      'Der bisherige Entwurf wird durch die neue Frage ersetzt.',
      'Ersetzen'
    ))
  )
    return
  const serial = ++aiSerial
  const b = $('[data-do="generate-q"]')
  b.disabled = true
  $('#q-note').textContent = 'Lokale KI formuliert …'
  try {
    const q = await assistant.run(
      { kind: 'question', lang, p: person(), entry: { text: topicLabel(topic, lang), answer: '' } },
      () => {}
    )
    if (serial !== aiSerial || !q) return
    if (old !== field.value || lang !== $('#q-lang').value || topic !== $('#q-topic').value) {
      $('#q-note').textContent = 'Deine Eingabe hat Vorrang. Fordere bei Bedarf einen neuen Vorschlag an.'
      return
    }
    field.value = q.slice(0, limit.text)
    questionDirty = true
    $('#q-note').textContent = 'KI-Vorschlag. Prüfe die Formulierung, bevor du die Frage speicherst.'
    field.focus()
  } finally {
    b.disabled = false
  }
}
async function showSound(keepScroll = false) {
  const v = vm()
  const previous = keepScroll ? $('.sheet-body')?.scrollTop : 0
  show('sound', modal.sound(v))
  if (previous) $('.sheet-body').scrollTop = previous
  const serial = dialogSerial
  const status = await available(v.lang)
  if (serial !== dialogSerial) return
  const msg = {
    unavailable:
      'Für ' +
      languages[v.lang] +
      ' meldet dieser Browser kein passendes lokales Modell. Die Antwortpläne bleiben verfügbar.',
    downloadable:
      'Für ' +
      languages[v.lang] +
      ' ist ein Download über den Browser erforderlich. Er kann mehrere Gigabyte umfassen.',
    downloading: 'Ein Modell wird heruntergeladen. Die Aktivierung zeigt den Fortschritt.',
    available: 'Das Sprachmodell für ' + languages[v.lang] + ' liegt im Browser bereit.'
  }
  $('#browser-model').textContent = msg[status] || msg.unavailable
  if (status === 'available')
    $('#browser-action').innerHTML = btn(
      'activate-browser',
      'Browser-Modell aktivieren',
      'sparkles',
      'soft'
    )
  if (['downloadable', 'downloading'].includes(status))
    $('#browser-action').innerHTML = btn(
      'install-ai',
      status === 'downloadable' ? 'Modell laden' : 'Fortschritt anzeigen',
      'download',
      'soft'
    )
}
async function enableAI(provider, button) {
  const serial = dialogSerial
  button.disabled = true
  const label = $('#model-state')
  label.textContent = 'Verfügbarkeit wird geprüft …'
  try {
    if (provider === 'mac') await checkMac()
    else if (provider === 'browser' && (await available(vm().lang)) !== 'available')
      throw Error('Das Browser-Modell ist noch nicht verfügbar.')
    if (serial !== dialogSerial) return
    cancelAI()
    assistant.provider = provider
    state.auto = false
    dismiss(false)
    draw({ keep: true })
    toast(provider ? 'Lokale KI für dieses Fenster aktiviert.' : 'Lokale KI ausgeschaltet.')
  } catch (e) {
    label.textContent = 'Nicht aktiviert.'
    throw e
  } finally {
    button.disabled = false
  }
}
async function installAI() {
  const serial = dialogSerial
  installRequest = new AbortController()
  const text = $('#browser-model')
  $('#browser-action').replaceChildren()
  text.textContent = 'Der Browser bereitet das Modell vor …'
  try {
    await installBrowserModel(
      vm().lang,
      installRequest.signal,
      (n) => (text.textContent = 'Browser-Modell · ' + n + ' %')
    )
    if (serial === dialogSerial) await showSound(true)
  } catch {
    if (serial !== dialogSerial) return
    await showSound(true)
    if (dialog === 'sound')
      throw Error('Modell nicht geladen. Prüfe freien Speicher und Browser-Unterstützung.')
  }
}
async function perform(action, id, button) {
  // Kein aktiver Audiokanal hinter einer undurchsichtigen Ansicht.
  if (
    [
      'menu',
      'profiles',
      'profile-use',
      'profile-new',
      'profile-edit',
      'browser',
      'help',
      'sound',
      'data',
      'rescue',
      'resolve',
      'listen'
    ].includes(action)
  ) {
    stopRead()
    if (speech.active) {
      const session = state.s
      await speech.stop()
      if (session !== state.s || sheet.open) return
    }
  }
  switch (action) {
    case 'guard-yes':
      return closeGuard(true)
    case 'guard-no':
      return closeGuard(false)
    case 'go':
      return navigate(id)
    case 'menu':
      return show('menu', modal.menu(vm()))
    case 'profiles':
      return showProfiles()
    case 'match': {
      const data = matchDetail(person(), state.lang)
      return show('match', modal.match(vm(), data), data)
    }
    case 'skill-practice':
    case 'skill-round': {
      const selected = action === 'skill-round' ? context : [context[Number(id)]]
      return begin(selected.map((k) => ({ text: k.question, topic: k.topic })))
    }
    case 'profile-new':
      return profileForm()
    case 'profile-demo': {
      const p = repo.list('profile').find((x) => x.demo) || repo.put({ ...sample, id: uid() }, false)
      return perform('profile-use', p.id)
    }
    case 'profile-edit': {
      const p = repo.get(id)
      if (!p) throw Error('Das Profil ist nicht mehr verfügbar.')
      return profileForm(p)
    }
    case 'profile-use': {
      if (!repo.get(id)) throw Error('Dieses Profil existiert nicht mehr.')
      if (state.s && state.s.profile === id) {
        if (dialog === 'profiles') dismiss()
        else showProfiles()
        return
      }
      if (speech.active) await speech.stop()
      if (id === state.profile && !sheet.open) return showProfiles()
      leaveSession()
      dismiss(false)
      selectProfile(id)
      state.detail = null
      if (state.route === 'history') state.hist = id
      draw({ top: true, focus: '#title' })
      return
    }
    case 'profile-save':
      return saveProfile()
    case 'profile-delete':
      return removeProfile(id)
    case 'draft': {
      const d = context.drafts[Number(id)]
      return profileForm(d.p, true, d.key)
    }
    case 'drop-draft': {
      const d = context.drafts[Number(id)]
      if (
        await confirmChoice(
          'Entwurf verwerfen?',
          'Nur die noch nicht übernommenen Angaben werden entfernt.',
          'Verwerfen',
          'Abbrechen',
          true
        )
      ) {
        pref.del(d.key)
        showProfiles()
        checkPending()
      }
      return
    }
    case 'read-file':
      return importField(id)
    case 'close':
      return closeDialog()
    case 'mix':
      stopRead()
      refreshDeck(true)
      draw({ keep: true })
      announce('Fragen neu zusammengestellt.')
      return
    case 'first': {
      const [newFirst] = state.items.splice(Number(id), 1)
      if (newFirst) state.items.unshift(newFirst)
      stopRead()
      draw({ top: true, focus: '[data-do="start"]' })
      announce('Diese Frage steht jetzt am Anfang.')
      return
    }
    case 'reset-track':
      state.track = 'mix'
      refreshDeck()
      draw({ top: true, focus: '#track' })
      return
    case 'start':
      return begin(state.items)
    case 'live-start':
      return begin([{}], 'live')
    case 'listen':
      return show('listen', modal.listen(vm()))
    case 'capture':
      return capture(id)
    case 'stop-mic':
      await speech.stop()
      $('#listen')?.focus()
      return
    case 'pause':
      return pause()
    case 'read':
      return readQuestion()
    case 'feedback':
    case 'edit-answer':
    case 'skip':
    case 'follow':
    case 'next':
    case 'live-next':
      return step(action)
    case 'finish':
      return endSession()
    case 'to-guide':
    case 'to-input': {
      const target = $(action === 'to-guide' ? '.assist' : '#live-text')
      target.focus({ preventScroll: true })
      target.scrollIntoView({ block: 'start' })
      return
    }
    case 'companion': {
      const before = state.s
      await notes.show(vm())
      if (state.s !== before) notes.close()
      const label = $('[data-do="companion"] span')
      if (label) label.textContent = notes.open ? 'Fenster schließen' : 'Lesefenster'
      if (notes.open) toast('Das Lesefenster kann bei Bildschirmfreigabe sichtbar sein.')
      return
    }
    case 'star':
      return star(id)
    case 'save-question': {
      const s = state.detail || state.s
      const entry = s.entries.find((x) => x.id === id)
      if (!entry?.text.trim()) throw Error('Gib zuerst eine Frage ein.')
      const existing = findQuestion(entry.qid)
      const q = existing?.id || addQuestion(entry.text, entry.topic, s.lang)
      star(q, true)
      toast('Im Bereich „Fragen“ unter „Gemerkt“ abgelegt.')
      return
    }
    case 'new-q':
      return showQuestion()
    case 'edit-q':
      return showQuestion(repo.get(id))
    case 'generate-q':
      return generatedQuestion()
    case 'q-save':
      return saveQuestion()
    case 'q-delete':
      return removeQuestion()
    case 'clear-search':
      state.filter = ''
      state.category = 'mix'
      draw({ top: true, focus: '#filter' })
      return
    case 'clear-history':
      state.hsearch = ''
      state.hist = 'all'
      draw({ top: true, focus: '#hsearch' })
      return
    case 'only': {
      const q = findQuestion(id)
      if (!q || !person()) return profileForm()
      return begin([{ qid: q.id, text: wording(q, person(), state.lang), topic: q.topic }])
    }
    case 'session-delete':
      return deleteSession(id)
    case 'resume':
      return resume(id)
    case 'detail':
      return detail(id)
    case 'focus-practice':
    case 'redo':
    case 'rehearse': {
      const s = state.detail
      selectProfile(s.profile)
      const entries =
        action === 'focus-practice'
          ? practicePoints(s).map((x) => x.entry)
          : action === 'redo'
            ? s.entries.filter((e) => e.text.trim())
            : s.entries.filter((e) => e.id === id)
      if (!entries.length) return navigate('practice')
      return begin(
        entries.map(({ qid, topic, text }) => ({ qid, topic, text })),
        'practice',
        s.lang
      )
    }
    case 'report-md':
    case 'report-text':
    case 'print':
      return writeReport(id, action)
    case 'data':
      return showData()
    case 'backup':
      return backup()
    case 'restore':
      return restoreBackup()
    case 'erase':
      return erase()
    case 'recover':
    case 'drop-recovery':
      return recover(Number(id), action === 'recover')
    case 'rescue':
      return state.pending === 'profiles' ? showProfiles() : showData()
    case 'resolve':
      return keepCopies()
    case 'help':
      return show('help', modal.help())
    case 'browser':
      return show('browser', modal.browser(vm()))
    case 'sound':
      return showSound()
    case 'set-pack':
      return chooseFile('.zip', async (file, serial) => {
        await setPack(id, file)
        if (serial === dialogSerial) await showSound(true)
      })
    case 'activate-mac':
      return enableAI('mac', button)
    case 'activate-browser':
      return enableAI('browser', button)
    case 'disable-ai':
      return enableAI('', button)
    case 'install-ai':
      return installAI()
    case 'suggest-ai':
      return askAI('answer')
    case 'review-ai':
      return askAI('review')
    case 'follow-ai':
      return askAI('follow')
    case 'stop-ai':
      return cancelAI()
    default:
      throw Error('Aktion ist nicht verfügbar.')
  }
}
function handleError(e) {
  if (e?.name === 'AbortError') return
  tell(
    e?.name === 'Error' && e.message
      ? e.message
      : 'Die Aktion konnte nicht ausgeführt werden. Deine Eingaben bleiben im Fenster.'
  )
}
document.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-do]')
  if (!button || button.disabled) return
  const error = $('[data-error]', sheet)
  if (error) error.hidden = true
  perform(button.dataset.do, button.dataset.id || '', button).catch(handleError)
})
document.addEventListener('input', (event) => {
  const el = event.target
  try {
    if (el.id === 'filter') {
      state.filter = el.value
      $('#bank-list').innerHTML = bankList(vm())
    } else if (el.id === 'hsearch') {
      state.hsearch = el.value
      $('#hist-list').innerHTML = historyList(vm())
    } else if (el.matches('[data-profile]')) updateDraft()
    else if (['q-text', 'q-lang', 'q-topic'].includes(el.id)) questionDirty = true
    else if (el.id === 'answer' || el.id === 'live-text') edited(el)
  } catch (e) {
    handleError(e)
  }
})
document.addEventListener('change', (event) => {
  const { id, value, checked } = event.target
  if (id === 'continuous') {
    state.continuous = checked
    return
  }
  if (id === 'auto-ai') {
    state.auto = checked
    clearTimeout(liveTimer)
    if (checked && active()?.text.trim()) prepareLive(active())
    return
  }
  if (!['language', 'track', 'count', 'seconds', 'hist', 'category'].includes(id)) return
  stopRead()
  if (id === 'language') {
    state.lang = value
    pref.set('lang', value)
  } else state[id] = ['count', 'seconds'].includes(id) ? Number(value) : value
  if (id !== 'seconds') refreshDeck()
  draw({ keep: true })
})
document.addEventListener('keydown', (e) => {
  if (e.isComposing || e.repeat || sheet.open || guard.open || !state.s) return
  if (e.key === 'Enter' && (e.ctrlKey || e.metaKey) && active().phase === 'edit') {
    e.preventDefault()
    step(state.s.mode === 'practice' ? 'feedback' : 'live-next').catch(handleError)
  }
})
sheet.addEventListener('cancel', (e) => {
  e.preventDefault()
  closeDialog().catch(handleError)
})
guard.addEventListener('cancel', (e) => {
  e.preventDefault()
  closeGuard(false)
})
window.addEventListener('pagehide', () => {
  cancelAI()
  speech.cancel()
  stopRead()
  notes.close()
  if (state.s) tick()
  repo.flush()
})
window.addEventListener('beforeunload', (event) => {
  if (
    (repo.failure && repo.list().some((r) => !r.demo)) ||
    speech.active ||
    (dialog === 'question' && questionDirty)
  ) {
    event.preventDefault()
    event.returnValue = true
  }
})
window.addEventListener('afterprint', () => $('#print').replaceChildren())
async function init() {
  const blocked = !window.structuredClone || !document.createElement('dialog').showModal
  if (blocked) throw Error()
  await repo.open(remote)
  roleOrFirst()
  refreshDeck()
  appReady = true
  state.pending = drafts().length ? 'profiles' : repo.recoverable().length ? 'data' : null
  draw({ top: true })
  setInterval(tick, 250)
  window.speechSynthesis?.addEventListener?.('voiceschanged', () => showRead(!!voiceRead))
  showRead(false)
}
init().catch(() => {
  root.innerHTML =
    '<main class="boot">Interviewstudio konnte nicht starten. Verwende eine aktuelle Browserversion und öffne die vollständige HTML-Datei.</main>'
})
