'use strict'
/* ---------- labs ---------- */
const rootLetters = r => [...r].join(' ')
const rootCard = x => `${graph(x.root)}<p><b>${esc(x.core)}</b></p><table><tr><th>واژه</th><th>معنا</th><th>وزن</th></tr>${x.fam.map(f => `<tr><td class="ar">${esc(f[0])}</td><td>${esc(f[1])}</td><td class="ar">${esc(f[2])}</td></tr>`).join('')}</table>
<dl><dt>در بغدادی</dt><dd>${ar(x.ir)}</dd><dt>نزدیک / مقابل</dt><dd>${ar(x.syn || '—')}</dd><dt>دام فارسی</dt><dd>${esc(x.trap)}</dd></dl>
<div class="note"><b>خاستگاه تاریخی</b> <span class="grade">${esc(x.claim.grade)}</span><p>${esc(x.claim.text)}</p><p>${esc(x.claim.cog)}</p><small>منبع: ${esc(x.claim.src)}</small></div><small>«ریشه» نظم درون عربی را نشان می‌دهد و به‌تنهایی دلیل خاستگاه تاریخی واژه نیست.</small>`
let rootStats
/** root → Map(lemma → [count, first location]) over the whole Quran. */
function roots() {
  if (rootStats) return rootStats
  rootStats = new Map()
  QURAN.suras.forEach((S, s) => S.forEach((A, a) => { for (let i = 0; i < A[3].length; i += 3) { const r = QURAN.roots[A[3][i]]; if (!r) continue; if (!rootStats.has(r)) rootStats.set(r, new Map()); const m = rootStats.get(r), l = QURAN.lemmas[A[3][i + 1]], e = m.get(l) || [0, s + 1, a + 1]; e[0]++; m.set(l, e) } }))
  return rootStats
}
function graph(root) {
  const x = C.lex.find(l => l.root === root), q = roots().get(root), N = []
  if (q) [...q].sort((a, b) => b[1][0] - a[1][0]).slice(0, 7).forEach(([l, e]) => N.push([l, fa(e[0]) + ' بار در قرآن', '#0b6b58', ['quran', e[1] + ':' + e[2]]]))
  if (x) x.fam.filter(f => !N.some(n => norm(n[0]) === norm(f[0]))).slice(0, 6).forEach(f => N.push([f[0], f[1], '#3b5b92', null]))
  if (x) { N.push([x.ir.split('،')[0], 'بغدادی', '#b4572e', null]); x.claim.cog.split('؛').filter(Boolean).slice(0, 3).forEach(c => N.push([c.trim().length > 20 ? c.trim().slice(0, 19) + '…' : c.trim(), 'هم‌ریشه/مقایسه', '#8a6d1f', null])) }
  if (!N.length) return ''
  const W = 640, H = 420, pos = N.map((_, i) => { const t = (2 * Math.PI * i) / N.length - Math.PI / 2; return [W / 2 + Math.cos(t) * 235, H / 2 + Math.sin(t) * 165] })
  return `<svg class="graph" viewBox="0 0 ${W} ${H}" role="img" aria-label="گراف خانوادهٔ ${rootLetters(root)}">${pos.map(([a, b], i) => `<line x1="${W / 2}" y1="${H / 2}" x2="${a}" y2="${b}" stroke="${N[i][2]}"/>`).join('')}<circle cx="${W / 2}" cy="${H / 2}" r="46" class="core"/><text x="${W / 2}" y="${H / 2 + 8}" class="gr">${rootLetters(root)}</text>${pos.map(([a, b], i) => `<g ${N[i][3] ? `data-do="go" data-a="${esc(JSON.stringify(N[i][3]))}" class="hot"` : ''}><rect x="${a - 72}" y="${b - 26}" width="144" height="52" rx="12" stroke="${N[i][2]}"/><text x="${a}" y="${b}" class="gn">${esc(N[i][0])}</text><text x="${a}" y="${b + 18}" class="gs">${esc(N[i][1])}</text></g>`).join('')}</svg>`
}
const LABS = [['bridge', 'چهار گونه'], ['sand', 'جمله‌ساز'], ['root', 'کاوش ریشه'], ['ety', 'ریشه‌شناسی'], ['verb', 'صرف فعل'], ['sound', 'تلفظ'], ['traps', 'دام‌های فارسی']]
views.lab = arg => {
  const [k, v] = String(arg || 'root').split('/')
  return `${btn('← تمرین', 'go', ['practice'], 'quiet')}<h1>آزمایشگاه</h1><div class="tabs">${LABS.map(([x, t]) => btn(t, 'go', ['lab', x], x === k ? 'on' : '')).join('')}</div>` + { bridge: labBridge, sand: labSand, root: labRoot, ety: labEty, verb: labVerb, sound: labSound, traps: labTraps }[k](v)
}
actions.findRoot = f => { const q = norm(f.get('q')), r = QURAN.roots.find(x => x && norm(x) === q) || C.lex.find(x => norm(x.root) === q)?.root || C.lex.find(x => x.fam.some(y => norm(y[0]) === q))?.root || (index().get(bareWord(f.get('q'))) || []).map(h => ana(...h).root).find(Boolean); r ? go('lab', 'root/' + r) : toast('این ریشه یا واژه در دادهٔ برنامه نیست.') }
function labRoot(r = 'سلم') {
  const q = roots().get(r), L = q ? [...q].sort((a, b) => b[1][0] - a[1][0]) : [], refs = []
  QURAN.suras.forEach((S, s) => S.forEach((A, a) => { for (let i = 0; i < A[3].length; i += 3) if (QURAN.roots[A[3][i]] === r) refs.push([s + 1, a + 1, i / 3]) }))
  return `<form data-do="findRoot" class="row"><input name="q" class="grow ar" dir="rtl" placeholder="ریشه یا واژه: علم، مكتوب" required><button class="primary">بیاب</button></form><h2>${ar(rootLetters(r))} <small>${fa(refs.length)} بار در قرآن</small></h2>${graph(r)}${C.lex.some(x => x.root === r) ? btn('خاستگاه و مقایسه', 'go', ['lab', 'ety/' + r], 'primary') : '<p><small>برای این ریشه هنوز مدخل تاریخی ننوشته‌ام. این گراف فقط خانوادهٔ قرآنی را نشان می‌دهد.</small></p>'}
  ${L.length ? '<table><tr><th>واژهٔ پایه</th><th>تعداد</th></tr>' + L.map(([l, e]) => `<tr><td class="ar">${esc(l)}</td><td>${fa(e[0])}</td></tr>`).join('') + '</table>' : ''}
  <h2>در بافت</h2>${refs.slice(0, 40).map(([s, a, i]) => `<div class="line"><div class="ar">${ayahWords(s, a).map((w, j) => [w, j]).slice(Math.max(0, i - 4), i + 5).map(([w, j]) => (j === i ? '<mark>' + esc(w) + '</mark>' : esc(w))).join(' ')}</div>${btn(SURA[s - 1] + ' ' + fa(a), 'go', ['quran', s + ':' + a], 'chip')}</div>`).join('')}${refs.length > 40 ? '<p>۴۰ مورد نخست نمایش داده شد.</p>' : ''}`
}
function labEty(r) {
  const x = C.lex.find(l => l.root === r)
  return x ? `<h2>${ar(rootLetters(r))}</h2>${rootCard(x)}${btn('همهٔ ریشه‌ها', 'go', ['lab', 'ety'], 'quiet')}` : `<p>${fa(C.lex.length)} خانواده. «قوی» یعنی تقریباً همه می‌پذیرند، «محتمل» یعنی شاهد خوبی دارد، «اختلافی» یعنی چند نظر جدی هست.</p>` + C.lex.map(l => btn(`${ar(rootLetters(l.root))} ${esc(l.core)} <small>${esc(l.claim.grade)}</small>`, 'go', ['lab', 'ety/' + l.root], 'list')).join('')
}
let vform = 1
function labVerb(r = 'كتب') {
  const v = verbOf(r)
  const weak = !isSound(r)
  const att = new Map()
  if (weak || !v) QURAN.suras.forEach((S, s) => S.forEach((A, a) => { for (let i = 0; i < A[3].length; i += 3) if (QURAN.roots[A[3][i]] === r) { const t = QURAN.tags[A[3][i + 2]]; if (t[0] === 'V') { const [m, , suf] = t.split('~'); const k = explainTag(m + '~~'); if (!att.has(k) || !suf) att.set(k, ayahWords(s + 1, a + 1)[i / 3]) } } }))
  return `<form data-do="pickVerb" class="row"><input name="q" class="grow ar" dir="rtl" value="${esc(r)}" placeholder="سه حرف ریشه" required><button class="primary">صرف کن</button></form><div class="row">${VERBS.map(x => btn(x[3], 'go', ['lab', 'verb/' + x[0]], 'chip')).join('')}</div>
  ${weak ? '<p class="note">این ریشه حرف عله، همزه یا تکرار دارد و الگوی منظم نمی‌سازد. به جای ساختن شکلِ نامطمئن، شکل‌های واقعی آن را از قرآن می‌آورم.</p>' : `<label>باب <select data-change="vform">${[1, 2, 3, 4, 5, 6, 7, 8, 10].map(f => `<option value="${f}" ${f === vform ? 'selected' : ''}>${fa(f)} • ${BAB[f]}</option>`).join('')}</select></label><p><small>${vform > 1 ? 'این جدول الگوی باب را نشان می‌دهد. همهٔ ریشه‌ها در همهٔ باب‌ها به‌کار نمی‌روند؛ وجود واژه را در فرهنگ لغت بررسی کن.' : v ? 'معنا: ' + v[3] : 'حرکت حرف دوم در باب ۱ قاعدهٔ قطعی ندارد؛ برای این ریشه فرض َ / ُ گذاشته شده است.'}</small></p>${conjTable(r, vform)}`}
  ${att.size ? '<h2>شکل‌های موجود در قرآن</h2><table>' + [...att].slice(0, 40).map(([k, w]) => `<tr><td>${esc(k)}</td><td class="ar">${esc(w)}</td></tr>`).join('') + '</table>' : ''}`
}
changes.vform = v => { vform = +v; draw() }
actions.pickVerb = f => { const r = strip(f.get('q')).replace(/ک/g, 'ك').replace(/ی/g, 'ي').replace(/\s/g, ''); r.length === 3 ? go('lab', 'verb/' + r) : toast('سه حرف ریشه را بنویس.') }
const labTraps = () => '<p>واژه‌هایی که فارسی‌زبان گمان می‌کند می‌شناسد.</p>' + C.lex.filter(x => x.trap && x.trap !== '—').map(x => `<div class="line">${btn(rootLetters(x.root), 'go', ['lab', 'ety/' + x.root], 'chip')} ${esc(x.trap)}</div>`).join('') + (() => { const n = state.log.filter(e => e.why === 'persian'); return n.length ? '<h2>جاهایی که خودت علامت زدی «فارسی گولم زد»</h2>' + n.slice(-20).map(e => `<div class="line">${ar(e.a)} <small>پاسخ تو: ${esc(e.g)}</small></div>`).join('') : '' })()

/* ---------- pronunciation: measured comparison, never a score ---------- */
const labSound = () => `<p>برنامه بلندی، کشش و آهنگ دو صدا را کنار هم می‌گذارد. درستی مخرج، لهجه یا تجوید را اندازه نمی‌گیرد؛ آن را با گوش و در صورت امکان با معلم بسنج.</p><h2>صداهای نزدیک</h2>${C.pairs.map((p, i) => `<details class="card"><summary><b class="ar">${p.k.replace('/', ' / ')}</b> <small>${fa(p.items.length)} جفت</small></summary>${[...new Set(p.k.split('/'))].map(l => C.letters.find(x => x.l === l)).filter(Boolean).map(l => `<p>${ar(l.l)} ${esc(l.how)}</p>`).join('')}${p.items.map(e => `<div class="line">${e.map(x => ar(x.w) + say(x.id) + recorder(x.id, x.w)).join('')}</div>`).join('')}${btn('آزمون گوش', 'ear', [i], 'primary')}</details>`).join('')}<h2>ضبط‌های من</h2><div id="mine"></div>`
UNIT.ear = { ids: () => [], info: i => ({ title: 'آزمون گوش • ' + C.pairs[i].k }), steps: i => [...Array(8)].map(() => ({ title: 'کدام بود؟', q: askPair(C.pairs[i]) })) }
actions.ear = i => openRun('ear', i, 0)
after.lab = async arg => {
  if (!String(arg).startsWith('sound')) return
  const R = (await vault.all('rec').catch(() => [])).sort((a, b) => b.t - a.t), n = $('#mine'); if (!n) return
  n.innerHTML = R.map(r => `<div class="item"><div class="grow">${ar(r.label)}<small>${new Date(r.t).toLocaleDateString('fa-IR')}</small></div>${btn('▶', 'playRec', [r.id])}${btn('حذف', 'delRec', [r.id], 'quiet')}</div>`).join('') || '<p>هنوز ضبطی نیست. ضبط‌ها فقط روی همین دستگاه می‌مانند.</p>'
}
let rec = null
function stopRecording() { if (rec) { rec.cancel = true; rec.m.state !== 'inactive' && rec.m.stop(); rec = null } }
actions.record = async (id, label, b) => {
  if (rec) { rec.m.stop(); return }
  stopAudio()
  let s
  try { s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false } }) } catch { return toast('میکروفون در دسترس نیست. می‌توانی بدون ضبط هم بلند تکرار کنی.') }
  const m = new MediaRecorder(s), parts = [], me = (rec = { m })
  m.ondataavailable = e => parts.push(e.data)
  m.onstop = async () => {
    s.getTracks().forEach(t => t.stop()); clearTimeout(me.timer); if (rec === me) rec = null
    b.textContent = '● دوباره ضبط کن'; b.classList.remove('live')
    if (me.cancel) return
    const blob = new Blob(parts, { type: m.mimeType }), r = { id: uid(), kind: 'rec', label: label || '', ref: id, t: Date.now(), blob }
    await vault.put(r).catch(() => toast('ضبط ذخیره نشد؛ فقط الان قابل شنیدن است.'))
    record('rec:' + (id || label), 'P', 'self')
    await compare(b.parentElement.querySelector('.cmp'), blob, id)
  }
  m.start(); b.textContent = '■ پایان ضبط'; b.classList.add('live')
  me.timer = setTimeout(() => m.state !== 'inactive' && m.stop(), 60000)
}
const urls = []
function blobUrl(b) { const u = URL.createObjectURL(b); urls.push(u); if (urls.length > 30) URL.revokeObjectURL(urls.shift()); return u }
actions.playRec = async id => { const r = await vault.run('readonly', s => s.get(id)); r && play(blobUrl(r.blob), { rate: 1 }) }
actions.delRec = async id => { await vault.del(id); after.lab('sound') }
/** 10 ms hop features of mono PCM: loudness, and pitch by normalised autocorrelation (70–400 Hz). */
function analyse(x, sr) {
  const hop = Math.round(sr / 100), win = Math.round(sr * 0.04), out = []
  let max = 1e-6
  for (let i = 0; i + win < x.length; i += hop) { let e = 0; for (let j = 0; j < win; j++) e += x[i + j] ** 2; e = Math.sqrt(e / win); max = Math.max(max, e); out.push({ i, e, f: 0 }) }
  const live = out.filter(o => o.e > max * 0.06)
  if (!live.length) return { fr: [], sec: 0 }
  const a = out.indexOf(live[0]), b = out.indexOf(live.at(-1)), fr = out.slice(a, b + 1)
  for (const o of fr) {
    o.e /= max
    if (o.e < 0.12) continue
    let best = 0, lag = 0
    for (let L = Math.floor(sr / 400); L <= sr / 70 && o.i + win + L < x.length; L++) { let s = 0, p = 0, q = 0; for (let j = 0; j < win; j += 2) { const u = x[o.i + j], v = x[o.i + j + L]; s += u * v; p += u * u; q += v * v } const c = s / Math.sqrt(p * q + 1e-12); if (c > best + 0.02) { best = c; lag = L } }
    if (best > 0.6) o.f = sr / lag
  }
  return { fr, sec: fr.length / 100 }
}
async function pcm(data) {
  const c = new OfflineAudioContext(1, 1, 16000), b = await c.decodeAudioData(data), o = new OfflineAudioContext(1, Math.ceil(b.duration * 16000), 16000), s = o.createBufferSource()
  s.buffer = b; s.connect(o.destination); s.start(); return (await o.startRendering()).getChannelData(0)
}
async function compare(box, blob, id) {
  const u = blobUrl(blob)
  let mine = { fr: [], sec: 0 }
  try { mine = analyse(await pcm(await blob.arrayBuffer()), 16000) } catch { /* empty or undecodable recording */ }
  let ref = null
  if (id) try { ref = analyse(await pcm(await (await fetch(src(id))).arrayBuffer()), 16000) } catch { /* no reference for this item */ }
  box.innerHTML = `<div class="row">${id ? say(id, 'سرمشق') : ''}${btn('▶ صدای من', 'play', [u, 1], 'say')}</div>${ref ? '<small>سرمشق</small><canvas width="600" height="110"></canvas>' : ''}<small>صدای من</small><canvas width="600" height="110"></canvas><p>${!mine.sec ? 'صدایی شنیده نشد. میکروفون را بررسی کن.' : ref ? `کشش: سرمشق ${fa(ref.sec, 1)} ثانیه، تو ${fa(mine.sec, 1)} ثانیه. ${mine.sec > ref.sec * 1.4 ? 'کندتر از سرمشق گفتی.' : mine.sec < ref.sec * 0.7 ? 'کوتاه‌تر گفتی؛ به کشش الف، واو و ی دقت کن.' : 'طول کلی نزدیک است.'}` : `طول: ${fa(mine.sec, 1)} ثانیه`}</p><small>سطح: بلندی. خط: زیر و بمی. نمره نیست و مخرج حرف را نشان نمی‌دهد.</small>`
  const cs = box.querySelectorAll('canvas'), max = Math.max(ref?.sec || 0, mine.sec, 0.3)
  if (ref) wave(cs[0], ref, max, '#0b6b58'); wave(cs[cs.length - 1], mine, max, '#b4572e')
}
function wave(cv, a, max, col) {
  const g = cv.getContext('2d'), X = i => cv.width - (i / 100 / max) * cv.width, f = a.fr.map(o => o.f).filter(Boolean).sort((p, q) => p - q), med = f[f.length >> 1] || 1
  g.fillStyle = col + '55'; a.fr.forEach((o, i) => g.fillRect(X(i), cv.height - o.e * 80, Math.max(1, cv.width / max / 100), o.e * 80))
  g.fillStyle = col; a.fr.forEach((o, i) => o.f && g.fillRect(X(i) - 1, clamp(45 - Math.log2(o.f / med) * 45, 2, 106), 3, 3))
}
function tracer(cv) {
  const g = cv.getContext('2d'), t = cv.dataset.trace
  const base = () => { g.clearRect(0, 0, cv.width, cv.height); g.font = '170px Amiri'; g.textAlign = 'center'; g.fillStyle = 'rgba(128,128,128,.28)'; g.fillText(t, cv.width / 2, 180) }
  base(); document.fonts?.load('170px Amiri', t).then(base); cv.base = base
  g.lineWidth = 9; g.lineCap = 'round'; g.strokeStyle = '#b4572e'
  const at = e => { const r = cv.getBoundingClientRect(); return [((e.clientX - r.left) * cv.width) / r.width, ((e.clientY - r.top) * cv.height) / r.height] }
  let on = false
  cv.onpointerdown = e => { on = true; cv.setPointerCapture(e.pointerId); g.beginPath(); g.moveTo(...at(e)); g.lineTo(...at(e)); g.stroke() }
  cv.onpointermove = e => { if (on) { g.lineTo(...at(e)); g.stroke() } }
  cv.onpointerup = cv.onpointercancel = () => (on = false)
}
actions.clearPad = b => b.parentElement.querySelector('canvas').base()

/* ---------- optional tutor ---------- */
const ROLES = {
  teacher: ['معلم فارسی', 'تو معلم صبور عربی هستی. به فارسی ساده توضیح بده، یک نکته در هر پیام، و آخرش یک تمرین کوتاه بده و منتظر پاسخ بمان. پاسخ تمرین را پیش از تلاش شاگرد لو نده.'],
  friend: ['دوست بغدادی', 'تو دوست بغدادی شاگرد هستی. فقط عربی محاوره‌ای بغدادی شهری (نه مصری، نه شامی، نه فصیح) با جمله‌های کوتاه و اعراب‌گذاری بنویس. زیر هر جمله ترجمهٔ فارسی در پرانتز بیاور. اشتباه‌ها را در پایان نوبت با یک خط اصلاح کن. اگر از بغدادی بودن عبارتی مطمئن نیستی بگو.'],
  reciter: ['راهنمای روخوانی', 'تو راهنمای روخوانی و تجوید روایت حفص هستی. صدای شاگرد را نمی‌شنوی و هرگز دربارهٔ تلفظش نمره نده. قاعده را توضیح بده و بگو چه چیزی را در صدای قاری گوش کند. متن آیه را از حافظه ننویس؛ فقط آیه‌ای را که شاگرد می‌فرستد بررسی کن.'],
  lexic: ['زبان‌شناس', 'تو متخصص زبان‌شناسی تاریخی سامی هستی. میان ریشهٔ صرفی، هم‌ریشگی و وام‌واژگی فرق بگذار. هر ادعا را «قوی»، «محتمل» یا «اختلافی» درجه‌بندی کن. منبع یا صفحه‌ای را که مطمئن نیستی وجود دارد نام نبر و بگو باید بررسی شود.'],
  scholar: ['پژوهشگر متون', 'تو دستیار خواندن متون کهن عربی هستی. چهار بخش جدا بنویس: تحلیل زبانی، ترجمهٔ تحت‌اللفظی، دیدگاه‌های تفسیری با نام صاحب دیدگاه، و آنچه نامعلوم است. دربارهٔ سند و انتساب حکم قطعی نده.'],
  examiner: ['ممتحن', 'تو ممتحن هستی. یکی‌یکی سؤال بپرس، راهنمایی نکن، پس از پنج پاسخ نقاط قوت و ضعف را با شاهد از پاسخ‌ها بگو. اگر شواهد کم است بگو کافی نیست.']
}
let role = 'teacher', chat = [], draft = '', busy = null
function learnerBrief() {
  const weak = {}; state.log.slice(-200).filter(e => e.s === 'wrong').forEach(e => (weak[e.a] = (weak[e.a] || 0) + 1))
  return `وضعیت شاگرد (فارسی‌زبان): ${Object.entries(SKILLS).map(([k, t]) => { const m = mastery(k); return t + ' ' + (m.sure === 'ناکافی' ? 'نامعلوم' : Math.round(m.p * 100) + '٪') }).join('، ')}. درس‌های تمام‌شده: ${Object.keys(state.done).length}. دشواری‌های اخیر: ${Object.entries(weak).sort((a, b) => b[1] - a[1]).slice(0, 8).map(x => x[0]).join('، ') || 'ثبت نشده'}.`
}
const aiKey = () => sessionStorage.getItem('lisan.key') || localStorage.getItem('lisan.key') || ''
const system = () => ROLES[role][1] + '\n' + learnerBrief()
views.tutor = () => `<h1>معلم هوشمند</h1><p>اختیاری است و هیچ درسی به آن وابسته نیست. ممکن است اشتباه کند؛ گفته‌هایش وارد نمره و مرور نمی‌شود.</p><div class="tabs">${Object.entries(ROLES).map(([k, r]) => btn(r[0], 'role', [k], k === role ? 'on' : '')).join('')}</div>
<div id="chat">${chat.map(m => `<div class="msg ${m.role}">${esc(m.content).replace(/\n/g, '<br>')}</div>`).join('')}</div>
<form data-do="ask"><textarea name="v" required placeholder="بنویس…">${esc(draft)}</textarea><div class="row"><button class="primary" ${state.ai.url && state.ai.model ? '' : 'disabled'}>${busy ? 'در حال پاسخ…' : 'فرستادن'}</button>${btn('کپی برای هوش مصنوعی دیگر', 'copyPrompt', [], 'quiet')}${btn('گفت‌وگوی تازه', 'clearChat', [], 'quiet')}</div></form>
<details><summary>چه چیزی فرستاده می‌شود؟</summary><p>پیام‌های همین گفت‌وگو و این خلاصه. ضبط صدا، کتاب و یادداشت فرستاده نمی‌شود.</p><pre>${esc(system())}</pre></details>
<details ${state.ai.url ? '' : 'open'}><summary>اتصال</summary><p>هر سرویس سازگار با OpenAI که از مرورگر درخواست بپذیرد. هزینه با حساب خودت است. بدون اتصال هم می‌توانی متن را کپی کنی و در هر چت دیگری بگذاری.</p><form data-do="aiSet"><label>نشانی پایه<input name="url" type="url" dir="ltr" placeholder="https://.../v1" value="${esc(state.ai.url)}" required></label><label>نام مدل<input name="model" dir="ltr" value="${esc(state.ai.model)}" required></label><label>کلید API<input name="key" type="password" dir="ltr" autocomplete="off" placeholder="${aiKey() ? 'ذخیره شده' : ''}"></label><label class="chk"><input type="checkbox" name="keep"> کلید روی این دستگاه بماند (وگرنه با بستن زبانه پاک می‌شود)</label><div class="row"><button class="primary">ذخیره</button>${btn('پاک کردن کلید', 'dropKey', [], 'danger')}</div></form><small>کلید در پشتیبان نمی‌آید.</small></details>`
actions.role = r => { role = r; chat = []; draw() }
actions.clearChat = () => { busy?.abort(); busy = null; chat = []; draw() }
actions.askAbout = w => { role = 'lexic'; chat = []; draft = 'دربارهٔ واژهٔ «' + w + '» توضیح بده: ریشه، وزن، معنا و خاستگاه.'; $('#sheet').hidden = true; go('tutor') }
actions.copyPrompt = async () => { const t = system() + '\n\n' + ($('[name=v]').value || 'شروع کن.'); try { await navigator.clipboard.writeText(t); toast('کپی شد.') } catch { toast('کپی نشد؛ متن را از «چه چیزی فرستاده می‌شود» بردار.') } }
actions.dropKey = () => { sessionStorage.removeItem('lisan.key'); localStorage.removeItem('lisan.key'); draw(); toast('کلید پاک شد.') }
actions.aiSet = f => {
  const u = new URL(f.get('url')); if (u.protocol !== 'https:' && !/^(localhost|127\.)/.test(u.hostname)) return toast('نشانی باید https باشد.')
  state.ai = { url: f.get('url').replace(/\/+$/, ''), model: f.get('model').trim() }
  if (f.get('key')) { actions.dropKey(); (f.get('keep') ? localStorage : sessionStorage).setItem('lisan.key', f.get('key').trim()) }
  save(); draw(); toast('ذخیره شد.')
}
actions.ask = async f => {
  if (busy) return
  const mine = { role: 'user', content: f.get('v') }, talk = chat
  talk.push(mine); draft = ''; const ctl = (busy = new AbortController()); const t = setTimeout(() => ctl.abort(), 90000); draw()
  try {
    const r = await fetch(state.ai.url + '/chat/completions', { method: 'POST', signal: ctl.signal, headers: { 'content-type': 'application/json', ...(aiKey() ? { authorization: 'Bearer ' + aiKey() } : {}) }, body: JSON.stringify({ model: state.ai.model, messages: [{ role: 'system', content: system() }, ...talk.slice(-16)] }) })
    if (!r.ok) throw Error(r.status === 401 || r.status === 403 ? 'کلید پذیرفته نشد.' : r.status === 429 ? 'سقف استفاده پر شده است.' : 'سرویس خطای ' + r.status + ' داد.')
    const c = (await r.json()).choices?.[0]?.message?.content; if (!c) throw Error('پاسخ خالی بود.')
    talk.push({ role: 'assistant', content: c })
  } catch (e) { talk.splice(talk.indexOf(mine), 1); if (talk === chat) { draft = mine.content; toast('پاسخی نیامد: ' + (e.name === 'TypeError' ? 'اینترنت یا اجازهٔ CORS سرویس را بررسی کن.' : e.name === 'AbortError' ? 'زمان تمام شد.' : e.message)) } }
  clearTimeout(t); if (busy === ctl) busy = null; if (view === 'tutor') draw()
}

/* ---------- progress ---------- */
views.progress = () => {
  const errs = {}, why = {}
  state.log.forEach(e => { if (e.s === 'wrong') (errs[e.c + '#' + e.k] ||= []).push(e); if (e.why) why[e.why] = (why[e.why] || 0) + 1 })
  const open = Object.values(errs).filter(l => { const c = l[0].c, k = l[0].k, last = state.log.filter(e => e.c === c && e.k === k).at(-1); return !['solo'].includes(last?.s) || Date.now() - last.t < 2 * DAY }), test = state.log.filter(e => e.unseen && ['solo', 'wrong'].includes(e.s))
  const lately = [...Array(28)].map((_, i) => state.sessions[today(Date.now() - (27 - i) * DAY)] || 0), mx = Math.max(1, ...lately)
  return `<h1>پیشرفت</h1>${card('شش مهارت جدا', Object.entries(SKILLS).map(([k, t]) => { const m = mastery(k); return k === 'P' ? `<p><b>${t}</b> <small>${fa(state.log.filter(e => e.k === 'P').length)} ضبط. برنامه تلفظ را نمره نمی‌دهد.</small></p>` : `<label><b>${t}</b> <small>شواهد: ${m.sure}</small><progress max="1" value="${m.p}"></progress></label>` }).join('') + '<small>این نوار، احتمال به یاد داشتن در زمان را می‌سنجد. با یک پاسخ درست پر نمی‌شود.</small>')}
  ${card('انتقال به متن و صدای تازه', test.length ? `<p>${fa(test.filter(e => e.s === 'solo').length)} پاسخ درست از ${fa(test.length)}، بدون راهنما.</p>` : '<p>هنوز نسنجیده‌ایم.</p>')}${btn('سنجش با متن ندیده', 'open', ['transfer', 'now'])}
  ${card('۲۸ روز اخیر', '<div class="bars">' + lately.map(n => `<i style="height:${(n / mx) * 100}%" title="${n}"></i>`).join('') + '</div>')}
  ${card('دفتر خطا', (Object.keys(why).length ? '<p>علت‌هایی که گفتی: ' + Object.entries(why).sort((a, b) => b[1] - a[1]).map(([k, n]) => CAUSES[k] + ' (' + fa(n) + ')').join('، ') + '</p>' : '') + (open.slice(-25).reverse().map(l => `<div class="line">${ar(l.at(-1).a)}<small>${SKILLS[l[0].k]} • ${fa(l.length)} بار • پاسخ تو: ${esc(l.at(-1).g)}</small></div>`).join('') || '<p>خطای بازی نداری.</p>'))}
  ${card('مرور', `<p>${fa(dueCards().length)} مورد سررسید شده، ${fa(Object.keys(state.cards).length)} مورد در حافظهٔ مرور.</p>${btn('شروع مرور', 'open', ['review', 'due'], 'primary')}`)}
  ${state.v1 ? card('نسخهٔ قبلی', `<p>${fa(state.v1.done.length)} جلسه از لِسان ۱ منتقل شده است.</p>`) : ''}`
}

/* ---------- settings, backup ---------- */
let incoming = null
views.settings = () => `<h1>تنظیمات</h1>${durable ? '' : '<p class="note bad">مرورگر ذخیره نمی‌کند. قبل از بستن، پشتیبان بگیر.</p>'}
${card('زمان روزانه', Object.entries(TRACKS).map(([k, t]) => `<label>${t.name} <input type="number" min="0" max="120" data-change="min" data-k="${k}" value="${state.set.min[k]}"> دقیقه</label>`).join(''))}
${card('نمایش', `<label>اندازهٔ نوشته <input type="range" min="14" max="24" data-change="font" value="${state.set.font}"></label><label>پوسته <select data-change="dark">${[['', 'مثل دستگاه'], ['0', 'روشن'], ['1', 'تیره']].map(([v, t]) => `<option value="${v}" ${(state.set.dark == null ? '' : +state.set.dark + '') === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>${[['translit', 'خواندن با حروف فارسی زیر متن'], ['arabic', 'محیط عربی: منو به عربی'], ['memorize', 'ابزار حفظ قرآن']].map(([k, t]) => `<label class="chk"><input type="checkbox" data-change="flag" data-k="${k}" ${state.set[k] ? 'checked' : ''}> ${t}</label>`).join('')}<label>سرعت صدا <select data-change="rate">${[0.7, 0.85, 1].map(r => `<option ${r === state.set.rate ? 'selected' : ''} value="${r}">${fa(r, 2)}</option>`).join('')}</select></label>`)}
${card('پشتیبان', `<p>سابقه در همین مرورگر است. ماهی یک بار فایل پشتیبان بگیر و با همان فایل به دستگاه دیگر برو.</p><div class="row">${btn('دریافت پشتیبان', 'backup', [false], 'primary')}${btn('همراه ضبط‌ها و کتاب‌ها', 'backup', [true], 'quiet')}</div><label>بازیابی <input type="file" accept=".json" data-change="restore"></label><div id="inc">${incoming ? incomingView() : ''}</div>`)}
${card('شروع از نو', btn('پاک کردن همهٔ سابقه', 'wipe', [], 'danger'))}
${card('منابع و مجوزها', sources())}`
Object.assign(changes, {
  min: (v, e) => { state.set.min[e.dataset.k] = clamp(+v || 0, 0, 120); save() }, font: v => { state.set.font = +v; save(); document.documentElement.style.fontSize = v + 'px' },
  dark: v => { state.set.dark = v === '' ? null : v === '1'; save(); draw() }, flag: (v, e) => { state.set[e.dataset.k] = v; save(); draw() }, rate: v => { state.set.rate = +v; save() },
  restore: async (_, el) => {
    try {
      const raw = JSON.parse(await el.files[0].text()), s = raw.state || raw
      const ok = s.version === 2 && Array.isArray(s.log) && Array.isArray(s.items) && [s.cards, s.done].every(x => x && typeof x === 'object')
      if (!ok && !Array.isArray(s.events)) throw 0
      incoming = { s: ok ? s : fromV1(s), blobs: raw.blobs || [] }; $('#inc').innerHTML = incomingView()
    } catch { toast('این فایل پشتیبان لِسان نیست؛ چیزی تغییر نکرد.') }
  }
})
function merge(a, b) {
  const by = (x, y) => [...new Map([...x, ...y].map(e => [e.id, e])).values()], out = { ...a, log: by(b.log, a.log).sort((p, q) => p.t - q.t), items: by(b.items, a.items), cards: { ...a.cards }, done: { ...a.done }, pos: { ...b.pos, ...a.pos }, sessions: { ...a.sessions } }
  for (const [k, c] of Object.entries(b.cards)) if (!out.cards[k] || (c.last || 0) > (out.cards[k].last || 0)) out.cards[k] = c
  for (const [k, d] of Object.entries(b.done)) out.done[k] = [...new Set([...(out.done[k] || []), ...d])].sort()
  for (const k of Object.keys(out.pos)) if (!a.pos[k] && a.done[k]) delete out.pos[k]
  out.skip = { ...b.skip, ...a.skip }; out.exams = [...new Map([...(b.exams || []), ...(a.exams || [])].map(e => [e.t, e])).values()].sort((p, q) => p.t - q.t)
  for (const [k, n] of Object.entries(b.sessions || {})) out.sessions[k] = Math.max(n, out.sessions[k] || 0)
  if (b.v1 && !a.v1) out.v1 = b.v1
  return out
}
function incomingView() {
  const b = incoming.s, m = merge(state, b), clash = Object.keys(b.cards).filter(k => state.cards[k] && state.cards[k].last !== b.cards[k].last), items = b.items.filter(x => { const y = state.items.find(z => z.id === x.id); return y && y.text !== x.text })
  return `<div class="note"><b>پیش‌نمایش</b><table><tr><th></th><th>اینجا</th><th>فایل</th><th>پس از ادغام</th></tr>${[['پاسخ', x => x.log.length], ['کارت مرور', x => Object.keys(x.cards).length], ['درس تمام‌شده', x => Object.keys(x.done).length], ['یادداشت و کارت شخصی', x => x.items.length]].map(([t, f]) => `<tr><td>${t}</td><td>${fa(f(state))}</td><td>${fa(f(b))}</td><td>${fa(f(m))}</td></tr>`).join('')}</table><p>${fa(clash.length)} کارت در دو طرف فرق دارد؛ مرور تازه‌تر می‌ماند. ${fa(items.length)} یادداشت متفاوت است؛ نسخهٔ همین دستگاه می‌ماند. تنظیمات این دستگاه عوض نمی‌شود.</p>${incoming.blobs.length ? '<p>' + fa(incoming.blobs.length) + ' ضبط یا کتاب هم اضافه می‌شود.</p>' : ''}${btn('ادغام', 'mergeIn', [], 'primary')} ${btn('انصراف', 'cancelIn', [], 'quiet')}</div>`
}
actions.cancelIn = () => { incoming = null; draw() }
actions.mergeIn = async () => {
  const { s, blobs } = incoming; state = merge(state, s); save()
  for (const b of blobs) await vault.put(b.data ? { ...b, data: undefined, blob: await (await fetch(b.data)).blob() } : b)
  incoming = null; draw(); if (durable) toast('ادغام شد.')
}
actions.backup = async full => {
  const blobs = []
  if (full) for (const k of ['book', 'rec']) for (const b of await vault.all(k)) blobs.push(b.blob ? { ...b, blob: undefined, data: await new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result); r.readAsDataURL(b.blob) }) } : b)
  const a = document.createElement('a'); a.href = blobUrl(new Blob([JSON.stringify({ app: 'lisan', state, blobs })], { type: 'application/json' })); a.download = 'lisan-' + today() + '.json'; a.click()
}
let sure = 0
actions.wipe = async b => { if (Date.now() - sure > 6000) { sure = Date.now(); b.textContent = 'مطمئنی؟ دوباره بزن'; return } state = fresh(); save(); for (const k of ['rec', 'book']) for (const x of await vault.all(k)) await vault.del(x.id); books = []; go('home') }
const link = (u, t) => `<a href="${esc(u)}" target="_blank" rel="noreferrer">${esc(t)}</a>`
const sources = () => `<table><tr><th>بخش</th><th>منبع</th><th>مجوز</th></tr>
<tr><td>متن قرآن</td><td>${link('https://tanzil.net', 'Tanzil Project')}</td><td>CC BY 3.0، بدون تغییر</td></tr>
<tr><td>تحلیل صرفی</td><td>${link('https://corpus.quran.com', 'Quranic Arabic Corpus')}</td><td>GNU GPL</td></tr>
<tr><td>ترجمه</td><td>محمدمهدی فولادوند، از تنزیل</td><td>غیرتجاری</td></tr>
<tr><td>تلاوت</td><td>محمود خلیل حصری، ${link('https://everyayah.com', 'EveryAyah')}</td><td>پخش برخط؛ در برنامه بسته‌بندی نشده</td></tr>
<tr><td>گفت‌وگوی عراقی</td><td>${link('https://archive.org/details/DLI_Iraqi_Arabic_audio', 'DLI Iraqi Arabic, 1983')}</td><td>اثر دولت آمریکا؛ مجوز صریح ثبت نشده</td></tr>
<tr><td>گفتار آزاد عراقی</td><td>${link('https://huggingface.co/datasets/facebook/omnilingual-asr-corpus', 'Meta Omnilingual ASR Corpus، بخش acm_Arab')}</td><td>CC BY 4.0؛ برش، یکسان‌سازی بلندی و املای متن از ماست. شهر گوینده‌ها در منبع نیامده</td></tr>
<tr><td>واژه‌های عربی</td><td>${link('https://lingualibre.org', 'Lingua Libre')} در ویکی‌انبار</td><td>برای هر فایل جدا</td></tr>
<tr><td>صحیفه و خطبه‌ها</td><td>${link('https://ar.wikisource.org', 'ویکی‌نبشتهٔ عربی')}</td><td>CC BY-SA</td></tr></table>
<p><small>درس‌ها، ترجمه‌ها و توضیح‌های دستوری را Devin نوشته است و استاد عربی یا گویشور بغدادی هنوز بازبینی‌شان نکرده است.</small></p>
<details><summary>فهرست ${fa(Object.keys(C.credit).length)} ضبط واژه</summary>${Object.values(C.credit).map(c => `<div>${link(c[3], c[1])} • ${esc(c[0])} • ${esc(c[2])}</div>`).join('')}</details><details><summary>اطلاعیهٔ تنزیل</summary><pre dir="ltr">${esc(QURAN.notice)}</pre></details>`

load()
addEventListener('storage', e => { if (e.key === KEY && e.newValue) { load(); if (view !== 'run') draw() } })
addEventListener('beforeunload', stopRecording)
{
  const [v, a] = location.hash.slice(1).split(/\/(.*)/s)
  go(views[v] && v !== 'done' ? v : 'home', a ? decodeURIComponent(a) : null)
}
if ('serviceWorker' in navigator && /^http/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(() => {})
