'use strict'
/* Points, exams, error repair, live role-play, journal, sentence builder, one concept in four varieties. */
const xpOf = log => log.reduce((n, e) => n + ({ solo: 10, helped: 5, fixed: 5, self: 5 }[e.s] || 0), 0)
const xpToday = () => xpOf(state.log.filter(e => e.t > Date.now() - DAY && today(e.t) === today()))
const GOAL = () => (state.set.busy ? 80 : 250)
/** One free day a week does not break a streak: the study plan itself is six days. */
function streak() {
  let n = 0, gap = 0, t = Date.now()
  if (!state.sessions[today(t)]) t -= DAY
  for (; ; t -= DAY) { if (state.sessions[today(t)]) { n++; if (n % 6 === 0) gap = 0 } else if (++gap > 1 || !n) return n }
}

/* ---------- exams: one attempt, no feedback until the end, never turned into review cards ---------- */
const asExam = q => ({ ...q, exam: true, why: q.why, extra: { ...q.extra, unseen: true, noCard: true } })
const examStep = (q, title) => q && { title, q: asExam(q) }
const attempt = f => { try { return f() } catch { return null } }
function examResult() {
  const by = {}
  for (const x of run.exam) { const s = (by[x.q.k] ||= [0, 0]); s[1]++; x.ok && s[0]++ }
  return by
}
const answers = () => '<details><summary>پاسخ‌ها</summary>' + run.exam.map(x => '<div class="line">' + x.q.ask + '<p>' + (x.ok ? '✓' : '✕ پاسخ تو: ' + esc(x.v || 'نمی‌دانم')) + '</p>' + ar(x.q.a) + '<small>' + esc(x.q.why || '') + '</small></div>').join('') + '</details>'
const table = by => '<table><tr><th>مهارت</th><th>درست</th><th>پرسش</th></tr>' + Object.entries(by).map(([k, s]) => '<tr><td>' + SKILLS[k] + '</td><td>' + fa(s[0]) + '</td><td>' + fa(s[1]) + '</td></tr>').join('') + '</table>'

const gramAt = lev => C.gram.filter(g => g.level === lev)
const PLACE = [
  { name: 'روخوانی', units: () => C.read.map(r => 'read:' + r.id), qs: () => [5, 9, 12].map(i => { const r = C.read[Math.min(i, C.read.length - 1)]; return askWord(r.words[0], 'R', r) }) },
  { name: 'دستور پایه', units: () => gramAt('L0').map(g => 'gram:' + g.id), qs: () => ['3', '7', '5'].map((id, i) => askGram(gramAt('L0').find(g => g.id === id) || gramAt('L0')[i], 0)) },
  { name: 'دستور میانی', units: () => gramAt('L1').map(g => 'gram:' + g.id), qs: () => ['9', '12', '26', '14'].map((id, i) => askGram(gramAt('L1').find(g => g.id === id) || gramAt('L1')[i], 0)) },
  { name: 'بغدادی، گفت‌وگوهای نخست', units: () => C.dlg.slice(0, 4).map(d => 'speak:' + d.id), qs: () => C.dlg.slice(0, 4).map(d => askVocab(allVocab().find(x => x.d === d), 'R')) }]
UNIT.place = {
  ids: () => [], info: () => ({ title: 'تعیین سطح' }),
  steps() {
    const out = [{ title: 'از کجا شروع کنیم؟', html: '<p>چهارده پرسش کوتاه. حدس نزن؛ اگر بلد نیستی «نمی‌دانم» بزن. درس‌های بخشی که همه را درست جواب بدهی کنار گذاشته می‌شود و هر وقت خواستی باز هم در نقشه هست.</p>' }]
    PLACE.forEach((p, n) => p.qs().forEach(q => { const s = examStep(q, p.name); s.q.part = n; out.push(s) }))
    out.push({ title: 'نتیجه', html: () => {
      const pass = PLACE.map((p, n) => { const r = run.exam.filter(x => x.q.part === n); return r.length > 1 && r.every(x => x.ok) })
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
    const doneG = C.gram.filter(g => state.done['gram:' + g.id]), doneD = C.dlg.filter(d => state.done['speak:' + d.id]), V = allVocab().filter(x => doneD.includes(x.d))
    const out = UNIT.transfer.steps().filter(s => s.q).map(s => examStep(s.q, s.title))
    shuffle(C.listen.filter(x => !state.done['listen:' + x.id])).sort((a, b) => a.level - b.level).slice(0, 6).slice(0, doneD.length > 1 ? 3 : 0).forEach(x => out.push(examStep(askHeard(x, 'q'), 'صدای تازه')))
    shuffle(doneG.flatMap(g => g.q.map((_, i) => [g, i]))).slice(0, 5).forEach(([g, i]) => out.push(examStep(attempt(() => askGram(g, i)), 'دستور')))
    shuffle(V).slice(0, 4).forEach((x, i) => out.push(examStep(askVocab(x, i % 2 ? 'S' : 'R'), 'بغدادی')))
    const qs = out.filter(Boolean)
    if (qs.length < 6) return [{ title: 'هنوز زود است', html: '<p>بعد از چند درس، اینجا هر هفته با متن و صدایی که ندیده‌ای سنجیده می‌شوی.</p>' }]
    return [{ title: 'آزمون هفتگی', html: '<p>' + fa(qs.length) + ' پرسش، بدون راهنما و با یک بار پاسخ. بخشی از متن‌ها و صداها تازه است. نتیجه را در پایان می‌بینی.</p>' }, ...qs, { title: 'نتیجه', html: () => {
      const by = examResult(), last = state.exams.filter(e => e.id !== run.examId).at(-1)
      if (!run.examId) { run.examId = Date.now(); state.exams.push({ t: run.examId, id: run.examId, by }); save() }
      const sum = b => Object.values(b).reduce((a, s) => [a[0] + s[0], a[1] + s[1]], [0, 0]), now = sum(by)
      return '<p class="big-fa"><b>' + fa(now[0]) + '</b> درست از ' + fa(now[1]) + '</p>' + table(by) + (last ? '<p><small>آزمون پیشین: ' + fa(sum(last.by)[0]) + ' از ' + fa(sum(last.by)[1]) + '. پرسش‌ها یکی نیستند، پس این مقایسه تقریبی است.</small></p>' : '') + answers()
    } }]
  }
}
const examDue = () => state.log.length > 60 && Date.now() - (state.exams.at(-1)?.t || 0) > 7 * DAY

/* ---------- error map: groups mistakes by what they have in common, then builds a repair session ---------- */
function family(c) {
  const p = c.split(':')
  if (p[0] === 'g') { const g = C.gram.find(x => x.id === p[1]); return g && ['دستور: ' + g.title, 'g:' + g.id] }
  return { p: ['تقابل صدای ' + p[1], 'p:' + p[1]], h: ['شنیدن گفتار آزاد', 'h'], d: ['شنیدن و ساختن جملهٔ بغدادی', 'd'], v: ['واژهٔ بغدادی', 'v'], w: ['روخوانی واژه', 'w'], q: ['واژهٔ قرآنی', 'q'], r: ['ریشه و وزن', 'r'], m: ['صرف فعل', 'm'], t: ['فهم متن', 't'] }[p[0]] || null
}
function weakSpots() {
  const F = {}
  for (const e of state.log.slice(-1500)) {
    if (!['solo', 'helped', 'fixed', 'wrong'].includes(e.s)) continue
    const f = family(e.c); if (!f) continue
    const x = (F[f[1]] ||= { key: f[1], name: f[0], wrong: 0, all: 0, open: {}, why: {} })
    x.all++
    if (e.s === 'wrong') { x.wrong++; x.open[e.c + '#' + e.k] = e.t }
    // An unaided answer on a later day closes the gap; fixing it right away does not.
    else if (e.s === 'solo' && e.t - (x.open[e.c + '#' + e.k] || e.t) > DAY / 3) delete x.open[e.c + '#' + e.k]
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
  return btn('← تمرین', 'go', ['practice'], 'quiet') + '<h1>نقشهٔ خطاهای من</h1><p>خطاها بر اساس علت مشترکشان کنار هم آمده‌اند. یک خطا وقتی بسته می‌شود که همان را در زمان دیگری بدون کمک درست جواب بدهی.</p>' + (W.length ? btn('تمرین ترمیمی روی سه ضعف اول', 'open', ['repair', 'all'], 'primary big-btn') + W.map(x => { const why = Object.entries(x.why).sort((a, b) => b[1] - a[1])[0]; return '<div class="item"><div class="grow"><b>' + esc(x.name) + '</b><small>' + fa(x.wrong) + ' خطا در ' + fa(x.all) + ' پاسخ' + (why ? ' • بیشتر به گفتهٔ خودت: ' + CAUSES[why[0]] : '') + '</small><progress max="1" value="' + x.wrong / x.all + '"></progress></div>' + btn('تعمیر', 'open', ['repair', x.key]) + '</div>' }).join('') : '<p class="note">هنوز خطای بازی ثبت نشده است.</p>')
}

/* ---------- live role-play ---------- */
let scene = null
views.role = id => {
  const d = C.dlg.find(x => x.id === id), who = [...new Set(d.lines.map(l => l[0]))]
  return btn('← گفت‌وگوها', 'go', ['baghdad'], 'quiet') + '<h1>نقش‌آفرینی: ' + esc(d.title) + '</h1><p>' + esc(d.ctx) + '</p><p>طرف مقابل حرف می‌زند، تو فقط معنای جواب را به فارسی می‌بینی و باید پیش از تمام شدن نوار، بلند بگویی. بعد جملهٔ گوینده را می‌شنوی.</p><div class="row">' + who.map(w => btn('من ' + esc(w) + ' هستم', 'scene', [id, w], 'primary')).join('') + '</div><div id="stage"></div>'
}
const pause = ms => new Promise(ok => setTimeout(ok, ms))
actions.scene = async (id, me) => {
  const d = C.dlg.find(x => x.id === id), mine = (scene = {}), box = () => $('#stage'), live = () => scene === mine && view === 'role' && box()
  stopAudio()
  for (const [i, l] of d.lines.entries()) {
    if (!live()) return
    const clip = lineClip(d, i)
    if (l[0] === me) {
      const sec = Math.max(3, Math.round(l[1].split(' ').length * 0.9))
      box().innerHTML = '<div class="hero turn"><small>نوبت تو</small><h2>' + esc(l[2]) + '</h2><div class="timer"><i style="animation-duration:' + sec + 's"></i></div>' + btn('گفتم', 'said', [], 'primary') + '</div>'
      await Promise.race([pause(sec * 1000), new Promise(ok => (mine.said = ok))])
      if (!live()) return
      box().innerHTML = '<div class="hero"><small>گوینده می‌گوید</small>' + ar(l[1]) + '<p>' + esc(l[2]) + '</p></div>'
    } else box().innerHTML = '<div class="hero"><small>' + esc(l[0]) + '</small>' + (clip ? '<h2>گوش کن…</h2>' : ar(l[1])) + '<details><summary>متن و معنا</summary>' + ar(l[1]) + '<p>' + esc(l[2]) + '</p></details></div>'
    if (clip) await play(clip); else await pause(1200 + l[1].length * 60)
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
  has(/\S*[پژ]\S*/, 'پ و ژ در عربی نیست.')
  has(/(^|\s)ال\S*[ًٌٍ](?=\s|$)/, '«ال» و تنوین با هم نمی‌آیند.')
  has(/(^|\s)هذا\s+(ال)?\S+ة(?=\s|$|[.،])/, 'اسمِ پایان‌یافته به ة معمولاً مؤنث است: هذه.')
  has(/(^|\s)عندي\s+\S+ًا?(?=\s|$)/, 'آنچه داری مبتداست و مرفوع می‌آید، نه منصوب.')
  has(/(^|\s)لم\s+[^أاتين\s]\S+ت(?=\s|$)/, 'بعد از لم فعل حال می‌آید، نه گذشته.')
  has(/(^|\s)(است|هست|را|که|از|به|در|برای)(?=\s|$)/, 'این واژه فارسی است.')
  has(/(ثلاثة|أربعة|خمسة|ستة|سبعة|ثمانية|تسعة|عشرة)\s+(كتاب|رجل|يوم|بيت|ولد|طالب)(?=\s|$)/, 'بعد از ۳ تا ۱۰ معدود جمع می‌آید.')
  return out
}
views.journal = () => {
  const J = state.items.filter(x => x.kind === 'journal').reverse(), t = TOPICS[Math.floor(Date.now() / DAY) % TOPICS.length]
  return btn('← تمرین', 'go', ['practice'], 'quiet') + '<h1>دفتر روزانه</h1>' + card('موضوع امروز', '<p class="big-fa">' + esc(t) + '</p><p>دو تا پنج جمله کافی است. فصیح یا بغدادی، ولی یکی را نگه دار.</p><form data-do="saveJournal"><input type="hidden" name="t" value="' + esc(t) + '"><textarea name="v" class="ar" dir="rtl" required></textarea><button class="primary">ثبت</button></form><div id="lint"></div><h2>یا بگو</h2>' + recorder('', 'دفتر صوتی: ' + t)) + card('نوشته‌های من', J.map(x => '<div class="line"><small>' + new Date(x.t).toLocaleDateString('fa-IR') + ' • ' + esc(x.title) + '</small><div class="ar">' + esc(x.text) + '</div>' + btn('حذف', 'delItem', [x.id], 'quiet') + '</div>').join('') || '<p>هنوز چیزی ننوشته‌ای.</p>') + '<p><small>ضبط‌ها در آزمایشگاه تلفظ نگه داشته می‌شوند.</small></p>'
}
actions.saveJournal = f => {
  const v = f.get('v').trim(), L = lint(v)
  state.items.push({ id: uid(), kind: 'journal', title: f.get('t'), text: v, t: Date.now() })
  record('journal', 'W', 'self', '', v); draw()
  $('#lint').innerHTML = '<div class="note"><b>ثبت شد.</b> ' + (L.length ? 'این‌ها را دوباره نگاه کن:<ul>' + L.map(x => '<li>' + ar(x[0]) + ' ' + esc(x[1]) + '</li>').join('') + '</ul>' : 'الگوی خطای رایجی پیدا نشد. این بررسی ساده است و درستی جمله را تأیید نمی‌کند.') + '</div>'
}

/* ---------- one concept in four varieties ---------- */
const labBridge = () => '<p>هر ردیف یک مفهوم است در گفتار بغداد، فصیح امروز، قرآن و ریشه.</p>' + C.bridge.map(x => { const [s, a] = x[4].split(':'); return '<section class="card four"><h2>' + esc(x[0]) + '</h2><div class="quad"><div><small>بغدادی</small>' + ar(x[2]) + '</div><div><small>فصیح</small>' + ar(x[1]) + '</div><div><small>قرآن • ' + SURA[s - 1] + ' ' + fa(a) + '</small>' + ar(x[3]) + '</div><div><small>ریشه</small>' + ar(rootLetters(x[5])) + '</div></div><p>' + esc(x[6]) + '</p>' + btn('آیه', 'go', ['quran', x[4]], 'quiet') + (roots().get(x[5]) ? btn('خانوادهٔ ریشه', 'go', ['lab', 'root/' + x[5]], 'quiet') : '') + '</section>' }).join('')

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
  const pro = who < 4, why = { past: 'فعل گذشته', now: 'فعل حال، مرفوع', fut: 'سَـ + فعل حال مرفوع: آینده', lam: 'لَمْ فعل حال را مجزوم و معنایش را گذشته می‌کند', la: 'لَا + فعل حال مرفوع', lan: 'لَنْ فعل حال را منصوب می‌کند' }[t]
  return { text: (pro ? '' : w[0] + ' ') + joined + ' ' + o, parts: [...(pro ? [] : [[w[0], 'مبتدا، مرفوع؛ خبرش جملهٔ فعلی است']]), [joined, why + (w[3] ? (nun ? '؛ نون نشانهٔ رفع است' : t === 'past' ? '' : '؛ نون افتاده است') : '') + (pro ? '؛ فاعل در خود فعل است' : '')], [o, 'مفعول، منصوب']] }
}
const labSand = () => {
  const s = buildSentence(sand), sel = (k, t, f) => '<label>' + t + '<select data-change="sand" data-k="' + k + '">' + SAND[k].map((x, i) => '<option value="' + i + '" ' + (i === sand[k] ? 'selected' : '') + '>' + f(x) + '</option>').join('') + '</select></label>'
  return '<p>یک جزء را عوض کن و ببین چه چیزهایی در جمله تغییر می‌کند.</p><div class="sandbox">' + sel('who', 'چه کسی', x => x[1]) + sel('verb', 'فعل', x => x[3]) + sel('time', 'زمان و نفی', x => x[1]) + sel('obj', 'چه چیزی', x => x[1]) + '</div><section class="hero center">' + ar(s.text) + translit(s.text) + '</section><table>' + s.parts.map(x => '<tr><td class="ar">' + esc(x[0]) + '</td><td>' + esc(x[1]) + '</td></tr>').join('') + '</table><p><small>در متن فصیح اگر فعل پیش از فاعل بیاید مفرد می‌ماند: كَتَبَ الطُّلَّابُ. اینجا فاعل را جلو آورده‌ایم.</small></p>'
}
changes.sand = (v, e) => { sand[e.dataset.k] = +v; draw() }
