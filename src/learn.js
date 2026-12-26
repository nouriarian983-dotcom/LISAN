'use strict'
/* Points, exams, error repair, live role-play, journal, sentence builder, one concept in four varieties. */
const xpOf = log => log.reduce((n, e) => n + ({ solo: 10, helped: 5, fixed: 5, self: 5 }[e.s] || 0), 0)
/* ---------- exams: one attempt, no feedback until the end, never turned into review cards ---------- */
const asExam = q => ({ ...q, exam: true, why: q.why, extra: { ...q.extra, noCard: true } })
const examStep = (q, title) => q && { title, q: asExam(q) }
const attempt = f => { try { return f() } catch { return null } }
function examResult() {
  const by = {}
  for (const x of run.exam) { if (x.status === 'flawed' && run.kind !== 'checkpoint') continue; const s = (by[x.q.k] ||= [0, 0]); s[1]++; x.ok && s[0]++ }
  return by
}
const answers = () => '<details><summary>پاسخ‌ها</summary>' + run.exam.map(x => '<div class="line">' + x.q.ask + '<p>' + (x.status === 'flawed' ? 'گزارش اشکال' : x.ok ? '✓' : '✕ پاسخ تو: ' + esc(x.v || 'نمی‌دانم')) + '</p>' + ar(x.q.a) + '<small>' + esc(x.q.why || '') + '</small></div>').join('') + '</details>'
const table = by => '<table><tr><th>مهارت</th><th>درست</th><th>پرسش</th></tr>' + Object.entries(by).map(([k, s]) => '<tr><td>' + SKILLS[k] + '</td><td>' + fa(s[0]) + '</td><td>' + fa(s[1]) + '</td></tr>').join('') + '</table>'

const gramAt = lev => C.gram.filter(g => g.level === lev)
const PLACE = [
  { name: 'روخوانی', units: () => C.read.map(r => 'read:' + r.id), qs: () => [5, 9, 12].map(i => { const r = C.read[Math.min(i, C.read.length - 1)]; return askWord(r.words[0], 'R', r) }) },
  { name: 'دستور پایه', units: () => gramAt('L0').map(g => 'gram:' + g.id), qs: () => ['3', '6', '5'].map((id, i) => askGram(gramAt('L0').find(g => g.id === id) || gramAt('L0')[i], 0, 0)) },
  { name: 'دستور میانی', units: () => gramAt('L1').map(g => 'gram:' + g.id), qs: () => ['9', '12', '26', '14'].map((id, i) => askGram(gramAt('L1').find(g => g.id === id) || gramAt('L1')[i], 0, 0)) },
  { name: 'بغدادی، گفت‌وگوهای نخست', units: () => C.dlg.slice(0, 4).map(d => 'speak:' + d.id), qs: () => C.dlg.slice(0, 4).map(d => {
    const i = d.clips?.findIndex(Boolean)
    return i >= 0 ? askLine(d, i, 'L') : askVocab(allVocab().find(x => x.d === d), 'R', 0)
  }) }]
UNIT.place = {
  ids: () => [], info: () => ({ title: 'تعیین سطح' }),
  steps() {
    const out = [{ title: 'از کجا شروع کنیم؟', html: '<p>چهارده پرسش کوتاه. اگر خارج شوی، پاسخ‌ها ذخیره می‌شوند و از همان سؤال ادامه می‌دهی. حدس نزن؛ اگر بلد نیستی «نمی‌دانم» بزن. درس‌های بخشی که همه را درست جواب بدهی کنار گذاشته می‌شود و هر وقت خواستی باز هم در نقشه هست.</p>' }]
    PLACE.forEach((p, n) => p.qs().forEach(q => { const s = examStep(q, p.name); s.q.part = n; out.push(s) }))
    out.push({ title: 'نتیجه', html: () => {
      const pass = PLACE.map((p, n) => { const r = run.exam.filter(x => x.q.part === n); return r.length === run.steps.filter(s => s.q?.part === n).length && r.every(x => x.ok) })
      if (!pass[1]) pass[2] = false
      run.pass = pass
      return PLACE.map((p, n) => '<div class="line"><b>' + p.name + '</b> <small>' + (pass[n] ? 'بلدی؛ کنار گذاشته می‌شود' : 'از همین‌جا شروع می‌کنیم') + '</small></div>').join('') + btn('همین را اعمال کن', 'applyPlace', [], 'primary') + answers()
    } })
    return out
  }
}
actions.applyPlace = () => { run.pass.forEach((ok, n) => ok && PLACE[n].units().forEach(k => (state.skip[k] = Date.now()))); save(); actions.step(1) }

UNIT.exam = {
  ids: () => [], info: () => ({ title: 'آزمون هفتگی' }),
  steps() {
    const doneG = C.gram.filter(g => did('gram:' + g.id)), doneD = C.dlg.filter(d => did('speak:' + d.id)), V = allVocab().filter(x => doneD.includes(x.d))
    const saved = state.quizzes.exam
    const out = saved ? saved.questions.map(restoreQuestion) : UNIT.transfer.steps().filter(s => s.q).map(s => examStep(s.q, s.title))
    if (!saved) {
      for (const [kind, group] of Object.entries(series)) {
        const completed = group.rows.filter(x => state.done[kind + ':' + x.id])
        if (!completed.length) continue
        const item = shuffle(completed)[0]
        const part = { duet: '1', exchange: 'reply', syntax: 'apply', sense: 'apply' }[kind]
        out.push(examStep(reconstructFollowUp(kind, item.id, part), group.name))
      }
      const tested = new Set(state.log.map(e => e.c))
      for (const event of state.log) {
        const [kind, id, part] = event.c.split(':')
        if (kind === 'duet') {
          const clip = followUp(kind, id)?.clips[part]
          if (clip) tested.add('h:' + clip + ':q')
        }
      }
      for (const kind of ['sense', 'exchange']) {
        for (const item of series[kind].rows) {
          if (state.done[kind + ':' + item.id]) tested.add('h:' + item.clip + ':q')
        }
      }
      shuffle(C.listen.filter(x => !state.done['listen:' + x.id] && !tested.has('h:' + x.id + ':q'))).sort((a, b) => a.level - b.level).slice(0, 6).slice(0, doneD.length > 1 ? 3 : 0).forEach(x => out.push(examStep({ ...askHeard(x, 'q'), extra: { unseen: true } }, 'صدای تازه')))
      shuffle(doneG.flatMap(g => g.q.map((_, i) => [g, i]))).slice(0, 5).forEach(([g, i]) => out.push(examStep(attempt(() => askGram(g, i)), 'دستور')))
      shuffle(V).slice(0, 4).forEach((x, i) => out.push(examStep(askVocab(x, i % 2 ? 'W' : 'R'), 'بغدادی')))
    }
    const qs = out.filter(Boolean)
    if (qs.length < 6) return [{ title: 'هنوز زود است', html: '<p>بعد از چند درس، اینجا هر هفته با متن و صدایی که ندیده‌ای سنجیده می‌شوی.</p>' }]
    return [{ title: 'آزمون هفتگی', html: '<p>' + fa(qs.length) + ' پرسش، بدون راهنما و با یک بار پاسخ. در صورت وجود نمونهٔ تازه، متن و صدای جدید هم می‌آید. اگر خارج شوی، پاسخ‌ها ذخیره می‌شوند و از همان سؤال ادامه می‌دهی. نتیجه را در پایان می‌بینی.</p>' }, ...qs, { title: 'نتیجه', html: () => {
      const by = examResult(), last = state.exams.filter(e => e.id !== run.examId).at(-1)
      if (!run.examId) { run.examId = run.draft.examId = Date.now(); state.exams.push({ t: run.examId, id: run.examId, by }); save() }
      const sum = b => Object.values(b).reduce((a, s) => [a[0] + s[0], a[1] + s[1]], [0, 0]), now = sum(by)
      return '<p class="big-fa"><b>' + fa(now[0]) + '</b> درست از ' + fa(now[1]) + '</p>' + table(by) + (last ? '<p><small>آزمون پیشین: ' + fa(sum(last.by)[0]) + ' از ' + fa(sum(last.by)[1]) + '. پرسش‌ها یکی نیستند، پس این مقایسه تقریبی است.</small></p>' : '') + answers()
    } }]
  }
}
// Store identifiers and plain answers only. Always rebuild markup from the course.
function restoreQuestion({ c, k, a, index, turn, round }) {
  const [type, id, n, pos] = c.split(':')
  if (Object.hasOwn(series, type)) return examStep(reconstructFollowUp(type, id, n), series[type].name)
  if (type === 'x' && C.suras.some(s => s.w.some(words => words.includes(a)))) {
    return examStep(transferStep(+id, +n, +pos, a).q, 'واژهٔ آشنا، آیهٔ تازه')
  }
  if (type === 'p') return examStep(askPair(C.pairs.find(p => p.k === id), turn, index), 'شنیدن')
  // Weekly tests store a random draw. Keep the original imperative question
  // for drafts saved before this slot became a question about the initial vowel.
  if (c === 'g:13:0' && a === 'اِفْتَحْ') {
    return examStep({ c, k: 'G', ask: '<p>امرِ «تَفْتَحُ»</p>', a, optAr: true,
      opts: ['تَفْتَحْ', 'فَتَحَ'], why: 'پیشوند افتاد و همزهٔ وصل آمد.' }, 'دستور')
  }
  if (type === 'g') return examStep(askGram(C.gram.find(g => g.id === id), +n, round), 'دستور')
  if (type === 'v') return examStep(askVocab(allVocab().find(v => v.id === c), k, round), 'بغدادی')
  if (type === 'h') return examStep({ ...askHeard(C.listen.find(x => x.id === id), 'q'), extra: { unseen: true } }, 'صدای تازه')
  throw Error('Unknown exam question')
}
function startQuiz() {
  const questions = run.steps.filter(s => s.q).map(({ q }) => ({
    c: q.c, k: q.k, a: q.a, index: q.index, turn: q.turn, round: state.cards[q.c + '#' + q.k]?.n || 0
  }))
  if (!questions.length) return
  run.quizKey = run.kind === 'checkpoint' ? run.key : run.kind
  const initial = { questions, responses: [], round: run.steps[0].round }
  let draft = state.quizzes[run.quizKey] ||= initial
  if (draft.questions.length !== questions.length || questions.some((q, i) => q.c !== draft.questions[i].c || q.a !== draft.questions[i].a)) {
    draft = state.quizzes[run.quizKey] = initial
    toast('محتوای آزمون تغییر کرده است. از ابتدا شروع کن.')
  }
  run.draft = draft
  draft.responses.forEach(({ v, status }, i) => {
    const q = run.steps[i + 1].q
    if (v.trim()) status = correct(q, v) ? 'solo' : 'wrong'
    run.exam.push({ q, v, ok: status === 'solo', status })
    run.results[i + 1] = status
  })
  if (run.exam.length) run.i = run.exam.length + 1
  run.examId = draft.examId
}
function submitQuiz(q, v, status) {
  run.results[run.i] = status
  run.exam.push({ q, v, ok: status === 'solo', status })
  run.draft.responses.push({ v, status })
  record(q.c, q.k, status, q.a, v, q.extra)
  actions.step(1)
}
const examDue = () => !!state.quizzes.exam || (state.log.length > 60 &&
  Date.now() - (state.exams.at(-1)?.t || 0) > 7 * DAY && UNIT.exam.steps().some(s => s.q))

/* ---------- error map: groups mistakes by what they have in common, then builds a repair session ---------- */
function family(c) {
  const p = c.split(':')
  if (p[0] === 'recital') return ['تجوید در بافت', 'recital']
  if (Object.hasOwn(series, p[0])) {
    const item = followUp(p[0], p[1])
    return item && [series[p[0]].name + ' • ' + item.title, p.slice(0, 2).join(':')]
  }
  if (p[0] === 'h' && p[2] === 'analysis') {
    const x = listeningItem(p[1])
    return x && family('syntax:' + x.analysis.focus)
  }
  if (p[0] === 'cv') return ['تشخیص هجاها', 'cv']
  if (p[0] === 'blend') return ['ترکیب صداها و روخوانی', 'blend']
  if (p[0] === 'tone' || p[0] === 'context') return ['لحن و موقعیت در عراقی', 'tone']
  if (p[0] === 'g') { const g = C.gram.find(x => x.id === p[1]); return g && ['دستور: ' + g.title, 'g:' + g.id] }
  return { study: ['مقایسهٔ شواهد', 'study'], p: ['تقابل صدای ' + p[1], 'p:' + p[1]], h: ['شنیدن گفتار آزاد', 'h'], d: ['شنیدن و ساختن جملهٔ بغدادی', 'd'], v: ['واژهٔ بغدادی', 'v'], w: ['روخوانی واژه', 'w'], q: ['واژهٔ قرآنی', 'q'], r: ['ریشه و وزن', 'r'], m: ['صرف فعل', 'm'], t: ['فهم متن', 't'], b: ['مقایسهٔ گونه‌ها', 'b'], j: ['تجوید', 'j'], z: ['تغییر جمله', 'z'] }[p[0]] || null
}
function weakSpots() {
  const F = {}
  for (const e of state.log) {
    if (!['solo', 'helped', 'fixed', 'wrong'].includes(e.s)) continue
    if (!hasReviewAudio(e.c + '#' + e.k)) continue
    if (e.noCard && !attempt(() => askCard(e.c + '#' + e.k))) continue
    const f = family(e.c); if (!f) continue
    const x = (F[f[1]] ||= { key: f[1], name: f[0], wrong: 0, all: 0, open: {}, why: {} })
    x.all++
    if (e.s === 'wrong') { x.wrong++; x.open[e.c + '#' + e.k] = e.t }
    // An unaided answer on a later day closes the gap; fixing it right away does not.
    else if (e.s === 'solo' && e.t - (x.open[e.c + '#' + e.k] ?? e.t) >= DAY) delete x.open[e.c + '#' + e.k]
    if (e.why) x.why[e.why] = (x.why[e.why] || 0) + 1
  }
  return Object.values(F).filter(x => Object.keys(x.open).length).sort((a, b) => (b.wrong + 1) / (b.all + 4) - (a.wrong + 1) / (a.all + 4))
}
UNIT.repair = {
  ids: () => [], info: () => ({ title: 'تعمیر خطا' }),
  steps(key) {
    const W = weakSpots(), list = key === 'all' ? W.slice(0, 3) : W.filter(x => x.key === key), out = []
    for (const x of list) {
      const g = x.key.startsWith('g:') && C.gram.find(y => 'g:' + y.id === x.key), ids = Object.keys(x.open).slice(-6)
      if (g) out.push({ title: g.title, html: '<p>' + esc(g.text) + '</p>' + g.tab.map(gramTable).join('') + '<p>حالا همان‌هایی که غلط شد، و چند تای دیگر از همین قاعده.</p>' })
      const more = g ? g.q.map((_, i) => 'g:' + g.id + ':' + i + '#' + g.q[i].k).filter(k => !ids.includes(k)).slice(0, 2) : []
      for (const id of [...ids, ...more]) { const q = attempt(() => askCard(id)); q && out.push({ title: esc(x.name), q }) }
    }
    return out.length ? out : [{ title: 'خطای بازی نداری', html: '<p>هر وقت چیزی غلط شود، اینجا جمع می‌شود.</p>' }]
  }
}
views.errors = () => {
  const W = weakSpots()
  return btn('← تمرین', 'go', ['practice'], 'quiet') + '<h1>نقشهٔ خطاهای من</h1><p>خطاها بر اساس موضوع کنار هم آمده‌اند. یک خطا وقتی بسته می‌شود که همان تمرین را دست‌کم ۲۴ ساعت بعد بدون کمک درست جواب بدهی.</p>' + (W.length ? btn('تمرین ترمیمی روی سه ضعف اول', 'open', ['repair', 'all'], 'primary big-btn') + W.map(x => { const why = Object.entries(x.why).sort((a, b) => b[1] - a[1])[0]; return '<div class="item"><div class="grow"><b>' + esc(x.name) + '</b><small>' + fa(x.wrong) + ' خطا در ' + fa(x.all) + ' پاسخ' + (why ? ' • بیشتر به گفتهٔ خودت: ' + esc(CAUSES[why[0]]) : '') + '</small><progress max="1" value="' + x.wrong / x.all + '"></progress></div>' + btn('تعمیر', 'open', ['repair', x.key]) + '</div>' }).join('') : '<p class="note">هنوز خطای بازی ثبت نشده است.</p>')
}

/* ---------- spoken recall after a delay ---------- */
function recallTurns(now = Date.now()) {
  const last = new Map()
  for (const entry of state.log) if (entry.c.startsWith('reply:')) last.set(entry.c, entry)
  const turns = []
  for (const d of C.dlg) {
    const learned = state.done['speak:' + d.id]?.[0]
    if (!learned || now - learned < DAY) continue
    for (let i = 1; i < d.lines.length; i++) {
      if (!lineClip(d, i - 1) || !lineClip(d, i) || d.lines[i][0] === d.lines[i - 1][0]) continue
      const id = 'reply:' + d.id + ':' + i
      const previous = last.get(id)
      const due = previous ? previous.t + (previous.g === 'روان' ? 7 : 1) * DAY : learned + DAY
      if (due <= now) turns.push({ d, i, id, due, retry: previous?.g === 'گیر' })
    }
  }
  return turns.sort((a, b) => Number(b.retry) - Number(a.retry) || a.due - b.due)
}
function recallCard() {
  const n = recallTurns().length
  return n ? card('پاسخ از حافظه', '<p>در گفت‌وگوهای روزهای قبل ' + fa(n) +
    ' نوبت برای پاسخ شفاهی داری. فقط صدای طرف مقابل را بشنو و با جملهٔ خودت جواب بده.</p>' +
    btn('تمرین گفتاری', 'go', ['reply'], 'primary')) : ''
}
views.reply = arg => {
  const turns = recallTurns()
  const examples = C.dlg.flatMap(d => d.lines.map((line, i) => ({ d, i }))
    .filter(({ i }) => i && lineClip(d, i - 1) && lineClip(d, i) && d.lines[i - 1][0] !== d.lines[i][0]))
  const n = clamp(Number.parseInt(arg, 10) || 0, 0, examples.length - 1)
  const { d, i, id } = turns[0] || examples[n]
  const question = d.lines[i - 1], answer = d.lines[i]
  const clip = lineClip(d, i - 1)
  return '<div class="speaking"><h1>نوبت تو</h1><div class="river"></div><small>' +
    (id ? 'پاسخ از حافظه · ' + fa(turns.length) + ' نوبت مانده' : 'تمرین آزاد · ' + fa(n + 1) + ' از ' + fa(examples.length)) +
    '</small><h2>' + esc(d.title) + '</h2><p>به ' + esc(question[0]) + ' گوش بده و به جای ' + esc(answer[0]) + ' جواب بده.</p>' +
    '<div class="player-line">' + btn(icon('play') + '<span class="sr">پخش</span>', 'hearTurn', [clip], 'say') +
    '<canvas width="440" height="96" aria-hidden="true" data-wave="' + clip + '"></canvas>' +
    '<select aria-label="سرعت پخش"><option value="1">۱×</option><option value="0.85">۰٫۸۵×</option><option value="0.7">۰٫۷×</option></select></div>' +
    recorder('', 'پاسخ از حافظه • ' + d.title) +
    '<details class="speech-help"><summary>نمایش راهنما</summary>' + ar(question[1]) + '<p>' + esc(question[2]) + '</p></details>' +
    btn('جواب دادم، مقایسه با نمونه', 'showReply', [], 'primary') +
    '<div hidden class="answer-model">' + ar(answer[1]) + '<p>' + esc(answer[2]) + '</p>' + say(lineClip(d, i)) +
    (id ? '<p>تکرار دقیق متن لازم نیست. توانستی منظورت را بدون راهنما برسانی؟</p><div class="row">' +
      btn('روان گفتم، مرور هفتهٔ بعد', 'rateReply', [id, 'روان'], 'primary free-reply') +
      btn('با کمک یا مکث، مرور فردا', 'rateReply', [id, 'گیر']) + '</div>' :
      btn('نمونهٔ بعد', 'go', ['reply', String((n + 1) % examples.length)], 'primary')) +
    '</div><p><small>عراقی آموزشی · DLI، ۱۹۸۳ · ضبط صدا اختیاری است.</small></p></div>'
}
after.reply = async () => {
  const cv = $('[data-wave]')
  const help = $('.speech-help')
  help.addEventListener('toggle', () => {
    if (help.open && $('.free-reply')) $('.free-reply').hidden = true
  })
  try {
    const samples = await pcm(await (await fetch(src(cv.dataset.wave))).arrayBuffer())
    if (!cv.isConnected) return
    const ctx = cv.getContext('2d')
    ctx.fillStyle = getComputedStyle(cv).color
    const peaks = Array.from({ length: 44 }, (_, i) => {
      let peak = 0
      for (let j = Math.floor(samples.length * i / 44); j < samples.length * (i + 1) / 44; j++) peak = Math.max(peak, Math.abs(samples[j]))
      return peak
    })
    const max = Math.max(...peaks, .01)
    peaks.forEach((v, i) => { const h = 6 + v / max * 88; ctx.fillRect(i * 10, 48 - h / 2, 6, h) })
  } catch { cv.hidden = true }
}
actions.hearTurn = async (clip, button) => {
  const el = button.closest('.speaking')
  if (await play(clip, { rate: +$('select', el).value })) el.dataset.heard = 'yes'
}
actions.showReply = b => {
  if (rec) return toast('اول ضبط را تمام کن.')
  if (!b.closest('.speaking').dataset.heard) return toast('اول تا پایان گوش بده.')
  b.hidden = true
  $('.answer-model').hidden = false
  $('.answer-model').scrollIntoView({ block: 'center' })
}
actions.rateReply = (id, rating) => {
  if (view !== 'reply' || !recallTurns().some(turn => turn.id === id)) return
  record(id, 'S', 'self', '', rating)
  go('reply')
}

/* ---------- live role-play ---------- */
actions.roleAfter = id => {
  run.roleAfter = id
  actions.step(1)
}
let scene = null
views.role = id => {
  const d = C.dlg.find(x => x.id === id), who = [...new Set(d.lines.map(l => l[0]))]
  return btn('← گفت‌وگوها', 'go', ['baghdad'], 'quiet') + '<h1>نقش‌آفرینی: ' + esc(d.title) + '</h1><p>' + esc(d.ctx) + '</p><p>طرف مقابل حرف می‌زند، تو فقط معنای جواب را به فارسی می‌بینی و باید پیش از تمام شدن نوار، بلند بگویی. اگر برش صوتی موجود باشد، بعد از پاسخ صدای گوینده را می‌شنوی. برای سطرهای دیگر متن را می‌بینی.</p><label><input type="checkbox" id="untimed"> بدون محدودیت زمان</label><div class="row">' + who.map(w => btn('من ' + esc(w) + ' هستم', 'scene', [id, w], 'primary')).join('') + '</div><div id="stage"></div>'
}
const pause = ms => new Promise(ok => setTimeout(ok, ms))
actions.scene = async (id, me) => {
  const d = C.dlg.find(x => x.id === id), mine = (scene = {}), box = () => $('#stage'), live = () => scene === mine && view === 'role' && box()
  stopAudio()
  const untimed = $('#untimed').checked
  box().setAttribute('aria-live', 'polite')
  for (const [i, l] of d.lines.entries()) {
    if (!live()) return
    const clip = lineClip(d, i)
    if (l[0] === me) {
      const sec = Math.max(3, Math.round(l[1].split(' ').length * 0.9))
      box().innerHTML = '<div class="hero turn"><small>نوبت تو</small><h2>' + esc(l[2]) + '</h2>' + (untimed ? '' : '<div class="timer"><i style="animation-duration:' + sec + 's"></i></div>') + btn('گفتم', 'said', [], 'primary') + '</div>'
      const said = new Promise(ok => (mine.said = ok))
      await (untimed ? said : Promise.race([pause(sec * 1000), said]))
      if (!live()) return
      box().innerHTML = '<div class="hero"><small>گوینده می‌گوید</small>' + ar(l[1]) + '<p>' + esc(l[2]) + '</p></div>'
    } else box().innerHTML = '<div class="hero"><small>' + esc(l[0]) + '</small>' + (clip ? '<h2>گوش کن…</h2>' : ar(l[1])) + '<details><summary>متن و معنا</summary>' + ar(l[1]) + '<p>' + esc(l[2]) + '</p></details></div>'
    const played = clip && await play(clip)
    if (!live()) return
    if (!played) {
      box().innerHTML = '<div class="hero"><small>' + esc(l[0]) + '</small>' + ar(l[1]) + '<p>' + esc(l[2]) + '</p></div>'
      await pause(1200 + l[1].length * 60)
    }
    await pause(500)
  }
  if (live()) box().innerHTML = '<div class="hero"><h2>چطور بود؟</h2><p>خودت داور باش؛ برنامه گفتارت را نمره نمی‌دهد.</p><div class="row">' + btn('روان گفتم', 'sceneDone', [id, 'روان'], 'primary') + btn('گیر کردم', 'sceneDone', [id, 'گیر'], '') + btn('دوباره', 'scene', [id, me], 'quiet') + '</div></div>'
}
actions.said = () => scene?.said?.()
actions.sceneDone = (id, how) => { record('role:' + id, 'S', 'self', '', how); toast('ثبت شد.'); go('baghdad') }

/* ---------- journal ---------- */
const TOPICS = ['خودت را معرفی کن: نام، شهر، کار.', 'امروز صبح چه خوردی؟', 'خانه‌ات را در سه جمله توصیف کن.', 'یک نفر از خانواده‌ات را معرفی کن.', 'دیروز کجا رفتی؟', 'فردا چه خواهی کرد؟', 'چه چیزی را دوست نداری و چرا؟', 'راه خانه تا کارت را توضیح بده.', 'یک آیه که خواندی را با واژه‌های خودت بگو.', 'یک گفت‌وگوی کوتاه در بازار بنویس.', 'اگر وقت داشتی چه می‌کردی؟', 'بهترین معلمی که داشتی که بود؟', 'خلاصهٔ آخرین درس دستور را به عربی بنویس.', 'یک خاطرهٔ کودکی.']
/** Only flags patterns that Persian speakers commonly carry over; silence is not proof of correctness. */
function lint(t) {
  const out = [], has = (r, m) => { const x = t.match(r); x && out.push([x[0].trim(), m]) }
  has(/\S*[پژ]\S*/, 'در نگارش فصیح، املای این واژهٔ احتمالیِ وام‌گرفته را بررسی کن.')
  has(/(^|\s)ال\S*[ًٌٍ](?=\s|$)/, '«ال» و تنوین با هم نمی‌آیند.')
  has(/(^|\s)هذا\s+(ال)?\S+ة(?=\s|$|[.،])/, 'اسمِ پایان‌یافته به ة معمولاً مؤنث است: هذه.')
  has(/(^|\s)عندي\s+\S+ًا?(?=\s|$)/, 'آنچه داری مبتداست و مرفوع می‌آید، نه منصوب.')
  has(/(^|\s)لم\s+[^أاتين\s]\S+ت(?=\s|$)/, 'بعد از لم فعل حال می‌آید، نه گذشته.')
  has(/(^|\s)(است|هست|را|که|از|برای)(?=\s|$)/, 'این واژه فارسی است.')
  has(/(ثلاثة|أربعة|خمسة|ستة|سبعة|ثمانية|تسعة|عشرة)\s+(كتاب|رجل|يوم|بيت|ولد|طالب)(?=\s|$)/, 'بعد از ۳ تا ۱۰ معدود جمع می‌آید.')
  has(/(?:^|\s)هذه\s+(?:ال)?(?:ولد|رجل|كتاب|بيت)(?=\s|$|[.،])/, 'برای اسم مذکر در مفرد معمولاً هذا می‌آید.')
  has(/(?:^|\s)(?:لن|لم)\s+(?:يكتبون|تكتبون|تكتبين|يذهبان|يذهبون)(?=\s|$|[.،])/, 'بعد از لن و لم نونِ افعال پنج‌گانه را حذف کن.')
  return out
}
views.journal = () => {
  const J = state.items.filter(x => x.kind === 'journal').reverse(), t = TOPICS[Math.floor(Date.now() / DAY) % TOPICS.length]
  return btn('← تمرین', 'go', ['practice'], 'quiet') + '<h1>دفتر روزانه</h1>' + card('موضوع امروز', '<p class="big-fa">' + esc(t) + '</p><p>دو تا پنج جمله کافی است. فصیح یا بغدادی، ولی یکی را نگه دار.</p><form data-do="saveJournal"><input type="hidden" name="t" value="' + esc(t) + '"><textarea name="v" class="ar" dir="rtl" required></textarea><button class="primary">ثبت</button></form><div id="lint"></div><h2>یا بگو</h2>' + recorder('', 'دفتر صوتی: ' + t)) + card('نوشته‌های من', J.map(x => '<div class="line"><small>' + new Date(x.t).toLocaleDateString('fa-IR') + ' • ' + esc(x.title) + '</small><div class="ar">' + esc(x.text) + '</div>' + btn('حذف', 'delItem', [x.id], 'quiet') + '</div>').join('') || '<p>هنوز چیزی ننوشته‌ای.</p>') + '<p><small>ضبط‌ها در آزمایشگاه تلفظ نگه داشته می‌شوند.</small></p>'
}
actions.saveJournal = f => {
  const v = f.get('v').trim(), L = lint(v)
  if (!v) return toast('اول جمله‌ات را بنویس.')
  state.items.push({ id: uid(), kind: 'journal', title: f.get('t'), text: v, t: Date.now() })
  record('journal', 'W', 'self', '', v); draw()
  $('#lint').innerHTML = '<div class="note"><b>ثبت شد.</b> ' + (L.length ? 'این‌ها را دوباره نگاه کن:<ul>' + L.map(x => '<li>' + ar(x[0]) + ' ' + esc(x[1]) + '</li>').join('') + '</ul>' : 'الگوی خطای رایجی پیدا نشد. این بررسی ساده است و درستی جمله را تأیید نمی‌کند.') + '</div>'
}

/* ---------- one concept in four varieties ---------- */
function bridgeQuestion(index) {
  const row = C.bridge[index]
  return { c: 'b:' + index, k: 'R', ask: '<p>این عبارت بغدادی با کدام تعبیر فصیح هم‌معناست؟</p>' + ar(row[2]),
    a: row[1], opts: distract(row[1], C.bridge.map(x => x[1]), 3, row[0]), optAr: true,
    why: row[0] + ' • ' + row[6], after: ar(row[3]) + ' ' + esc(row[4]) }
}
UNIT.bridge = {
  ids: () => [], info: () => ({ title: 'از بغدادی به فصیح' }),
  steps: () => shuffle(C.bridge.map((_, i) => i)).slice(0, 6).map(i => ({ title: 'معادل فصیح', q: bridgeQuestion(i) }))
}
const labBridge = () => btn('شش تمرین مقایسه‌ای', 'open', ['bridge', 'now'], 'primary') +  '<p>هر ردیف یک مفهوم است در گفتار بغداد، فصیح امروز، قرآن و ریشه.</p>' + C.bridge.map(x => { const [s, a] = x[4].split(':'); return '<section class="card four"><h2>' + esc(x[0]) + '</h2><div class="quad"><div><small>بغدادی</small>' + ar(x[2]) + '</div><div><small>فصیح</small>' + ar(x[1]) + '</div><div><small>قرآن • ' + SURA[s - 1] + ' ' + fa(a) + '</small>' + ar(x[3]) + '</div><div><small>ریشه</small>' + ar(rootLetters(x[5])) + '</div></div><p>' + esc(x[6]) + '</p>' + btn('آیه', 'go', ['quran', x[4]], 'quiet') + (roots().get(x[5]) ? btn('خانوادهٔ ریشه', 'go', ['lab', 'root/' + x[5]], 'quiet') : '') + '</section>' }).join('')

/* ---------- sentence builder: sound verbs only, so every form is regular ---------- */
const SAND = {
  verb: [['كتب', 'َ', 'ُ', 'نوشتن'], ['درس', 'َ', 'ُ', 'درس خواندن'], ['فهم', 'ِ', 'َ', 'فهمیدن'], ['فتح', 'َ', 'َ', 'باز کردن'], ['شرح', 'َ', 'َ', 'توضیح دادن']],
  who: [['أَنَا', 'من', 'أَ', '', 'ْتُ'], ['أَنْتَ', 'تو (مرد)', 'تَ', '', 'ْتَ'], ['أَنْتِ', 'تو (زن)', 'تَ', 'ي', 'ْتِ'], ['نَحْنُ', 'ما', 'نَ', '', 'ْنَا'], ['الطَّالِبُ', 'دانشجو (مرد)', 'يَ', '', 'َ'], ['الطَّالِبَةُ', 'دانشجو (زن)', 'تَ', '', 'َتْ'], ['الطُّلَّابُ', 'دانشجوها', 'يَ', 'و', 'ُوا']],
  time: [['past', 'گذشته'], ['now', 'حال'], ['fut', 'آینده'], ['lam', 'نفی گذشته (لَمْ)'], ['la', 'نفی حال (لَا)'], ['lan', 'نفی آینده (لَنْ)']],
  obj: [['الدَّرْسَ', 'درس را'], ['الْكِتَابَ', 'کتاب را'], ['الرِّسَالَةَ', 'نامه را']]
}
let sand = { verb: 0, who: 0, time: 0, obj: 0 }
function buildSentence({ verb, who, time, obj }) {
  const [r, p, q] = SAND.verb[verb], w = SAND.who[who], t = SAND.time[time][0], o = SAND.obj[obj][0], [a, b, c] = r
  const mood = t === 'lam' ? 'ْ' : t === 'lan' ? 'َ' : 'ُ', nun = 'now fut la'.includes(t)
  const end = w[3] === 'و' ? 'ُو' + (nun ? 'نَ' : 'ا') : w[3] === 'ي' ? 'ِي' + (nun ? 'نَ' : '') : mood
  const v = t === 'past' ? a + 'َ' + b + p + c + w[4] : { now: '', fut: 'سَ', lam: 'لَمْ ', la: 'لَا ', lan: 'لَنْ ' }[t] + w[2] + a + 'ْ' + b + q + c + end
  // A jussive sukun meets the article, so it is read with a helping kasra.
  const joined = t === 'lam' && !w[3] ? v.slice(0, -1) + 'ِ' : t === 'past' && w[4] === 'َتْ' ? v.slice(0, -1) + 'ِ' : v
  const liaison = joined !== v ? '؛ کسرهٔ آخر برای وصل به ال است' : ''
  const pro = who < 4, why = { past: 'فعل گذشته', now: 'فعل حال، مرفوع', fut: 'سَـ + فعل حال مرفوع: آینده', lam: 'لَمْ فعل حال را مجزوم و معنایش را گذشته می‌کند', la: 'لَا + فعل حال مرفوع', lan: 'لَنْ فعل حال را منصوب می‌کند' }[t]
  return { text: (pro ? '' : w[0] + ' ') + joined + ' ' + o, parts: [...(pro ? [] : [[w[0], 'مبتدا، مرفوع؛ خبرش جملهٔ فعلی است']]), [joined, why + liaison + (w[3] ? (nun ? '؛ نون نشانهٔ رفع است' : t === 'past' ? '' : '؛ نون افتاده است') : '') + (pro ? '؛ فاعل در خود فعل است' : '')], [o, 'مفعول، منصوب']] }
}
const labSand = () => {
  const s = buildSentence(sand), sel = (k, t, f) => '<label>' + t + '<select data-change="sand" data-k="' + k + '">' + SAND[k].map((x, i) => '<option value="' + i + '" ' + (i === sand[k] ? 'selected' : '') + '>' + f(x) + '</option>').join('') + '</select></label>'
  return '<p>یک جزء را عوض کن و ببین چه چیزهایی در جمله تغییر می‌کند.</p><div class="sandbox">' + sel('who', 'چه کسی', x => x[1]) + sel('verb', 'فعل', x => x[3]) + sel('time', 'زمان و نفی', x => x[1]) + sel('obj', 'چه چیزی', x => x[1]) + '</div><section class="hero center">' + ar(s.text) + translit(s.text) + '</section><table>' + s.parts.map(x => '<tr><td class="ar">' + esc(x[0]) + '</td><td>' + esc(x[1]) + '</td></tr>').join('') + '</table><p><small>در متن فصیح اگر فعل پیش از فاعل بیاید مفرد می‌ماند: كَتَبَ الطُّلَّابُ. اینجا فاعل را جلو آورده‌ایم.</small></p>'
}
changes.sand = (v, e) => { sand[e.dataset.k] = +v; draw() }
