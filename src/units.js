'use strict'
const C = window.COURSE
const HUMAN = w => C.words[strip(w)] || null
const wordAudio = w => (HUMAN(w) ? say(HUMAN(w)[0].id) + `<small class="by">${esc(HUMAN(w)[0].by)}</small>` : '')
const forms = l => ('اأدذرزوء'.includes(l) ? [l, 'ـ' + l] : [l + 'ـ', 'ـ' + l + 'ـ', 'ـ' + l])
const letterCard = L => `<div class="card"><div class="big ar">${L.l}</div><b>${esc(L.name)}</b> <small>≈ ${esc(L.fa)}</small><div class="ar forms">${forms(L.l).join('  ')}</div><p>${esc(L.how)}</p><small>جای تولید: ${esc(L.place)}</small></div>`
const tracePad = t => `<div class="trace"><canvas width="640" height="260" data-trace="${esc(t)}"></canvas>${btn('پاک کن', 'clearPad', [], 'quiet')}<small>روی شکل کم‌رنگ بنویس: بدنه از راست به چپ، نقطه‌ها در آخر.</small></div>`
const recorder = (id, label) => `<div class="rec">${btn('● ضبط صدای من', 'record', [id || '', label || ''], 'rec-btn')}<div class="cmp"></div></div>`
const translit = t => (state.set.translit ? `<small class="tr">${esc(latin(t))}</small>` : '')
/** Rough Persian-letter reading aid; deliberately simple and meant to be switched off. */
function latin(t) {
  return t.normalize('NFC').replace(/الله/g, 'اَلّاه').replace(/[ثص]/g, 'س').replace(/[ذظض]/g, 'ز').replace(/ط/g, 'ت').replace(/ح/g, 'ه').replace(/ك/g, 'ک').replace(/ي/g, 'ی').replace(/ة/g, 'ه').replace(/ً/g, 'َن').replace(/ٍ/g, 'ِن').replace(/ٌ/g, 'ُن').replace(/ْ/g, '').replace(/[أإٱ]/g, 'ا')
}
const lineClip = (d, i) => (d.clips && d.clips[i] ? 'd' + d.id.replace('.', '_') + '_' + i : null)
const allVocab = () => C.dlg.flatMap(d => d.vocab.map((v, i) => ({ id: 'v:' + d.id + ':' + i, ir: v[0], fa: v[1], ms: v[2], d })))

const UNIT = {
  speak: {
    track: 'speak', min: 10, owns: c => /^[vd]:/.test(c),
    ids: () => C.dlg.map(d => d.id),
    info: id => ({ title: 'بغدادی • ' + C.dlg.find(d => d.id === id).title }),
    steps(id) {
      const d = C.dlg.find(x => x.id === id), V = allVocab(), mine = V.filter(v => v.d === d), out = []
      const heardLines = d.lines.map((l, i) => i).filter(i => lineClip(d, i))
      const full = d.clips ? 'd' + d.id.replace('.', '_') : null
      out.push({ title: d.title, html: `<p>${esc(d.ctx)}</p><p>هدف: در پایان، نقش یکی از دو طرف را بدون نگاه کردن به متن بازی می‌کنی.</p>${full ? '<p>اول فقط گوش بده. لازم نیست همه را بفهمی.</p>' + say(full, 'کل گفت‌وگو') : '<p class="warn">برای این گفت‌وگو ضبط انسانی پیدا نشد؛ متن آن از کتاب است و تمرین شنیداری ندارد.</p>'}` })
      out.push({ title: 'خط به خط', html: d.lines.map((l, i) => `<div class="line"><b>${esc(l[0])}</b>${ar(l[1])}${translit(l[1])}<details><summary>معنا</summary>${esc(l[2])}</details>${lineClip(d, i) ? say(lineClip(d, i)) : ''}</div>`).join('') })
      out.push({ title: 'چرا این‌طور می‌گویند؟', html: '<ul>' + d.notes.map(n => '<li>' + esc(n) + '</li>').join('') + '</ul><table><tr><th>بغدادی</th><th>فصیح</th><th>فارسی</th></tr>' + d.vocab.map(v => `<tr><td class="ar">${esc(v[0])}</td><td class="ar">${esc(v[2])}</td><td>${esc(v[1])}</td></tr>`).join('') + '</table>' })
      mix(mine, id + 'a').slice(0, 3).forEach(v => out.push({ title: 'معنا', q: askVocab(v, 'R') }))
      mix(heardLines, id + 'b').slice(0, 3).forEach(i => out.push({ title: 'بشنو و بفهم', q: askLine(d, i, 'L') }))
      mix(d.lines.map((l, i) => i).filter(i => { const n = d.lines[i][1].split(' ').length; return n > 2 && n < 9 }), id + 'c').slice(0, 2).forEach(i => out.push({ title: 'جمله را بساز', q: askLine(d, i, 'W') }))
      heardLines.filter(i => { const n = d.lines[i][1].split(' ').length; return n > 1 && n < 5 }).slice(0, 1).forEach(i => out.push({ title: 'دیکته', q: askDict(d, i) }))
      out.push({ title: 'پل بغدادی و فصیح', q: askVocab(mix(mine, id + 'd')[0], 'G') })
      // Second completed run swaps the learner's role.
      const mineIs = (state.done['speak:' + id] || []).length % 2 ? 0 : 1, sp = [...new Set(d.lines.map(l => l[0]))]
      out.push({ title: 'نقش تو: ' + (sp[mineIs] || sp[0]), html: '<p>هر بار جملهٔ طرف مقابل را بشنو، بلند جواب بده، بعد متن را باز کن.</p>' + d.lines.map((l, i) => (l[0] === (sp[mineIs] || sp[0]) ? `<div class="line me"><small>${esc(l[2])}</small>${recorder(lineClip(d, i), l[1])}<details><summary>متن</summary>${ar(l[1])}${lineClip(d, i) ? say(lineClip(d, i)) : ''}</details></div>` : `<div class="line"><b>${esc(l[0])}</b>${lineClip(d, i) ? say(lineClip(d, i)) : ar(l[1])}</div>`)).join('') })
      mix(mine, id + 'e').slice(0, 2).forEach(v => out.push({ title: 'خودت بگو', q: askVocab(v, 'S') }))
      return out
    }
  },
  listen: {
    track: 'speak', min: 4, owns: c => /^h:/.test(c), ready: () => C.dlg.filter(d => did('speak:' + d.id)).length > 1,
    ids: () => [...C.listen].sort((a, b) => a.level - b.level).map(x => x.id),
    info: id => ({ title: 'شنیدن • ' + C.listen.find(x => x.id === id).title }),
    steps(id) {
      const x = C.listen.find(y => y.id === id), a = 'o_' + id
      return [
        { title: x.title, html: '<p>یک عراقی دارد آزاد حرف می‌زند، نه آرام و نه از روی متن. بار اول فقط موضوع را بگیر.</p><div class="row">' + say(a) + '</div><details><summary>واژه‌های کلیدی</summary>' + x.w.map(w => '<div class="line">' + ar(w[0]) + '<small>' + esc(w[1]) + '</small></div>').join('') + '</details>' },
        { title: 'بشنو و بفهم', q: askHeard(x, 'q') },
        ...(x.ph ? [{ title: 'تکهٔ گفتار', q: askHeard(x, 't') }] : []),
        { title: 'متن و سایه‌خوانی', html: '<div class="row">' + say(a) + btn('سه بار', 'loop', [a], 'quiet') + '</div>' + ar(x.ar) + '<details><summary>ترجمه</summary>' + esc(x.fa) + '</details><p><small>مکث‌ها و تکرارهای گوینده در متن نیامده است.</small></p>' + recorder(a, x.title) },
        ...x.w.slice(0, 2).map((_, i) => ({ title: 'واژه', q: askHeard(x, 'v' + i) })),
        { title: 'نوبت تو', html: '<p>دربارهٔ همین موضوع دو جمله دربارهٔ خودت بگو. این واژه‌ها کمک می‌کنند:</p><div class="row">' + x.w.map(w => ar(w[0])).join(' • ') + '</div>' + recorder('', 'گفتار آزاد: ' + x.title) }]
    }
  },
  read: {
    track: 'quran', min: 8, owns: c => /^[lwp]:/.test(c),
    ids: () => C.read.map(r => r.id),
    info: id => ({ title: 'روخوانی • ' + C.read.find(r => r.id === id).title }),
    steps(id) {
      const n = C.read.findIndex(r => r.id === id), r = C.read[n], L = C.letters.filter(l => r.letters.includes(l.l)), out = []
      out.push({ title: r.title, html: `<p>${esc(r.text)}</p><div class="cards">${L.map(letterCard).join('')}</div>` })
      out.push({ title: 'بلند بخوان', html: `<div class="syll ar">${r.syll.map(s => '<span>' + esc(s) + '</span>').join('')}</div>${L.length ? tracePad(L[0].l) : ''}<table>${r.words.map(w => `<tr><td class="ar">${esc(w[0])}</td><td>${esc(w[1])}</td><td>${wordAudio(w[0])}</td></tr>`).join('')}</table>${recorder('', r.title)}` })
      r.words.slice(0, 2).forEach(w => out.push({ title: 'خواندن', q: askWord(w, 'R', r) }))
      const sounded = r.words.filter(w => HUMAN(w[0]))
      mix(sounded, id).slice(0, 2).forEach(w => out.push({ title: 'از روی صدا', q: askWord(w, 'L', r) }))
      L.forEach(l => { const p = C.pairs.find(p => p.k.includes(l.l) && known(n).includes(p.k[0]) && known(n).includes(p.k[2])); if (p) out.push({ title: 'دو صدای نزدیک', q: askPair(p) }) })
      if (n < 13) mix(r.words, id + 'w').slice(0, 2).forEach(w => out.push({ title: 'نوشتن', q: askWord(w, 'W', r) }))
      return out
    }
  },
  sura: {
    track: 'quran', min: 8, owns: c => /^q:/.test(c),
    // Recitation of whole suras opens only after the reading course reaches Quranic orthography.
    ids: () => (did('read:13') ? C.suras.map(q => q.id) : did('read:6') ? ['1'] : []),
    info: id => ({ title: 'قرآن • ' + SURA[id - 1] }),
    steps(id) {
      const q = C.suras.find(x => x.id === id), A = QURAN.suras[id - 1], out = []
      out.push({ title: 'سورهٔ ' + SURA[id - 1], html: `<div class="note">${esc(q.rule)}</div>` + A.map((a, i) => ayahLine(+id, i + 1, q.w[i])).join('') })
      const flat = q.w.flatMap((w, a) => w.map((m, i) => [a, i, m]))
      mix(flat, id).slice(0, 5).forEach(([a, i]) => out.push({ title: 'معنا در همین آیه', q: askQuran(+id, a + 1, i) }))
      mix(q.w.map((w, a) => a).filter(a => q.w[a].length > 2 && q.w[a].length < 9), id + 'o').slice(0, 2).forEach(a => out.push({ title: 'ترتیب آیه', q: { c: `q:${id}:${a + 1}:order`, k: 'G', ask: '<p>واژه‌های آیه را به ترتیب بچین.</p>', tiles: ayahWords(+id, a + 1), a: ayahWords(+id, a + 1).join(' ') } }))
      out.push({ title: 'حالا خودت بخوان', html: '<p>آیه را بشنو، هم‌زمان با قاری بخوان، بعد تنها ضبط کن. این برنامه دربارهٔ درستی تجوید نمره نمی‌دهد.</p>' + A.map((a, i) => `<div class="line">${ar(ayahWords(+id, i + 1).join(' '), 'q')}${reciter(+id, i + 1)}${recorder('', SURA[id - 1] + ' ' + fa(i + 1))}</div>`).join('') })
      return out
    }
  },
  gram: {
    track: 'form', min: 7, owns: c => /^g:/.test(c),
    ids: () => C.gram.map(g => g.id),
    info: id => ({ title: 'ساختار • ' + C.gram.find(g => g.id === id).title }),
    steps(id) {
      const g = C.gram.find(x => x.id === id)
      return [{ title: g.title, html: `<p>${esc(g.text)}</p>` + g.tab.map(gramTable).join('') + g.ex.map(e => `<div class="line">${ar(e[0])}${translit(e[0])}<span>${esc(e[1])}</span></div>`).join('') },
        ...g.q.map((q, i) => ({ title: 'تمرین ' + fa(i + 1), q: askGram(g, i) })),
        { title: 'خودت توضیح بده', html: `<p>بدون نگاه کردن، قاعدهٔ «${esc(g.title)}» را در دو جمله برای خودت توضیح بده و یک مثال تازه بساز.</p><form data-do="teachBack"><input type="hidden" name="t" value="${esc(g.title)}"><textarea name="v" required></textarea><button>ثبت در دفتر</button></form><details><summary>مقایسه با توضیح درس</summary><p>${esc(g.text)}</p></details>` }]
    }
  },
  root: {
    track: 'form', min: 3, owns: c => /^r:/.test(c),
    ids: () => C.lex.map(x => x.root),
    info: id => ({ title: 'خانوادهٔ واژه • ' + [...id].join(' ') }),
    steps(id) {
      const x = C.lex.find(l => l.root === id)
      return [{ title: 'خانوادهٔ ' + [...id].join(' '), html: rootCard(x) }, ...mix(x.fam.map((f, i) => i), id).slice(0, 2).map(i => ({ title: 'عضو خانواده', q: askRoot(x, i) }))]
    }
  },
  text: {
    track: 'form', min: 5, owns: c => /^t:/.test(c),
    ids: () => (did('gram:9') ? C.texts.map(t => t.id) : []),
    info: id => ({ title: 'متن • ' + C.texts.find(t => t.id === id).title }),
    steps(id) {
      const t = C.texts.find(x => x.id === id)
      return [{ title: t.title, html: textView(t) }, ...t.lines.slice(0, 2).map((l, i) => ({ title: 'فهم متن', q: { c: 't:' + id + ':' + i, k: 'R', ask: ar(l[0]) + '<p>کدام معنا درست است؟</p>', a: l[1], opts: distract(l[1], C.texts.flatMap(y => y.lines.map(z => z[1])), 2, id + i), why: l[2] } }))]
    }
  },
  review: {
    ids: () => [], info: () => ({ title: 'مرور فعال' }),
    steps() {
      const qs = dueCards().map(id => { try { return askCard(id) } catch { return null } }).filter(Boolean).slice(0, 20)
      return qs.length ? qs.map(q => ({ title: 'به یاد بیاور', q })) : [{ title: 'مرور', html: '<p>الان چیزی برای مرور نیست.</p>' }]
    }
  }
}
const known = n => C.read.slice(0, n + 1).flatMap(r => r.letters)

/* ---------- question factories; reviews rebuild a question from "concept#skill" ---------- */
function askVocab(v, k) {
  const V = allVocab(), seed = v.id + k + (state.cards[v.id + '#' + k]?.n || 0), why = `${v.ir} = ${v.ms} (فصیح) = ${v.fa}`
  if (k === 'R') return { c: v.id, k, ask: ar(v.ir), a: v.fa, opts: distract(v.fa, V.map(x => x.fa), 3, seed), why }
  if (k === 'G') return { c: v.id, k, ask: `<p>در متن رسمی به جای این واژهٔ بغدادی چه می‌آید؟</p>${ar(v.ir)}`, a: v.ms, optAr: true, opts: distract(v.ms, V.filter(x => x.ms !== v.ms).map(x => x.ms), 3, seed), why }
  return { c: v.id, k: 'S', ask: `<p>به بغدادی بگو و بعد بنویس:</p><p class="big-fa">${esc(v.fa)}</p>`, a: v.ir, why: 'در فصیح: ' + v.ms }
}
function askLine(d, i, k) {
  const l = d.lines[i], c = 'd:' + d.id + ':' + i
  if (k === 'L') return { c, k, audio: lineClip(d, i), ask: '<p>چه گفت؟</p>', a: l[2], opts: distract(l[2], d.lines.map(x => x[2]), 2, c), after: translit(l[1]) + ar(l[1]) }
  return { c, k: 'W', ask: `<p>${esc(l[2])}</p>`, tiles: l[1].split(' '), a: l[1] }
}
const askDict = (d, i) => ({ c: 'd:' + d.id + ':' + i + ':dict', k: 'L', audio: lineClip(d, i), ask: '<p>هرچه شنیدی بنویس. حرکت لازم نیست.</p>', a: d.lines[i][1], also: [d.lines[i][1].replace(/گ/g, 'ق').replace(/چ/g, 'ك')], after: '<p>' + esc(d.lines[i][2]) + '</p>' })
/** Free-speech clips. part: q = main question, t = rebuild a phrase that is verbatim in the source transcript, v<i> = key word. */
function askHeard(x, part) {
  const c = 'h:' + x.id + ':' + part, audio = 'o_' + x.id
  if (part === 'q') return { c, k: 'L', audio, ask: '<p>' + esc(x.q) + '</p>', a: x.a, opts: x.opts, after: ar(x.ar) + '<p>' + esc(x.fa) + '</p>' }
  if (part === 't') return { c, k: 'L', audio, ask: '<p>این تکه را همان‌طور که می‌شنوی بچین.</p>', tiles: x.ph.split(' '), a: x.ph }
  const w = x.w[+part.slice(1)]
  return { c, k: 'R', ask: ar(w[0]) + '<p>اینجا یعنی چه؟</p>', a: w[1], opts: distract(w[1], C.listen.flatMap(y => y.w.map(z => z[1])), 3, c) }
}
function askWord(w, k, r) {
  const c = 'w:' + strip(w[0]), pool = C.read.slice(0, C.read.indexOf(r) + 2).flatMap(x => x.words)
  if (k === 'L') return { c, k, audio: HUMAN(w[0])[0].id, ask: '<p>کدام را شنیدی؟</p>', a: w[0], optAr: true, opts: distract(w[0], pool.map(x => x[0]), 2, c), after: esc(w[1]) }
  if (k === 'W') return { c, k, ask: `<p>بنویس: <b>${esc(w[1])}</b></p>`, a: w[0], why: 'حرکت‌ها لازم نیست؛ حرف‌ها باید درست باشند.' }
  return { c, k: 'R', ask: '<p>بلند بخوان، بعد معنا را انتخاب کن.</p>' + ar(w[0]), a: w[1], opts: distract(w[1], pool.map(x => x[1]), 3, c), after: wordAudio(w[0]) }
}
function askPair(p, turn = Math.floor(Math.random() * 2)) {
  const e = p.items[Math.floor(Math.random() * p.items.length)], t = e[turn], o = e[1 - turn]
  return { c: 'p:' + p.k, k: 'L', audio: t.id, ask: `<p>تقابل ${esc(p.k)} • کدام واژه بود؟</p>`, a: t.w, optAr: true, opts: [o.w], why: 'به حرف متفاوت دقت کن: ' + p.k, after: say(e[0].id, e[0].w) + say(e[1].id, e[1].w) }
}
function askQuran(s, a, i) {
  const q = C.suras.find(x => x.id === String(s)), w = ayahWords(s, a)
  return { c: `q:${s}:${a}:${i}`, k: 'R', ask: `<div class="ar q">${w.map((x, j) => (j === i ? '<mark>' + esc(x) + '</mark>' : esc(x))).join(' ')}</div>`, a: q.w[a - 1][i], opts: distract(q.w[a - 1][i], C.suras.flatMap(x => x.w.flat()), 3, s + ':' + a + ':' + i) }
}
const plain = w => String(w).replace(/[،.؟!:؛«»]/g, '')
function askGram(g, i) {
  const q = g.q[i], c = 'g:' + g.id + ':' + i, k = q.k
  if (q.t === 'build') return { c, k, ask: '<p>با این واژه‌ها بساز: <b>' + esc(q.ask) + '</b></p>', tiles: q.a.split(' '), a: q.a, why: q.why }
  if (q.t === 'fix') return { c, k, ask: '<p>کدام واژه غلط است؟</p>' + ar(q.ask), a: q.a, optAr: true, opts: [...new Set(q.ask.split(' '))].filter(w => w !== q.a), why: 'درستش: ' + q.fix + '. ' + q.why }
  if (q.t === 'parse') {
    const j = (state.cards[c + '#' + k]?.n || 0) % q.w.length, [w, role] = q.w[j]
    return { c, k, ask: '<p>نقش <b class="ar">' + esc(w) + '</b> در این جمله چیست؟</p>' + ar(q.ask), a: role, opts: distract(role, C.gram.flatMap(x => x.q.flatMap(y => (y.w || []).map(z => z[1]))), 3, c + j), why: q.w.map(x => x[0] + ': ' + x[1]).join(' • ') }
  }
  return { c, k, ask: '<p>' + esc(q.ask) + '</p>', a: q.a, why: q.why, optAr: /[ً-ْ]/.test(q.a), ...(q.opts.length ? { opts: q.opts } : {}) }
}
const gramTable = t => '<div class="tablewrap"><table>' + t.map((r, i) => '<tr>' + r.map(x => (i ? '<td>' : '<th>') + esc(x) + (i ? '</td>' : '</th>')).join('') + '</tr>').join('') + '</table></div>'
function askRoot(x, i) {
  const f = x.fam[i], c = `r:${x.root}:${i}`
  return { c, k: 'R', ask: `<p>از ریشهٔ ${[...x.root].join(' ')}، وزن ${esc(f[2])}</p>${ar(f[0])}`, a: f[1], opts: distract(f[1], C.lex.flatMap(y => y.fam.map(z => z[1])), 3, c) }
}
function askCard(id) {
  const [c, k] = id.split('#'), p = c.split(':')
  if (p[0] === 'v') return askVocab(allVocab().find(v => v.id === c), k)
  if (p[0] === 'h') return askHeard(C.listen.find(x => x.id === p[1]), p[2])
  if (p[0] === 'd' && p[3] === 'dict') return askDict(C.dlg.find(d => d.id === p[1]), +p[2])
  if (p[0] === 'd') return askLine(C.dlg.find(d => d.id === p[1]), +p[2], k)
  if (p[0] === 'w') { const r = C.read.find(r => r.words.some(w => strip(w[0]) === p[1])); return askWord(r.words.find(w => strip(w[0]) === p[1]), k, r) }
  if (p[0] === 'p') return askPair(C.pairs.find(x => x.k === p[1]))
  if (p[0] === 'q') return p[3] === 'order' ? UNIT.sura.steps(p[1]).map(s => s.q).find(q => q?.c === c) : p[3] === 'mem' ? askMemory(+p[1], +p[2]) : askQuran(+p[1], +p[2], +p[3])
  if (p[0] === 'g') return askGram(C.gram.find(g => g.id === p[1]), +p[2])
  if (p[0] === 'r') return askRoot(C.lex.find(x => x.root === p[1]), +p[2])
  if (p[0] === 't') return UNIT.text.steps(p[1])[+p[2] + 1].q
  if (p[0] === 'i') { const it = state.items.find(x => x.id === c.slice(2)); return it && { c, k, ask: '<p>' + esc(it.text) + '</p>', a: it.title } }
  if (p[0] === 'm') return askVerb(c.slice(2))
  return null
}
