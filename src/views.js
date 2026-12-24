'use strict'
const SURA = 'الفاتحة البقرة آل_عمران النساء المائدة الأنعام الأعراف الأنفال التوبة يونس هود يوسف الرعد إبراهيم الحجر النحل الإسراء الكهف مريم طه الأنبياء الحج المؤمنون النور الفرقان الشعراء النمل القصص العنكبوت الروم لقمان السجدة الأحزاب سبأ فاطر يس الصافات ص الزمر غافر فصلت الشورى الزخرف الدخان الجاثية الأحقاف محمد الفتح الحجرات ق الذاريات الطور النجم القمر الرحمن الواقعة الحديد المجادلة الحشر الممتحنة الصف الجمعة المنافقون التغابن الطلاق التحريم الملك القلم الحاقة المعارج نوح الجن المزمل المدثر القيامة الإنسان المرسلات النبأ النازعات عبس التكوير الانفطار المطففين الانشقاق البروج الطارق الأعلى الغاشية الفجر البلد الشمس الليل الضحى الشرح التين العلق القدر البينة الزلزلة العاديات القارعة التكاثر العصر الهمزة الفيل قريش الماعون الكوثر الكافرون النصر المسد الإخلاص الفلق الناس'.split(' ').map(s => s.replace('_', ' '))
const NAV = [['home', 'امروز', 'اليوم'], ['path', 'مسیر', 'المسار'], ['baghdad', 'بغدادی', 'بغدادي'], ['quran', 'قرآن', 'القرآن'], ['lab', 'آزمایشگاه', 'المختبر'], ['library', 'کتابخانه', 'المكتبة'], ['tutor', 'معلم', 'المعلّم'], ['progress', 'پیشرفت', 'التقدّم'], ['settings', 'تنظیمات', 'الإعدادات']]
const views = {}, after = {}
let view = 'home', viewArg = null

function go(name, arg = null, keep) {
  stopAudio(); stopRecording()
  view = name; viewArg = arg
  if (!['run', 'done'].includes(name)) history.replaceState(null, '', '#' + name + (arg != null && typeof arg !== 'object' ? '/' + encodeURIComponent(arg) : ''))
  draw(); if (!keep) scrollTo(0, 0)
}
function draw() {
  document.documentElement.dataset.theme = state.set.dark == null ? '' : state.set.dark ? 'dark' : 'light'
  document.documentElement.style.fontSize = state.set.font + 'px'
  $('#nav').innerHTML = NAV.map(([v, f, a]) => btn(state.set.arabic ? a : f, 'go', [v], view === v ? 'on' : '')).join('')
  $('#app').innerHTML = view === 'run' ? runView() : (views[view] || home)(viewArg)
  $$('canvas[data-trace]').forEach(tracer)
  after[view]?.(viewArg)
}
actions.go = (v, a) => { $('#sheet').hidden = true; go(v, a instanceof Element ? null : a) }
const card = (title, body, cls = '') => `<section class="card ${cls}">${title ? '<h2>' + title + '</h2>' : ''}${body}</section>`

/* ---------- home ---------- */
function home() {
  const P = plan(), last = state.log.at(-1), away = last ? Math.floor((Date.now() - last.t) / DAY) : 0
  const week = [...Array(7)].map((_, i) => Date.now() - (6 - i) * DAY), days = week.filter(t => state.sessions[today(t)]).length
  const next = P.find(a => a.resume) || P[0], first = !state.log.length
  const hello = first ? '<p>از صفرِ صفر شروع می‌کنیم. لازم نیست چیزی بلد باشی.</p>' : away > 3 ? `<p>${fa(away)} روز نبودی. چیزی از دست نرفته؛ فقط مواردی را می‌آوریم که رو به فراموشی‌اند.</p>` : days >= 6 ? '<p>شش روز این هفته را کار کردی. امروز می‌تواند فقط مرور یا مطالعهٔ آزاد باشد.</p>' : ''
  return `<h1>${state.set.arabic ? 'أهلًا وسهلًا' : 'امروز'}</h1>${hello}
  ${next ? `<section class="hero"><small>${TRACKS[next.track].name}</small><h2>${esc(UNIT[next.kind].info(next.id).title)}</h2><p>${esc(next.why)}</p>${btn(next.resume ? 'ادامه' : 'شروع', 'open', [next.kind, next.id], 'primary big-btn')}</section>` : ''}
  <div class="week">${week.map(t => `<span class="${state.sessions[today(t)] ? 'on' : ''}">${new Date(t).toLocaleDateString('fa-IR', { weekday: 'narrow' })}</span>`).join('')}<small>${fa(days)} روز از ۷ روز</small></div>
  <h2>برنامهٔ امروز ${state.set.busy ? '(۱۵ دقیقه)' : '(' + fa(Object.values(state.set.min).reduce((a, b) => a + b)) + ' دقیقه)'}</h2>
  ${P.map(a => { const done = (state.done[a.kind + ':' + a.id] || []).some(t => today(t) === today()); return `<div class="item" style="--c:${TRACKS[a.track].color}"><div class="grow"><small>${TRACKS[a.track].name} • ${fa(a.min)} دقیقه</small><b>${esc(UNIT[a.kind].info(a.id).title)}</b><small>${esc(a.why)}</small></div>${done ? '✓' : btn(a.resume ? 'ادامه' : 'شروع', 'open', [a.kind, a.id])}</div>` }).join('')}
  <div class="row">${btn(state.set.busy ? 'برنامهٔ کامل' : 'امروز وقت کم دارم', 'busy', [], 'quiet')}${state.log.length > 30 ? btn('سنجش با متن ندیده', 'open', ['transfer', 'now'], 'quiet') : ''}</div>`
}
views.home = home
actions.busy = () => { state.set.busy = !state.set.busy; save(); draw() }
views.done = a => `<section class="hero"><h1>تمام شد ✓</h1><p>${esc(a.title)}</p>${a.next ? `<p>بعدی: ${esc(UNIT[a.next.kind].info(a.next.id).title)}</p>${btn('ادامهٔ برنامه', 'open', [a.next.kind, a.next.id], 'primary big-btn')}` : '<p>برنامهٔ امروز تمام شد.</p>'}${btn('صفحهٔ امروز', 'go', ['home'], 'quiet')}</section>`

/* ---------- path ---------- */
const STATIONS = [
  ['L0', 'حرف‌ها، صداها و اولین گفت‌وگو', ['read']], ['L1', 'جملهٔ ساده و سوره‌های کوتاه', ['gram:1-14', 'sura', 'speak']],
  ['L2', 'فعل‌ها، مشتقات و متن اعراب‌دار', ['gram:15-19', 'root']], ['L3', 'متن بی‌اعراب، شرط و بلاغت', ['gram:20-22', 'text']],
  ['L4', 'نهج‌البلاغه، مقتل و صحیفهٔ کامل', []], ['L5', 'پژوهش تطبیقی و گفتار نزدیک به بومی', []]]
views.path = () => '<h1>مسیر یادگیری</h1><p>این‌ها ایستگاه‌اند، نه خط پایان. ترتیب پیشنهادی است؛ هر درسی را می‌توانی باز کنی.</p>' + STATIONS.map(([l, t, U]) => {
  const units = U.flatMap(u => { const [k, r] = u.split(':'); let ids = k === 'sura' ? C.suras.map(s => s.id) : k === 'text' ? C.texts.map(s => s.id) : UNIT[k].ids(); if (r) { const [a, b] = r.split('-'); ids = ids.filter(i => +i >= +a && +i <= +b) } return ids.map(id => [k, id]) })
  const done = units.filter(([k, i]) => state.done[k + ':' + i]).length
  return `<details class="card" ${done < units.length && l === 'L0' ? 'open' : ''}><summary><b>${l} • ${t}</b> <small>${units.length ? fa(done) + ' از ' + fa(units.length) : 'درس راهنما ندارد؛ ابزارهای پژوهش باز است'}</small></summary>${units.map(([k, i]) => btn((state.done[k + ':' + i] ? '✓ ' : '') + esc(UNIT[k].info(i).title), 'open', [k, i], 'list')).join('')}${units.length ? '' : '<p>در این مرحله با متن کامل صحیفه، کل قرآن، کتاب‌های خودت و ابزار ریشه کار می‌کنی. درس گام‌به‌گام برای آن هنوز نوشته نشده است.</p>' + btn('کتابخانه', 'go', ['library']) + btn('کاوش ریشه', 'go', ['lab', 'root'])}</details>`
}).join('')

/* ---------- Baghdadi ---------- */
views.baghdad = () => `<h1>بغدادی</h1><p>گفت‌وگوها از دورهٔ عربی عراقی DLI (۱۹۸۳) است. گویندگان انسانی‌اند. زبان چهل سال پیش است و در بغداد امروز بعضی عبارت‌ها رسمی‌تر یا قدیمی‌تر شنیده می‌شوند.</p>
${C.dlg.map(d => `<div class="item" style="--c:${TRACKS.speak.color}"><div class="grow"><b>${esc(d.title)}</b><small>${esc(d.ctx)}</small><small>${d.clips ? 'صدای انسانی' : 'فقط متن'}</small></div>${d.clips ? btn('سایه‌خوانی', 'go', ['shadow', d.id], 'quiet') : ''}${btn('درس', 'open', ['speak', d.id])}</div>`).join('')}
${card('صرف فعل در بغدادی', baghdadiVerbs())}
${card('واژه‌نامهٔ بغدادی و فصیح', '<table><tr><th>بغدادی</th><th>فصیح</th><th>فارسی</th></tr>' + allVocab().map(v => `<tr><td class="ar">${esc(v.ir)}</td><td class="ar">${esc(v.ms)}</td><td>${esc(v.fa)}</td></tr>`).join('') + '</table>')}
${card('نجفی و کربلایی', '<p>هنوز برای این دو گونه صدای دارای مجوز و گویندهٔ مشخص ندارم، برای همین درسی هم نساخته‌ام.</p>')}`
views.shadow = id => {
  const d = C.dlg.find(x => x.id === id)
  return `<h1>سایه‌خوانی: ${esc(d.title)}</h1><p>صدا را پخش کن و نیم‌ثانیه عقب‌تر هم‌زمان با گوینده بگو. اول آهسته، بعد عادی.</p><div class="row">${say('d' + id.replace('.', '_'), 'کل گفت‌وگو')}${btn('سه بار پشت هم', 'loop', ['d' + id.replace('.', '_')])}${btn('توقف', 'stop', [], 'quiet')}</div>${d.lines.map((l, i) => `<div class="line"><b>${esc(l[0])}</b>${ar(l[1])}<small>${esc(l[2])}</small>${lineClip(d, i) ? say(lineClip(d, i)) + btn('×۳', 'loop', [lineClip(d, i)], 'quiet') + recorder(lineClip(d, i), l[1]) : '<small>برای این خط برش مطمئنی از نوار پیدا نشد.</small>'}</div>`).join('')}`
}
actions.loop = id => play(id, { times: 3 })

/* ---------- Quran ---------- */
const realWord = x => /[\u0621-\u064a\u0671]/.test(x)
const ayahWords = (s, a) => { const [t, skip] = QURAN.suras[s - 1][a - 1]; return t.split(' ').slice(skip).filter(realWord) }
const reciter = (s, a) => { const u = 'https://everyayah.com/data/Husary_128kbps/' + String(s).padStart(3, '0') + String(a).padStart(3, '0') + '.mp3'; return btn('▶ حصری', 'play', [u], 'say') + btn('×۳', 'loop', [u], 'quiet') }
const ana = (s, a, i) => { const x = QURAN.suras[s - 1][a - 1][3]; return x.length > i * 3 ? { root: QURAN.roots[x[i * 3]], lemma: QURAN.lemmas[x[i * 3 + 1]], tag: QURAN.tags[x[i * 3 + 2]] } : null }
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
const changes = { sura: v => go('quran', v), qmode: v => { qmode = v; draw() } }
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
  const x = ana(s, a, i), w = ayahWords(s, a)[i], u = C.suras.find(q => +q.id === s), g = u?.w[a - 1][i], e = x && C.lex.find(l => l.root === x.root)
  $$('.w.on').forEach(n => n.classList.remove('on'))
  const box = $('#sheet')
  box.innerHTML = `${btn('✕', 'closeSheet', [], 'quiet close')}<div class="ar q">${esc(w)}</div>${g ? '<b>' + esc(g) + '</b>' : ''}<dl><dt>تحلیل صرفی</dt><dd>${esc(explainTag(x.tag))}</dd><dt>واژهٔ پایه</dt><dd>${ar(x.lemma || '—')}</dd><dt>ریشه</dt><dd>${x.root ? ar([...x.root].join(' ')) : 'ندارد'}</dd><dt>ترجمهٔ آیه</dt><dd>${esc(QURAN.suras[s - 1][a - 1][2])}</dd><dt>تفسیر</dt><dd>در برنامه نیست.</dd></dl><small>تحلیل: Quranic Arabic Corpus. خودش ممکن است خطا داشته باشد.</small><div class="row">${x.root ? btn('همهٔ کاربردهای ریشه', 'go', ['lab', 'root/' + x.root]) : ''}${e ? btn('ریشه‌شناسی', 'go', ['lab', 'ety/' + e.root]) : ''}${btn('ساخت کارت', 'cardFrom', [w, g || x.lemma])}</div>`
  box.hidden = false
}
actions.closeSheet = () => ($('#sheet').hidden = true)
actions.cardFrom = (t, back) => { $('#sheet').innerHTML = `${btn('✕', 'closeSheet', [], 'quiet close')}<h2>کارت تازه</h2><form data-do="newCard"><label>عربی<input name="title" class="ar" dir="rtl" value="${esc(t)}" required></label><label>معنا به فارسی، یا جمله‌ای که در آن دیدی<input name="text" value="${esc(/[پچژگ]/.test(back) ? back : '')}" required></label><button class="primary">ذخیره</button></form>`; $('#sheet').hidden = false }
actions.newCard = f => {
  const it = { id: uid(), kind: 'card', title: f.get('title').trim(), text: f.get('text').trim() }
  if (state.items.some(x => x.kind === 'card' && norm(x.title) === norm(it.title) && x.text === it.text)) return toast('این کارت را داری.')
  state.items.push(it); state.cards['i:' + it.id + '#W'] = { n: 0, due: Date.now() + DAY, last: Date.now(), S: 0.5, D: 5 }
  save(); $('#sheet').hidden = true; toast('کارت ساخته شد؛ فردا مرور می‌شود.')
}
actions.noteOn = t => { $('#sheet').innerHTML = `${btn('✕', 'closeSheet', [], 'quiet close')}<h2>یادداشت: ${esc(t)}</h2><form data-do="saveNote"><input type="hidden" name="title" value="${esc(t)}"><textarea name="text" required></textarea><button class="primary">ذخیره</button></form>`; $('#sheet').hidden = false }
actions.saveNote = f => { state.items.push({ id: uid(), kind: 'note', title: f.get('title'), text: f.get('text'), t: Date.now() }); save(); $('#sheet').hidden = true; toast('ذخیره شد؛ در کتابخانه است.') }
actions.teachBack = (f, el) => { state.items.push({ id: uid(), kind: 'note', title: 'توضیح من: ' + f.get('t'), text: f.get('v'), t: Date.now() }); save(); el.innerHTML = '<p>در دفترت ثبت شد. با توضیح درس مقایسه کن.</p>' }
actions.memorize = (s, a) => { const w = ayahWords(s, a); if (w.length < 2) return toast('این آیه یک واژه دارد.'); state.cards[`q:${s}:${a}:mem#S`] ||= { n: 0, S: 0.5, D: 5, last: Date.now(), due: Date.now() + 600000 }; save(); toast('به مرور حفظ اضافه شد.') }
function askMemory(s, a) {
  const w = ayahWords(s, a), n = Math.min(3, w.length - 1)
  return { c: `q:${s}:${a}:mem`, k: 'S', ask: `<p>${SURA[s - 1]}، آیهٔ ${fa(a)}. ادامه را بنویس:</p>${ar(w.slice(0, -n).join(' ') + ' …', 'q')}`, a: simple(w.slice(-n).join(' ')), also: [w.slice(-n).join(' ')] }
}
/** Lemmas whose meaning the learner has actually recalled at least once. */
function knownLemmas() {
  const k = new Map()
  for (const [id, c] of Object.entries(state.cards)) {
    const p = id.split('#')[0].split(':')
    if (p[0] === 'q' && /^\d+$/.test(p[3]) && c.S > 0.5) { const x = ana(+p[1], +p[2], +p[3]), g = C.suras.find(q => q.id === p[1]); if (x?.lemma && g) k.set(x.lemma, g.w[p[2] - 1][p[3]]) }
  }
  return k
}
function coverageSura(s) {
  const K = knownLemmas(); let n = 0, h = 0
  QURAN.suras[s - 1].forEach(a => { for (let i = 1; i < a[3].length; i += 3) { n++; if (K.has(QURAN.lemmas[a[3][i]])) h++ } })
  return n ? h / n : 0
}

/* ---------- transfer test: known words inside ayahs that were never studied ---------- */
UNIT.transfer = {
  ids: () => [], info: () => ({ title: 'سنجش با متن ندیده' }),
  steps() {
    const K = knownLemmas(), seen = new Set(C.suras.map(s => +s.id)), pool = []
    QURAN.suras.forEach((S, s) => { if (!seen.has(s + 1)) S.forEach((A, a) => { const n = A[3].length / 3; if (n > 3 && n < 13) for (let i = 0; i < n; i++) { const x = ana(s + 1, a + 1, i); if (x.root && K.has(x.lemma)) pool.push([s + 1, a + 1, i, x.lemma]) } }) })
    const pick = [], used = new Set()
    for (const p of shuffle(pool)) if (!used.has(p[3]) && pick.length < 5) { used.add(p[3]); pick.push(p) }
    const out = pick.map(([s, a, i, l]) => ({ title: 'واژهٔ آشنا، آیهٔ تازه', q: { c: 'x:' + l, k: 'R', ask: `<div class="ar q">${ayahWords(s, a).map((w, j) => (j === i ? '<mark>' + esc(w) + '</mark>' : esc(w))).join(' ')}</div><small>${SURA[s - 1]} ${fa(a)}</small>`, a: K.get(l), opts: distract(K.get(l), C.suras.flatMap(x => x.w.flat()), 3, l), why: 'پسوند، پیشوند یا اعراب ممکن است فرق کند؛ معنای پایه همان است.', after: '<p>' + esc(QURAN.suras[s - 1][a - 1][2]) + '</p>', extra: { unseen: true, noCard: true } } }))
    shuffle(C.pairs).slice(0, 3).forEach(p => { const q = askPair(p); q.extra = { unseen: true, noCard: true }; out.push({ title: 'شنیدن', q }) })
    return out.length ? out : [{ title: 'هنوز زود است', html: '<p>اول چند درس قرآن را تمام کن.</p>' }]
  }
}

/* ---------- library ---------- */
const textView = t => `<p class="note"><b>${esc(t.ref)}</b> • ${esc(t.date)} • ${esc(t.level)}<br><small>وضعیت منبع: ${esc(t.src)}. انتساب و سند را این برنامه داوری نمی‌کند.</small></p>` + t.lines.map(l => `<div class="line">${ar(l[0])}<details><summary>ترجمه</summary>${esc(l[1])}</details><details><summary>تحلیل زبانی</summary>${esc(l[2])}</details></div>`).join('')
let books = []
views.library = arg => {
  if (arg?.startsWith?.('text/')) { const t = C.texts.find(x => x.id === arg.slice(5)); return btn('← کتابخانه', 'go', ['library'], 'quiet') + '<h1>' + esc(t.title) + '</h1>' + textView(t) }
  if (arg?.startsWith?.('sahifa/')) { const d = C.sahifa[+arg.slice(7)]; return reader('صحیفهٔ سجادیه • دعای ' + fa(+arg.slice(7) + 1), d[1], arg, 'ویکی‌نبشتهٔ عربی، CC BY-SA. ترجمه ندارد. با چاپ معتبر مقابله نشده است.') }
  if (arg?.startsWith?.('book/')) { const b = books.find(x => x.id === arg.slice(5)); return b ? reader(b.title, b.text, arg, 'کتاب شخصی؛ فقط روی این دستگاه') + btn('حذف کتاب', 'delBook', [b.id], 'danger') : '<p>در حال باز کردن…</p>' }
  const notes = state.items.filter(x => x.kind === 'note' || x.kind === 'book'), cards = state.items.filter(x => x.kind === 'card')
  return `<h1>کتابخانه</h1>${card('متن‌های تحلیل‌شده', C.texts.map(t => btn(`${esc(t.title)} <small>${esc(t.ref)} • ${t.level}</small>`, 'go', ['library', 'text/' + t.id], 'list')).join(''))}
  ${card('صحیفهٔ سجادیه، متن کامل', '<details><summary>' + fa(C.sahifa.length) + ' دعا</summary>' + C.sahifa.map((d, i) => btn(fa(i + 1) + '. ' + ar(d[0]), 'go', ['library', 'sahifa/' + i], 'list')).join('') + '</details>')}
  ${card('کتاب‌های من', '<p>TXT، EPUB یا PDF دارای متن. PDF اسکن‌شده متن ندارد و باز نمی‌شود.</p><input type="file" data-change="importBook" accept=".txt,.pdf,.epub" aria-label="ورود کتاب"><form data-do="pasteBook"><input name="title" placeholder="نام متن" required><textarea name="text" class="ar" dir="rtl" placeholder="یا متن عربی را اینجا بچسبان" required></textarea><button>افزودن</button></form>' + books.map(b => btn(esc(b.title), 'go', ['library', 'book/' + b.id], 'list')).join(''))}
  ${card('دفتر یادداشت', notes.map(n => `<div class="line"><b>${esc(n.title)}</b><p>${esc(n.text)}</p>${btn('حذف', 'delItem', [n.id], 'quiet')}</div>`).join('') || '<p>هنوز یادداشتی نیست.</p>')}
  ${card('کارت‌های من (' + fa(cards.length) + ')', `<details><summary>نمایش</summary>${cards.map(n => `<div class="line">${ar(n.title)} ${esc(n.text)} ${btn('حذف', 'delItem', [n.id], 'quiet')}</div>`).join('')}</details>`)}`
}
after.library = async arg => { const had = books.length; books = await vault.all('book').catch(() => books); if (books.length !== had && view === 'library') draw() }
let page = 0
function reader(title, text, key, src) {
  const paras = text.split(/\n+/).filter(p => p.trim()), per = 8, pages = Math.max(1, Math.ceil(paras.length / per)), pos = state.set.marks?.[key] ?? 0
  page = clamp(pos, 0, pages - 1)
  const toks = text.split(/\s+/).filter(realWord), K = [...Array(1)] && knownForms(), cov = toks.length ? toks.filter(w => K.has(bareWord(w))).length / toks.length : 0
  return `${btn('← کتابخانه', 'go', ['library'], 'quiet')}<h1>${esc(title)}</h1><p><small>${esc(src)}</small></p><div class="note">آمادگی واژگانی: حدود ${fa(cov * 100)}٪ شکل‌های این متن در واژه‌های دیدهٔ توست. این عدد دربارهٔ فهم نحو و معنا چیزی نمی‌گوید.</div><div class="ar text">${paras.slice(page * per, page * per + per).map(p => '<p>' + p.split(/\s+/).map(w => `<button class="w" data-do="lookup" data-a="${esc(JSON.stringify([w]))}">${esc(w)}</button>`).join(' ') + '</p>').join('')}</div><div class="row">${btn('قبلی', 'page', [key, page - 1, pages], 'quiet')}<span>${fa(page + 1)} از ${fa(pages)}</span>${btn('بعدی', 'page', [key, page + 1, pages], 'primary')}${btn('یادداشت', 'noteOn', [title + ' ص ' + (page + 1)], 'quiet')}</div>`
}
actions.page = (k, n, max) => { (state.set.marks ||= {})[k] = clamp(n, 0, max - 1); save(); draw(); scrollTo(0, 0) }
const bareWord = w => norm(simple(w)).replace(/^[وف]?(ب|ك|ل)?ال(?=..)/, '')
function knownForms() {
  const s = new Set()
  for (const l of knownLemmas().keys()) s.add(bareWord(l))
  for (const id of Object.keys(state.cards)) { const p = id.split('#')[0].split(':'); if (p[0] === 'w') s.add(bareWord(p[1])); if (p[0] === 'r') { const f = C.lex.find(x => x.root === p[1])?.fam[p[2]]; f && s.add(bareWord(f[0])) } }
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
  $('#sheet').innerHTML = `${btn('✕', 'closeSheet', [], 'quiet close')}<div class="ar q">${esc(w)}</div>${[...new Set(out)].map(x => '<p>' + x + '</p>').join('')}${[...uniq.values()].slice(0, 5).map(([x, h, g]) => `<p>${ar(x.lemma || '')} ${g ? esc(g) : ''} <small>${esc(explainTag(x.tag))}</small><br>${x.root ? btn('ریشهٔ ' + [...x.root].join(' '), 'go', ['lab', 'root/' + x.root], 'chip') : ''}${btn(SURA[h[0] - 1] + ' ' + fa(h[1]), 'go', ['quran', h[0] + ':' + h[1]], 'chip')}</p>`).join('')}${out.length || uniq.size ? '<small>این‌ها احتمال‌های هم‌شکل‌اند؛ معنای درست را از جمله تشخیص بده.</small>' : '<p>این شکل در واژه‌نامهٔ آفلاین نیست. پسوند و پیشوندش را جدا کن و دوباره جست‌وجو کن.</p>'}<div class="row">${btn('ساخت کارت', 'cardFrom', [w, ''])}${btn('پرسش از معلم', 'askAbout', [w], 'quiet')}</div>`
  $('#sheet').hidden = false
}
actions.delItem = id => { state.items = state.items.filter(x => x.id !== id); for (const k of Object.keys(state.cards)) if (k.startsWith('i:' + id + '#')) delete state.cards[k]; save(); draw() }
actions.delBook = async id => { await vault.del(id); books = books.filter(b => b.id !== id); go('library') }
async function addBook(title, text) {
  if (!/[\u0621-\u064a]{2}/.test(text)) return toast('متن عربی در آن پیدا نشد. اگر PDF اسکن‌شده است، اول باید OCR شود.')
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
