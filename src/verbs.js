'use strict'
/* Conjugation of sound triliteral verbs, forms I–VIII and X. Checked against every matching verb in the
   Quran by tests/verbs.mjs. Weak roots are not generated; their attested Quranic forms are shown instead. */
const PERSONS = ['3MS', '3FS', '3MP', '3FP', '2MS', '2FS', '2MP', '2FP', '1S', '1P', '3MD', '3FD', '2D']
const PAST = { '3MS': 'َ', '3FS': 'َتْ', '3MD': 'َا', '3FD': 'َتَا', '3MP': 'ُوا', '3FP': 'ْنَ', '2MS': 'ْتَ', '2FS': 'ْتِ', '2D': 'ْتُمَا', '2MP': 'ْتُمْ', '2FP': 'ْتُنَّ', '1S': 'ْتُ', '1P': 'ْنَا' }
const PRE = { '3MS': 'ي', '3FS': 'ت', '3MD': 'ي', '3FD': 'ت', '3MP': 'ي', '3FP': 'ي', '2MS': 'ت', '2FS': 'ت', '2D': 'ت', '2MP': 'ت', '2FP': 'ت', '1S': 'أ', '1P': 'ن' }
function ending(p, mood) {
  if (p === '3FP' || p === '2FP') return 'ْنَ'
  const n = mood === 'IND'
  if (p === '2FS') return n ? 'ِينَ' : 'ِي'
  if (/D$/.test(p)) return n ? 'َانِ' : 'َا'
  if (/[23]MP/.test(p)) return n ? 'ُونَ' : 'ُوا'
  return { IND: 'ُ', SUBJ: 'َ', JUS: 'ْ' }[mood]
}
const isSound = r => r.length === 3 && !/[وياأءؤئىآ]/.test(r) && r[1] !== r[2] && r[0] !== r[1]
/** v = [past middle vowel, present middle vowel]; both only matter for form I. */
function conj(r, form, tense, p, v = ['َ', 'ُ'], mood = 'IND') {
  if (!isSound(r)) return null
  const [F, C, L] = r
  if (form === 8 && /[طصضظدذزت]/.test(F)) return null
  if (form === 7 && /[نلر]/.test(F)) return null
  const S = {
    1: [F + 'َ' + C + v[0] + L, F + 'ْ' + C + v[1] + L], 2: [F + 'َ' + C + 'َّ' + L, F + 'َ' + C + 'ِّ' + L], 3: [F + 'َا' + C + 'َ' + L, F + 'َا' + C + 'ِ' + L],
    4: ['أَ' + F + 'ْ' + C + 'َ' + L, F + 'ْ' + C + 'ِ' + L], 5: ['تَ' + F + 'َ' + C + 'َّ' + L, 'تَ' + F + 'َ' + C + 'َّ' + L], 6: ['تَ' + F + 'َا' + C + 'َ' + L, 'تَ' + F + 'َا' + C + 'َ' + L],
    7: ['اِنْ' + F + 'َ' + C + 'َ' + L, 'نْ' + F + 'َ' + C + 'ِ' + L], 8: ['اِ' + F + 'ْتَ' + C + 'َ' + L, F + 'ْتَ' + C + 'ِ' + L], 10: ['اِسْتَ' + F + 'ْ' + C + 'َ' + L, 'سْتَ' + F + 'ْ' + C + 'ِ' + L]
  }[form]
  if (!S) return null
  const join = (a, b) => assimilate((a + b).normalize('NFC'))
  if (tense === 'past') return join(S[0], PAST[p])
  if (tense === 'present') return join(PRE[p] + (form > 1 && form < 5 ? 'ُ' : 'َ') + S[1], ending(p, mood))
  if (tense === 'imperative') {
    if (p[0] !== '2') return null
    const head = form === 4 ? 'أَ' : [5, 6, 2, 3].includes(form) ? '' : form === 1 && v[1] === 'ُ' ? 'اُ' : 'اِ'
    return join(head + S[1], ending(p, 'JUS'))
  }
  return null
}
/** A final ت or ن merges in writing with a suffix that starts with the same letter. */
const assimilate = w => w.replace(/تْت/g, 'تّ').replace(/نْن/g, 'نّ')
const VERBS = [['كتب', 'َ', 'ُ', 'نوشت'], ['درس', 'َ', 'ُ', 'درس خواند'], ['دخل', 'َ', 'ُ', 'وارد شد'], ['خرج', 'َ', 'ُ', 'بیرون رفت'], ['ذهب', 'َ', 'َ', 'رفت'], ['فتح', 'َ', 'َ', 'باز کرد'], ['جلس', 'َ', 'ِ', 'نشست'], ['رجع', 'َ', 'ِ', 'برگشت'], ['علم', 'ِ', 'َ', 'دانست'], ['سمع', 'ِ', 'َ', 'شنید'], ['شرب', 'ِ', 'َ', 'نوشید'], ['عمل', 'ِ', 'َ', 'کار کرد'], ['فهم', 'ِ', 'َ', 'فهمید'], ['كرم', 'ُ', 'ُ', 'بزرگوار بود']]
const TENSE = { past: 'ماضی', present: 'مضارع', imperative: 'امر' }
const verbOf = r => VERBS.find(v => v[0] === r)
function askVerb(id) {
  const [r, form, tense, p] = id.split(':'), v = verbOf(r), f = x => conj(r, +form, tense, x, [v[1], v[2]])
  return { c: 'm:' + id, k: 'G', ask: `<p>${TENSE[tense]}، «${PERSON[p]}» از ${v[3]}</p>${ar(f('3MS') || r)}`, a: f(p), optAr: true, opts: distract(f(p), PERSONS.map(f).filter(Boolean), 3, id), why: tense === 'past' ? 'در ماضی فقط پایان فعل عوض می‌شود.' : tense === 'present' ? 'در مضارع هم آغاز و هم پایان را ببین.' : 'امر از مضارع مجزوم ساخته می‌شود.' }
}
UNIT.verb = {
  track: 'form', min: 5, owns: c => /^m:/.test(c),
  ids: () => [['past', 9], ['present', 11], ['imperative', 13]].filter(x => state.done['gram:' + x[1]]).flatMap(x => VERBS.slice(0, 4).map(v => v[0] + '-' + x[0])),
  info: id => { const [r, t] = id.split('-'); return { title: 'صرف ' + TENSE[t] + ' • ' + verbOf(r)[3] } },
  steps(id) {
    const [r, t] = id.split('-'), P = PERSONS.filter(p => t !== 'imperative' || p[0] === '2')
    return [{ title: UNIT.verb.info(id).title, html: conjTable(r, 1, [t]) }, ...mix(P, id).slice(0, 5).map(p => ({ title: 'کدام شکل؟', q: askVerb(r + ':1:' + t + ':' + p) }))]
  }
}
function conjTable(r, form, tenses = ['past', 'present', 'imperative'], v = verbOf(r)) {
  const vv = v ? [v[1], v[2]] : undefined
  return `<table><tr><th></th>${tenses.map(t => '<th>' + TENSE[t] + '</th>').join('')}</tr>${PERSONS.map(p => `<tr><td>${PERSON[p]}</td>${tenses.map(t => '<td class="ar">' + (conj(r, form, t, p, vv) || '—') + '</td>').join('')}</tr>`).join('')}</table>`
}
const BAGHDADI = [['من', 'كِتَبِتْ', 'أَكْتِبْ', 'رِحِتْ', 'أَرُوحْ'], ['تو (مرد)', 'كِتَبِتْ', 'تِكْتِبْ', 'رِحِتْ', 'تْرُوحْ'], ['تو (زن)', 'كِتَبْتِي', 'تْكِتْبِينْ', 'رِحْتِي', 'تْرُوحِينْ'], ['او (مرد)', 'كِتَبْ', 'يِكْتِبْ', 'رَاحْ', 'يْرُوحْ'], ['او (زن)', 'كِتْبَتْ', 'تِكْتِبْ', 'رَاحَتْ', 'تْرُوحْ'], ['ما', 'كِتَبْنَا', 'نِكْتِبْ', 'رِحْنَا', 'نْرُوحْ'], ['شما', 'كِتَبْتُوا', 'تْكِتْبُونْ', 'رِحْتُوا', 'تْرُوحُونْ'], ['ایشان', 'كِتْبَوْا', 'يْكِتْبُونْ', 'رَاحَوْا', 'يْرُوحُونْ']]
const baghdadiVerbs = () => `<table><tr><th></th><th>نوشت</th><th>می‌نویسد</th><th>رفت</th><th>می‌رود</th></tr>${BAGHDADI.map(r => '<tr>' + r.map((x, i) => `<td class="${i ? 'ar' : ''}">${x}</td>`).join('') + '</tr>').join('')}</table><p>${ar('دَ')} + مضارع: همین الان در حال انجام. ${ar('رَاحْ')} + مضارع: آینده. نفی فعل با ${ar('مَا')}، نفی اسم و صفت با ${ar('مُو')}. مثنای فعل در گفتار نیست.</p><small>این جدول را من از دستور عمومی گویش نوشته‌ام و گویشور بومی هنوز آن را تأیید نکرده است.</small>`
