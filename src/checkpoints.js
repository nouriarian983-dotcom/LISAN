'use strict'
const stageTitles = [
  'از اولین صدا تا احوال‌پرسی', 'جملهٔ ساده و زندگی روزمره', 'فعل، اعراب و گفتار آزاد',
  'بلاغت و استدلال', 'متن کلاسیک و روایت امروز', 'نقد، مقایسه و پژوهش مستقل'
]
const STAGES = () => stageTitles.map((title, i) => {
  const level = 'L' + i
  return [level, title, C.route.filter(t => t.level === level).flatMap(t => t.units)]
})
const checkpoints = STAGES().flatMap(([level, title, units]) => [
  ...C.route.filter(t => t.level === level), { id: level, level, title: 'پایان فصل • ' + title, units, final: true }
])
const checkById = new Map(checkpoints.map(t => [t.id, t]))
const topicOf = new Map(C.route.flatMap(t => t.units.map(u => [u.join(':'), t])))
const passed = id => state.scores.some(s => s.topic === id && s.right * 5 >= s.total * 4)
const nextCheck = () => checkpoints.find(t => !passed(t.id))
const blockAfter = (topic, pending) => pending && checkpoints.indexOf(topic) > checkpoints.indexOf(pending)
function prerequisite(key, kind, id) {
  if (!state.set.gates || did(key) || state.attempts[key] || state.quizzes[key]) return
  const topic = kind === 'checkpoint' || kind === 'recap' ? checkById.get(id) : topicOf.get(key)
  const pending = nextCheck()
  if (blockAfter(topic, pending)) return pending
}

function checkControls(t) {
  const draft = state.quizzes['checkpoint:' + t.id]
  const scores = state.scores.filter(x => x.topic === t.id)
  const best = Math.max(0, ...scores.map(x => x.right / x.total))
  const status = scores.length ? 'بهترین نمره ' + fa(best * 100, 1) + '٪ • ' + (passed(t.id) ? 'قبول' : 'نیاز به مرور') : 'حد قبولی ۸۰٪'
  return '<div class="check-panel"><small>' + (t.final ? 'پایان فصل' : 'پایان مبحث') + ' • ' + status + '</small><div class="row">' +
    btn('مرور ' + (t.final ? 'فصل' : 'مبحث'), 'open', ['recap', t.id], 'quiet') +
    btn(draft ? 'ادامهٔ آزمون • ' + fa(draft.responses.length) + ' پاسخ' : 'آزمون ' + (t.final ? 'فصل' : 'مبحث'),
      'open', ['checkpoint', t.id], 'primary') + '</div></div>'
}
views.locked = id => {
  const t = checkById.get(id)
  if (!t) return home()
  const next = t.units.find(u => !did(u.join(':')))
  return card('پیش‌نیاز ادامهٔ مسیر', '<p>برای دسترسی به درس‌های بعدی، در آزمون «' + esc(t.title) +
    '» دست‌کم ۸۰٪ بگیر. اگر آماده‌ای می‌توانی مستقیم امتحان بدهی.</p>' +
    (next && !t.final ? unitRow(...next, 'درس پیشنهادی') : '') + checkControls(t) +
    btn('نقشهٔ مسیر', 'go', ['path'], 'quiet') + btn('تنظیم قفل آزمون', 'go', ['settings'], 'quiet'))
}

// One question per lesson first. Finals sample across topics before revisiting any topic.
function checkQuestions(t, round, review = false) {
  const seed = t.id + '/' + round + (review ? '/practice' : '/test')
  let units = t.units
  if (t.final) {
    const groups = C.route.filter(x => x.level === t.level).map(x => mix(x.units, seed + x.id))
    units = Array.from({ length: 10 }, (_, i) => mix(groups.map(g => g[i]).filter(Boolean), seed + i)).flat().slice(0, 20)
  }
  const pools = units.map(([kind, id]) => {
    const steps = UNIT[kind].steps(id, round + 1)
    return mix(steps.filter(s => s.q && !s.q.guided && (review || !s.practiceOnly)), seed + kind + id)
  })
  // Take the least flexible lessons first. Break skill ties in the seeded order
  // so a saved test can be rebuilt even after the learner practises other cards.
  const skillCount = pool => new Set(pool.map(step => step.q.k)).size
  pools.sort((a, b) => skillCount(a) - skillCount(b))
  const selected = [], used = new Set(), counts = {}
  const limit = t.final ? 20 : review ? units.length : 10
  while (selected.length < limit) {
    const before = selected.length
    for (const pool of pools) {
      const available = pool.filter(s => !used.has(s.q.c + '#' + s.q.k))
      const step = available.sort((a, b) => (counts[a.q.k] || 0) - (counts[b.q.k] || 0))[0]
      if (!step) continue
      const q = step.q
      used.add(q.c + '#' + q.k)
      counts[q.k] = (counts[q.k] || 0) + 1
      selected.push(review ? step : examStep(q, step.title))
      if (selected.length === limit) break
    }
    if (selected.length === before) break
  }
  return mix(selected, seed)
}

// A saved test stores responses as a prefix. Match each answer to at most one
// current question, then put replacements after the retained answers.
function checkpointSteps(topic, round, draft) {
  const steps = checkQuestions(topic, round)
  if (!draft) return steps
  const pending = [...steps]
  const answered = [], responses = []
  draft.responses.forEach((response, i) => {
    const saved = draft.questions[i]
    const concept = listeningConcept(saved.c)
    const index = pending.findIndex(({ q }) => q.c === concept && q.k === saved.k && q.a === saved.a)
    if (index < 0) return
    answered.push(...pending.splice(index, 1))
    responses.push(response)
  })
  const ordered = [...answered, ...pending]
  // A changed lesson can also replace a question without renaming its concept.
  if (ordered.some(({ q }, i) => {
    const old = draft.questions[i]
    return !old || old.c !== q.c || old.k !== q.k || old.a !== q.a
  })) {
    draft.questions = ordered.map(({ q }) => ({ c: q.c, k: q.k, a: q.a, index: q.index, turn: q.turn, round: 0 }))
    draft.responses = responses
  }
  return ordered
}

UNIT.recap = {
  info: id => ({ title: 'مرور • ' + checkById.get(id).title }),
  steps(id) {
    const t = checkById.get(id)
    return [{ title: 'از حافظه بازیابی کن', html: '<p>' + esc(t.title) + '</p><p>اول خودت جواب بده. سپس دلیل پاسخ را بخوان و موارد دشوار را دوباره تمرین کن.</p>' },
      ...checkQuestions(t, state.scores.filter(s => s.topic === id).length, true)]
  }
}
UNIT.checkpoint = {
  info: id => ({ title: 'آزمون • ' + checkById.get(id).title }),
  steps(id) {
    const t = checkById.get(id)
    const draft = state.quizzes['checkpoint:' + id]
    const round = draft?.round ?? state.scores.filter(s => s.topic === id).length
    const steps = checkpointSteps(t, round, draft)
    return [{ title: t.title, round, html: '<p>' + fa(steps.length) + ' سؤال • حد قبولی ۸۰٪، دست‌کم ' +
      fa(Math.ceil(.8 * steps.length)) + ' پاسخ درست.</p><p>برای هر سؤال یک فرصت داری. رد کردن و گزارش اشکال امتیاز ندارند. پاسخ‌ها تا پایان آزمون ذخیره می‌شوند.</p>' },
      ...steps, { title: 'نتیجهٔ آزمون', html: checkpointResult }]
  }
}
function checkpointResult() {
  const right = run.exam.filter(x => x.ok).length
  const total = run.steps.length - 2
  const ok = right * 5 >= total * 4
  if (!run.scored && run.exam.length === total) {
    state.scores.push({ id: uid(), topic: run.id, t: Date.now(), right, total })
    run.scored = true
    delete state.quizzes[run.key]
    save()
    feedbackSound(ok ? 'finish' : 'retry')
  }
  return '<p class="big-fa">' + fa(right * 100 / total, 1) + '٪ • ' + (ok ? 'قبول شدی' : 'هنوز به ۸۰٪ نرسیدی') + '</p>' +
    '<p>' + fa(right) + ' پاسخ درست از ' + fa(total) + '</p>' + table(examResult()) + answers() +
    '<div class="row">' + btn('مرور', 'open', ['recap', run.id]) + btn('آزمون دوباره', 'open', ['checkpoint', run.id]) + '</div>'
}
