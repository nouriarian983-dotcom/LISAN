'use strict'
const SURA = 'الفاتحة البقرة آل_عمران النساء المائدة الأنعام الأعراف الأنفال التوبة يونس هود يوسف الرعد إبراهيم الحجر النحل الإسراء الكهف مريم طه الأنبياء الحج المؤمنون النور الفرقان الشعراء النمل القصص العنكبوت الروم لقمان السجدة الأحزاب سبأ فاطر يس الصافات ص الزمر غافر فصلت الشورى الزخرف الدخان الجاثية الأحقاف محمد الفتح الحجرات ق الذاريات الطور النجم القمر الرحمن الواقعة الحديد المجادلة الحشر الممتحنة الصف الجمعة المنافقون التغابن الطلاق التحريم الملك القلم الحاقة المعارج نوح الجن المزمل المدثر القيامة الإنسان المرسلات النبأ النازعات عبس التكوير الانفطار المطففين الانشقاق البروج الطارق الأعلى الغاشية الفجر البلد الشمس الليل الضحى الشرح التين العلق القدر البينة الزلزلة العاديات القارعة التكاثر العصر الهمزة الفيل قريش الماعون الكوثر الكافرون النصر المسد الإخلاص الفلق الناس'.split(' ').map(s => s.replace('_', ' '))
const ICON = {
  speaker: 'M4 9h4l5-5v16l-5-5H4zM16 8q4 4 0 8M19 5q7 7 0 14',
  silent: 'M4 9h4l5-5v16l-5-5H4zM16 9l6 6M22 9l-6 6',
  check: 'M4 12l5 5L20 6', retry: 'M4 5v6h6M4 11a8 8 0 1 1 2 7',
  home: 'M3 11 12 4l9 7v9h-6v-6H9v6H3z', practice: 'M4 5h7v7H4zM13 5h7v7h-7zM4 14h7v6H4zM13 14h7v6h-7z', quran: 'M12 6C9 4 6 4 3 5v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1zM12 6v14',
  library: 'M5 4h4v16H5zM10 4h4v16h-4zM15.5 5l3.8-1 3 15-3.800 1z', me: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-5 4-7 8-7s8 2 8 7z',
  speak: 'M4 5h16v11h-8l-5 4v-4H4z', listen: 'M5 14v-2a7 7 0 0 1 14 0v2M4 14h4v6H4zM16 14h4v6h-4z', read: 'M4 19 9 6l5 13M6 15h6M16 9h5M18.500 9v10', sura: 'M12 6C9 4 6 4 3 5v14c3-1 6-1 9 1 3-2 6-2 9-1V5c-3-1-6-1-9 1zM12 6v14',
  gram: 'M4 6h6v5H4zM14 6h6v5h-6zM9 15h6v5H9zM7 11v2h10v-2M12 13v2', root: 'M12 21v-9M12 14c-5 0-7-3-7-8 5 0 7 3 7 8zM12 12c0-4 2-7 7-7 0 5-2 7-7 7z', text: 'M6 3h9l4 4v14H6zM9 11h7M9 15h7', verb: 'M5 12a7 7 0 0 1 12-5l2 2M19 4v5h-5M19 12a7 7 0 0 1-12 5l-2-2M5 20v-5h5',
  review: 'M12 7v5l4 2M12 3a9 9 0 1 0 .1 0z', exam: 'M5 4h14v17H5zM9 3h6v3H9zM8 13l3 3 5-6', repair: 'M14 6a4 4 0 0 0 5 5l-9 9-4-4 9-9z', journal: 'M5 20l1-5L16 5l4 4L10 19z', tutor: 'M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2z', sound: 'M4 10v4M8 6v12M12 3v18M16 7v10M20 10v4', settings: 'M4 7h10M18 7h2M4 17h2M10 17h10M16 5v4M8 15v4' }
const icon = k => k === 'read' ? '<span class="ic glyph" aria-hidden="true">ع</span>' : '<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="' + (ICON[k] || ICON[series[k]?.icon] || ICON.practice) + '"/></svg>'
const NAV = [['home', 'خانه', 'الرئيسية'], ['practice', 'تمرین', 'التدريب'], ['quran', 'قرآن', 'القرآن'], ['library', 'کتابخانه', 'المكتبة'], ['me', 'من', 'أنا']]
const PARENT = { goals: 'home', reply: 'practice', baghdad: 'practice', shadow: 'practice', role: 'practice', gram: 'practice', heard: 'practice', lab: 'practice', errors: 'practice', journal: 'practice', tutor: 'practice', progress: 'me', settings: 'me', done: 'home' }
const views = {}, after = {}
let view = 'home', viewArg = null

function go(name, arg = null, keep) {
  if (name === 'run' && view === 'run') tickStudy()
  else pauseStudy()
  $('#sheet').close()
  if (view === 'role') { scene?.said?.(); scene = null }
  stopAudio(); stopRecording()
  view = name; viewArg = arg
  startStudy()
  if (!['run', 'done'].includes(name)) history.replaceState(null, '', '#' + name + (arg != null && typeof arg !== 'object' ? '/' + encodeURIComponent(arg) : ''))
  draw()
  if (!keep) {
    scrollTo(0, 0)
    if (!$('#app').contains(document.activeElement)) $('#app').focus({ preventScroll: true })
  }
}
// Keep vocalized examples inside Persian explanations in one shaping run.
function typesetExamples(container) {
  const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT)
  const nodes = []
  while (walker.nextNode()) {
    const node = walker.currentNode
    if (/[\u064b-\u0652]/.test(node.data) && !node.parentElement.closest('.ar,.marked-ar,textarea,select,svg,[contenteditable]')) nodes.push(node)
  }
  for (const node of nodes) {
    const parts = node.data.split(/([\u0621-\u065f\u0670-\u06d3]*[\u064b-\u0652][\u0621-\u065f\u0670-\u06d3]*)/g)
    node.replaceWith(...parts.map((part, i) => {
      if (i % 2 === 0) return part
      const word = document.createElement('span')
      word.className = 'marked-ar'
      word.lang = 'ar'
      word.textContent = part
      return word
    }))
  }
}
function draw() {
  document.documentElement.dataset.theme = state.set.dark == null ? '' : state.set.dark ? 'dark' : 'light'
  document.body.classList.toggle('running', view === 'run')
  document.body.dataset.lesson = view === 'run' ? run?.kind || '' : ''
  document.documentElement.style.fontSize = state.set.font + 'px'
  $('#nav').innerHTML = NAV.map(([v, f, a]) => btn(icon(v) + '<span>' + (state.set.arabic ? a : f) + '</span>', 'go', [v], (PARENT[view] || view) === v ? 'on' : '')).join('')
  $('#nav .on')?.setAttribute('aria-current', 'page')
  $('#app').innerHTML = view === 'run' ? runView() : (views[view] || home)(viewArg)
  $$('canvas[data-trace]').forEach(tracer)
  after[view]?.(viewArg)
  typesetExamples($('#app'))
}
actions.go = (v, a) => go(v, a instanceof Element ? null : a)
const card = (title, body, cls = '') => `<section class="card ${cls}">${title ? '<h2>' + title + '</h2>' : ''}${body}</section>`

/* ---------- home ---------- */
const ring = p => '<span class="ring" style="--p:' + Math.round(clamp(p, 0, 1) * 100) + '%"></span>'
function home() {
  const P = plan(), last = state.log.at(-1), away = last ? Math.floor((Date.now() - last.t) / DAY) : 0, xp = xpToday(), goal = GOAL()
  const next = P[0], first = !state.log.length, days = [...Array(7)].filter((_, i) => state.sessions[localDay(-i)]).length
  const hello = first ? 'از صفرِ صفر شروع می‌کنیم. لازم نیست چیزی بلد باشی.' : away > 3 ? fa(away) + ' روز نبودی. چیزی از دست نرفته؛ با موارد رو به فراموشی شروع می‌کنیم.' : days >= 6 ? 'شش روز این هفته را کار کردی. امروز می‌تواند فقط مرور باشد.' : ''
  const row = a => { const done = (state.done[a.kind + ':' + a.id] || []).some(t => today(t) === today()); return '<div class="item" style="--c:' + TRACKS[a.track].color + '"><span class="dot">' + icon(a.kind) + '</span><div class="grow"><b>' + esc(UNIT[a.kind].info(a.id).title) + '</b><small>' + TRACKS[a.track].name + ' • ' + fa(a.min) + ' دقیقه</small></div>' + (done ? '✓' : btn(a.resume ? 'ادامه' : 'شروع', 'open', [a.kind, a.id])) + '</div>' }
  const used = Object.values(timeBudget()).reduce((n, m) => n + m, 0)
  const limit = dailyLimit()
  const active = ['place', 'exam'].filter(k => state.quizzes[k]?.responses.length)
  const unfinished = Object.keys(state.attempts).filter(key =>
    state.pos[key] > 0 && !P.some(a => a.kind + ':' + a.id === key))
  const continuing = unfinished.length ? '<details class="card"><summary>درس‌های نیمه‌کاره • ' +
    fa(unfinished.length) + '</summary>' + unfinished.map(key => {
      const [kind, id] = key.split(':')
      return unitRow(kind, id, fa(Object.keys(state.attempts[key].results).length) + ' پاسخ ثبت‌شده')
    }).join('') + '</details>' : ''
  const resume = active.map(k => {
    const q = state.quizzes[k]
    return '<div class="item"><span class="dot">' + icon('exam') + '</span><div class="grow"><b>' + UNIT[k].info().title +
      '</b><small>' + fa(q.responses.length) + ' پاسخ از ' + fa(q.questions.length) + '</small></div>' + btn('ادامه', 'open', [k, 'now']) + '</div>'
  }).join('')
  return '<h1 class="sr">' + (state.set.arabic ? 'أهلًا وسهلًا' : 'خانه') + '</h1><div class="stats"><div><b>' + fa(streak()) + '</b><small>روز متوالی مطالعه</small></div><div class="goal">' + ring(xp / goal) + '<span><b>' + fa(xp) + '</b><small>از ' + fa(goal) + ' امتیاز امروز</small></span></div><div><b>' + fa(dueCards().length) + '</b><small>آمادهٔ مرور</small></div></div>' +
  resume + Object.entries(state.quizzes).filter(([k]) => k.startsWith('checkpoint:')).map(([k, d]) =>
    btn('ادامهٔ ' + UNIT.checkpoint.info(k.slice(11)).title + ' • ' + fa(d.responses.length) + ' پاسخ', 'open', ['checkpoint', k.slice(11)])).join('') + '<div class="dashboard">' +
  goalHome() + (next ? '<section class="hero lead"><div class="hero-icon">' + icon(next.kind) + '</div><small>' + (first ? 'درس اول' : 'قدم بعدی') + ' • حدود ' + fa(next.min) + ' دقیقه' + '</small><h2>' + esc(UNIT[next.kind].info(next.id).title) + '</h2><p>' + (first ? esc(next.why) : hello || esc(next.why)) + '</p><div class="row">' + btn(next.resume ? 'ادامه' : 'شروع', 'open', [next.kind, next.id], 'primary big-btn') + (first ? btn('کمی بلدم، سطحم را بسنج', 'open', ['place', 'now'], 'quiet') : '') + '</div></section>' : card('تمرین آزاد', '<p>با زمان باقی‌مانده می‌توانی درسی را به انتخاب خودت مرور کنی.</p>' + btn('انتخاب تمرین', 'go', ['practice'], 'primary'))) +
  (examDue() && !active.includes('exam') ? '<div class="item" style="--c:var(--gold)"><span class="dot">' + icon('exam') + '</span><div class="grow"><b>آزمون هفتگی آماده است</b><small>با تمرین‌های درس‌های گذشته</small></div>' + btn('شروع', 'open', ['exam', 'now']) + '</div>' : '') +
  '<details class="today" open><summary><b>برنامهٔ امروز</b> <small>' + fa(used) + ' از ' + fa(limit) + ' دقیقهٔ تقریبی</small></summary>' + (limit ? '<progress aria-label="زمان تقریبی تمرین" value="' + Math.min(used, limit) + '" max="' + limit + '"></progress>' : '') + (P.length ? P.map(row).join('') : '<p>برای زمان باقی‌مانده درس دیگری پیشنهاد نشده. می‌توانی آزادانه تمرین کنی.</p>') + btn(state.set.busy ? 'برنامهٔ کامل' : 'امروز وقت کم دارم', 'busy', [], 'quiet') + '</details></div>' + continuing + path()
}
views.home = home
actions.busy = () => { state.set.busy = !state.set.busy; save(); draw() }
views.done = a => '<section class="hero finish"><span class="medal">' + (a.incomplete ? '…' : '✓') + '</span><h1>' + (a.incomplete ? 'هنوز تمرین بی‌پاسخ داری' : 'تمام شد') + '</h1><p>' + esc(a.title) + '</p>' + (a.flagged ? '<p>' + fa(a.flagged) + ' پرسش را اشکال‌دار زدی. از آمار پاسخ‌ها کنار رفتند و برای بازبینی باز مانده‌اند.</p>' : '') + (a.all ? '<div class="stats"><div><b>' + fa(a.xp) + '</b><small>امتیاز</small></div><div><b>' + fa(a.solo) + ' از ' + fa(a.all) + '</b><small>درست، بدون کمک</small></div></div>' : '') + (a.next ? btn((a.incomplete ? 'ادامهٔ ' : 'بعدی: ') + esc(UNIT[a.next.kind].info(a.next.id).title), 'open', [a.next.kind, a.next.id], 'primary big-btn') : '<p>برنامهٔ امروز تمام شد.</p>') + btn('خانه', 'go', ['home'], 'quiet') + '</section>' + (a.incomplete ? '' : linkedLessons(a.key))

/* ---------- path ---------- */
const short = k => k[0] === 'verb' ? UNIT.verb.info(k[1]).title : UNIT[k[0]].info(k[1]).title.replace(/^[^•]*• /, '')
function path() {
  const S = STAGES(), pending = state.set.gates && nextCheck()
  const cur = pending ? +pending.level[1] : S.findIndex(x => x[2].some(u => !did(u.join(':'))))
  return goalHome() + '<div class="row"><h2 class="grow">نقشهٔ مسیر</h2>' + btn('پیدا کردن درس', 'go', ['practice', 'search'], 'quiet') + '</div>' + S.map(([l, t, U], n) => {
    const n1 = U.filter(u => state.done[u.join(':')]).length
    const skipped = U.filter(u => state.skip[u.join(':')] && !state.done[u.join(':')]).length
    const at = U.findIndex(u => !did(u.join(':')) && (!pending || topicOf.get(u.join(':')) === pending))
    const nodes = U.map((u, i) => {
      const key = u.join(':')
      const status = state.done[key] ? 'ok' : state.skip[key] ? 'pass' : i === at && n === cur ? 'now' : ''
      const label = { pass: 'تعیین سطح', ok: 'تکمیل شد', now: 'گام بعد' }[status]
      const topic = topicOf.get(key)
      const locked = blockAfter(topic, pending) && !did(key) && !state.attempts[key]
      const hint = locked ? 'در انتظار قبولی' : state.pos[key] ? 'نیمه‌کاره' : label
      const chapter = topic.id === key ? '<h3>' + esc(topic.title) + '</h3>' : ''
      const content = '<span class="disc">' + icon(u[0]) + '</span><span class="cap">' + esc(short(u)) +
        (hint ? '<small>' + hint + '</small>' : '') + '</span>'
      return chapter + '<button class="node ' + status + '" style="--c:' + TRACKS[UNIT[u[0]].track].color +
        ';--x:' + Math.round(Math.sin(i * .9) * 100) / 100 + '" data-do="open" data-a="' +
        esc(JSON.stringify(u)) + '">' + content + '</button>' + (topic.units.at(-1) === u ? checkControls(topic) : '')
    }).join('')
    const progress = fa(n1) + ' از ' + fa(U.length) + (skipped ? ' • ' + fa(skipped) + ' معاف' : '')
    return '<details class="stage s' + n + '" ' + (n === cur ? 'open' : '') +
      '><summary><span><small>' + l + '</small><b>' + t + '</b></span><small>' + progress +
      '</small></summary>' + (n >= 2 ? goalStage(n) : '') + '<div class="trail">' + nodes + checkControls(checkById.get(l)) + '</div></details>'
  }).join('') + '<section class="card"><b>پژوهش مستقل</b><p>یک ریشه را در دو آیه بررسی کن. تفاوت معنا را با شاهد در یادداشت‌ها بنویس و برای ادعای تاریخی منبع و درجهٔ اطمینان ذکر کن.</p>' + btn('کتابخانه', 'go', ['library']) + ' ' + btn('کاوش ریشه', 'go', ['lab', 'root']) + '</section>'
}
views.path = home

/* ---------- practice and personal hubs ---------- */
const tile = (ic, t, sub, act, args, c) => '<button class="tile" style="--c:' + c + '" data-do="' + act + '" data-a="' + esc(JSON.stringify(args)) + '"><span class="dot">' + icon(ic) + '</span><b>' + t + '</b><small>' + sub + '</small></button>'
function searchLessons(value) {
  const term = norm(value)
  const box = $('#matches')
  $('#catalog').hidden = !!term
  box.hidden = !term
  if (!term) return
  const rows = []
  for (const [level, , units] of STAGES()) {
    for (const [kind, id] of units) {
      const source = { verb: [{ id }], gram: C.gram, speak: C.dlg, listen: C.listen, read: C.read, sura: C.suras, root: C.lex, text: C.texts, research: C.research }[kind] || series[kind].rows
      const lesson = source.find(x => (x.id || x.root) === id)
      const extra = [lesson.ch, lesson.ctx, Object.values(lesson.scene || {}), Object.values(lesson.work || {}), lesson.vocab, lesson.ph, lesson.ar, lesson.letters, lesson.fam,
        lesson.term, lesson.gloss, lesson.iraqi, lesson.standard, lesson.ask, lesson.lines, lesson.words, lesson.ex, lesson.text, lesson.rule, lesson.w, lesson.fa, lesson.ref, lesson.prompt, lesson.id, Array.isArray(lesson.q) ? lesson.q.map(q => q.ask) : lesson.q]
      if (kind === 'verb') extra.push(...Object.values(C.verbContext[id]))
      if (kind === 'text') extra.push(lesson.preview, lesson.cue, ...Object.values(lesson.retelling || {}))
      if (lesson.analysis) extra.push(lesson.analysis.phrase, lesson.analysis.prompt, lesson.analysis.why)
      if (series[kind]) {
        extra.push(lesson.note, lesson.ask, lesson.local, lesson.standard, lesson.task, lesson.items, lesson.comment)
        for (const model of lesson.models || []) extra.push(model.parts.join(''), model.fa)
        if (lesson.refs) extra.push(...senseRoots(lesson), ...Object.values(lesson.evidence), lesson.retell)
      }
      if (kind === 'sura') extra.push(...QURAN.suras[+id - 1].map(verse => simple(verse[0])))
      const title = UNIT[kind].info(id).title
      if (norm([title, ...extra].join(' ')).includes(term)) rows.push(unitRow(kind, id, level + ' • ' + title.split(' • ')[0]))
    }
  }
  for (const root of [...VERBS.map(v => v[0]), ...Object.keys(WEAK)]) {
    const forms = Object.keys(TENSE).map(t => inflect(root, 1, t, t === 'imperative' ? '2MS' : '3MS'))
    if (norm(['صرف فعل', root, verbMeaning(root), ...forms].join(' ')).includes(term)) {
      rows.push('<div class="item"><div class="grow">' + ar(forms.join(' • ')) +
        '<small>' + esc(verbMeaning(root)) + '</small></div>' + btn('صرف و تمرین', 'go', ['lab', 'verb/' + root]) + '</div>')
    }
  }
  box.innerHTML = '<p role="status">' + fa(rows.length) + ' نتیجه پیدا شد</p>' + rows.join('')
}
document.addEventListener('input', e => { if (e.target.id === 'findLesson') searchLessons(e.target.value) })
after.practice = arg => { if (arg === 'search') $('#findLesson').focus() }
views.practice = () => {
  const a = TRACKS.speak.color, b = TRACKS.form.color, g = TRACKS.quran.color, y = TRACKS.review.color, W = weakSpots().length
  return '<h1>تمرین</h1><input id="findLesson" type="search" aria-label="جست‌وجوی درس" placeholder="جست‌وجوی درس، موضوع یا واژه…"><div id="matches" hidden></div><div id="catalog"><h2>گفتن و شنیدن</h2><div class="tiles">' + tile('speak', 'گفت‌وگوهای بغدادی', fa(C.dlg.length) + ' گفت‌وگو و ' + fa(C.exchanges.length) + ' مکالمهٔ امروز', 'go', ['baghdad'], a) + tile('listen', 'شنیدن گفتار آزاد', fa(C.listen.length) + ' ضبط عراقی', 'go', ['heard'], a) + tile('listen', 'مقایسهٔ دو گفتار', fa(C.duets.length) + ' تمرین با دو ضبط', 'go', ['lab', 'voices'], a) + tile('sound', 'تلفظ و صداهای نزدیک', 'ضبط و مقایسه', 'go', ['lab', 'sound'], a) + tile('journal', 'دفتر روزانه', 'بنویس یا بگو', 'go', ['journal'], a) +
  '</div><h2>ساختار و واژه</h2><div class="tiles">' + tile('gram', 'دستور زبان', fa(C.gram.length) + ' کارگاه و ' + fa(C.syntax.length) + ' ریزدرس', 'go', ['gram'], b) + tile('root', 'واژه در بافت', fa(C.senses.length) + ' مقایسه با شاهد و گفتار', 'go', ['lab', 'context'], g) + tile('practice', 'جمله‌ساز', 'یک جزء را عوض کن و اعراب را ببین', 'go', ['lab', 'sand'], b) + tile('verb', 'صرف فعل', '۹ باب و ۶ فعل معتل', 'go', ['lab', 'verb/كتب'], b) + tile('text', 'یک مفهوم، چهار گونه', 'بغدادی، فصیح، قرآن، ریشه', 'go', ['lab', 'bridge'], b) + tile('root', 'ریشه و خاستگاه', 'گراف واژه و شاهد تطبیقی', 'go', ['lab', 'root'], g) + tile('repair', 'دام‌های فارسی', 'واژه‌های آشنای گمراه‌کننده', 'go', ['lab', 'traps'], g) +
  '</div><h2>سنجش و مرور</h2><div class="tiles">' + tile('review', 'مرور فعال', fa(dueCards().length) + ' مورد آماده', 'open', ['review', 'due'], y) + tile('repair', 'نقشهٔ خطاها', W ? fa(W) + ' ضعف باز' : 'خطای بازی نیست', 'go', ['errors'], y) + tile('exam', 'آزمون هفتگی', 'مرور و نمونه‌های تازه', 'open', ['exam', 'now'], y) + tile('exam', 'تعیین سطح', 'چهارده پرسش', 'open', ['place', 'now'], y) + tile('tutor', 'معلم هوشمند', 'اختیاری، با کلید خودت', 'go', ['tutor'], y) + '</div></div>'
}
const CHAPTERS = { پایه: 'جملهٔ بدون فعل، ضمیر، اضافه', فعل: 'گذشته، حال، نفی، باب‌ها، معتل', اسم: 'جمع، مشتق، مصدر، غیرمنصرف', جمله: 'إنّ و كان، شرط، موصول، حال', بغدادی: 'دستور گفتار بغداد', بلاغت: 'تقدیم، تشبیه، خبر و انشا' }
const unitRow = (k, id, sub = '') => '<div class="item" style="--c:' + TRACKS[UNIT[k].track].color + '"><span class="dot">' + (state.done[k + ':' + id] ? '✓' : icon(k)) + '</span><div class="grow"><b>' + esc(short([k, id])) + '</b><small>' + sub + '</small></div>' + btn(state.pos[k + ':' + id] ? 'ادامه' : 'درس', 'open', [k, id]) + '</div>'
views.gram = () => btn('← تمرین', 'go', ['practice'], 'quiet') + '<h1>دستور زبان</h1><p>بعد از خواندن قاعده، جمله بساز، غلط پیدا کن، نقش واژه‌ها را تشخیص بده و حرکت آخر را در بافت انتخاب کن و شکل تازهٔ جمله را بنویس.</p>' + btn('جدول و تمرین صرف فعل', 'go', ['lab', 'verb/كتب']) + seriesCatalog('syntax') + seriesCatalog('sense') + Object.entries(CHAPTERS).map(([ch, t]) => { const G = C.gram.filter(g => g.ch === ch), n = G.filter(g => did('gram:' + g.id)).length; return '<details class="card" ' + (n < G.length && n ? 'open' : '') + '><summary><b>' + ch + '</b> <small>' + t + ' • ' + fa(n) + ' از ' + fa(G.length) + '</small></summary>' + G.map(g => unitRow('gram', g.id, g.level + ' • ' + fa(g.q.length) + ' تمرین') + linkedLessons('gram:' + g.id)).join('') + '</details>' }).join('')
views.heard = () => btn('← تمرین', 'go', ['practice'], 'quiet') + '<h1>شنیدن گفتار آزاد</h1><p>گویندگان عراقی‌اند، ولی منبع شهرشان را ننوشته است. در دور دوم، کمک یک پله کمتر می‌شود. در مرور و آزمون ابتدا فقط صدا را می‌شنوی.</p>' + seriesCatalog('duet') + [1, 2, 3].map(n => '<h2>' + ['', 'کوتاه و روشن', 'میانه', 'تند یا طولانی'][n] + '</h2>' + C.listen.filter(x => x.level === n).map(({ id }) => {
  const key = 'listen:' + id
  const round = state.attempts[key]?.round ?? state.done[key]?.length ?? 0
  const help = ['', 'همراه متن', 'واژه‌های کلیدی', 'بدون متن'][Math.min(3, n + round)]
  return unitRow('listen', id, 'گویندهٔ ' + fa(id[0]) + ' • ' + help)
}).join('')).join('')
views.me = () => '<h1>من</h1><div class="stats"><div><b>' + fa(streak()) + '</b><small>روز متوالی مطالعه</small></div><div><b>' + fa(xpOf(state.log)) + '</b><small>امتیاز کل</small></div><div><b>' + fa(Object.keys(state.done).length) + '</b><small>درس تمام‌شده</small></div></div><div class="tiles">' + tile('exam', 'پیشرفت', 'شش مهارت جدا', 'go', ['progress'], TRACKS.form.color) + tile('repair', 'نقشهٔ خطاها', 'ضعف‌ها و تعمیر', 'go', ['errors'], TRACKS.review.color) + tile('journal', 'دفتر روزانه', 'نوشته‌های من', 'go', ['journal'], TRACKS.speak.color) + tile('settings', 'تنظیمات', 'پشتیبان، نمایش، منابع', 'go', ['settings'], TRACKS.quran.color) + '</div>' + (state.exams.length ? card('آزمون‌های هفتگی', state.exams.slice(-6).reverse().map(e => '<div class="line"><small>' + new Date(e.t).toLocaleDateString('fa-IR') + '</small> ' + Object.entries(e.by).map(([k, v]) => SKILLS[k] + ' ' + fa(v[0]) + '/' + fa(v[1])).join(' • ') + '</div>').join('')) : '')

/* ---------- Baghdadi ---------- */
views.baghdad = () => `${btn('← تمرین', 'go', ['practice'], 'quiet')}<h1>بغدادی</h1><p>تمرین‌های گفتار امروز تألیفی‌اند. نوارها و گفت‌وگوهای اصلی از دورهٔ عربی عراقی DLI (۱۹۸۳) است. گویندگان انسانی‌اند. زبان چهل سال پیش است و در بغداد امروز بعضی عبارت‌ها رسمی‌تر یا قدیمی‌تر شنیده می‌شوند.</p>
${seriesCatalog('exchange')}
${recallCard()}
${C.dlg.map(d => `<div class="item" style="--c:${TRACKS.speak.color}"><div class="grow"><b>${esc(d.title)}</b><small>${esc(d.ctx)}</small><small>${d.clips ? fa(d.clips.filter(Boolean).length) + ' برش صوتی از ' + fa(d.lines.length) + ' سطر' : 'فقط متن'}</small></div>${d.clips ? btn('سایه‌خوانی', 'go', ['shadow', d.id], 'quiet') + btn('نقش', 'go', ['role', d.id], 'quiet') : btn('نقش متنی', 'go', ['role', d.id], 'quiet')}${btn('درس', 'open', ['speak', d.id])}</div>`).join('')}
${card('صرف فعل در بغدادی', baghdadiVerbs())}
${card('واژه‌نامهٔ بغدادی و فصیح', '<table><tr><th>بغدادی</th><th>فصیح</th><th>فارسی</th></tr>' + allVocab().map(v => `<tr><td class="ar">${esc(v.ir)}</td><td class="ar">${esc(v.ms)}</td><td>${esc(v.fa)}</td></tr>`).join('') + '</table>')}
${card('نجفی و کربلایی', '<p>هنوز برای این دو گونه صدای دارای مجوز و گویندهٔ مشخص ندارم، برای همین درسی هم نساخته‌ام.</p>')}`
views.shadow = id => {
  const d = C.dlg.find(x => x.id === id)
  return `<h1>سایه‌خوانی: ${esc(d.title)}</h1><p>صدا را پخش کن و نیم‌ثانیه عقب‌تر هم‌زمان با گوینده بگو. اول آهسته، بعد عادی. برشِ بلند نوار ممکن است دستور تمرین و تکرار هم داشته باشد.</p><div class="row">${say('d' + id.replace('.', '_'), 'بخشی از نوار')}${btn('سه بار پشت هم', 'loop', ['d' + id.replace('.', '_')])}${btn('توقف', 'stop', [], 'quiet')}</div>${d.lines.map((l, i) => `<div class="line"><b>${esc(l[0])}</b>${ar(l[1])}<small>${esc(l[2])}</small>${lineClip(d, i) ? say(lineClip(d, i)) + btn('×۳', 'loop', [lineClip(d, i)], 'quiet') + recorder(lineClip(d, i), l[1]) : '<small>برای این خط برش مطمئنی از نوار پیدا نشد.</small>'}</div>`).join('')}`
}
actions.loop = id => play(id, { times: 3 })

/* ---------- Quran ---------- */
const realWord = x => /[\u0621-\u064a\u0671]/.test(x)
const ayahWords = (s, a) => { const [t, skip] = QURAN.suras[s - 1][a - 1]; return t.split(' ').slice(skip).filter(realWord) }
const reciter = (s, a) => { const u = 'https://everyayah.com/data/Husary_128kbps/' + String(s).padStart(3, '0') + String(a).padStart(3, '0') + '.mp3'; return (+s === 1 ? say('verse' + a, 'فاتحهٔ آفلاین') + '<small>روایت ضبط آفلاین تأیید تخصصی نشده است.</small>' : '') + btn('▶ حصری آنلاین', 'play', [u], 'say') + btn('×۳', 'loop', [u], 'quiet') }
const ana = (s, a, i) => { const [, , , x, positions] = QURAN.suras[s - 1][a - 1]; i = positions?.[i] ?? i; return x.length > i * 3 ? { root: QURAN.roots[x[i * 3]], lemma: QURAN.lemmas[x[i * 3 + 1]], tag: QURAN.tags[x[i * 3 + 2]] } : null }
function ayahLine(s, a, gloss, o = {}) {
  const [t, skip, tr] = QURAN.suras[s - 1][a - 1]
  let n = -1
  const words = t.split(' ').slice(skip).map(w => { if (!realWord(w)) return esc(w); n++; const k = n; return `<button class="w" data-do="word" data-a="${esc(JSON.stringify([s, a, k]))}">${esc(w)}${gloss ? '<small>' + esc(gloss[k]) + '</small>' : ''}</button>` })
  return `<div class="line ayah" id="a${a}"><div class="ar q ${o.hide ? 'veil' : ''}">${words.join(' ')} ﴿${Number(a).toLocaleString('ar-EG')}﴾</div>${o.tr === false ? '' : `<details ${o.open ? 'open' : ''}><summary>ترجمه</summary>${esc(tr)} <small>(فولادوند)</small></details>`}<div class="row">${reciter(s, a)}${btn('یادداشت', 'noteOn', [SURA[s - 1] + ' ' + a], 'quiet')}${state.set.memorize ? btn('حفظ', 'memorize', [s, a], 'quiet') : ''}</div></div>`
}
let qmode = 'touch'
views.quran = arg => {
  const [s, focus] = String(arg || state.set.sura || 1).split(':').map(Number), A = QURAN.suras[s - 1], u = C.suras.find(x => +x.id === s)
  if (state.set.sura !== s) { state.set.sura = s; save() }
  const cov = coverageSura(s)
  return `<h1>آزمایشگاه قرآن</h1><div class="row"><select data-change="sura" aria-label="سوره">${SURA.map((n, i) => `<option value="${i + 1}" ${i + 1 === s ? 'selected' : ''}>${fa(i + 1)}. ${n}</option>`).join('')}</select>
  <select data-change="qmode" aria-label="حالت">${[['full', 'مطالعهٔ مستقل'], ['touch', 'کمک با لمس'], ['deep', 'پژوهشی']].map(([k, t]) => `<option value="${k}" ${qmode === k ? 'selected' : ''}>${t}</option>`).join('')}</select>${u ? btn('درس این سوره', 'open', ['sura', u.id], 'primary') : ''}</div>
  <form data-do="findQuran" class="row"><input name="q" class="grow" placeholder="جست‌وجو: واژه، ریشه (سلم) یا نشانی (۲:۲۵۵)" required><button>بیاب</button></form>
  <p><small>قرائت حفص • متن عثمانی تنزیل بدون تغییر • روی واژه بزن تا ریشه و صرف آن را ببینی. حدود ${fa(cov * 100)}٪ واژه‌های این سوره را در درس‌ها دیده‌ای؛ این برآورد واژگان است، نه فهم.</small></p>
  <div id="word"></div>${s !== 1 && s !== 9 ? `<div class="ar q center">${esc(QURAN.suras[0][0][0])}</div>` : ''}${A.map((_, i) => ayahLine(s, i + 1, null, { tr: qmode !== 'full', open: qmode === 'deep' })).join('')}`
}
after.quran = arg => { const a = String(arg || '').split(':')[1]; if (a) setTimeout(() => $('#a' + a)?.scrollIntoView({ block: 'center' }), 30) }
const changes = { sense: v => go('lab', 'context/' + v), duet: v => go('lab', 'voices/' + v), sura: v => go('quran', v), qmode: v => { qmode = v; draw() } }
document.addEventListener('change', e => { const c = e.target.dataset?.change; if (c) changes[c](e.target.type === 'checkbox' ? e.target.checked : e.target.value, e.target) })
const latinDigits = s => s.replace(/[۰-۹]/g, d => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g, d => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
actions.findQuran = f => {
  const q = latinDigits(f.get('q').trim()), m = q.match(/^(\d+)[:\s](\d+)$/)
  if (m && QURAN.suras[m[1] - 1]?.[m[2] - 1]) return go('quran', m[1] + ':' + m[2])
  const r = norm(q), root = QURAN.roots.find(x => x && norm(x) === r)
  if (root) return go('lab', 'root/' + root)
  const hits = []
  QURAN.suras.forEach((S, s) => S.forEach((_, a) => { if (hits.length < 200 && norm(simple(ayahWords(s + 1, a + 1).join(' '))).includes(r)) hits.push([s + 1, a + 1]) }))
  $('#word').innerHTML = card(fa(hits.length) + (hits.length === 200 ? '+' : '') + ' آیه', hits.map(([s, a]) => btn(SURA[s - 1] + ' ' + fa(a), 'go', ['quran', s + ':' + a], 'chip')).join('') || '<p>چیزی پیدا نشد. املای قرآنی گاهی با املای امروز فرق دارد؛ ریشه را هم امتحان کن.</p>')
}
/** Uthmani dagger alif becomes a full alif so that a modern spelling can be searched. */
const simple = t => t.replace(/وٰ/g, 'ا').replace(/ىٰ/g, 'ى').replace(/ٰ/g, 'ا')
const POS = { N: 'اسم', V: 'فعل', P: 'حرف' }
const FEAT = { PN: 'اسم خاص', PRON: 'ضمیر', DEM: 'اسم اشاره', REL: 'موصول', ADJ: 'صفت', NOM: 'مرفوع', ACC: 'منصوب', GEN: 'مجرور', INDEF: 'نکره', PERF: 'ماضی', IMPF: 'مضارع', IMPV: 'امر', PASS: 'مجهول', ACT_PCPL: 'اسم فاعل', PASS_PCPL: 'اسم مفعول', VN: 'مصدر', 'MOOD:IND': 'مرفوع', 'MOOD:SUBJ': 'منصوب', 'MOOD:JUS': 'مجزوم', NEG: 'نفی', CONJ: 'عطف', SUB: 'مصدری/ربطی', COND: 'شرط', INTG: 'پرسش', T: 'ظرف زمان', LOC: 'ظرف مکان', P: 'حرف جر', CERT: 'تحقیق', RES: 'حصر', EXP: 'استثنا', INL: 'حروف مقطعه', PREV: 'مای کافّه', FUT: 'آینده', AMD: 'استدراک', RET: 'اضراب', EXL: 'تفصیل', INC: 'آغاز سخن', AVR: 'ردع', ANS: 'پاسخ', SUR: 'ناگهانی', VOC: 'ندا', PRO: 'نهی', M: 'مذکر', F: 'مؤنث', MS: 'مفرد مذکر', FS: 'مفرد مؤنث', MD: 'مثنای مذکر', FD: 'مثنای مؤنث', MP: 'جمع مذکر', FP: 'جمع مؤنث' }
const PERSON = { '1S': 'من', '1P': 'ما', '2MS': 'تو (مرد)', '2FS': 'تو (زن)', '2D': 'شما دو نفر', '2MD': 'شما دو نفر', '2FD': 'شما دو زن', '2MP': 'شما', '2FP': 'شما (زنان)', '3MS': 'او (مرد)', '3FS': 'او (زن)', '3D': 'آن دو', '3MD': 'آن دو', '3FD': 'آن دو زن', '3MP': 'ایشان', '3FP': 'ایشان (زنان)' }
const BAB = ['', 'فَعَلَ', 'فَعَّلَ', 'فَاعَلَ', 'أَفْعَلَ', 'تَفَعَّلَ', 'تَفَاعَلَ', 'اِنْفَعَلَ', 'اِفْتَعَلَ', 'اِفْعَلَّ', 'اِسْتَفْعَلَ', 'اِفْعَالَّ', 'اِفْعَوْعَلَ']
function explainTag(tag) {
  const [main, pre, suf] = tag.split('~'), [p, ...f] = main.split('|')
  const out = [POS[p] || p, ...f.map(x => FEAT[x] || PERSON[x] || (x.startsWith('VF:') ? 'باب ' + fa(x.slice(3)) + ' (' + (BAB[+x.slice(3)] || '') + ')' : null)).filter(Boolean)]
  const s = suf.split(',').filter(Boolean).map(x => PERSON[x]).filter(Boolean)
  return out.join('، ') + (pre ? ' • پیشوند: ' + pre.split(',').join('، ') : '') + (s.length ? ' • پیوست: ' + s.join('، ') : '')
}
actions.word = (s, a, i) => {
  const shared = QURAN.suras[s - 1][a - 1][4]
  const x = ana(s, a, i), w = ayahWords(s, a).filter((_, j) => shared ? shared[i] === shared[j] : i === j).join(' '), u = C.suras.find(q => +q.id === s), g = u?.w[a - 1][i], e = x && C.lex.find(l => l.root === x.root)
  $$('.w.on').forEach(n => n.classList.remove('on'))
  const box = $('#sheet')
  box.innerHTML = `${btn('✕ بستن', 'closeSheet', [], 'quiet close')}<div class="ar q">${esc(w)}</div>${g ? '<b>' + esc(g) + '</b>' : ''}<dl><dt>تحلیل صرفی</dt><dd>${esc(explainTag(x.tag))}</dd><dt>واژهٔ پایه</dt><dd>${ar(x.lemma || '—')}</dd><dt>ریشه</dt><dd>${x.root ? ar([...x.root].join(' ')) : 'ندارد'}</dd><dt>ترجمهٔ آیه</dt><dd>${esc(QURAN.suras[s - 1][a - 1][2])}</dd><dt>تفسیر</dt><dd>در برنامه نیست.</dd></dl><small>تحلیل: Quranic Arabic Corpus. خودش ممکن است خطا داشته باشد.</small><div class="row">${x.root ? btn('همهٔ کاربردهای ریشه', 'go', ['lab', 'root/' + x.root]) : ''}${e ? btn('ریشه‌شناسی', 'go', ['lab', 'ety/' + e.root]) : ''}${btn('ساخت کارت', 'cardFrom', [w, g || x.lemma])}</div>`
  if (x.root) box.insertAdjacentHTML('beforeend', sensesForRoot(x.root))
  showSheet()
}
function showSheet() {
  const sheet = $('#sheet')
  if (!sheet.open) sheet.showModal()
  sheet.scrollTop = 0
  const field = sheet.querySelector('input:not([type=hidden]), textarea') || sheet.querySelector('.close')
  field?.focus()
}
actions.closeSheet = () => $('#sheet').close()
actions.cardFrom = (t, back) => { $('#sheet').innerHTML = `${btn('✕ بستن', 'closeSheet', [], 'quiet close')}<h2>کارت تازه</h2><form data-do="newCard"><label>عربی<input name="title" class="ar" dir="rtl" value="${esc(t)}" required></label><label>معنا به فارسی، یا جمله‌ای که در آن دیدی<input name="text" value="${esc(/[پچژگ]/.test(back) ? back : '')}" required></label><button class="primary">ذخیره</button></form>`; showSheet() }
actions.newCard = f => {
  const it = { id: uid(), kind: 'card', title: f.get('title').trim(), text: f.get('text').trim() }
  if (state.items.some(x => x.kind === 'card' && norm(x.title) === norm(it.title) && x.text === it.text)) return toast('این کارت را داری.')
  state.items.push(it); state.cards['i:' + it.id + '#W'] = { n: 0, due: Date.now() + DAY, last: Date.now(), S: 0.5, D: 5 }
  save(); actions.closeSheet(); toast('کارت ساخته شد؛ فردا مرور می‌شود.')
}
actions.noteOn = t => { $('#sheet').innerHTML = `${btn('✕ بستن', 'closeSheet', [], 'quiet close')}<h2>یادداشت: ${esc(t)}</h2><form data-do="saveNote"><input type="hidden" name="title" value="${esc(t)}"><textarea name="text" required></textarea><button class="primary">ذخیره</button></form>`; showSheet() }
actions.saveNote = f => { state.items.push({ id: uid(), kind: 'note', title: f.get('title'), text: f.get('text'), t: Date.now() }); save(); actions.closeSheet(); toast('ذخیره شد؛ در کتابخانه است.') }
actions.teachBack = (f, el) => { state.items.push({ id: uid(), kind: 'note', title: 'توضیح من: ' + f.get('t'), text: f.get('v'), t: Date.now() }); save(); el.innerHTML = '<p>در دفترت ثبت شد. با توضیح درس مقایسه کن.</p>' }
actions.memorize = (s, a) => { const w = ayahWords(s, a); if (w.length < 2) return toast('این آیه یک واژه دارد.'); state.cards[`q:${s}:${a}:mem#W`] ||= { n: 0, S: 0.5, D: 5, last: Date.now(), due: Date.now() + 600000 }; save(); toast('به مرور حفظ اضافه شد.') }
function askMemory(s, a) {
  const w = ayahWords(s, a), n = Math.min(3, w.length - 1)
  return { c: `q:${s}:${a}:mem`, k: 'W', ask: `<p>${SURA[s - 1]}، آیهٔ ${fa(a)}. ادامه را بنویس:</p>${ar(w.slice(0, -n).join(' ') + ' …', 'q')}`, a: simple(w.slice(-n).join(' ')), also: [w.slice(-n).join(' ')] }
}
/** Lemmas whose meaning the learner has actually recalled at least once. */
function knownLemmas() {
  const k = new Map()
  for (const [id, c] of Object.entries(state.cards)) {
    const p = id.split('#')[0].split(':')
    if (p[0] === 'q' && /^\d+$/.test(p[3]) && c.independent && c.S > 0.5) { const x = ana(+p[1], +p[2], +p[3]), g = C.suras.find(q => q.id === p[1]); if (x?.lemma && g) k.set(x.lemma, g.w[p[2] - 1][p[3]]) }
  }
  return k
}
function coverageSura(s) {
  const K = knownLemmas(); let n = 0, h = 0
  QURAN.suras[s - 1].forEach(a => { for (let i = 1; i < a[3].length; i += 3) { n++; if (K.has(QURAN.lemmas[a[3][i]])) h++ } })
  return n ? h / n : 0
}

/* ---------- transfer test: known words inside ayahs that were never studied ---------- */
function transferStep(s, a, i, meaning) {
  const l = ana(s, a, i).lemma
  return { title: 'واژهٔ آشنا، آیهٔ تازه', q: { c: 'x:' + s + ':' + a + ':' + i, k: 'R', ask: `<p>این واژه را در درس قبلی با کدام معنا دیدی؟</p><div class="ar q">${ayahWords(s, a).map((w, j) => (j === i ? '<mark>' + esc(w) + '</mark>' : esc(w))).join(' ')}</div><small>${SURA[s - 1]} ${fa(a)}</small>`, a: meaning, opts: distract(meaning, C.suras.flatMap(x => x.w.flat()), 3, l), why: 'کاربرد واژه در این بافت را با ترجمهٔ خود آیه مقایسه کن.', after: '<p>' + esc(QURAN.suras[s - 1][a - 1][2]) + '</p>', extra: { verse: s + ':' + a, unseen: true, noCard: true } } }
}
UNIT.transfer = {
  ids: () => [], info: () => ({ title: 'سنجش با متن ندیده' }),
  steps() {
    const usedVerses = new Set(state.log.map(e => e.verse).filter(Boolean))
    for (const id of goalAssessments) usedVerses.add(C.goals[id].Q.slice(0, 2).join(':'))
    for (const item of C.senses) {
      if (did('sense:' + item.id)) {
        for (const [s, a] of item.refs) usedVerses.add(s + ':' + a)
      }
    }
    const K = knownLemmas(), seen = new Set(C.suras.map(s => +s.id)), pool = []
    QURAN.suras.forEach((S, s) => { if (!seen.has(s + 1)) S.forEach((A, a) => { if (usedVerses.has((s + 1) + ':' + (a + 1))) return; const n = A[3].length / 3; if (n > 3 && n < 13) for (let i = 0; i < n; i++) { const x = ana(s + 1, a + 1, i); if (x.root && K.has(x.lemma)) pool.push([s + 1, a + 1, i, x.lemma]) } }) })
    const pick = [], used = new Set()
    for (const p of shuffle(pool)) if (!used.has(p[3]) && !usedVerses.has(p[0] + ':' + p[1]) && pick.length < 5) {
      used.add(p[3])
      usedVerses.add(p[0] + ':' + p[1])
      pick.push(p)
    }
    const out = pick.map(([s, a, i, l]) => transferStep(s, a, i, K.get(l)))
    shuffle(C.pairs).slice(0, 3).forEach(p => { const q = askPair(p); q.extra = { noCard: true }; out.push({ title: 'شنیدن', q }) })
    return out.length ? out : [{ title: 'هنوز زود است', html: '<p>اول چند درس قرآن را تمام کن.</p>' }]
  }
}

/* ---------- library ---------- */
const textView = (t, explain = false) => `<p class="note"><b>${esc(t.ref)}</b> • ${esc(t.date)} • ${esc(t.level)}<br><small>${esc(t.src)} ${t.url ? '<a href="' + esc(t.url) + '" target="_blank" rel="noopener noreferrer">بررسی منبع</a>' : ''}. انتساب و سند را این برنامه داوری نمی‌کند.</small></p>` + t.lines.map(l => `<div class="line">${ar(l[0])}<details><summary>ترجمه</summary>${esc(l[1])}</details><details${explain ? ' open' : ''}><summary>تحلیل زبانی</summary>${esc(l[2])}</details></div>`).join('') +
  btn('یادداشت', 'noteOn', [t.title], 'quiet') + (t.dua ? btn('دعای کامل', 'go', ['library', 'sahifa/' + (t.dua - 1)], 'quiet') : '')
let books = []
views.library = arg => {
  const library = [...books, ...state.items.filter(x => x.kind === 'book' && !books.some(b => b.id === x.id))]
  if (arg?.startsWith?.('text/')) { const t = C.texts.find(x => x.id === arg.slice(5)); return btn('← کتابخانه', 'go', ['library'], 'quiet') + '<h1>' + esc(t.title) + '</h1>' + textView(t) + btn('تمرین این متن', 'open', ['text', t.id], 'primary') }
  if (arg?.startsWith?.('sahifa/')) { const d = C.sahifa[+arg.slice(7)]; return reader('صحیفهٔ سجادیه • دعای ' + fa(+arg.slice(7) + 1), d[1], arg, 'ویکی‌نبشتهٔ عربی، CC BY-SA. ترجمه ندارد. با چاپ معتبر مقابله نشده است.') }
  if (arg?.startsWith?.('book/')) { const b = library.find(x => x.id === arg.slice(5)); return b ? reader(b.title, b.text, arg, 'کتاب شخصی؛ فقط روی این دستگاه') + btn('حذف کتاب', 'delBook', [b.id], 'danger') : '<p>در حال باز کردن…</p>' }
  const notes = state.items.filter(x => x.kind === 'note' || x.kind === 'attempt'), cards = state.items.filter(x => x.kind === 'card')
  return `<h1>کتابخانه</h1>${card('متن‌های تحلیل‌شده', C.texts.map(t => btn(`${esc(t.title)} <small>${esc(t.ref)} • ${t.level}</small>`, 'go', ['library', 'text/' + t.id], 'list')).join(''))}
  ${card('صحیفهٔ سجادیه، متن کامل', '<details><summary>' + fa(C.sahifa.length) + ' دعا</summary>' + C.sahifa.map((d, i) => btn(fa(i + 1) + '. ' + ar(d[0]), 'go', ['library', 'sahifa/' + i], 'list')).join('') + '</details>')}
  ${card('کتاب‌های من', '<p>TXT، EPUB یا PDF دارای متن. PDF اسکن‌شده متن ندارد و باز نمی‌شود.</p><input type="file" data-change="importBook" accept=".txt,.pdf,.epub" aria-label="ورود کتاب"><form data-do="pasteBook"><input name="title" placeholder="نام متن" required><textarea name="text" class="ar" dir="rtl" placeholder="یا متن عربی را اینجا بچسبان" required></textarea><button>افزودن</button></form>' + library.map(b => btn(esc(b.title), 'go', ['library', 'book/' + b.id], 'list')).join(''))}
  ${card('دفتر یادداشت', notes.map(n => `<div class="line"><b>${esc(n.title)}</b><p>${esc(n.text)}</p>${btn('حذف', 'delItem', [n.id], 'quiet')}</div>`).join('') || '<p>هنوز یادداشتی نیست.</p>')}
  ${card('کارت‌های من (' + fa(cards.length) + ')', `<details><summary>نمایش</summary>${cards.map(n => `<div class="line">${ar(n.title)} ${esc(n.text)} ${btn('حذف', 'delItem', [n.id], 'quiet')}</div>`).join('')}</details>`)}`
}
after.library = async arg => { const had = books.length; books = await vault.all('book').catch(() => books); if (books.length !== had && view === 'library') draw() }
let page = 0
function reader(title, text, key, src) {
  const paras = text.split(/\n+/).flatMap(p => p.trim().match(/(?:\S+\s*){1,60}/g) || []), per = 8, pages = Math.max(1, Math.ceil(paras.length / per)), pos = state.set.marks?.[key] ?? 0
  page = clamp(pos, 0, pages - 1)
  const toks = text.split(/\s+/).filter(realWord), K = knownForms(), cov = toks.length ? toks.filter(w => K.has(bareWord(w))).length / toks.length : 0
  return `${btn('← کتابخانه', 'go', ['library'], 'quiet')}<h1>${esc(title)}</h1><p><small>${esc(src)}</small></p><div class="note">آمادگی واژگانی: حدود ${fa(cov * 100)}٪ شکل‌های این متن در واژه‌های دیدهٔ توست. این عدد دربارهٔ فهم نحو و معنا چیزی نمی‌گوید.</div><div class="ar text">${paras.slice(page * per, page * per + per).map(p => '<p>' + p.split(/\s+/).map(w => `<button class="w" data-do="lookup" data-a="${esc(JSON.stringify([w]))}">${esc(w)}</button>`).join(' ') + '</p>').join('')}</div><div class="row">${btn('قبلی', 'page', [key, page - 1, pages], 'quiet')}<span>${fa(page + 1)} از ${fa(pages)}</span>${btn('بعدی', 'page', [key, page + 1, pages], 'primary')}${btn('یادداشت', 'noteOn', [title + ' ص ' + (page + 1)], 'quiet')}</div>`
}
actions.page = (k, n, max) => { (state.set.marks ||= {})[k] = clamp(n, 0, max - 1); save(); draw(); scrollTo(0, 0) }
const bareWord = w => norm(simple(w)).replace(/^[وف]?(ب|ك|ل)?ال(?=..)/, '')
function knownForms() {
  const s = new Set()
  for (const l of knownLemmas().keys()) s.add(bareWord(l))
  for (const id of Object.keys(state.cards)) { if (!state.cards[id].independent) continue; const p = id.split('#')[0].split(':'); if (p[0] === 'w') s.add(bareWord(p[1])); if (p[0] === 'r') { const f = C.lex.find(x => x.root === p[1])?.fam[p[2]]; f && s.add(bareWord(f[0])) } }
  return s
}
let formIndex
/** Every spelling in the Quran → its analyses; lets any vocalised or bare text be looked up offline. */
function index() {
  if (formIndex) return formIndex
  formIndex = new Map()
  QURAN.suras.forEach((S, s) => S.forEach((A, a) => ayahWords(s + 1, a + 1).forEach((w, i) => { const k = bareWord(w); if (!formIndex.has(k)) formIndex.set(k, []); const L = formIndex.get(k); if (L.length < 12) L.push([s + 1, a + 1, i]) })))
  return formIndex
}
actions.lookup = w => {
  const k = bareWord(w), out = [], hits = index().get(k) || [], uniq = new Map()
  C.lex.forEach(x => x.fam.forEach(f => bareWord(f[0]) === k && out.push(`${ar(f[0])} ${esc(f[1])} <small>ریشهٔ ${[...x.root].join(' ')}، وزن ${esc(f[2])}</small> ${btn('ریشه‌شناسی', 'go', ['lab', 'ety/' + x.root], 'quiet')}`)))
  C.read.forEach(r => r.words.forEach(x => bareWord(x[0]) === k && out.push(ar(x[0]) + ' ' + esc(x[1]))))
  allVocab().forEach(v => norm(v.ir) === norm(w) && out.push(ar(v.ir) + ' ' + esc(v.fa) + ' <small>بغدادی</small>'))
  hits.forEach(h => { const x = ana(...h), g = C.suras.find(q => +q.id === h[0])?.w[h[1] - 1][h[2]]; const key = x.lemma + (g || ''); if (!uniq.has(key)) uniq.set(key, [x, h, g]) })
  $('#sheet').innerHTML = `${btn('✕ بستن', 'closeSheet', [], 'quiet close')}<div class="ar q">${esc(w)}</div>${[...new Set(out)].map(x => '<p>' + x + '</p>').join('')}${[...uniq.values()].slice(0, 5).map(([x, h, g]) => `<p>${ar(x.lemma || '')} ${g ? esc(g) : ''} <small>${esc(explainTag(x.tag))}</small><br>${x.root ? btn('ریشهٔ ' + [...x.root].join(' '), 'go', ['lab', 'root/' + x.root], 'chip') : ''}${btn(SURA[h[0] - 1] + ' ' + fa(h[1]), 'go', ['quran', h[0] + ':' + h[1]], 'chip')}</p>`).join('')}${out.length || uniq.size ? '<small>این‌ها احتمال‌های هم‌شکل‌اند؛ معنای درست را از جمله تشخیص بده.</small>' : '<p>این شکل در واژه‌نامهٔ آفلاین نیست. پسوند و پیشوندش را جدا کن و دوباره جست‌وجو کن.</p>'}<div class="row">${btn('ساخت کارت', 'cardFrom', [w, ''])}${btn('پرسش از معلم', 'askAbout', [w], 'quiet')}</div>`
  showSheet()
}
actions.delItem = id => { state.items = state.items.filter(x => x.id !== id); for (const k of Object.keys(state.cards)) if (k.startsWith('i:' + id + '#')) delete state.cards[k]; save(); draw() }
actions.delBook = async id => {
  if (books.some(b => b.id === id)) await vault.del(id)
  books = books.filter(b => b.id !== id)
  state.items = state.items.filter(x => x.id !== id || x.kind !== 'book')
  delete state.set.marks?.['book/' + id]
  save()
  go('library')
}
async function addBook(title, text) {
  if (!/[\u0621-\u064a]{2}/.test(strip(text))) return toast('متن عربی در آن پیدا نشد. اگر PDF اسکن‌شده است، اول باید OCR شود.')
  const b = { id: uid(), kind: 'book', title, text, t: Date.now() }
  await vault.put(b); books.push(b); go('library', 'book/' + b.id)
}
actions.pasteBook = f => addBook(f.get('title').trim(), f.get('text'))
changes.importBook = async (_, el) => {
  const f = el.files[0]; if (!f) return
  toast('در حال خواندن…')
  try {
    const buf = new Uint8Array(await f.arrayBuffer()), name = f.name.replace(/\.\w+$/, '')
    if (/\.txt$/i.test(f.name)) return await addBook(name, new TextDecoder().decode(buf))
    if (/\.epub$/i.test(f.name)) return await addBook(name, epubText(buf))
    if (/\.pdf$/i.test(f.name)) return await addBook(name, await pdfText(buf))
    toast('این قالب پشتیبانی نمی‌شود.')
  } catch (e) { console.error(e); toast('فایل خوانده نشد: ' + e.message) }
}
function epubText(buf) {
  const z = fflate.unzipSync(buf), rd = n => new TextDecoder().decode(z[n]), xml = (s, t = 'application/xml') => new DOMParser().parseFromString(s, t)
  const opf = xml(rd('META-INF/container.xml')).getElementsByTagNameNS('*', 'rootfile')[0].getAttribute('full-path'), d = xml(rd(opf)), base = opf.includes('/') ? opf.replace(/[^/]*$/, '') : ''
  const items = Object.fromEntries([...d.getElementsByTagNameNS('*', 'item')].map(i => [i.getAttribute('id'), i.getAttribute('href')]))
  return [...d.getElementsByTagNameNS('*', 'itemref')].map(r => decodeURIComponent(items[r.getAttribute('idref')] || '')).map(h => new URL(h, 'x://e/' + base).pathname.slice(1)).map(decodeURIComponent).filter(n => z[n]).map(n => { const b = xml(rd(n), 'text/html'); b.querySelectorAll('script,style').forEach(x => x.remove()); b.querySelectorAll('p,div,h1,h2,h3,li,br').forEach(x => x.append('\n')); return b.body.textContent }).join('\n')
}
async function pdfText(buf) {
  const base = window.PDF_INLINE || { lib: new URL('vendor/pdf.min.mjs', location.href).href, worker: new URL('vendor/pdf.worker.min.mjs', location.href).href }
  const lib = await import(base.lib)
  lib.GlobalWorkerOptions.workerSrc = base.worker
  const doc = await lib.getDocument({ data: buf, isEvalSupported: false }).promise, out = []
  for (let i = 1; i <= doc.numPages; i++) out.push((await (await doc.getPage(i)).getTextContent()).items.map(x => x.str + (x.hasEOL ? '\n' : '')).join('').normalize('NFKC'))
  const text = out.join('\n'), n = r => (text.match(r) || []).length
  // Some PDFs store Arabic in visual order; then the article ends words instead of starting them.
  return n(/(^|\s)\S+لا(?=\s|$)/g) > n(/(^|\s)ال\S+/g) ? text.split('\n').map(l => [...l].reverse().join('')).join('\n') : text
}
