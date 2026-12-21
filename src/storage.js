import { uid, limit } from './model.js'
import { sample } from './library.js'
const name = 'interviewstudio.1'
export const pref = {
  get(key, fallback = null) {
    try {
      return JSON.parse(localStorage.getItem(name + '.' + key)) ?? fallback
    } catch {
      return fallback
    }
  },
  set(key, val) {
    try {
      localStorage.setItem(name + '.' + key, JSON.stringify(val))
      return true
    } catch {
      return false
    }
  },
  del(key) {
    try {
      localStorage.removeItem(name + '.' + key)
    } catch {}
  },
  keys(prefix) {
    try {
      return Object.keys(localStorage)
        .filter((k) => k.startsWith(name + '.' + prefix))
        .map((k) => k.slice(name.length + 1))
    } catch {
      return []
    }
  }
}
function connect() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(name, 1)
    req.onupgradeneeded = () => {
      const db = req.result
      const rows = db.createObjectStore('rows', { keyPath: 'id' })
      rows.add(sample)
      db.createObjectStore('meta').add('1', 'rev')
    }
    req.onerror = req.onblocked = () => reject(Error('Lokale Datenbank nicht verfügbar.'))
    req.onsuccess = () => {
      req.result.onversionchange = () => req.result.close()
      resolve(req.result)
    }
  })
}
function read(db, known) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(['meta', 'rows'])
    const rev = tx.objectStore('meta').get('rev')
    let values
    rev.onsuccess = () => {
      if (known !== rev.result) values = tx.objectStore('rows').getAll()
    }
    tx.onabort = () => reject(tx.error)
    tx.oncomplete = () => resolve(values ? { rev: rev.result, rows: values.result } : null)
  })
}
function commit(db, batch) {
  return new Promise((resolve, reject) => {
    const tx = db.transaction(['meta', 'rows'], 'readwrite')
    const records = tx.objectStore('rows')
    let conflict = false
    // Compare and change the full batch in one transaction. A removal also checks for new dependents.
    const all = records.getAll()
    all.onsuccess = () => {
      const stored = new Map(all.result.map((d) => [d.id, d]))
      for (const [key, change] of batch) {
        if (stored.get(key)?.rev !== change.base) {
          conflict = true
          tx.abort()
          return
        }
        if (change.value) stored.set(key, change.value)
        else stored.delete(key)
      }
      for (const row of stored.values()) {
        if (
          (row.kind === 'session' && stored.get(row.profile)?.kind !== 'profile') ||
          (row.kind === 'star' && row.qid.length > 24 && !stored.has(row.qid))
        ) {
          conflict = true
          tx.abort()
          return
        }
      }
      for (const [key, change] of batch)
        if (change.value) records.put(change.value)
        else records.delete(key)
      tx.objectStore('meta').put(uid(), 'rev')
    }
    tx.onabort = () => reject(conflict ? Error('parallel') : tx.error)
    tx.oncomplete = resolve
  })
}
export class Repository {
  data = new Map()
  queue = new Map()
  working = false
  failure = ''
  journal = 'answer.' + uid()
  seen = ''
  guard = 0
  async open(change) {
    this.change = change
    try {
      this.db = await connect()
      const state = await read(this.db)
      this.seen = state.rev
      this.data = new Map(state.rows.map((d) => [d.id, d]))
    } catch {
      this.db = null
      this.data.set(sample.id, structuredClone(sample))
      this.failure =
        'Kein dauerhafter Speicher. Die Sitzung läuft in diesem Fenster. Sichere sie vor dem Schließen als Datei.'
    }
    try {
      this.channel = new BroadcastChannel(name)
      this.channel.onmessage = () => this.refresh()
    } catch {}
    this.scan = () => this.refresh()
    window.addEventListener('focus', this.scan)
    window.addEventListener('pagehide', () => {
      this.flush()
    })
    document.addEventListener('visibilitychange', () => (document.hidden ? this.flush() : this.refresh()))
    setInterval(() => {
      if (!document.hidden) this.refresh()
    }, 1100)
  }
  async refresh() {
    if (!this.db || this.queue.size || this.reading || this.working || this.failure) return
    this.reading = true
    const generation = this.guard
    try {
      const latest = await read(this.db, this.seen)
      if (!latest || generation !== this.guard || this.queue.size) return
      const old = this.data
      this.data = new Map(latest.rows.map((d) => [d.id, d]))
      this.seen = latest.rev
      if (old.size !== this.data.size || [...this.data.values()].some((d) => old.get(d.id)?.rev !== d.rev))
        this.change('remote', old)
    } catch {
      this.failure = 'Der lokale Speicher ist derzeit nicht erreichbar. Bitte sichere eine Kopie.'
      this.change('status')
    } finally {
      this.reading = false
    }
  }
  list(kind) {
    return [...this.data.values()]
      .filter((d) => !kind || d.kind === kind)
      .sort((a, b) => b.changed - a.changed)
  }
  get(key) {
    return this.data.get(key)
  }
  put(row, quick = true) {
    return this.update([row], [], quick)
  }
  update(rows = [], drops = [], quick = false, keepDates = false) {
    const keys = new Set(this.data.keys())
    for (const k of drops) keys.delete(k)
    for (const r of rows) keys.add(r.id)
    if (keys.size > limit.rows)
      throw Error('Der lokale Bereich ist voll. Exportiere ältere Einträge und gib Platz frei.')
    this.guard++
    const change = (id, value) => {
      const base = this.queue.has(id) ? this.queue.get(id).base : this.get(id)?.rev
      if (value) this.data.set(id, value)
      else this.data.delete(id)
      if (this.db) this.queue.set(id, { base, value })
    }
    for (const key of drops) change(key, null)
    for (const obj of rows) {
      const row = structuredClone(obj)
      row.rev = uid()
      if (!keepDates || !row.changed) row.changed = Date.now()
      change(row.id, row)
    }
    this.preserve()
    this.change('status')
    clearTimeout(this.timer)
    if (quick) this.timer = setTimeout(() => this.flush(), 140)
    else this.flush()
    return rows.length ? this.get(rows[0].id) : null
  }
  preserve() {
    if (!this.db) return
    const pending = Array.from(this.queue.values()).filter((x) => x.value?.kind === 'session')
    if (!pending.length) pref.del(this.journal)
    else pref.set(this.journal, { at: Date.now(), pending })
  }
  async flush() {
    if (this.working) return this.working
    if (!this.db || !this.queue.size || this.failure) return
    clearTimeout(this.timer)
    const run = async () => {
      try {
        while (this.queue.size) {
          const batch = new Map(this.queue)
          await commit(this.db, batch)
          for (const [id, d] of batch) {
            const latest = this.queue.get(id)
            if (latest === d) this.queue.delete(id)
            else if (latest) latest.base = d.value?.rev
          }
          this.preserve()
          this.channel?.postMessage(1)
        }
      } catch (err) {
        this.failure =
          err?.message === 'parallel'
            ? 'In einem zweiten Fenster wurde derselbe Eintrag geändert. Deine Fassung ist hier noch offen. Sichere sie oder übernimm sie als Kopie.'
            : 'Speichern fehlgeschlagen. Prüfe den freien Speicher und lade eine Sicherung herunter.'
      } finally {
        this.working = false
        this.change('status')
      }
    }
    this.working = run()
    return this.working
  }
  async asCopies() {
    if (!this.db) return
    const latest = await read(this.db)
    const all = new Map(latest.rows.map((d) => [d.id, d]))
    const replacements = new Map(),
      add = []
    for (const { value } of this.queue.values()) {
      if (!value || value.kind === 'star') continue
      const copy = structuredClone(value)
      copy.id = uid()
      replacements.set(value.id, copy.id)
      if (copy.kind === 'profile') copy.role = copy.role.slice(0, 98) + ' · Kopie'
      add.push(copy)
    }
    for (const copy of add)
      if (copy.kind === 'session') {
        if (!all.has(copy.profile) && !replacements.has(copy.profile)) {
          const p = this.get(copy.profile)
          if (!p) throw Error('Zugehöriges Profil fehlt. Sichere zuerst eine Datei.')
          const next = { ...p, id: uid(), role: p.role.slice(0, 98) + ' · Kopie' }
          replacements.set(p.id, next.id)
          add.push(next)
        }
        copy.profile = replacements.get(copy.profile) || copy.profile
      }
    if (add.length + all.size > limit.rows) throw Error('Zu viele Einträge. Sichere zuerst eine Datei.')
    this.seen = latest.rev
    this.data = all
    this.queue.clear()
    this.failure = ''
    this.guard++
    this.update(add)
    await this.flush()
    return replacements
  }
  recoverable() {
    return pref
      .keys('answer.')
      .filter((k) => k !== this.journal)
      .flatMap((k) => {
        const rec = pref.get(k)
        if (!Array.isArray(rec?.pending)) return []
        return rec.pending
          .filter(
            ({ value }) =>
              value?.kind === 'session' && this.get(value.profile) && this.get(value.id)?.rev !== value.rev
          )
          .map(({ value }) => ({ key: k, row: value, at: rec.at }))
      })
  }
}
