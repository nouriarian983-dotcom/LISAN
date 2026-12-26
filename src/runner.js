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
  const key = kind + ':' + id
  const blocked = prerequisite(key, kind, id)
  if (blocked) return go('locked', blocked.id)
  // Only course units use numeric positions. Exams resume from their answer list.
  const course = !!UNIT[kind].track
  const prior = course && step == null && state.attempts[key]
  const round = course ? prior?.round ?? state.done[key]?.length ?? 0 : undefined
  // Listening gained dictation and analysis after the classroom redesign.
  const layout = prior ? prior.layout : (UNIT[kind].layout || 2)
  const legacy = layout == null || layout < (UNIT[kind].layout || 2)
  const steps = UNIT[kind].steps(id, round, legacy)
  let i = clamp(step ?? (course ? state.pos[key] : 0) ?? 0, 0, steps.length - 1)
  const draft = { layout, results: prior?.results || {}, hints: prior?.hints || {}, errors: prior?.errors || {}, flagged: prior?.flagged || {}, round }
  if (course && steps.some(s => s.q?.revised)) {
    // Older drafts attach answers and help to numeric slots. Reopen the
    // replaced questions in those slots and keep the other answers.
    if (prior && prior.questionRevision !== 1) steps.forEach((s, index) => {
      if (!s.q?.revised) return
      for (const entries of [draft.results, draft.hints, draft.errors, draft.flagged]) delete entries[index]
      i = Math.min(i, index)
    })
    draft.questionRevision = 1
  }
  run = { kind, id, key, steps, i, course, heard: false, state: 'open', picked: [], exam: [],
    results: draft.results, t0: state.log.length, back: view === 'run' || view === 'done' ? 'home' : view, backArg: viewArg }
  if (course) {
    state.attempts[key] = draft
    run.helped = !!draft.hints[i]
    run.missed = !!draft.errors[i]
    state.pos[key] = i
  }
  if (kind === 'place' || kind === 'exam' || kind === 'checkpoint') startQuiz()
  if (course || run.draft) save()
  go('run')
}
function runView() {
  if (!run) return home()
  const s = run.steps[run.i], u = UNIT[run.kind].info(run.id)
  const bar = `<div class="runbar">${btn('✕ خروج', 'leave', [], 'quiet')}<div class="grow"><small>${esc(u.title)}</small><progress aria-label="پیشرفت درس" max="${run.steps.length}" value="${run.i + 1}"></progress></div><small>${fa(run.i + 1)}/${fa(run.steps.length)}</small>${soundSwitch()}</div>`
  if (!s.q) return bar + `<section class="step">${stepHeading(s)}${typeof s.html === 'function' ? s.html() : s.html}<div class="foot">${run.i && !run.exam.length ? btn('قبلی', 'step', [-1], 'quiet') : ''}${btn(run.i === run.steps.length - 1 ? 'پایان' : 'ادامه', 'step', [1], 'primary')}</div></section>`
  if (run.course && run.results[run.i]) {
    return bar + `<section class="step">${stepHeading(s)}<div class="ask">${s.q.ask}</div>
      <div class="note good">پاسخ ثبت شد • ${STATUS[run.results[run.i]]}
      <div class="answer">${ar(s.q.a)}</div>${esc(s.q.why)}${s.q.after || ''}</div>
      ${btn('ادامه', 'step', [1], 'primary')}</section>`
  }
  return bar + `<section class="step" id="qbox">${stepHeading(s)}${questionHtml(s.q, run.key + run.i)}</section>`
}
function questionHtml(q, seed) {
  let body = ''
  if (q.audio) body += `<div class="row">${btn('▶ شنیدن', 'hear', [q.audio, 1], 'say')}${btn('آهسته', 'hear', [q.audio, 0.7], 'quiet')}</div>`
  if (q.opts) body += '<div class="opts">' + mix([q.a, ...q.opts], seed).map(o => btn(esc(o), 'answer', [o], /[\u0600-\u06ff]/.test(o) && q.arabicOpts !== false && q.optAr ? 'opt ar' : 'opt')).join('') + '</div>'
  else if (q.tiles) body += `<div class="slots ar" id="slots" dir="rtl"></div><div class="opts">${mix(q.tiles.map((t, i) => [t, i]), seed).map(([t, i]) => btn(esc(t), 'tile', [t, i], 'opt ar')).join('')}</div>${btn('برگرداندن واژه', 'undoTile', [], 'quiet')} ${btn('پاک کردن', 'untile', [], 'quiet')} ${btn('بررسی', 'answerTiles', [], 'primary')}`
  else body += `<form data-do="answerForm" class="row"><input name="v" aria-label="پاسخ عربی" class="grow ar" dir="rtl" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="پاسخت را به عربی بنویس" required><button class="primary">بررسی</button></form>${keyboard()}`
  return `<div class="ask">${q.ask}</div>${body}<div id="fb" aria-live="polite"></div><div class="foot">${q.exam ? '' : btn('راهنما', 'hint', [], 'quiet')}${btn(q.exam ? 'نمی‌دانم' : 'رد کردن', 'skipQ', ['skipped'], 'quiet')}${btn('سؤال اشکال دارد', 'skipQ', ['flawed'], 'quiet')}</div>`
}
const keyboard = () => `<details class="kb"><summary>صفحه‌کلید عربی</summary><div>${[...'ابتثجحخدذرزسشصضطظعغفقكلمنهويءأإآؤئىةگچ'].map(c => btn(c, 'key', [c], 'ar')).join('')}${btn('فاصله', 'key', [' '])}${btn('حذف', 'key', [''])}</div></details>`
const current = () => run.steps[run.i].q

actions.leave = () => { stopAudio(); go(run?.back || 'home', run?.backArg) }
actions.step = d => {
  stopAudio()
  if (run.i + d >= run.steps.length) return finishRun()
  run.i = Math.max(0, run.i + d)
  Object.assign(run, { heard: false, state: 'open', picked: [], helped: false, missed: false })
  if (run.course) {
    state.pos[run.key] = run.i
    run.helped = !!state.attempts[run.key].hints?.[run.i]
    run.missed = !!state.attempts[run.key].errors?.[run.i]
  }
  save(); go('run')
}
function finishRun() {
  const { kind, id, key, results, course, roleAfter } = run
  const mine = state.log.slice(run.t0)
  const questions = run.steps.filter((s, i) => s.q && results[i] !== 'flawed')
  const missing = run.steps.findIndex((s, i) => s.q && !results[i])
  const incomplete = course && missing >= 0
  const flagged = Object.keys(run.course ? state.attempts[key].flagged || {} : {}).length
  if (run.draft) delete state.quizzes[run.quizKey]
  if (incomplete) state.pos[key] = missing
  else {
    delete state.pos[key]
    delete state.attempts[key]
    if (course) {
      (state.done[key] ||= []).push(Date.now())
      delete state.skip[key]
    }
    if (['review', 'recap', 'checkpoint'].includes(kind) && mine.length) state.practice[today()] = (state.practice[today()] || 0) + Math.ceil(Object.keys(results).length / 2)
  }
  save()
  const next = incomplete ? { kind, id } : kind === 'recap' ? { kind: 'checkpoint', id } :
    kind === 'checkpoint' && !passed(id) ? { kind: 'recap', id } : nextActivity()
  const solo = Object.values(results).filter(x => x === 'solo').length
  run = null
  if (course && !incomplete) feedbackSound('finish')
  if (kind === 'wordReview') return go('lexicon', '@mine')
  if (roleAfter && !incomplete) return go('role', roleAfter)
  go('done', { key, title: UNIT[kind].info(id).title, next, incomplete, flagged, solo, all: questions.length - flagged, xp: xpOf(mine) })
}
actions.hear = async (id, rate) => {
  const active = run, index = run.i
  if (await play(id, { rate }) && run === active && run.i === index) run.heard = true
}
actions.key = c => {
  const i = $('[name=v]'), a = i.selectionStart, b = i.selectionEnd
  i.setRangeText(c, c || a !== b ? a : Math.max(0, a - 1), b, 'end'); i.focus()
}
actions.tile = (t, i, b) => { run.picked.push([t, b]); b.disabled = true; $('#slots').textContent = run.picked.map(x => x[0]).join(' ') }
actions.undoTile = () => {
  const last = run.picked.pop()
  if (last) last[1].disabled = false
  $('#slots').textContent = run.picked.map(x => x[0]).join(' ')
}
actions.untile = () => { run.picked.forEach(x => (x[1].disabled = false)); run.picked = []; $('#slots').textContent = '' }
actions.answerTiles = () => actions.answer(run.picked.map(x => x[0]).join(' '))
actions.answerForm = f => actions.answer(f.get('v'))
actions.hint = () => {
  const q = current()
  run.helped = true
  if (run.course) {
    (state.attempts[run.key].hints ||= {})[run.i] = true
    save()
  }
  $('#fb').innerHTML = `<div class="note">${q.why ? esc(q.why) + '<br>' : ''}آغاز پاسخ: ${ar(strip(q.a).slice(0, Math.max(1, Math.ceil(strip(q.a).length / 3))))}…</div>`
}
// Keep word boundaries in production. Punctuation and Arabic/Persian keyboard differences are optional.
const answerKey = s => String(s).trim().split(/\s+/).map(norm).filter(Boolean).join(' ')
const correct = (q, v) => [q.a, ...(q.also || [])].some(a => (q.strict ? strict(a) === strict(v) : q.opts ? a === v : answerKey(a) === answerKey(v)))
actions.answer = v => {
  const q = current()
  if (run.state === 'closed' || run.results[run.i]) return
  if (!String(v).trim()) return toast('اول پاسخت را وارد کن.')
  if (q.audio && q.k === 'L' && !run.heard) return toast('اول صدا را تا آخر گوش کن.')
  const ok = correct(q, v)
  if (q.exam) return submitQuiz(q, v, ok ? 'solo' : 'wrong')
  feedbackSound(ok ? 'right' : 'retry')
  if (!ok && run.course) (state.attempts[run.key].errors ||= {})[run.i] = true
  const status = !ok ? 'wrong' : run.missed ? 'fixed' : (run.helped || q.guided) ? 'helped' : 'solo'
  if (ok) {
    run.results[run.i] ||= status
    if (run.course) delete state.attempts[run.key].flagged?.[run.i]
  }
  record(q.c, q.k, status, q.a, v, q.extra)
  if (!ok) {
    run.missed = true
    $$('#qbox .opt').forEach(b => b.textContent === v && (b.disabled = true))
    $('#fb').innerHTML = `<div class="note bad">${icon('retry')} <b>یک بار دیگر امتحان کن.</b> ${q.why ? esc(q.why) : ''}<br><small>کجا گیر کردی؟</small> <span class="row">${Object.entries(CAUSES).map(([k, t]) => btn(t, 'cause', [k], 'chip')).join('')}</span></div>`
    if (q.tiles) actions.untile()
    if (!q.opts) {
      const left = answerKey(v).split(' '), right = answerKey(q.a).split(' ')
      const index = right.findIndex((word, i) => left[i] !== word)
      const msg = index < 0 ? 'در انتهای پاسخ واژهٔ اضافه هست.' : 'واژهٔ ' + fa(index + 1) + ' را دوباره بررسی کن.'
      $('#fb').insertAdjacentHTML('afterbegin', '<p>' + msg + '</p>')
    }
    return
  }
  run.state = 'closed'
  $('#qbox').querySelectorAll('.opts,form,.kb,.foot').forEach(n => n.remove())
  $('#fb').innerHTML = `<div class="note good">${icon('check')} <b>${STATUS[status]}</b><div class="answer">${ar(q.a)}</div>${q.why ? esc(q.why) : ''}${q.after || ''}</div>${btn('ادامه', 'step', [1], 'primary')}`
  $('#fb .primary').focus()
}
const CAUSES = { meaning: 'معنا را نمی‌دانستم', form: 'شکل واژه', rule: 'قاعدهٔ جمله', sound: 'صدا را اشتباه شنیدم', context: 'موقعیت', persian: 'فارسی گولم زد' }
actions.cause = (k, b) => {
  const e = state.log[state.log.length - 1]
  if (e) { e.why = k; save() }
  $$('.chip').forEach(x => x.classList.remove('on')); b.classList.add('on')
}
actions.skipQ = s => {
  const q = current()
  feedbackSound('skip')
  if (q.exam) return submitQuiz(q, '', s)
  if (run.course && s === 'flawed') (state.attempts[run.key].flagged ||= {})[run.i] = true
  record(q.c, q.k, s, q.a, '', q.extra)
  actions.step(1)
}

/* ---------- what to do next: U(a) = (gain + forgetting + goal + information − repetition) / minutes ---------- */
function candidates() {
  const out = []
  const pending = state.set.gates && nextCheck()
  for (const [kind, u] of Object.entries(UNIT)) {
    if (!u.track || (u.ready && !u.ready())) continue
    if (!readyForTrack(kind)) continue
    const ids = u.ids()
    const next = ids.find(id => {
      const key = kind + ':' + id
      return !did(key) && (state.attempts[key] || (!blockAfter(topicOf.get(key), pending) && (!u.available || u.available(id))))
    })
    if (next && !pending) out.push({ kind, id: next, track: u.track, min: u.min, fresh: true, resume: state.pos[kind + ':' + next] > 0 })
    // A finished unit is offered again only when enough of its items are fading.
    for (const id of ids) {
      const t = state.done[kind + ':' + id]
      if (t && Date.now() - t.at(-1) > 6 * DAY && t.length < 2) out.push({ kind, id, track: u.track, min: u.min, fresh: false })
    }
  }
  return out
}
function utility(a) {
  const weak = { speak: ['L', 'W'], quran: ['R', 'P'], form: ['G', 'W'] }[a.track]
  const m = weak.map(k => mastery(k))
  const gain = 1 - (m[0].p + m[1].p) / 2
  const info = weak.filter((_, i) => m[i].sure === 'ناکافی').length / 2
  const lately = state.log.slice(-40).filter(e => UNIT[a.kind].owns?.(e.c)).length / 40
  return (1.2 * gain + (a.fresh ? 0.6 : 0.4) + (a.resume ? 0.8 : 0) + 0.4 * info - 0.5 * lately) / Math.sqrt(a.min)
}
function timeBudget() {
  const used = { speak: 0, form: 0, quran: 0, review: state.practice[today()] || 0 }
  for (const [key, times] of Object.entries(state.done)) {
    const unit = UNIT[key.split(':')[0]]
    if (unit?.track) used[unit.track] += times.filter(t => today(t) === today()).length * unit.min
  }
  return used
}
function dailyLimit() {
  const total = Object.values(state.set.min).reduce((sum, minutes) => sum + minutes, 0)
  return state.set.busy ? Math.min(total, 15) : total
}
function plan() {
  const used = timeBudget(), out = [], min = state.set.min
  let remaining = Math.max(0, dailyLimit() - Object.values(used).reduce((sum, minutes) => sum + minutes, 0))
  const due = dueCards().length
  const count = Math.min(due, 20, 2 * Math.max(0, min.review - used.review), state.set.busy ? 6 : 20, remaining * 2)
  if (count) {
    const minutes = Math.ceil(count / 2)
    out.push({ kind: 'review', id: String(count), track: 'review', min: minutes, why: fa(count) + ' تمرین نزدیک به فراموشی' })
    remaining -= minutes
  }
  const pending = state.set.gates && nextCheck()
  if (pending && remaining > 0) {
    const key = 'checkpoint:' + pending.id
    const unit = pending.units.find(u => !did(u.join(':')))
    const dueCheck = pending.final || !unit || state.quizzes[key]
    const [kind, id] = dueCheck ? ['checkpoint', pending.id] : unit
    const track = dueCheck ? 'review' : UNIT[kind].track
    const minutes = dueCheck ? (pending.final ? 10 : 5) : UNIT[kind].min
    const withinBudget = used[track] < min[track] || (min[track] && kind === 'read' && !foundationReady())
    if (minutes <= remaining && (dueCheck || withinBudget)) {
      out.push({ kind, id, track, min: minutes, resume: !!(state.quizzes[key] || state.attempts[kind + ':' + id]),
        why: dueCheck ? 'برای باز شدن مسیر ۸۰٪ بگیر' : pending.title })
      remaining -= minutes
    }
  }
  // Rank once per candidate. Repeated sorting should not rescan the full history.
  const all = candidates().map(a => ({ ...a, score: utility(a) })).sort((a, b) => b.score - a.score)
  const tracks = foundationReady() ? ['speak', 'quran', 'form'] : ['quran', 'speak', 'form']
  for (const t of tracks) {
    // During the sound course, borrow time from tracks waiting for their prerequisites.
    let left = t === 'quran' && min.quran && !foundationReady() ? remaining : Math.min(min[t] - used[t], remaining)
    const options = all.filter(x => x.track === t).sort((a, b) => Number(b.resume) - Number(a.resume))
    for (const a of options) {
      if (a.min > left || out.some(x => x.kind === a.kind)) continue
      out.push({ ...a, why: a.resume ? 'ادامه از آخرین تمرین' : a.fresh ? learningGoal(a.kind, a.id) : 'یادآوری بعد از چند روز' })
      left -= a.min
      remaining -= a.min
    }
  }
  return out
}
const nextActivity = () => plan()[0]
actions.open = (kind, id) => openRun(kind, id)
