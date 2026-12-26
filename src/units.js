'use strict'
const C = window.COURSE
const readingPhrases = {
  'مِنْ': { id: 'phrase_min', text: 'مِنْ ذَوِي الْمُقِيمِ', meaning: 'از بستگان فرد مقیم', source: '0507 · 4.26–5.65' },
  'مَنْ': { id: 'phrase_man', text: 'مَنْ يُوَجِّهُونَ أَصَابِعَ الاتِّهَامِ', meaning: 'کسانی که انگشت اتهام می‌گیرند. در «مَنْ فَتَحَ؟» همین صورت پرسشی است.', source: '0495 · 4.00–7.12' }
}
const HUMAN = w => {
  const key = strip(w)
  // Ambiguous or mismatched labels cannot be teaching references for a vowel.
  if (['من', 'علم', 'خبز', 'كتب'].includes(key)) return null
  return C.words[key] || null
}
const wordAudio = w => (HUMAN(w) ? say(HUMAN(w)[0].id) + `<small class="by">${esc(HUMAN(w)[0].by)}</small>` : '')
const forms = l => ('اأدذرزوء'.includes(l) ? [l, 'ـ' + l] : [l + 'ـ', 'ـ' + l + 'ـ', 'ـ' + l])
const letterCard = L => `<div class="card"><div class="big ar">${L.l}</div><b>${esc(L.name)}</b> <small>≈ ${esc(L.fa)}</small><div class="ar forms">${forms(L.l).join('  ')}</div>${letterSounds(L.l)}<p>${esc(L.how)}</p><small>جای تولید: ${esc(L.place)}</small></div>`
const tracePad = t => `<div class="trace"><div class="row">${btn('واگرد', 'undoPad', [], 'quiet')}${btn('پاک کن', 'clearPad', [], 'quiet')}<small>اول بدنه، بعد نقطه‌ها</small></div><canvas width="640" height="440" aria-label="مشق حرف ${esc(t)}" data-trace="${esc(t)}"></canvas></div>`
const recorder = (id, label) => `<div class="rec">${btn('● ضبط صدای من', 'record', [id || '', label || ''], 'rec-btn')}<div class="cmp"></div></div>`
const translit = t => (state.set.translit ? `<small class="tr">${esc(latin(t))}</small>` : '')
/** Rough Persian-letter reading aid; deliberately simple and meant to be switched off. */
function latin(t) {
  return t.normalize('NFC').replace(/الله/g, 'اَلّاه').replace(/ك/g, 'ک').replace(/ي/g, 'ی').replace(/ة/g, 'ه').replace(/ً/g, 'َن').replace(/ٍ/g, 'ِن').replace(/ٌ/g, 'ُن').replace(/ْ/g, '').replace(/[أإٱ]/g, 'ا')
}
const lineClip = (d, i) => (d.clips && d.clips[i] ? 'd' + d.id.replace('.', '_') + '_' + i : null)
const allVocab = () => C.dlg.flatMap(d => d.vocab.map((v, i) => ({ id: 'v:' + d.id + ':' + i, ir: v[0], fa: v[1], ms: v[2], d })))

const UNIT = {
  speak: {
    track: 'speak', min: 10, owns: c => /^(v|d|tone|context):/.test(c),
    ids: () => C.dlg.map(d => d.id),
    info: id => ({ title: 'بغدادی • ' + C.dlg.find(d => d.id === id).title }),
    steps(id, round = 0, legacy = false) {
      const d = C.dlg.find(x => x.id === id), V = allVocab(), mine = V.filter(v => v.d === d), out = []
      const heardLines = d.lines.map((l, i) => i).filter(i => lineClip(d, i))
      out.push({ title: d.title, html: dialogueIntro(d, round) })
      out.push({ title: 'خط به خط', html: d.lines.map((l, i) => `<div class="line"><b>${esc(l[0])}</b>${ar(l[1])}${translit(l[1])}<details><summary>معنا</summary>${esc(l[2])}</details>${lineClip(d, i) ? say(lineClip(d, i)) : ''}</div>`).join('') })
      out.push({ title: 'چرا این‌طور می‌گویند؟', html: '<ul>' + d.notes.map(n => '<li>' + esc(n) + '</li>').join('') + '</ul><table><tr><th>بغدادی</th><th>فصیح</th><th>فارسی</th></tr>' + d.vocab.map(v => `<tr><td class="ar">${esc(v[0])}</td><td class="ar">${esc(v[2])}</td><td>${esc(v[1])}</td></tr>`).join('') + '</table>' })
      mix(mine, id + 'a').slice(0, 3).forEach(v => out.push({ title: 'معنا', q: askVocab(v, 'R', round) }))
      mix(heardLines, id + 'b').slice(0, 3).forEach(i => out.push({ title: 'بشنو و بفهم', q: askLine(d, i, 'L') }))
      mix(d.lines.map((l, i) => i).filter(i => { const n = d.lines[i][1].split(' ').length; return n > 2 && n < 9 }), id + 'c').slice(0, 2).forEach(i => out.push({ title: 'جمله را بساز', q: askLine(d, i, 'W') }))
      heardLines.filter(i => { const n = d.lines[i][1].split(' ').length; return n > 1 && n < 5 }).slice(0, 1).forEach(i => out.push({ title: 'دیکته', q: askDict(d, i) }))
      out.push({ title: 'پل بغدادی و فصیح', q: askVocab(mix(mine, id + 'd')[0], 'G', round) })
      if (!legacy) out.push(...scenePractice(d, round))
      // Second completed run swaps the learner's role.
      const mineIs = round % 2 ? 0 : 1, sp = [...new Set(d.lines.map(l => l[0]))]
      out.push({ title: 'نقش تو: ' + (sp[mineIs] || sp[0]), html: '<p>هر بار جملهٔ طرف مقابل را بشنو، بلند جواب بده، بعد متن را باز کن.</p>' + d.lines.map((l, i) => (l[0] === (sp[mineIs] || sp[0]) ? `<div class="line me"><small>${esc(l[2])}</small>${recorder(lineClip(d, i), l[1])}<details><summary>متن</summary>${ar(l[1])}${lineClip(d, i) ? say(lineClip(d, i)) : ''}</details></div>` : `<div class="line"><b>${esc(l[0])}</b>${lineClip(d, i) ? say(lineClip(d, i)) : ar(l[1])}</div>`)).join('') })
      mix(mine, id + 'e').slice(0, 2).forEach(v => out.push({ title: 'از حافظه بنویس', q: askVocab(v, 'W') }))
      out.push({ title: 'بدون متن جواب بده', html: '<p>جوابت را به زبان خودت بگو. در پایان میزان روانی را خودت ثبت کن.</p>' +
        btn('انتخاب نقش', 'roleAfter', [id], 'primary') + '<p><small>برای تمرین در فرصت دیگر، پایان را بزن.</small></p>' })
      return out
    }
  },
  listen: {
    layout: 3,
    track: 'speak', min: 4, owns: c => /^h:/.test(c), ready: () => C.dlg.filter(d => did('speak:' + d.id)).length > 1,
    ids: () => [...C.listen].sort((a, b) => a.level - b.level).map(x => x.id),
    info: id => ({ title: 'شنیدن • ' + C.listen.find(x => x.id === id).title }),
    steps(id, round = 0, legacy = false) {
      const x = C.listen.find(y => y.id === id), a = 'o_' + id
      const level = Math.min(3, x.level + round)
      const main = askHeard(x, 'q')
      if (level === 1) {
        main.guided = true
        main.ask += '<div class="model transcript"><small>با کمک متن • در مرور بدون متن می‌شنوی</small>' + ar(x.ar) + '</div>'
      }
      return [
        { title: x.title, html: listeningIntro(x, level) },
        { title: 'بشنو و بفهم', q: main },
        ...(!legacy && level > 1 ? [{ title: 'دیکتهٔ شنیداری', q: askHeard(x, 'dict') }] : []),
        ...(x.ph ? [{ title: 'تکهٔ گفتار', q: askHeard(x, 't') }] : []),
        { title: 'متن و سایه‌خوانی', html: '<div class="row">' + say(a) + btn('سه بار', 'loop', [a], 'quiet') + '</div>' + ar(x.ar) + '<details><summary>ترجمه</summary>' + esc(x.fa) + '</details><details><summary>رونویسی اصلی منبع</summary>' + ar(x.raw) + '</details><p><small>متن آموزشی ساده‌سازی شده است. تطبیق کامل با صدا بازبینی انسانی نشده است.</small></p>' + recorder(a, x.title) },
        ...x.w.slice(0, 2).map((_, i) => ({ title: 'واژه', q: askHeard(x, 'v' + i) })),
        { title: 'واژهٔ جاافتاده', q: askHeard(x, 'gap') },
        ...(!legacy ? [{ title: 'دستور در گفتار', q: askHeard(x, 'analysis') }] : []),
        { title: 'نوبت تو', html: '<p>دربارهٔ همین موضوع دو جمله دربارهٔ خودت بگو. این واژه‌ها کمک می‌کنند:</p><div class="row">' + x.w.map(w => ar(w[0])).join(' • ') + '</div>' + recorder('', 'گفتار آزاد: ' + x.title) }]
    }
  },
  read: {
    track: 'quran', min: 8, owns: c => /^(l|w|p|w0|cv|blend):/.test(c),
    ids: () => C.read.map(r => r.id),
    info: id => ({ title: 'روخوانی • ' + C.read.find(r => r.id === id).title }),
    steps(id, round = 0, legacy = false) {
      const n = C.read.findIndex(r => r.id === id), r = C.read[n], L = C.letters.filter(l => r.letters.includes(l.l)), out = []
      if (legacy) {
        out.push({ title: r.title, html: (n === 0 ? '<div class="note">از راست شروع کن. اول تفاوت نقطهٔ ب و ن را ببین. بعد بَ و بَا را با صدای بلند بگو. در تمرین نوشتن می‌توانی صفحه‌کلید عربی را باز کنی.</div>' : '') + `<p>${esc(r.text)}</p><div class="cards">${L.map(letterCard).join('')}</div>` })
        out.push({ title: 'بلند بخوان', html: `<div class="syll ar">${r.syll.map(s => '<span>' + esc(s) + '</span>').join('')}</div>${L.length ? tracePad(L[0].l) : ''}<table>${r.words.map(w => `<tr><td class="ar">${esc(w[0])}</td><td>${esc(w[1])}</td><td>${wordAudio(w[0])}</td></tr>`).join('')}</table>${recorder('', r.title)}` })
      }
      if (!n) {
        out.push({ title: 'جای نقطه', q: firstQuestion(0) }, { title: 'کوتاه یا کشیده؟', q: firstQuestion(1) })
      }
      r.words.slice(0, 2).forEach(w => out.push({ title: 'خواندن', q: askWord(w, 'R', r) }))
      // Select the original slots before withdrawing uncertain clips so that
      // a reader resuming an older lesson still lands on the same step.
      const sounded = r.words.filter(w => C.words[strip(w[0])] &&
        r.words.filter(v => strip(v[0]) === strip(w[0])).length === 1)
      mix(sounded, id).slice(0, 2).forEach(w => out.push(HUMAN(w[0])
        ? { title: 'از روی صدا', q: askWord(w, 'L', r) }
        : { title: 'قرینهٔ خوانش', practiceOnly: true, q: { ...readingContrast(w, r), revised: true } }))
      L.forEach(l => { const p = C.pairs.find(p => !p.syllable && p.k.includes(l.l) && known(n).includes(p.k[0]) && known(n).includes(p.k[2])); if (p) out.push({ title: 'دو صدای نزدیک', q: askPair(p, round % 2, (n + round) % p.items.length) }) })
      if (n < 13) mix(r.words, id + 'w').slice(0, 2).forEach(w => out.push({ title: 'نوشتن', q: askWord(w, 'W', r) }))
      if (legacy) return out
      const steps = readingWorkshop(r, L, round, out)
      if (id === '2') mix(r.words.filter(w => readingPhrases[w[0]]), id + round).forEach(w => steps.push({
        title: 'حرکت آغاز عبارت', practiceOnly: true, q: askWord(w, 'L', r)
      }))
      if (id === '14') steps.push({ title: 'خواندن در جملهٔ تازه', q: askWord(r.words[2], 'R', r) })
      return steps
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
      out.push({ title: 'تشخیص قاعدهٔ تجوید', q: askRule(q) })
      out.push({ title: 'حالا خودت بخوان', html: '<p>آیه را بشنو، هم‌زمان با قاری بخوان، بعد تنها ضبط کن. این برنامه دربارهٔ درستی تجوید نمره نمی‌دهد.</p>' + A.map((a, i) => `<div class="line">${ar(ayahWords(+id, i + 1).join(' '), 'q')}${reciter(+id, i + 1)}${recorder('', SURA[id - 1] + ' ' + fa(i + 1))}</div>`).join('') })
      return out
    }
  },
  gram: {
    track: 'form', min: 7, owns: c => /^g:/.test(c),
    ids: () => C.gram.map(g => g.id),
    info: id => ({ title: 'ساختار • ' + C.gram.find(g => g.id === id).title }),
    steps(id, round, legacy = false) {
      const g = C.gram.find(x => x.id === id)
      if (!legacy) return grammarWorkshop(g, round)
      return [{ title: g.title, html: `<small class="tag">${g.ch === 'بغدادی' ? 'گفتار بغدادی' : 'فصیح'} • ${g.level}</small><p>${esc(g.text)}</p>` + g.tab.map(gramTable).join('') + g.ex.map(e => `<div class="line">${ar(e[0])}${translit(e[0])}<span>${esc(e[1])}</span>${e[2] ? '<small>' + esc(e[2]) + ' • قرآن</small>' : ''}</div>`).join('') },
        ...g.q.slice(0, -1).map((q, i) => ({ title: 'تمرین ' + fa(i + 1), q: askGram(g, i, round) })),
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
    ids: () => C.texts.map(t => t.id),
    available: id => {
      const t = C.texts.find(x => x.id === id)
      return t.focus ? did('syntax:' + t.focus) : did('gram:9')
    },
    info: id => ({ title: 'متن • ' + C.texts.find(t => t.id === id).title }),
    steps(id, round = 0) {
      const t = C.texts.find(x => x.id === id)
      if (t.base) return seminarSteps(t)
      if (t.focus) return readingSteps(t, round)
      return [{ title: t.title, html: textView(t) }, ...t.lines.slice(0, 2).map((l, i) => ({ title: 'فهم متن', q: { c: 't:' + id + ':' + i, k: 'R', ask: ar(l[0]) + '<p>کدام معنا درست است؟</p>', a: l[1], opts: distract(l[1], C.texts.flatMap(y => y.lines.map(z => z[1])), 2, id + i), why: l[2] } })),
        ...(t.check ? [{ title: 'تحلیل عبارت', q: { c: 't:' + id + ':1', k: 'G', ...t.check, ask: ar(t.lines[0][0]) + '<p>' + esc(t.check.ask) + '</p>' } }] : [])]
    }
  },
  research: {
    track: 'form', min: 10, owns: c => c.startsWith('study:'),
    ready: () => C.texts.some(t => t.dua && did('text:' + t.id)),
    ids: () => C.research.map(x => x.id),
    info: id => ({ title: 'پژوهش • ' + C.research.find(x => x.id === id).title }),
    steps(id) {
      const study = C.research.find(x => x.id === id)
      const title = rootLetters(id) + ' • ' + study.refs.map(reference).join(' و ')
      return [
        { title: study.title, html: '<p>واژه‌های مشخص‌شده را با توجه به ساخت و بافتشان مقایسه کن.</p>' +
          '<div class="examples">' + study.refs.map(ref => card('', rootExample(ref, true))).join('') + '</div>' },
        ...study.q.map((q, i) => ({ title: i ? 'استدلال از روی متن' : 'تحلیل صورت', q: askStudy(study, i) })),
        { title: 'یادداشت پژوهشی', html: '<p>' + esc(study.prompt) + '</p>' + studyContext(study) +
          btn('نوشتن در دفتر کتابخانه', 'noteOn', [title], 'primary') +
          '<p><small>یادداشت اختیاری است و نمره ندارد.</small></p>' },
        { title: 'پروندهٔ تاریخ واژه', html: wordHistory(study) }
      ]
    }
  },
  review: {
    ids: () => [], info: () => ({ title: 'مرور فعال' }),
    steps(id) {
      const qs = dueCards().map(id => { try { return askCard(id) } catch { return null } }).filter(Boolean).slice(0, Number(id) || 20)
      return qs.length ? qs.map(q => ({ title: 'به یاد بیاور', q })) : [{ title: 'مرور', html: '<p>الان چیزی برای مرور نیست.</p>' }]
    }
  }
}
const known = n => C.read.slice(0, n + 1).flatMap(r => r.letters)

/* ---------- question factories; reviews rebuild a question from "concept#skill" ---------- */
function askVocab(v, k, round = state.cards[v.id + '#' + k]?.n || 0) {
  const V = allVocab(), seed = v.id + k + round, why = `${v.ir} = ${v.ms} (فصیح) = ${v.fa}`
  if (k === 'R') return { c: v.id, k, ask: ar(v.ir), a: v.fa, opts: distract(v.fa, V.map(x => x.fa), 3, seed), why }
  if (k === 'G') return { c: v.id, k, ask: `<p>در متن رسمی به جای این واژهٔ بغدادی چه می‌آید؟</p>${ar(v.ir)}`, a: v.ms, optAr: true, opts: distract(v.ms, V.filter(x => x.ms !== v.ms).map(x => x.ms), 3, seed), why }
  return { c: v.id, k: 'W', ask: `<p>به بغدادی بگو و بعد بنویس:</p><p class="big-fa">${esc(v.fa)}</p>`, a: v.ir, why: 'در فصیح: ' + v.ms }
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
  if (part === 'analysis') {
    const { phrase, prompt, answer, wrong, why } = x.analysis
    const start = x.ar.indexOf(phrase)
    const context = esc(x.ar.slice(0, start)) + '<mark>' + esc(phrase) + '</mark>' + esc(x.ar.slice(start + phrase.length))
    return { c, k: 'G', audio, ask: '<div class="ar" lang="ar">' + context + '</div><p>' + esc(prompt) + '</p>',
      a: answer, opts: [wrong], why, after: esc(x.fa) }
  }
  if (part === 'dict') {
    const words = x.ph.split(' ')
    const at = words.findIndex((w, i) => i !== Math.floor(words.length / 2) && norm(w).length >= 3)
    const [a] = words.splice(Math.max(0, at), 1, '…')
    return { c, k: 'L', audio, a, ask: '<p>بشنو و فقط واژهٔ جاافتاده را با املای متن آموزشی بنویس.</p>' +
      ar(words.join(' ')), after: ar(x.ph) }
  }
  if (part === 'gap') {
    const words = x.ph.split(' '), at = Math.floor(words.length / 2), a = words[at]
    words[at] = '…'
    return { c, k: 'L', audio, ask: '<p>کدام واژه را وسط عبارت شنیدی؟</p>' + (x.id === '3c069' ? '' : ar(words.join(' '))), a, optAr: true,
      opts: distract(a, C.listen.flatMap(y => y.ph.split(' ')).filter(t => norm(t) !== norm(a)), 3, c), why: x.ph }
  }
  if (part === 't') return { c, k: 'L', audio, ask: '<p>این تکه را همان‌طور که می‌شنوی بچین.</p>', tiles: x.ph.split(' '), a: x.ph }
  const w = x.w[+part.slice(1)]
  return { c, k: 'R', ask: ar(w[0]) + '<p>اینجا یعنی چه؟</p>', a: w[1], opts: distract(w[1], C.listen.flatMap(y => y.w.map(z => z[1])), 3, c) }
}
const contextualReadings = {
  كتب: ['كتب الولد رسالة جديدة', 'كَتَبَ • نوشت', 'كُتُب • کتاب‌ها', 'رسالة مفعول است. در «هذه كتب الولد» همین شکلِ بی‌حرکت اسم است.'],
  علم: ['في هذا الكتاب علم نافع', 'عِلْم • دانش', 'عَلَم • پرچم', 'نافع اینجا صفت علم است. در «علم الطالب الجواب» فعل عَلِمَ (دانست) داریم.'],
  من: ['من فتح الباب؟', 'مَنْ • چه کسی', 'مِنْ • از', 'جمله پرسش از انجام‌دهنده است. در «خرج من البيت» مِنْ مبدأ را نشان می‌دهد.']
}
function readingContrast(w, lesson) {
  const key = strip(w[0])
  const c = 'w:' + key + ':' + lesson.id + ':' + lesson.words.indexOf(w) + ':contrast'
  const prompt = {
    '6:علم': ['عَلَّمَ الأَبُ ابْنَهُ القِرَاءَةَ', 'یاد داد', 'دانست',
      'پدر خواندن را به پسرش یاد داد. لام در عَلَّمَ مشدد و مفتوح است. در عَلِمَ لام ساده و مکسور است.'],
    '14:كتب': ['هذه كتب جديدة على الرف', 'كُتُب • کتاب‌ها', 'كَتَبَ • نوشت',
      'هذه به کتاب‌ها اشاره می‌کند. صفتِ جمع غیرعاقل در اینجا مفرد مؤنث است. «جديدة» با «كُتُب» هماهنگ است.'],
    '14:علم': ['رفع الفريق علم بلاده فوق الملعب', 'عَلَم • پرچم', 'عِلْم • دانش',
      'فعل «رفع» و مکان «فوق الملعب» قرینه‌اند. تیم پرچم کشورش را بالای ورزشگاه برافراشت.']
  }[lesson.id + ':' + key]
  if (!prompt) return { ...askWord(w, 'R', lesson), extra: { noCard: true } }
  const [sentence, a, other, why] = prompt
  return { c, k: 'R', ask: ar(sentence) + '<p>«' + ar(w[0]) + '» را بخوان. پیش از انتخاب، قرینه‌ات را بلند بگو.</p>',
    a, opts: [other], why, extra: { noCard: true } }
}
function askWord(w, k, r) {
  const c = 'w:' + strip(w[0]) + ':' + r.id + ':' + r.words.indexOf(w), pool = C.read.slice(0, C.read.indexOf(r) + 1).flatMap(x => x.words)
  if (k === 'R' && r.id === '14' && Object.hasOwn(contextualReadings, w[0])) {
    const [phrase, a, other, why] = contextualReadings[w[0]]
    return { c, k, revised: true, ask: ar(phrase) + '<p>بلند بخوان. خوانش و معنای واژهٔ مشخص‌شده را از بافت پیدا کن.</p>' + ar(w[0]),
      a, opts: [other], why }
  }
  if (k === 'L' && readingPhrases[w[0]]) {
    const phrase = readingPhrases[w[0]]
    return { c, k, audio: phrase.id, ask: '<p>اولین واژه با کدام حرکت آغاز می‌شود؟</p>', a: w[0], optAr: true,
      opts: Object.keys(readingPhrases).filter(v => v !== w[0]), after: ar(phrase.text) + '<p>' + esc(phrase.meaning) +
        '</p><small>پیکرهٔ نوار حلبی، گویندهٔ مرد، زمان به ثانیه · <bdi>ARA NORM ' + phrase.source + '</bdi></small>' }
  }
  if (k === 'L') return { c, k, audio: HUMAN(w[0])[0].id, ask: '<p>کدام را شنیدی؟</p>', a: w[0], optAr: true, opts: distract(w[0], pool.map(x => x[0]).filter(x => strip(w[0]) !== strip(x)), 2, c), after: esc(w[1]) }
  if (k === 'W') {
    const prompt = w[1] === 'دین' ? 'آیین یا کیش' : w[1]
    return { c, k, ask: `<p>بنویس: <b>${esc(prompt)}</b></p>`, a: w[0], why: 'حرکت‌ها لازم نیست؛ حرف‌ها باید درست باشند.' }
  }
  return { c, k: 'R', ask: '<p>بلند بخوان، بعد معنا را انتخاب کن.</p>' + ar(w[0]), a: w[1], opts: distract(w[1], pool.map(x => x[1]), 3, c), after: wordAudio(w[0]) }
}
function askPair(p, turn = Math.floor(Math.random() * 2), index = Math.floor(Math.random() * p.items.length)) {
  const e = p.items[index], t = e[turn], o = e[1 - turn]
  return { c: 'p:' + p.k, k: 'L', index, turn, audio: t.id, ask: `<p>تقابل ${esc(p.k)} • کدام را شنیدی؟</p>`, a: t.w, optAr: true, opts: [o.w], why: 'به حرف متفاوت دقت کن: ' + p.k, after: say(e[0].id, e[0].w) + say(e[1].id, e[1].w) }
}
function askQuran(s, a, i) {
  const q = C.suras.find(x => x.id === String(s)), w = ayahWords(s, a)
  return { c: `q:${s}:${a}:${i}`, k: 'R', ask: `<div class="ar q">${w.map((x, j) => (j === i ? '<mark>' + esc(x) + '</mark>' : esc(x))).join(' ')}</div>`, a: q.w[a - 1][i], opts: distract(q.w[a - 1][i], C.suras.flatMap(x => x.w.flat()), 3, s + ':' + a + ':' + i) }
}
const plain = w => String(w).replace(/[،.؟!:؛«»]/g, '')
function askGram(g, i, round) {
  const q = g.q[i], c = 'g:' + g.id + ':' + i, k = q.k
  if (q.t === 'transfer') {
    const sample = '<div class="model"><small>مثال پایه</small>' + ar(g.work.model, 'focus-word') + esc(g.work.meaning) + '</div>'
    return { c, k, ask: sample + '<p>' + esc(q.ask) + '</p>', a: q.a, opts: q.opts, optAr: g.id !== '33', why: q.why }
  }
  if (q.t === 'ending') {
    const sentence = esc(q.before) + '<mark>' + esc(q.stem) + '</mark>' + esc(q.after)
    return { c, k, ask: '<p>در خواندن پیوسته، حرکت آخر واژهٔ مشخص‌شده چیست؟</p><div class="ar" lang="ar" dir="rtl">' + sentence + '</div>',
      optAr: true, a: q.a, opts: q.opts, why: q.why }
  }
  if (q.t === 'build') return { c, k, ask: '<p>با این واژه‌ها بساز: <b>' + esc(q.ask) + '</b></p>', tiles: q.a.split(' '), a: q.a, why: q.why }
  if (q.t === 'fix') return { c, k, ask: '<p>کدام واژه غلط است؟</p>' + ar(q.ask), a: q.a, optAr: true, opts: [...new Set(q.ask.split(' '))].filter(w => w !== q.a), why: 'درستش: ' + q.fix + '. ' + q.why }
  if (q.t === 'parse') {
    const j = (round ?? state.cards[c + '#' + k]?.n ?? 0) % q.w.length, [w, role] = q.w[j]
    return { c, k, ask: '<p>نقش <b class="ar">' + esc(w) + '</b> در این جمله چیست؟</p>' + ar(q.ask), a: role, opts: distract(role, q.w.map(z => z[1]), 3, c + j), why: q.w.map(x => x[0] + ': ' + x[1]).join(' • ') }
  }
  return { c, k, revised: c === 'g:13:0', ask: '<p>' + esc(q.ask) + '</p>', a: q.a, why: q.why,
    optAr: /[ً-ْ]/.test(q.a), ...(q.opts.length ? { opts: q.opts } : {}) }
}
const gramTable = t => '<div class="tablewrap"><table>' + t.map((r, i) => '<tr>' + r.map(x => (i ? '<td>' : '<th>') + esc(x) + (i ? '</td>' : '</th>')).join('') + '</tr>').join('') + '</table></div>'
function wordHistory(study) {
  const h = study.history
  const family = C.lex.find(x => x.root === study.id)
  return '<p>برای هر شاهد، صورت، محل، تاریخ متن و مبنای تاریخ، معنی در جمله و درجهٔ اطمینان بنویس.</p>' +
    card('قرآن • سدهٔ هفتم میلادی', studyContext(study)) +
    card('رأی فرهنگ‌نویس • سدهٔ چهارم هجری', '<p>ابن فارس، مقاییس اللغة، مادهٔ ' + ar(study.id) +
      '، ' + esc(h.page) + '</p><p>' + esc(h.claim) + '</p>') +
    card('شاهد دیگر و کاربرد امروز', '<p>' + esc(h.use) + '</p>' + (h.audio === '-' ? '' : say(h.audio))) +
    card('آزمون فرضیه', '<p>' + esc(family.claim.cog) + '</p><p>' + esc(h.challenge) + '</p>' +
      '<p>دو شاهد مستقل و یک تبیین رقیب بیاور. مشخص کن کدام یافته می‌تواند نتیجه‌ات را تغییر دهد.</p>' +
      btn('نوشتن مدخل', 'noteOn', ['پروندهٔ ' + study.id], 'primary'))
}
function studyContext(study) {
  return study.refs.map(ref => '<small>' + reference(ref) + '</small>' + verseContext(ref)).join('')
}
function askStudy(study, index) {
  const q = study.q[index]
  return { ...q, c: 'study:' + study.id + ':' + index, k: index ? 'R' : 'G',
    ask: studyContext(study) + '<p>' + esc(q.ask) + '</p>' }
}
function askRoot(x, i) {
  const f = x.fam[i], c = `r:${x.root}:${i}`
  return { c, k: 'R', ask: `<p>از ریشهٔ ${[...x.root].join(' ')}، وزن ${esc(f[2])}</p>${ar(f[0])}`, a: f[1], opts: distract(f[1], C.lex.flatMap(y => y.fam.map(z => z[1])), 3, c) }
}
const askRule = sura => ({ c: 'j:' + sura.id, k: 'G', ...sura.check, ask: '<p>' + esc(sura.check.ask) + '</p>' })
function firstQuestion(i) {
  return { c: 'w0:' + i, k: 'R', optAr: true, ...(i === 0 ?
    { ask: 'کدام حرف یک نقطه زیر بدنه دارد؟', a: 'ب', opts: ['ن', 'ا'], why: 'نقطهٔ ب پایین و نقطهٔ ن بالاست.' } :
    { ask: 'کدام هجا کشیده است؟', a: 'بَا', opts: ['بَ', 'بْ'], why: 'الف بعد از فتحه، صدا را بلند می‌کند.' }) }
}
// Keep old results in the log even when a line clip is withdrawn.
function hasReviewAudio(id) {
  if (id.startsWith('w:') && id.endsWith('#L')) {
    const [, key, lesson, index] = id.split('#')[0].split(':')
    const words = (C.read.find(r => r.id === lesson) || C.read.find(r => r.words.some(w => strip(w[0]) === key)))?.words
    const word = words?.[index] || words?.find(w => strip(w[0]) === key)
    return !!word && !!(readingPhrases[word[0]] || HUMAN(word[0]))
  }
  if (id.startsWith('duet:')) {
    const [, key, index] = id.split('#')[0].split(':')
    return !!listeningItem(followUp('duet', key)?.clips[index])
  }
  if (!id.startsWith('d:') || !id.endsWith('#L')) return true
  const [, dialogue, line] = id.split('#')[0].split(':')
  return !!C.dlg.find(d => d.id === dialogue)?.clips?.[line]
}
function askCard(id) {
  if (!hasReviewAudio(id)) return null
  const [c, k] = id.split('#'), p = c.split(':')
  if (Object.hasOwn(series, p[0])) return reconstructFollowUp(...p)
  if (p[0] === 'b') return bridgeQuestion(+p[1])
  if (p[0] === 'j') return askRule(C.suras.find(x => x.id === p[1]))
  if (p[0] === 'recital') return recitalQuestion(+p[1])
  if (p[0] === 'context') return contextQuestion(C.dlg.find(d => d.id === p[1]))
  if (p[0] === 'tone') return registerQuestion(C.dlg.find(d => d.id === p[1]), state.cards[id]?.n || 0)
  if (p[0] === 'v') return askVocab(allVocab().find(v => v.id === c), k)
  if (p[0] === 'h') return askHeard(C.listen.find(x => x.id === p[1]), p[2])
  if (p[0] === 'd' && p[3] === 'dict') return askDict(C.dlg.find(d => d.id === p[1]), +p[2])
  if (p[0] === 'd') return askLine(C.dlg.find(d => d.id === p[1]), +p[2], k)
  if (p[0] === 'cv') return soundQuestion(p[1], +p[2], state.cards[id]?.n || 0)
  if (p[0] === 'blend') return decodingQuestion(p[1])
  if (p[0] === 'w0') return firstQuestion(+p[1])
  if (p[0] === 'w') {
    const lesson = C.read.find(r => r.id === p[2]) || C.read.find(r => r.words.some(w => strip(w[0]) === p[1]))
    const word = lesson.words[p[3]] || lesson.words.find(w => strip(w[0]) === p[1])
    if (p[4] === 'contrast') return readingContrast(word, lesson)
    return { ...askWord(word, k, lesson), c }
  }
  if (p[0] === 'p') return askPair(C.pairs.find(x => x.k === p[1]))
  if (p[0] === 'q') return p[3] === 'order' ? UNIT.sura.steps(p[1]).map(s => s.q).find(q => q?.c === c) : p[3] === 'mem' ? askMemory(+p[1], +p[2]) : askQuran(+p[1], +p[2], +p[3])
  if (p[0] === 'g') return askGram(C.gram.find(g => g.id === p[1]), +p[2])
  if (p[0] === 'study') return askStudy(C.research.find(x => x.id === p[1]), +p[2])
  if (p[0] === 'r') return askRoot(C.lex.find(x => x.root === p[1]), +p[2])
  if (p[0] === 't') return UNIT.text.steps(p[1], state.done['text:' + p[1]]?.length || 0).find(step => step.q?.c === c && step.q.k === k)?.q
  if (p[0] === 'i') { const it = state.items.find(x => x.id === c.slice(2)); return it && { c, k, ask: '<p>' + esc(it.text) + '</p>', a: it.title } }
  if (p[0] === 'm') return askVerb(c.slice(2))
  return null
}
