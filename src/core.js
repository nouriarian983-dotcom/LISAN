'use strict'
const $ = (s, r = document) => r.querySelector(s)
const $$ = (s, r = document) => [...r.querySelectorAll(s)]
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';')
const fa = (n, d = 0) => Number(n).toLocaleString('fa-IR', { maximumFractionDigits: d })
const DAY = 86400000
const uid = () => Date.now().toString(36) + '-' + crypto.getRandomValues(new Uint32Array(2)).join('-')
const HARAKAT = /[\u0610-\u061a\u064b-\u065f\u0670\u06d6-\u06ed\u08d3-\u08ff\u0640]/g
const strip = s => String(s).normalize('NFC').replace(HARAKAT, '')
/** Comparison key: ignores diacritics, punctuation, Persian/Arabic keyboard variants. */
const norm = s =>
  strip(s)
    .replace(/[ٱأإآ]/g, 'ا')
    .replace(/[یى]/g, 'ي')
    .replace(/ک/g, 'ك')
    .replace(/[^\p{L}\p{N}]+/gu, '')
/** Strict key: keeps short vowels, only unifies keyboards. Used when vowels are what is being tested. */
const strict = s => String(s).normalize('NFC').replace(/ی/g, 'ي').replace(/ک/g, 'ك').replace(/[\u0640\s]/g, '')
const shuffle = a => {
  const r = [...a]
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[r[i], r[j]] = [r[j], r[i]]
  }
  return r
}
const today = (t = Date.now()) => new Date(t).toLocaleDateString('en-CA')

/* ---------- storage ---------- */
const KEY = 'lisan.v2'
const SKILLS = { R: 'شناخت در متن', L: 'شنیدن', S: 'گفتار', W: 'نوشتن', G: 'دستور', P: 'تلفظ' }
const TRACKS = {
  speak: { name: 'گفتار بغدادی', min: 20, color: '#b4572e' },
  quran: { name: 'روخوانی و قرآن', min: 15, color: '#0b6b58' },
  form: { name: 'ساختار، متن و ریشه', min: 15, color: '#3b5b92' },
  review: { name: 'مرور فعال', min: 10, color: '#8a6d1f' }
}
const STATUS = {
  solo: 'مستقل', helped: 'با کمک', fixed: 'اصلاح‌شده', wrong: 'نیاز به تمرین',
  flawed: 'اشکال سؤال', skipped: 'شواهد ناکافی', self: 'خودسنجی'
}
const fresh = () => ({
  version: 2, created: Date.now(), log: [], cards: {}, done: {}, skip: {}, exams: [], scores: [], study: {}, pos: {}, attempts: {}, quizzes: {}, practice: {}, items: [], sessions: {},
  set: { min: { speak: 20, quran: 15, form: 15, review: 10 }, font: 17, gates: true, effects: true, dark: null, translit: false, busy: false, arabic: false, memorize: false, reminder: '', rate: 1 },
  ai: { url: '', model: '' }
})
let state = fresh()
let durable = true

function fromV1(old) {
  const s = fresh()
  const words = { 'مستقل': 'solo', 'با کمک': 'helped', 'اصلاح‌شده': 'fixed', 'نیاز به تمرین': 'wrong', 'اشکال سؤال': 'flawed', 'ناکافی': 'skipped', 'خودسنجی': 'self' }
  const skill = { 'شناخت': 'R', 'شنیدن': 'L', 'تولید': 'W', 'نوشتن': 'W', 'دستور': 'G', 'تلفظ': 'P' }
  s.created = old.started || Date.now()
  for (const e of old.events || [])
    s.log.push({ id: e.id, t: e.time, c: 'v1:' + e.concept, k: skill[e.skill] || 'R', s: words[e.status] || 'skipped', a: e.answer, g: e.given || '' })
  const seen = new Set()
  const keep = (id, front, back) => {
    if (seen.has(front + '|' + back)) return
    seen.add(front + '|' + back)
    s.items.push({ id, kind: 'card', title: front, text: back })
  }
  for (const x of old.items || []) x.kind === 'card' ? keep(x.id, x.title, x.text) : s.items.push(x.kind === 'mark' ? { ...x, kind: 'note' } : x)
  for (const e of old.events || []) if (['مستقل', 'اصلاح‌شده', 'با کمک'].includes(e.status) && e.skill !== 'شنیدن') keep('v1-' + e.id, e.answer, e.concept)
  s.v1 = { done: old.done || [], imported: Date.now() }
  if (old.dark != null) s.set.dark = !!old.dark
  return s
}
// A recording's comprehension question used to have a separate ID in each reading.
function listeningConcept(c) {
  if (!c.startsWith('t:') || !c.endsWith(':context')) return c
  const id = c.split(':')[1]
  const text = C.texts.find(t => t.id === id)
  return text?.clip ? 'h:' + text.clip + ':q' : c
}
// Old typing and recall tasks were recorded as speech.
function normalizeProgress(s) {
  const f = fresh()
  const result = { ...f, ...s, set: { ...f.set, ...s.set, min: { ...f.set.min, ...s.set?.min } } }
  for (const id of Object.keys(result.cards)) {
    let target = id
    if (/^(v|q|g):.*#S$/.test(id)) target = id.slice(0, -1) + 'W'
    if (id.endsWith(':context#L')) target = listeningConcept(id.slice(0, -2)) + '#L'
    if (target === id) continue
    if (!result.cards[target] || result.cards[id].last > result.cards[target].last) result.cards[target] = result.cards[id]
    delete result.cards[id]
  }
  for (const e of result.log) {
    if (e.k === 'L') e.c = listeningConcept(e.c)
    if (e.k === 'S' && /^(v|q|g):/.test(e.c)) e.k = 'W'
    const card = result.cards[e.c + '#' + e.k]
    if (card && e.s === 'solo' && !e.noCard) card.independent = true
  }
  return result
}
function load() {
  try {
    const raw = localStorage.getItem(KEY)
    if (raw) {
      state = normalizeProgress(JSON.parse(raw))
      for (const [key, draft] of Object.entries(state.quizzes)) {
        if (key.startsWith('checkpoint:')) migrateListeningDraft(checkById.get(key.slice(11)), draft)
      }
    } else {
      const old = localStorage.getItem('lisan.v1')
      if (old) state = fromV1(JSON.parse(old))
    }
  } catch { durable = false }
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(state)); durable = true }
  catch { durable = false; toast('ذخیره نشد. از تنظیمات پشتیبان بگیر.') }
}
/** Recordings and imported books are large, so they live in IndexedDB rather than localStorage. */
const vault = {
  db: null,
  open() {
    return (this.db ||= new Promise((ok, no) => {
      const q = indexedDB.open('lisan', 1)
      q.onupgradeneeded = () => q.result.createObjectStore('blobs', { keyPath: 'id' })
      q.onsuccess = () => ok(q.result)
      q.onerror = () => no(q.error)
    }))
  },
  async run(mode, f) {
    const db = await this.open()
    return new Promise((ok, no) => {
      const tx = db.transaction('blobs', mode)
      const q = f(tx.objectStore('blobs'))
      tx.oncomplete = () => ok(q.result)
      tx.onabort = () => no(tx.error || new Error('ذخیره انجام نشد'))
    })
  },
  put(x) { return this.run('readwrite', s => s.put(x)) },
  del(id) { return this.run('readwrite', s => s.delete(id)) },
  async all(kind) { return (await this.run('readonly', s => s.getAll())).filter(x => x.kind === kind) }
}

/* ---------- FSRS-4.5, default published weights ---------- */
const FW = [0.4872, 1.4003, 3.7145, 13.8206, 5.1618, 1.2298, 0.8975, 0.031, 1.6474, 0.1367, 1.0461, 2.1072, 0.0793, 0.3246, 1.587, 0.2272, 2.8755]
const clamp = (x, a, b) => Math.min(b, Math.max(a, x))
const retention = (c, now = Date.now()) => (c.S ? Math.pow(1 + (19 / 81) * Math.max(0, now - c.last) / DAY / c.S, -0.5) : 0)
/** grade: 1 again, 2 hard, 3 good, 4 easy. Interval equals stability at 90% target retention. */
function fsrs(card, grade, now = Date.now()) {
  const d0 = g => clamp(FW[4] - (g - 3) * FW[5], 1, 10)
  let { S, D } = card
  if (!S) { S = FW[grade - 1]; D = d0(grade) }
  else {
    const R = retention(card, now)
    if (grade === 1) S = Math.min(S, FW[11] * D ** -FW[12] * ((S + 1) ** FW[13] - 1) * Math.exp(FW[14] * (1 - R)))
    else S *= 1 + Math.exp(FW[8]) * (11 - D) * S ** -FW[9] * (Math.exp(FW[10] * (1 - R)) - 1) * (grade === 2 ? FW[15] : grade === 4 ? FW[16] : 1)
    D = clamp(FW[7] * d0(3) + (1 - FW[7]) * (D - FW[6] * (grade - 3)), 1, 10)
  }
  S = clamp(S, 0.1, 36500)
  return { ...card, S, D, last: now, due: grade === 1 ? now + 600000 : now + Math.max(0.5, S) * DAY, n: (card.n || 0) + 1, lapses: (card.lapses || 0) + (grade === 1 ? 1 : 0) }
}

/** Finished, or passed over after the placement test. */
const did = k => state.done[k] || state.skip[k]

/* ---------- learner model: every concept keeps six separate skills ---------- */
function record(concept, skill, status, answer = '', given = '', extra = {}) {
  const now = Date.now()
  state.log.push({ id: uid(), t: now, c: concept, k: skill, s: status, a: answer, g: given, ...extra })
  const grade = { solo: 3, helped: 2, fixed: 2, wrong: 1 }[status]
  if (grade && !extra.noCard) {
    const id = concept + '#' + skill
    const old = state.cards[id] || { n: 0 }
    // Repeating an item within minutes is not evidence of retention.
    if (!old.S || grade === 1 || now - old.last > 4 * 3600000 || old.due <= now) state.cards[id] = fsrs(old, grade, now)
    if (status === 'solo') state.cards[id].independent = true
  }
  if (grade || status === 'self') state.sessions[today()] = (state.sessions[today()] || 0) + 1
  save()
}
/** Mastery needs an unaided success AND survival over time; confidence is reported separately. */
function mastery(skill, filter = () => true) {
  const cards = Object.entries(state.cards).filter(([id]) => id.endsWith('#' + skill) && filter(id))
  if (!cards.length) return { p: 0, n: 0, sure: 'ناکافی' }
  const p = cards.reduce((a, [, c]) => a + (c.independent ? retention(c) : 0) * (1 - Math.exp(-c.S / 10)), 0) / cards.length
  const n = state.log.filter(e => e.k === skill && !e.noCard && ['solo', 'fixed', 'wrong', 'helped'].includes(e.s) && filter(e.c + '#' + skill)).length
  return { p, n, sure: n < 10 ? 'ناکافی' : n < 40 ? 'کم' : n < 120 ? 'متوسط' : 'خوب' }
}
const dueCards = (now = Date.now()) =>
  Object.entries(state.cards).filter(([id, c]) => c.due <= now && hasReviewAudio(id)).sort((a, b) => retention(a[1], now) - retention(b[1], now)).map(([id]) => id)

/* ---------- audio ---------- */
let player = null
const src = id => (window.AUDIO_INLINE && AUDIO_INLINE[id]) || 'audio/' + id + '.mp3'
function stopAudio() { if (player) { player.onended = null; player.pause(); player = null } }
/** Plays bundled ids or absolute URLs; resolves true only if the clip reached its end. */
function play(id, { rate = state.set.rate, times = 1, from = 0, to = 0 } = {}) {
  stopFeedback()
  stopAudio()
  return new Promise(done => {
    const a = (player = new Audio(/^(https?|blob|data):/.test(id) ? id : src(id)))
    a.preservesPitch = true
    a.playbackRate = rate
    const finish = ok => { a.ontimeupdate = a.onended = a.onerror = null; done(ok) }
    const again = () => { if (--times > 0) { a.currentTime = from; a.play().catch(() => finish(false)) } else { a.pause(); finish(true) } }
    if (from) a.currentTime = from
    if (to) a.ontimeupdate = () => a.currentTime >= to && again()
    a.onended = again
    a.onpause = () => player !== a && finish(false)
    a.onerror = () => { toast(navigator.onLine === false && /^http/.test(id) ? 'این صوت به اینترنت نیاز دارد.' : 'صوت پخش نشد.'); finish(false) }
    a.play().catch(e => { if (e.name !== 'AbortError') toast('مرورگر اجازهٔ پخش نداد. دوباره بزن.'); finish(false) })
  })
}

/* ---------- tiny UI helpers ---------- */
let toastTimer
function toast(m) {
  const n = $('#toast')
  n.textContent = m
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => (n.textContent = ''), 4500)
}
const actions = {}
/** Buttons carry data-do="name" with JSON args, so no user text is ever evaluated as code. */
const btn = (label, name, args = [], cls = '') => `<button class="${cls}" data-do="${name}" data-a="${esc(JSON.stringify(args))}">${label}</button>`
const ar = (s, cls = '') => `<span class="ar ${cls}" lang="ar" dir="rtl">${esc(s)}</span>`
const say = (id, label = 'شنیدن') => btn('▶ ' + label, 'play', [id], 'say') + btn('آهسته', 'play', [id, 0.7], 'quiet')
// The clicked button follows the JSON args, so optional args must be type-checked.
actions.play = (id, rate) => play(id, typeof rate === 'number' ? { rate } : {})
actions.stop = stopAudio
document.addEventListener('click', e => {
  const b = e.target.closest('[data-do]')
  if (!b || b.disabled) return
  const f = actions[b.dataset.do]
  if (f) Promise.resolve().then(() => f(...JSON.parse(b.dataset.a || '[]'), b)).catch(err => { console.error(err); toast('این بخش با خطا روبه‌رو شد؛ بقیهٔ برنامه سالم است.') })
})
document.addEventListener('submit', e => {
  const f = e.target.closest('form[data-do]')
  if (!f) return
  e.preventDefault()
  Promise.resolve().then(() => actions[f.dataset.do](new FormData(f), f)).catch(err => { console.error(err); toast('ثبت نشد.') })
})
