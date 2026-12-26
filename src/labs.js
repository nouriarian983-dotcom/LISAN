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
  if (x) { N.push([x.ir.split('،')[0], 'بغدادی', '#b4572e', null]); x.claim.cog.split(/[؛;]/).filter(Boolean).slice(0, 3).forEach(c => N.push([c.trim().length > 20 ? c.trim().slice(0, 19) + '…' : c.trim(), 'هم‌ریشه/مقایسه', '#8a6d1f', null])) }
  if (!N.length) return ''
  const W = 640, H = 420, pos = N.map((_, i) => { const t = (2 * Math.PI * i) / N.length - Math.PI / 2; return [W / 2 + Math.cos(t) * 235, H / 2 + Math.sin(t) * 165] })
  return `<svg class="graph" viewBox="0 0 ${W} ${H}" role="img" aria-label="گراف خانوادهٔ ${rootLetters(root)}">${pos.map(([a, b], i) => `<line x1="${W / 2}" y1="${H / 2}" x2="${a}" y2="${b}" stroke="${N[i][2]}"/>`).join('')}<circle cx="${W / 2}" cy="${H / 2}" r="46" class="core"/><text x="${W / 2}" y="${H / 2 + 8}" class="gr">${rootLetters(root)}</text>${pos.map(([a, b], i) => `<g ${N[i][3] ? `data-do="go" data-a="${esc(JSON.stringify(N[i][3]))}" class="hot"` : ''}><rect x="${a - 72}" y="${b - 26}" width="144" height="52" rx="12" stroke="${N[i][2]}"/><text x="${a}" y="${b}" class="gn">${esc(N[i][0])}</text><text x="${a}" y="${b + 18}" class="gs">${esc(N[i][1])}</text></g>`).join('')}</svg>`
}
const LABS = [['context', 'واژه در بافت'], ['voices', 'دو گفتار'], ['bridge', 'چهار گونه'], ['sand', 'جمله‌ساز'], ['root', 'کاوش ریشه'], ['ety', 'ریشه‌شناسی'], ['verb', 'صرف فعل'], ['sound', 'تلفظ'], ['traps', 'دام‌های فارسی']]
views.lab = arg => {
  const [k, v] = String(arg || 'root').split('/')
  if (!LABS.some(([key]) => key === k)) return views.lab('root')
  return `${btn('← تمرین', 'go', ['practice'], 'quiet')}<h1>آزمایشگاه</h1><div class="tabs">${LABS.map(([x, t]) => btn(t, 'go', ['lab', x], x === k ? 'on' : '')).join('')}</div>` + { context: contextLab, voices: voiceLab, bridge: labBridge, sand: labSand, root: labRoot, ety: labEty, verb: labVerb, sound: labSound, traps: labTraps }[k](v)
}
actions.findRoot = f => { const q = norm(f.get('q')), r = QURAN.roots.find(x => x && norm(x) === q) || C.lex.find(x => norm(x.root) === q)?.root || C.lex.find(x => x.fam.some(y => norm(y[0]) === q))?.root || (index().get(bareWord(f.get('q'))) || []).map(h => ana(...h).root).find(Boolean); r ? go('lab', 'root/' + r) : toast('این ریشه یا واژه در دادهٔ برنامه نیست.') }
let rootRefs = [], selectedRefs = []
const reference = ([s, a, i]) => SURA[s - 1] + ' ' + fa(a) + '، واژهٔ ' + fa(i + 1)
function verseContext([s, a, i], full = true) {
  const words = ayahWords(s, a)
  const start = full ? 0 : Math.max(0, i - 4)
  const text = words.slice(start, full ? words.length : i + 5)
    .map((w, j) => start + j === i ? '<mark>' + esc(w) + '</mark>' : esc(w)).join(' ')
  return '<div class="ar q" lang="ar" dir="rtl">' + text + '</div>'
}
function rootExample(ref, full) {
  const [s, a, i] = ref
  const x = ana(s, a, i)
  const info = full ? '<p>' + ar(x.lemma || '—') + ' • ' + esc(explainTag(x.tag)) +
    '</p><p>' + esc(QURAN.suras[s - 1][a - 1][2]) + '</p>' : ''
  return verseContext(ref, full) + info + btn(reference(ref), 'go', ['quran', s + ':' + a], 'chip')
}
function rootPage(start) {
  const end = Math.min(rootRefs.length, start + 20)
  const controls = '<div class="row">' + (start ? btn('قبلی', 'rootPage', [start - 20], 'quiet') : '') +
    '<small>' + fa(start + 1) + ' تا ' + fa(end) + ' از ' + fa(rootRefs.length) + '</small>' +
    (end < rootRefs.length ? btn('بعدی', 'rootPage', [end]) : '') + '</div>'
  const entries = rootRefs.slice(start, end).map((ref, i) => {
    const selected = selectedRefs.includes(i + start)
    return '<div class="line">' + rootExample(ref, false) +
      btn(selected ? 'برداشتن از مقایسه' : 'مقایسه', 'selectRef', [start + i, start], selected ? 'primary' : 'quiet') + '</div>'
  })
  return controls + entries.join('') + controls
}
actions.rootPage = start => {
  $('#examples').innerHTML = rootPage(start)
  $('#examples').scrollIntoView()
}
actions.selectRef = (index, start) => {
  if (selectedRefs.includes(index)) selectedRefs = selectedRefs.filter(i => i !== index)
  else selectedRefs = [...selectedRefs.slice(-1), index]
  const refs = selectedRefs.map(i => rootRefs[i])
  const title = refs.map(reference).join(' و ')
  const compare = $('#compare')
  compare.innerHTML = '<div class="examples">' + refs.map(ref => card('', rootExample(ref, true))).join('') + '</div>' +
    (refs.length === 2 ? btn('یادداشت مقایسه', 'noteOn', [rootLetters(ana(...refs[0]).root) + ' • ' + title], 'primary') :
      refs.length ? '<p>یک شاهد دیگر از فهرست انتخاب کن.</p>' : '')
  $('#examples').innerHTML = rootPage(start)
  if (refs.length === 2) compare.scrollIntoView()
  else $('#examples [data-do="selectRef"][data-a="[' + index + ',' + start + ']"]')?.focus()
}
function labRoot(r = 'سلم') {
  const q = roots().get(r), L = q ? [...q].sort((a, b) => b[1][0] - a[1][0]) : [], refs = []
  QURAN.suras.forEach((S, s) => S.forEach((A, a) => { for (let i = 0; i < A[3].length; i += 3) if (QURAN.roots[A[3][i]] === r) refs.push([s + 1, a + 1, i / 3]) }))
  rootRefs = refs
  selectedRefs = []
  return `<form data-do="findRoot" class="row"><input name="q" class="grow ar" dir="rtl" placeholder="ریشه یا واژه: علم، مكتوب" required><button class="primary">بیاب</button></form><h2>${ar(rootLetters(r))} <small>${fa(refs.length)} بار در قرآن</small></h2>${sensesForRoot(r)}${graph(r)}${C.lex.some(x => x.root === r) ? btn('خاستگاه و مقایسه', 'go', ['lab', 'ety/' + r], 'primary') : '<p><small>برای این ریشه هنوز مدخل تاریخی ننوشته‌ام. این گراف فقط خانوادهٔ قرآنی را نشان می‌دهد.</small></p>'}
  ${L.length ? '<table><tr><th>واژهٔ پایه</th><th>تعداد</th></tr>' + L.map(([l, e]) => `<tr><td class="ar">${esc(l)}</td><td>${fa(e[0])}</td></tr>`).join('') + '</table>' : ''}
  ${refs.length ? '<h2>در بافت</h2><p>دو شاهد را انتخاب کن تا ساخت واژه و ترجمهٔ آیه‌ها را کنار هم ببینی.</p><section id="compare" aria-live="polite"></section><section id="examples">' + rootPage(0) + '</section>' : ''}`
}
function labEty(r) {
  const x = C.lex.find(l => l.root === r)
  return x ? `<h2>${ar(rootLetters(r))}</h2>${sensesForRoot(r)}${rootCard(x)}${btn('همهٔ ریشه‌ها', 'go', ['lab', 'ety'], 'quiet')}` : `<p>${fa(C.lex.length)} خانواده. «نیازمند شاهد» یعنی مدرک مستقیم کافی در این مدخل نداریم. «محتمل» و «فرضیهٔ تاریخی» پیشنهادند. «اختلافی» یعنی چند تحلیل مطرح است.</p>` + C.lex.map(l => btn(`${ar(rootLetters(l.root))} ${esc(l.core)} <small>${esc(l.claim.grade)}</small>`, 'go', ['lab', 'ety/' + l.root], 'list')).join('')
}
let vform = 1
function labVerb(r = 'كتب') {
  const v = verbOf(r)
  const weak = !isSound(r)
  const pattern = WEAK[r]
  const lesson = r => Object.keys(TENSE).map(t => btn('تمرین ' + TENSE[t], 'open', ['verb', r + '-' + t], 'quiet')).join('')
  const irregular = pattern ? '<p class="note">' + esc(pattern.rule) + '</p>' + conjTable(r, 1) + lesson(r) : ''
  const att = new Map()
  if (weak || !v) QURAN.suras.forEach((S, s) => S.forEach((A, a) => { for (let i = 0; i < A[3].length; i += 3) if (QURAN.roots[A[3][i]] === r) { const t = QURAN.tags[A[3][i + 2]]; if (t[0] === 'V') { const [m, , suf] = t.split('~'); const k = explainTag(m + '~~'); if (!att.has(k) || !suf) att.set(k, ayahWords(s + 1, a + 1)[i / 3]) } } }))
  return `<form data-do="pickVerb" class="row"><input name="q" class="grow ar" dir="rtl" value="${esc(r)}" placeholder="سه حرف ریشه" required><button class="primary">صرف کن</button></form><div class="row">${VERBS.map(x => btn(x[3], 'go', ['lab', 'verb/' + x[0]], 'chip')).join('')}</div>
  <h2>معتل‌های پرکاربرد</h2><div class="row">${Object.keys(WEAK).map(root => btn(ar(inflect(root, 1, 'past', '3MS')) + ' ' + verbMeaning(root), 'go', ['lab', 'verb/' + root], 'chip')).join('')}</div>
  <h2>${ar(rootLetters(r))}</h2>
  <div class="row">${sensesForRoot(r)}${weak ? '' : btn('درس باب ' + fa(vform), 'open', ['syntax', 'form' + vform])}</div>
  ${irregular || (weak ? '<p class="note">این ریشه حرف عله، همزه یا تکرار دارد و الگوی منظم نمی‌سازد. به جای ساختن شکلِ نامطمئن، شکل‌های واقعی آن را از قرآن می‌آورم.</p>' : `<label>باب <select data-change="vform">${[1, 2, 3, 4, 5, 6, 7, 8, 10].map(f => `<option value="${f}" ${f === vform ? 'selected' : ''}>${fa(f)} • ${BAB[f]}</option>`).join('')}</select></label><p><small>${vform > 1 ? 'این جدول الگوی باب را نشان می‌دهد. همهٔ ریشه‌ها در همهٔ باب‌ها به‌کار نمی‌روند؛ وجود واژه را در فرهنگ لغت بررسی کن.' : v ? 'معنا: ' + v[3] : 'حرکت حرف دوم در باب ۱ قاعدهٔ قطعی ندارد؛ برای این ریشه فرض َ / ُ گذاشته شده است.'}</small></p>${conjTable(r, vform)}${v && vform === 1 ? lesson(r) : ''}`)}
  ${att.size ? '<h2>شکل‌های موجود در قرآن</h2><table>' + [...att].slice(0, 40).map(([k, w]) => `<tr><td>${esc(k)}</td><td class="ar">${esc(w)}</td></tr>`).join('') + '</table>' : ''}`
}
changes.vform = v => { vform = +v; draw() }
actions.pickVerb = f => {
  const r = strip(f.get('q')).replace(/ک/g, 'ك').replace(/ی/g, 'ي').replace(/\s/g, '')
  const root = Object.keys(WEAK).find(k => strip(inflect(k, 1, 'past', '3MS')) === r) || r
  if (/^[ء-غف-ي]{3}$/.test(root)) go('lab', 'verb/' + root)
  else toast('سه حرف ریشه را بنویس.')
}
const labTraps = () => '<p>واژه‌هایی که فارسی‌زبان گمان می‌کند می‌شناسد.</p>' + C.lex.filter(x => x.trap && x.trap !== '—').map(x => `<div class="line">${btn(rootLetters(x.root), 'go', ['lab', 'ety/' + x.root], 'chip')} ${esc(x.trap)}</div>`).join('') + (() => { const n = state.log.filter(e => e.why === 'persian'); return n.length ? '<h2>جاهایی که خودت علامت زدی «فارسی گولم زد»</h2>' + n.slice(-20).map(e => `<div class="line">${ar(e.a)} <small>پاسخ تو: ${esc(e.g)}</small></div>`).join('') : '' })()

/* ---------- pronunciation: measured comparison, never a score ---------- */
const labSound = () => `<p>برنامه بلندی، کشش و آهنگ دو صدا را کنار هم می‌گذارد. درستی مخرج، لهجه یا تجوید را اندازه نمی‌گیرد؛ آن را با گوش و در صورت امکان با معلم بسنج.</p><details class="card"><summary>الفبا و حرکت‌ها • فصیح</summary><p>هر صدا برشی از گفتار پیوسته است. در مرز آن ممکن است بخشی از صدای کناری را بشنوی.</p>${C.letters.map(letterCard).join('')}</details><h2>صداهای نزدیک</h2>${C.pairs.map((p, i) => `<details class="card"><summary><b class="ar">${p.k.replace('/', ' / ')}</b> <small>${fa(p.items.length)} جفت</small></summary>${[...new Set(p.k.split('/'))].map(l => C.letters.find(x => x.l === l)).filter(Boolean).map(l => `<p>${ar(l.l)} ${esc(l.how)}</p>`).join('')}${p.items.map(e => `<div class="line">${e.map(x => ar(x.w) + say(x.id) + recorder(x.id, x.w)).join('')}</div>`).join('')}${btn('آزمون گوش', 'ear', [i], 'primary')}</details>`).join('')}<h2>ضبط‌های من</h2><div id="mine"></div>`
UNIT.ear = { ids: () => [], info: i => ({ title: 'آزمون گوش • ' + C.pairs[i].k }), steps: i => [...Array(8)].map(() => ({ title: 'کدام بود؟', q: askPair(C.pairs[i]) })) }
actions.ear = i => openRun('ear', i, 0)
after.lab = async arg => {
  if (!String(arg).startsWith('sound')) return
  const R = (await vault.all('rec').catch(() => [])).sort((a, b) => b.t - a.t), n = $('#mine'); if (!n) return
  const oldClips = state.items.filter(x => x.kind === 'clip' && /^data:audio\//i.test(x.text))
    .map(x => '<div class="item"><div class="grow">' + ar(x.title) + '<small>لِسان ۱</small></div>' +
      btn('پخش', 'legacyClip', [x.id]) + btn('حذف', 'delItem', [x.id], 'quiet') + '</div>').join('')
  n.innerHTML = oldClips + R.map(r => `<div class="item"><div class="grow">${ar(r.label)}<small>${new Date(r.t).toLocaleDateString('fa-IR')}</small></div>${btn('▶', 'playRec', [r.id])}${btn('حذف', 'delRec', [r.id], 'quiet')}</div>`).join('') || '<p>هنوز ضبطی نیست. ضبط‌ها فقط روی همین دستگاه می‌مانند.</p>'
}
actions.legacyClip = id => {
  const old = state.items.find(x => x.id === id && x.kind === 'clip')
  if (old && /^data:audio\//i.test(old.text)) play(old.text)
}
let rec = null
function stopRecording() {
  if (!rec) return
  rec.cancel = true
  if (rec.m?.state === 'recording') rec.m.stop()
  rec = null
}
actions.record = async (id, label, b) => {
  if (rec) {
    if (rec.m?.state === 'recording') rec.m.stop()
    return
  }
  stopFeedback()
  stopAudio()
  const me = rec = {}
  let s, m
  try {
    s = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false } })
    if (me.cancel || !b.isConnected) {
      s.getTracks().forEach(t => t.stop())
      if (rec === me) rec = null
      return
    }
    m = me.m = new MediaRecorder(s)
  } catch {
    s?.getTracks().forEach(t => t.stop())
    if (rec === me) rec = null
    if (!me.cancel) toast('میکروفون در دسترس نیست. می‌توانی بدون ضبط هم بلند تکرار کنی.')
    return
  }
  const parts = []
  m.ondataavailable = e => parts.push(e.data)
  m.onstop = async () => {
    s.getTracks().forEach(t => t.stop()); clearTimeout(me.timer); if (rec === me) rec = null
    b.textContent = '● دوباره ضبط کن'; b.classList.remove('live')
    if (me.cancel) return
    const blob = new Blob(parts, { type: m.mimeType }), r = { id: uid(), kind: 'rec', label: label || '', ref: id, t: Date.now(), blob }
    if (!blob.size) return toast('صدایی ضبط نشد.')
    await vault.put(r).catch(() => toast('ضبط ذخیره نشد؛ فقط الان قابل شنیدن است.'))
    record('rec:' + (id || label), 'P', 'self')
    if (b.isConnected) await compare(b.parentElement.querySelector('.cmp'), blob, id)
  }
  try { m.start() }
  catch {
    s.getTracks().forEach(t => t.stop())
    rec = null
    return toast('ضبط شروع نشد. دوباره تلاش کن.')
  }
  b.textContent = '■ پایان ضبط'; b.classList.add('live')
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
  const strokes = []
  const drawStroke = path => {
    g.beginPath(); g.moveTo(...path[0])
    for (const point of path) g.lineTo(...point)
    g.stroke()
  }
  const paint = () => {
    g.clearRect(0, 0, cv.width, cv.height)
    g.font = '300px Naskh'; g.textAlign = 'center'
    const bounds = g.measureText(t)
    const baseline = (cv.height + bounds.actualBoundingBoxAscent - bounds.actualBoundingBoxDescent) / 2
    g.fillStyle = getComputedStyle(cv).color
    g.globalAlpha = .35
    g.fillText(t, cv.width / 2, baseline)
    g.globalAlpha = 1
    g.lineWidth = 10; g.lineCap = g.lineJoin = 'round'
    g.strokeStyle = getComputedStyle(cv).getPropertyValue('--main').trim()
    strokes.forEach(drawStroke)
  }
  paint(); document.fonts?.load('300px Naskh', t).then(paint)
  cv.base = () => { strokes.length = 0; paint() }
  cv.undo = () => { strokes.pop(); paint() }
  cv.hasInk = () => strokes.length > 0
  const at = e => { const r = cv.getBoundingClientRect(); return [((e.clientX - r.left) * cv.width) / r.width, ((e.clientY - r.top) * cv.height) / r.height] }
  cv.onpointerdown = e => {
    if (!e.isPrimary) return
    cv.setPointerCapture(e.pointerId)
    strokes.push([at(e)])
    drawStroke(strokes.at(-1))
  }
  cv.onpointermove = e => {
    if (!e.isPrimary || !cv.hasPointerCapture(e.pointerId) || !strokes.length) return
    const path = strokes.at(-1), point = at(e)
    drawStroke([path.at(-1), point])
    path.push(point)
  }
}
actions.clearPad = b => b.closest('.trace').querySelector('canvas').base()
actions.undoPad = b => b.closest('.trace').querySelector('canvas').undo()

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
actions.askAbout = w => { role = 'lexic'; chat = []; draft = 'دربارهٔ واژهٔ «' + w + '» توضیح بده: ریشه، وزن، معنا و خاستگاه.'; actions.closeSheet(); go('tutor') }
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
  const open = weakSpots().flatMap(group => Object.keys(group.open).map(id => errs[id])).filter(Boolean)
  const test = state.log.filter(e => e.unseen && (e.verse || e.c.startsWith('h:')) && ['solo', 'wrong', 'skipped'].includes(e.s))
  const lately = [...Array(28)].map((_, i) => state.sessions[localDay(i - 27)] || 0), mx = Math.max(1, ...lately)
  return `<div class="row"><h1 class="grow">پیشرفت</h1>${btn('من', 'go', ['me'], 'quiet')}${btn('تنظیمات', 'go', ['settings'], 'quiet')}</div>${studyReport()}${goalReport()}${card('شش مهارت جدا', Object.entries(SKILLS).map(([k, t]) => { const m = mastery(k); if (k === 'S') {
    const speech = state.log.filter(e => e.k === 'S' && e.s === 'self' && !e.c.startsWith('goal:'))
    return '<p><b>گفتار</b> <small>' + fa(speech.length) + ' خودسنجی، ' + fa(speech.filter(e => e.g === 'روان').length) + ' بار روان به تشخیص خودت</small></p>'
  }
  return k === 'P' ? `<p><b>${t}</b> <small>${fa(state.log.filter(e => e.k === 'P' && !e.c.startsWith('goal:')).length)} ضبط. برنامه تلفظ را نمره نمی‌دهد.</small></p>` : `<label><b>${t}</b> <small>شواهد: ${m.sure}</small><progress max="1" value="${m.p}"></progress></label>` }).join('') + '<small>این نوار برآوردی از پایداری پاسخ‌های مستقل است. با یک پاسخ درست پر نمی‌شود.</small>')}
  ${recallCard()}
  ${card('انتقال به متن و صدای تازه', test.length ? `<p>${fa(test.filter(e => e.s === 'solo').length)} پاسخ درست از ${fa(test.length)}، بدون راهنما.</p>` : '<p>هنوز نسنجیده‌ایم.</p>')}${btn('سنجش با متن ندیده', 'open', ['transfer', 'now'])}
  ${card('۲۸ روز اخیر', '<div class="bars">' + lately.map(n => `<i style="height:${(n / mx) * 100}%" title="${n}"></i>`).join('') + '</div>')}
  ${card('دفتر خطا', (Object.keys(why).length ? '<p>علت‌هایی که گفتی: ' + Object.entries(why).sort((a, b) => b[1] - a[1]).map(([k, n]) => CAUSES[k] + ' (' + fa(n) + ')').join('، ') + '</p>' : '') + (open.slice(-25).reverse().map(l => `<div class="line">${ar(l.at(-1).a)}<small>${SKILLS[l[0].k]} • ${fa(l.length)} بار • پاسخ تو: ${esc(l.at(-1).g)}</small></div>`).join('') || '<p>خطای بازی نداری.</p>'))}
  ${card('مرور', `<p>${fa(dueCards().length)} مورد سررسید شده، ${fa(Object.keys(state.cards).length)} مورد در حافظهٔ مرور.</p>${btn('شروع مرور', 'open', ['review', 'due'], 'primary')}`)}
  ${state.v1 ? card('نسخهٔ قبلی', `<p>${fa(state.v1.done.length)} جلسه از لِسان ۱ منتقل شده است.</p>`) : ''}`
}

/* ---------- settings, backup ---------- */
let incoming = null, previewId = 0, restoring = false
const dictionary = x => x && typeof x === 'object' && !Array.isArray(x) &&
  Object.keys(x).every(k => !Object.hasOwn(Object.prototype, k))
const countValue = x => Number.isSafeInteger(x) && x >= 0
function validateBackup(raw) {
  const input = raw.state || raw
  if (raw.app != null && raw.app !== 'lisan') throw Error('application')
  if (input.version !== 2 && !Array.isArray(input.events)) throw Error('version')
  const check = ok => { if (!ok) throw Error('invalid backup') }
  const unique = rows => Array.isArray(rows) && rows.every(x => typeof x.id === 'string' && x.id) &&
    new Set(rows.map(x => x.id)).size === rows.length
  if (input.version !== 2) {
    check((input.version == null || input.version === 1) && unique(input.events) && unique(input.items || []))
    check(Array.isArray(input.done) && input.done.every(i => countValue(i) && i < 24))
    check(input.events.every(e => typeof e.concept === 'string' && typeof e.skill === 'string' && typeof e.status === 'string'))
  }
  const s = input.version === 2 ? input : fromV1(input)
  check(unique(s.log) && unique(s.items) && unique(raw.blobs ?? []))
  check(s.log.every(e => countValue(e.t) && typeof e.c === 'string' && Object.hasOwn(SKILLS, e.k) &&
    Object.hasOwn(STATUS, e.s) && typeof e.a === 'string' && typeof e.g === 'string'))
  const itemKinds = ['book', 'card', 'note', 'attempt', 'clip', 'journal']
  check(s.items.every(x => typeof x.title === 'string' && typeof x.text === 'string' &&
    itemKinds.includes(x.kind) && (x.t === undefined || countValue(x.t))))
  if (s.created !== undefined) check(countValue(s.created))
  if (s.set !== undefined) {
    check(dictionary(s.set))
    if (s.set.min !== undefined) check(dictionary(s.set.min) && Object.entries(s.set.min).every(([k, v]) =>
      Object.hasOwn(TRACKS, k) && countValue(v) && v <= 120))
    for (const flag of ['translit', 'busy', 'arabic', 'memorize', 'dark', 'effects', 'gates']) {
      if (s.set[flag] != null) check(typeof s.set[flag] === 'boolean')
    }
    if (s.set.rate !== undefined) check([0.7, 0.85, 1].includes(s.set.rate))
    if (s.set.font !== undefined) check(countValue(s.set.font) && s.set.font >= 14 && s.set.font <= 24)
  }
  check(dictionary(s.cards) && dictionary(s.done))
  if (s.set?.marks != null) check(dictionary(s.set.marks) && Object.values(s.set.marks).every(countValue))
  if (s.v1 != null) check(Array.isArray(s.v1.done) && s.v1.done.every(countValue))
  for (const [key, c] of Object.entries(s.cards)) {
    check(/#[RLWSGP]$/.test(key) && countValue(c.n) && Number.isFinite(c.due) && countValue(c.last) &&
      Number.isFinite(c.S) && c.S > 0 && Number.isFinite(c.D) && c.D >= 1 && c.D <= 10)
  }
  check(Object.values(s.done).every(ts => Array.isArray(ts) && ts.length && ts.every(countValue)))
  for (const field of ['skip', 'pos', 'sessions', 'practice']) {
    if (s[field] !== undefined) check(dictionary(s[field]) && Object.values(s[field]).every(countValue))
  }
  if (s.attempts !== undefined) {
    check(dictionary(s.attempts))
    for (const a of Object.values(s.attempts)) check(dictionary(a.results) &&
      Object.entries(a.results).every(([i, v]) => /^\d+$/.test(i) && ['solo', 'fixed', 'helped'].includes(v)))
  }
  for (const [key, draft] of Object.entries(s.attempts || {})) {
    const [kind, id] = key.split(':')
    check(UNIT[kind]?.track && id && key === kind + ':' + id && countValue(s.pos?.[key]))
    if (kind === 'verb') {
      const [root, tense] = id.split('-')
      check(verbMeaning(root) && Object.hasOwn(TENSE, tense))
    }
    const layout = UNIT[kind].layout || 2
    check(draft.layout == null || draft.layout === 2 || draft.layout === layout)
    const steps = UNIT[kind].steps(id, draft.round ?? 0, draft.layout == null || draft.layout < layout)
    check(s.pos[key] < steps.length && Object.keys(draft.results).every(i => steps[i]?.q))
    if (draft.round != null) check(countValue(draft.round))
    for (const flags of [draft.hints, draft.errors, draft.flagged]) {
      if (flags != null) check(dictionary(flags) && Object.entries(flags).every(([i, v]) => steps[i]?.q && v === true))
    }
  }
  if (s.quizzes !== undefined) {
    check(dictionary(s.quizzes))
    for (const [kind, draft] of Object.entries(s.quizzes)) {
      const topic = kind.startsWith('checkpoint:') && checkById.get(kind.slice(11))
      if (topic) check(countValue(draft.round) && draft.questions?.length === (topic.final ? 20 : 10))
      check((topic || ['place', 'exam'].includes(kind)) && Array.isArray(draft.questions) && draft.questions.length >= 6 &&
        draft.questions.length <= 24 && Array.isArray(draft.responses) && draft.responses.length <= draft.questions.length)
      check(draft.examId === undefined || countValue(draft.examId))
      check(draft.responses.every(r => typeof r.v === 'string' && ['solo', 'wrong', 'flawed', 'skipped'].includes(r.status)))
      for (const q of draft.questions) {
        check(typeof q.c === 'string' && typeof q.a === 'string' && Object.hasOwn(SKILLS, q.k) && countValue(q.round))
        if (q.c.startsWith('p:')) check(countValue(q.index) && [0, 1].includes(q.turn))
      }
      const placement = topic ? checkpointSteps(topic, draft.round, draft) : kind === 'place' ? UNIT.place.steps().filter(step => step.q) : null
      if (placement) check(draft.questions.length === placement.length)
      if (draft.examId != null) check(kind === 'exam' && draft.responses.length === draft.questions.length)
      draft.questions.forEach((q, i) => {
        const expected = placement ? placement[i].q : restoreQuestion(q).q
        check(expected.c === q.c && expected.a === q.a && expected.k === q.k)
        const response = draft.responses[i]
        if (!response) return
        if (['flawed', 'skipped'].includes(response.status)) check(response.v === '')
        else check(response.v.trim() && correct(expected, response.v) === (response.status === 'solo'))
      })
    }
  }
  if (s.study !== undefined) check(dictionary(s.study) && Object.entries(s.study).every(([key, ms]) => {
    const [date, page, topic, ...extra] = key.split('|')
    return !extra.length && /^\d{4}-\d{2}-\d{2}$/.test(date) && /^[a-z0-9-]+$/.test(page) &&
      (checkById.has(topic) || ['library', 'practice', 'review'].includes(topic)) && countValue(ms)
  }))
  if (s.scores !== undefined) check(unique(s.scores) && s.scores.every(x =>
    checkById.has(x.topic) && countValue(x.t) && countValue(x.right) && countValue(x.total) &&
    x.right <= x.total && x.total === (checkById.get(x.topic).final ? 20 : 10)))
  if (s.exams !== undefined) check(Array.isArray(s.exams) && s.exams.every(e => countValue(e.t) && dictionary(e.by) &&
    Object.entries(e.by).every(([skill, pair]) => Object.hasOwn(SKILLS, skill) && Array.isArray(pair) &&
      pair.length === 2 && pair.every(countValue) && pair[0] <= pair[1])))
  return normalizeProgress(s)
}
async function decodeRecording(data) {
  const match = /^data:(audio\/[\w.+-]+(?:;codecs=[\w.,-]+)?);base64,([A-Za-z0-9+/]+={0,2})$/i.exec(data)
  if (!match || match[2].length % 4) throw Error('encoding')
  const bytes = Uint8Array.from(atob(match[2]), c => c.charCodeAt(0))
  const decoder = new OfflineAudioContext(1, 1, 22050)
  await decoder.decodeAudioData(bytes.buffer.slice(0))
  return new Blob([bytes], { type: match[1] })
}
async function decodeBackup(raw) {
  const s = validateBackup(raw), blobs = []
  for (const item of s.items) if (item.kind === 'clip') await decodeRecording(item.text)
  for (const b of raw.blobs ?? []) {
    if (!countValue(b.t)) throw Error('date')
    if (b.kind === 'book' && typeof b.title === 'string' && typeof b.text === 'string' && b.text.trim() && !b.data) {
      blobs.push({ kind: b.kind, title: b.title, text: b.text, id: b.id, t: b.t })
      continue
    }
    if (b.kind !== 'rec' || typeof b.label !== 'string' || typeof b.data !== 'string') throw Error('recording')
    if (b.ref != null && typeof b.ref !== 'string') throw Error('reference')
    blobs.push({ kind: b.kind, id: b.id, t: b.t, ref: b.ref, label: b.label, blob: await decodeRecording(b.data) })
  }
  return { s, blobs }
}
// Write progress only after every insert succeeds. A storage quota error aborts the
// transaction. A late IDB abort rolls back the corresponding localStorage write.
async function commitBackup({ s, blobs }) {
  const db = blobs.length ? await vault.open() : null
  const next = merge(state, s), value = JSON.stringify(next)
  const previous = localStorage.getItem(KEY)
  if (!db) localStorage.setItem(KEY, value)
  else await new Promise((resolve, reject) => {
    const tx = db.transaction('blobs', 'readwrite'), store = tx.objectStore('blobs')
    let remaining = blobs.length, wrote = false, aborting = false
    const abort = () => {
      if (aborting) return
      aborting = true
      tx.abort()
    }
    tx.oncomplete = resolve
    tx.onabort = () => {
      try {
        if (wrote && localStorage.getItem(KEY) === value) {
          if (previous == null) localStorage.removeItem(KEY)
          else localStorage.setItem(KEY, previous)
        }
      } finally { reject(tx.error || Error('restore aborted')) }
    }
    const ready = () => {
      if (--remaining) return
      try { localStorage.setItem(KEY, value); wrote = true }
      catch { abort() }
    }
    try {
      for (const b of blobs) {
        const request = store.getKey(b.id)
        request.onerror = abort
        request.onsuccess = () => {
          if (request.result !== undefined) return ready()
          try {
            const insert = store.add(b)
            insert.onerror = abort
            insert.onsuccess = ready
          } catch { abort() }
        }
      }
    } catch { abort() }
  })
  state = next
  durable = true
}
views.settings = () => `<h1>تنظیمات</h1>${durable ? '' : '<p class="note bad">مرورگر ذخیره نمی‌کند. قبل از بستن، پشتیبان بگیر.</p>'}
${card('آزمون مسیر', `<label class="chk"><input type="checkbox" data-change="flag" data-k="gates" ${state.set.gates ? 'checked' : ''}> شرط قبولی ۸۰٪ برای ورود به مبحث و فصل بعد</label><small>با خاموش کردن قفل، همهٔ درس‌ها، مرورها و آزمون‌ها آزاد می‌شوند. درس‌های تکمیل‌شده و نیمه‌کاره همیشه در دسترس‌اند.</small>`)}
${card('زمان روزانه', Object.entries(TRACKS).map(([k, t]) => `<label>${t.name} <input type="number" min="0" max="120" data-change="min" data-k="${k}" value="${state.set.min[k]}"> دقیقه</label>`).join(''))}
${card('نمایش', `<label>اندازهٔ نوشته <input type="range" min="14" max="24" data-change="font" value="${state.set.font}"></label><label>پوسته <select data-change="dark">${[['', 'مثل دستگاه'], ['0', 'روشن'], ['1', 'تیره']].map(([v, t]) => `<option value="${v}" ${(state.set.dark == null ? '' : +state.set.dark + '') === v ? 'selected' : ''}>${t}</option>`).join('')}</select></label>${[['effects', 'صدای پاسخ درست، تلاش دوباره، رد کردن و پایان درس'], ['translit', 'خواندن با حروف فارسی زیر متن'], ['arabic', 'محیط عربی: منو به عربی'], ['memorize', 'ابزار حفظ قرآن']].map(([k, t]) => `<label class="chk"><input type="checkbox" data-change="flag" data-k="${k}" ${state.set[k] ? 'checked' : ''}> ${t}</label>`).join('')}<label>سرعت صدا <select data-change="rate">${[0.7, 0.85, 1].map(r => `<option ${r === state.set.rate ? 'selected' : ''} value="${r}">${fa(r, 2)}</option>`).join('')}</select></label>`)}
${card('پشتیبان', `<p>سابقه در همین مرورگر است. ماهی یک بار فایل پشتیبان بگیر و با همان فایل به دستگاه دیگر برو.</p><div class="row">${btn('دریافت پشتیبان', 'backup', [false], 'primary')}${btn('همراه ضبط‌ها و کتاب‌ها', 'backup', [true], 'quiet')}</div><label>بازیابی <input type="file" accept=".json" data-change="restore"></label><div id="inc">${incoming ? incomingView() : ''}</div>`)}
${card('شروع از نو', btn('پاک کردن همهٔ سابقه', 'wipe', [], 'danger'))}
${card('منابع و مجوزها', sources())}`
Object.assign(changes, {
  min: (v, e) => { e.value = state.set.min[e.dataset.k] = clamp(Math.round(+v || 0), 0, 120); save() }, font: v => { state.set.font = +v; save(); document.documentElement.style.fontSize = v + 'px' },
  dark: v => { state.set.dark = v === '' ? null : v === '1'; save(); draw() }, flag: (v, e) => { state.set[e.dataset.k] = v; save(); draw() }, rate: v => { state.set.rate = +v; save() },
  restore: async (_, el) => {
    if (restoring || !el.files.length) return
    const token = ++previewId, file = el.files[0]
    incoming = null
    $('#inc').textContent = 'در حال بررسی…'
    el.value = ''
    try {
      const decoded = await decodeBackup(JSON.parse(await file.text()))
      if (token !== previewId || !$('#inc')) return
      incoming = decoded
      $('#inc').innerHTML = incomingView()
    } catch {
      if (token !== previewId) return
      incoming = null
      if ($('#inc')) $('#inc').textContent = 'فایل یا یکی از ضبط‌ها خوانده نشد. چیزی تغییر نکرد.'
    }
  }
})
function merge(a, b) {
  const by = (x, y) => [...new Map([...x, ...y].map(e => [e.id, e])).values()]
  const log = mergeGoalLinks(a.log, b.log, by(b.log, a.log)).sort((p, q) => p.t - q.t)
  const out = { ...a, log, items: by(b.items, a.items), cards: { ...a.cards }, done: { ...a.done }, pos: { ...b.pos, ...a.pos }, sessions: { ...a.sessions } }
  out.set = { ...a.set, marks: { ...b.set?.marks, ...a.set.marks } }
  out.attempts = { ...b.attempts, ...a.attempts }
  out.quizzes = { ...b.quizzes, ...a.quizzes }
  out.study = { ...a.study }
  for (const [key, ms] of Object.entries(b.study || {})) out.study[key] = Math.max(ms, out.study[key] || 0)
  out.scores = by(b.scores || [], a.scores || []).sort((x, y) => x.t - y.t)
  out.practice = { ...a.practice }
  for (const [date, minutes] of Object.entries(b.practice || {})) out.practice[date] = Math.max(minutes, out.practice[date] || 0)
  for (const [k, c] of Object.entries(b.cards)) if (!out.cards[k] || (c.last || 0) > (out.cards[k].last || 0)) out.cards[k] = c
  for (const [k, d] of Object.entries(b.done)) out.done[k] = [...new Set([...(out.done[k] || []), ...d])].sort()
  for (const k of Object.keys(out.pos)) if (!(k in a.pos) && a.done[k]) { delete out.pos[k]; delete out.attempts[k] }
  out.skip = { ...b.skip, ...a.skip }; out.exams = [...new Map([...(b.exams || []), ...(a.exams || [])].map(e => [e.t, e])).values()].sort((p, q) => p.t - q.t)
  for (const [k, n] of Object.entries(b.sessions || {})) out.sessions[k] = Math.max(n, out.sessions[k] || 0)
  if (b.v1) out.v1 = { ...b.v1, ...a.v1, done: [...new Set([...(a.v1?.done || []), ...b.v1.done])] }
  return out
}
function incomingView() {
  const b = incoming.s, m = merge(state, b), clash = Object.keys(b.cards).filter(k => state.cards[k] && state.cards[k].last !== b.cards[k].last), items = b.items.filter(x => { const y = state.items.find(z => z.id === x.id); return y && y.text !== x.text })
  return `<div class="note"><b>پیش‌نمایش</b><table><tr><th></th><th>اینجا</th><th>فایل</th><th>پس از ادغام</th></tr>${[['پاسخ', x => x.log.length], ['کارت مرور', x => Object.keys(x.cards).length], ['درس تمام‌شده', x => Object.keys(x.done).length], ['یادداشت و کارت شخصی', x => x.items.length]].map(([t, f]) => `<tr><td>${t}</td><td>${fa(f(state))}</td><td>${fa(f(b))}</td><td>${fa(f(m))}</td></tr>`).join('')}</table><p>${fa(clash.length)} کارت در دو طرف فرق دارد؛ مرور تازه‌تر می‌ماند. ${fa(items.length)} یادداشت متفاوت است؛ نسخهٔ همین دستگاه می‌ماند. تنظیمات این دستگاه عوض نمی‌شود.</p>${incoming.blobs.length ? '<p>' + fa(incoming.blobs.length) + ' ضبط یا کتاب در فایل هست. برای شناسه‌های تکراری، نسخهٔ این دستگاه می‌ماند.</p>' : ''}${btn('ادغام', 'mergeIn', [], 'primary')} ${btn('انصراف', 'cancelIn', [], 'quiet')}</div>`
}
actions.cancelIn = () => { if (!restoring) { incoming = null; previewId++; draw() } }
actions.mergeIn = async () => {
  if (!incoming || restoring) return
  restoring = true
  try {
    await commitBackup(incoming)
    incoming = null
    draw()
    toast('ادغام شد.')
  } catch { toast('ادغام انجام نشد. فضای ذخیره و دسترسی مرورگر را بررسی کن.') }
  finally { restoring = false }
}
actions.backup = async full => {
  const blobs = []
  const snapshot = { ...state, items: state.items.filter(x => full || x.kind !== 'clip') }
  if (full) {
    try {
      blobs.push(...await vault.all('book'))
      for (const { blob, ...meta } of await vault.all('rec')) {
        const data = await new Promise((ok, no) => {
          const reader = new FileReader()
          reader.onerror = () => no(reader.error)
          reader.onload = () => ok(reader.result)
          reader.readAsDataURL(blob)
        })
        blobs.push({ ...meta, data })
      }
    } catch {
      return toast('پشتیبان کامل ساخته نشد. دسترسی مرورگر به کتاب‌ها و ضبط‌ها را بررسی کن.')
    }
  }
  const a = document.createElement('a'); a.href = blobUrl(new Blob([JSON.stringify({ app: 'lisan', state: snapshot, blobs })], { type: 'application/json' })); a.download = 'lisan-' + today() + '.json'; a.click()
}
let sure = 0
actions.wipe = async b => { if (Date.now() - sure > 6000) { sure = Date.now(); b.textContent = 'مطمئنی؟ دوباره بزن'; return } state = fresh(); save(); for (const k of ['rec', 'book']) for (const x of await vault.all(k)) await vault.del(x.id); books = []; go('home') }
const link = (u, t) => `<a href="${esc(u)}" target="_blank" rel="noreferrer">${esc(t)}</a>`
const sources = () => `<table><tr><th>بخش</th><th>منبع</th><th>مجوز</th></tr>
<tr><td>معجم</td><td>${link('https://github.com/samt-qa/khizanat-almaajim', 'خزانة المعاجم، samt-qa')}</td><td>متون کهن، ساختار CC BY 4.0، بدون اعراب‌گذاری و شمارهٔ صفحه، فشرده‌شده</td></tr>
<tr><td>متن قرآن</td><td>${link('https://tanzil.net', 'Tanzil Project')}</td><td>CC BY 3.0، بدون تغییر</td></tr>
<tr><td>تحلیل صرفی</td><td>${link('https://corpus.quran.com', 'Quranic Arabic Corpus')}</td><td>GNU GPL</td></tr>
<tr><td>ترجمه</td><td>محمدمهدی فولادوند، از تنزیل</td><td>غیرتجاری</td></tr>
<tr><td>فاتحهٔ آفلاین</td><td>${link('https://commons.wikimedia.org/wiki/File:Chapter_1,_Al-Fatiha_(Murattal)_-_Recitation_of_the_Holy_Qur%27an.mp3', 'Atcovi، CC0')}</td><td>هفت برش ماشینی از ترتیل. روایت و مرز آیه‌ها تأیید تخصصی نشده است.</td></tr>
<tr><td>تلاوت</td><td>محمود خلیل حصری، ${link('https://everyayah.com', 'EveryAyah')}</td><td>پخش برخط؛ در برنامه بسته‌بندی نشده</td></tr>
<tr><td>گفت‌وگوی عراقی</td><td>${link('https://archive.org/details/DLI_Iraqi_Arabic_audio', 'DLI Iraqi Arabic, 1983')}</td><td>مجوز صریح بازنشر در صفحهٔ منبع نیامده است</td></tr>
<tr><td>هجاهای فصیح</td><td>${link('https://en.arabicspeechcorpus.com/', 'Nawar Halabi • Arabic Speech Corpus')}</td><td>برش از گفتار و تنظیم بلندی. CC BY 4.0 طبق صفحهٔ انتشار. راهنمای داخل بسته برای استفادهٔ تجاری شرط جداگانه دارد.</td></tr>
<tr><td>گفتار آزاد عراقی</td><td>${link('https://huggingface.co/datasets/facebook/omnilingual-asr-corpus', 'Meta Omnilingual ASR Corpus، بخش acm_Arab')}</td><td>CC BY 4.0؛ برش، یکسان‌سازی بلندی و املای متن از ماست. شهر گوینده‌ها در منبع نیامده</td></tr>
<tr><td>فصیح معاصر</td><td>${link('https://huggingface.co/datasets/google/fleurs', 'Google FLEURS • ar_eg')}</td><td>CC BY 4.0، تنظیم بلندی و تبدیل به MP3. شمارهٔ جمله در درس آمده است.</td></tr>
<tr><td>حکمت‌های نهج‌البلاغه</td><td>${link('https://nahjolbalaqa.app/', 'متن صبحی صالح و ترجمهٔ محمد دشتی')}</td><td>گزیده با ویرایش رسم‌الخط، پیوند هر حکمت در درس</td></tr>
<tr><td>بحار الأنوار</td><td>${link('https://hadithlib.com/', 'کتابخانهٔ حدیث شیعه')}</td><td>گزیدهٔ متن و ترجمه با ارجاع در درس</td></tr>
<tr><td>کتاب‌های معاصر</td><td>${link('https://www.hindawi.org/', 'مؤسسهٔ هنداوی')}</td><td>گزیده با ترجمهٔ آموزشی لسان، پیوند فصل در درس</td></tr>
<tr><td>واژه‌های عربی</td><td>${link('https://lingualibre.org', 'Lingua Libre')} در ویکی‌انبار</td><td>برای هر فایل جدا</td></tr>
<tr><td>صحیفه و خطبه‌ها</td><td>${link('https://ar.wikisource.org', 'ویکی‌نبشتهٔ عربی')}</td><td>CC BY-SA</td></tr></table>
<p><small>تمرین‌ها، ترجمه‌های آموزشی لسان و توضیح‌های دستوری را Devin نوشته است و استاد عربی یا گویشور بغدادی هنوز بازبینی‌شان نکرده است.</small></p>
<details><summary>فهرست ${fa(Object.keys(C.credit).length)} ضبط واژه</summary>${Object.values(C.credit).map(c => `<div>${link(c[3], c[1])} • ${esc(c[0])} • ${esc(c[2])}</div>`).join('')}</details><details><summary>اطلاعیهٔ تنزیل</summary><pre dir="ltr">${esc(QURAN.notice)}</pre></details>`

load()
addEventListener('storage', e => {
  if (e.key !== KEY || !e.newValue) return
  const previous = state
  load()
  // A reset or a different learner's backup starts a separate history.
  if (state.created !== previous.created) {
    studyClock = null
    run = null
    return go('home')
  }
  if (studyClock?.owner === previous) {
    for (const [key, ms] of Object.entries(previous.study)) {
      if (key.split('|')[1] === studyPage) state.study[key] = Math.max(ms, state.study[key] || 0)
    }
    studyClock.owner = state
  }
  if (view !== 'run') return draw()
  // load() replaced the objects that the runner writes into. If the same
  // attempt changed elsewhere, reopen from storage instead of mixing answers.
  const field = run.draft ? 'quizzes' : 'attempts'
  const key = run.quizKey || run.key
  const currentAttempt = state[field][key]
  if (JSON.stringify(currentAttempt) !== JSON.stringify(previous[field][key])) {
    go('home')
    return toast('این تمرین در زبانهٔ دیگری تغییر کرده است. برای ادامه دوباره بازش کن.')
  }
  if (run.draft && currentAttempt) run.draft = currentAttempt
  if (run.course && currentAttempt) run.results = currentAttempt.results
})
addEventListener('beforeunload', stopRecording)
{
  const [v, a] = location.hash.slice(1).split(/\/(.*)/s)
  go(views[v] && v !== 'done' ? v : 'home', a ? decodeURIComponent(a) : null)
}
if ('serviceWorker' in navigator && /^http/.test(location.protocol)) navigator.serviceWorker.register('sw.js').catch(() => {})
