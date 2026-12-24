'use strict'
/* Lesson runner. A unit is an array of steps; each step is {title, html} or {title, q}.
   Question q: {c concept, k skill, ask html, a answer, opts?, tiles?, why?, audio?, strict?, also?[]}
   opts → choice; tiles → ordering; otherwise typed. */
let run = null
const seeded = seed => {
  let h = 2166136261
  for (const ch of seed) h = Math.imul(h ^ ch.charCodeAt(0), 16777619)
  return () => ((h = Math.imul(h ^ (h >>> 15), 2246822507) ^ (h >>> 13)), (h >>> 0) / 4294967296)
}
const mix = (list, seed) => {
  const r = seeded(seed)
  return list.map(x => [r(), x]).sort((a, b) => a[0] - b[0]).map(x => x[1])
}
/** Wrong options come from the same pool so that they are plausible, never invented forms. */
const distract = (answer, pool, n, seed) => mix([...new Set(pool)].filter(x => x && x !== answer), seed).slice(0, n)

function openRun(kind, id, step) {
  const steps = UNIT[kind].steps(id)
  const key = kind + ':' + id
  run = { kind, id, key, steps, i: clamp(step ?? state.pos[key] ?? 0, 0, steps.length - 1), heard: false, state: 'open', picked: [], exam: [], t0: state.log.length }
  go('run')
}
function runView() {
  if (!run) return home()
  const s = run.steps[run.i], u = UNIT[run.kind].info(run.id)
  const bar = `<div class="runbar">${btn('✕ خروج', 'leave', [], 'quiet')}<div class="grow"><small>${esc(u.title)}</small><progress max="${run.steps.length}" value="${run.i + 1}"></progress></div><small>${fa(run.i + 1)}/${fa(run.steps.length)}</small></div>`
  if (!s.q) return bar + `<section class="step"><h1>${s.title}</h1>${typeof s.html === 'function' ? s.html() : s.html}<div class="foot">${run.i ? btn('قبلی', 'step', [-1], 'quiet') : ''}${btn(run.i === run.steps.length - 1 ? 'پایان' : 'ادامه', 'step', [1], 'primary')}</div></section>`
  return bar + `<section class="step" id="qbox"><small class="tag">${SKILLS[s.q.k]}</small><h1>${s.title}</h1>${questionHtml(s.q, run.key + run.i)}</section>`
}
function questionHtml(q, seed) {
  let body = ''
  if (q.audio) body += `<div class="row">${btn('▶ شنیدن', 'hear', [q.audio, 1], 'say')}${btn('آهسته', 'hear', [q.audio, 0.7], 'quiet')}</div>`
  if (q.opts) body += '<div class="opts">' + mix([q.a, ...q.opts], seed).map(o => btn(esc(o), 'answer', [o], /[\u0600-\u06ff]/.test(o) && q.arabicOpts !== false && q.optAr ? 'opt ar' : 'opt')).join('') + '</div>'
  else if (q.tiles) body += `<div class="slots ar" id="slots" dir="rtl"></div><div class="opts">${mix(q.tiles.map((t, i) => [t, i]), seed).map(([t, i]) => btn(esc(t), 'tile', [t, i], 'opt ar')).join('')}</div>${btn('پاک کردن', 'untile', [], 'quiet')} ${btn('بررسی', 'answerTiles', [], 'primary')}`
  else body += `<form data-do="answerForm" class="row"><input name="v" class="grow ar" dir="rtl" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="پاسخت را به عربی بنویس" required><button class="primary">بررسی</button></form>${keyboard()}`
  return `<div class="ask">${q.ask}</div>${body}<div id="fb" aria-live="polite"></div><div class="foot">${q.exam ? '' : btn('راهنما', 'hint', [], 'quiet')}${btn(q.exam ? 'نمی‌دانم' : 'رد کردن', 'skipQ', ['skipped'], 'quiet')}${btn('سؤال اشکال دارد', 'skipQ', ['flawed'], 'quiet')}</div>`
}
const keyboard = () => `<details class="kb"><summary>صفحه‌کلید عربی</summary><div>${[...'ابتثجحخدذرزسشصضطظعغفقكلمنهويءأإآؤئىةگچ'].map(c => btn(c, 'key', [c], 'ar')).join('')}${btn('فاصله', 'key', [' '])}${btn('حذف', 'key', [''])}</div></details>`
const current = () => run.steps[run.i].q

actions.leave = () => { stopAudio(); run?.session ? go('home') : go(run?.back || 'home') }
actions.step = d => {
  stopAudio()
  if (run.i + d >= run.steps.length) return finishRun()
  run.i = Math.max(0, run.i + d)
  Object.assign(run, { heard: false, state: 'open', picked: [], helped: false, missed: false })
  state.pos[run.key] = run.i
  save(); go('run')
}
function finishRun() {
  const { kind, id, key } = run, mine = state.log.slice(run.t0).filter(e => 'solo helped fixed wrong'.includes(e.s))
  if (kind !== 'review') { (state.done[key] ||= []).push(Date.now()); delete state.pos[key] }
  save()
  const next = nextActivity()
  run = null
  go('done', { title: UNIT[kind].info(id).title, next, solo: mine.filter(e => e.s === 'solo').length, all: new Set(mine.map(e => e.c + e.k)).size, xp: xpOf(mine) })
}
actions.hear = async (id, rate) => { if (await play(id, { rate })) run.heard = true }
actions.key = c => {
  const i = $('[name=v]'), a = i.selectionStart, b = i.selectionEnd
  i.setRangeText(c, c || a !== b ? a : Math.max(0, a - 1), b, 'end'); i.focus()
}
actions.tile = (t, i, b) => { run.picked.push([t, b]); b.disabled = true; $('#slots').textContent = run.picked.map(x => x[0]).join(' ') }
actions.untile = () => { run.picked.forEach(x => (x[1].disabled = false)); run.picked = []; $('#slots').textContent = '' }
actions.answerTiles = () => actions.answer(run.picked.map(x => x[0]).join(' '))
actions.answerForm = f => actions.answer(f.get('v'))
actions.hint = () => {
  const q = current()
  run.helped = true
  $('#fb').innerHTML = `<div class="note">${q.why ? esc(q.why) + '<br>' : ''}آغاز پاسخ: ${ar(strip(q.a).slice(0, Math.max(1, Math.ceil(strip(q.a).length / 3))))}…</div>`
}
const correct = (q, v) => [q.a, ...(q.also || [])].some(a => (q.strict ? strict(a) === strict(v) : q.opts ? a === v : norm(a) === norm(v)))
actions.answer = v => {
  const q = current()
  if (run.state === 'closed') return
  if (q.audio && q.k === 'L' && !run.heard) return toast('اول صدا را تا آخر گوش کن.')
  const ok = correct(q, v)
  if (q.exam) {
    record(q.c, q.k, ok ? 'solo' : 'wrong', q.a, v, q.extra)
    run.exam.push({ q, v, ok }); return actions.step(1)
  }
  const status = !ok ? 'wrong' : run.missed ? 'fixed' : run.helped ? 'helped' : 'solo'
  record(q.c, q.k, status, q.a, v, q.extra)
  if (!ok) {
    run.missed = true
    $$('#qbox .opt').forEach(b => b.textContent === v && (b.disabled = true))
    $('#fb').innerHTML = `<div class="note bad"><b>هنوز نه.</b> ${q.why ? esc(q.why) : ''}<br><small>کجا گیر کردی؟</small> <span class="row">${Object.entries(CAUSES).map(([k, t]) => btn(t, 'cause', [k], 'chip')).join('')}</span><small>بعد دوباره امتحان کن.</small></div>`
    if (q.tiles) actions.untile()
    return
  }
  run.state = 'closed'
  $('#qbox').querySelectorAll('.opts,form,.kb,.foot').forEach(n => n.remove())
  $('#fb').innerHTML = `<div class="note good"><b>${status === 'solo' ? 'درست، بدون کمک' : 'درست شد'}</b><div class="answer">${ar(q.a)}</div>${q.why ? esc(q.why) : ''}${q.after || ''}</div>${btn('ادامه', 'step', [1], 'primary')}`
  $('#fb .primary').focus()
}
const CAUSES = { meaning: 'معنا را نمی‌دانستم', form: 'شکل واژه', rule: 'قاعدهٔ جمله', sound: 'صدا را اشتباه شنیدم', context: 'موقعیت', persian: 'فارسی گولم زد' }
actions.cause = (k, b) => {
  const e = state.log[state.log.length - 1]
  if (e) { e.why = k; save() }
  $$('.chip').forEach(x => x.classList.remove('on')); b.classList.add('on')
}
actions.skipQ = s => { const q = current(); record(q.c, q.k, s, q.a, '', q.extra); if (q.exam && s !== 'flawed') run.exam.push({ q, v: '', ok: false }); actions.step(1) }

/* ---------- what to do next: U(a) = (gain + forgetting + goal + information − repetition) / minutes ---------- */
function candidates() {
  const out = []
  for (const [kind, u] of Object.entries(UNIT)) {
    if (!u.track || (u.ready && !u.ready())) continue
    const ids = u.ids(), next = ids.find(id => !did(kind + ':' + id))
    if (next) out.push({ kind, id: next, track: u.track, min: u.min, fresh: true, resume: state.pos[kind + ':' + next] > 0 })
    // A finished unit is offered again only when enough of its items are fading.
    for (const id of ids) {
      const t = state.done[kind + ':' + id]
      if (t && Date.now() - t.at(-1) > 6 * DAY && t.length < 2) out.push({ kind, id, track: u.track, min: u.min, fresh: false })
    }
  }
  return out
}
function utility(a) {
  const weak = { speak: ['L', 'S'], quran: ['R', 'P'], form: ['G', 'W'] }[a.track]
  const m = weak.map(k => mastery(k))
  const gain = 1 - (m[0].p + m[1].p) / 2
  const info = weak.filter((_, i) => m[i].sure === 'ناکافی').length / 2
  const lately = state.log.slice(-40).filter(e => UNIT[a.kind].owns?.(e.c)).length / 40
  return (1.2 * gain + (a.fresh ? 0.6 : 0.4) + (a.resume ? 0.8 : 0) + 0.4 * info - 0.5 * lately) / Math.sqrt(a.min)
}
function plan() {
  const min = state.set.busy ? { speak: 5, quran: 4, form: 3, review: 3 } : state.set.min
  const all = candidates().sort((a, b) => utility(b) - utility(a)), out = []
  const due = dueCards().length
  if (due) out.push({ kind: 'review', id: 'due', track: 'review', min: min.review, why: due > 40 ? `${fa(due)} مورد عقب افتاده؛ فقط ${fa(20)} موردِ نزدیک به فراموشی را می‌آوریم.` : `${fa(Math.min(due, 20))} مورد نزدیک به فراموشی است.` })
  // Letters come first for a beginner; grammar waits until a few of them can be read.
  for (const t of did('read:4') ? ['speak', 'quran', 'form'] : ['quran', 'speak']) {
    let left = min[t]
    for (const a of all.filter(x => x.track === t)) {
      if (left <= 0) break
      if (out.some(x => x.kind === a.kind && x.track === t)) continue
      out.push({ ...a, why: a.resume ? 'از همان‌جا که مانده بودی.' : a.fresh ? 'قدم بعدی این مسیر.' : 'برای سنجش ماندگاری، بعد از چند روز.' })
      left -= a.min
    }
  }
  return out
}
const nextActivity = () => plan().find(a => a.kind === 'review' || !(state.done[a.kind + ':' + a.id] || []).some(t => today(t) === today()))
actions.open = (kind, id) => openRun(kind, id)
