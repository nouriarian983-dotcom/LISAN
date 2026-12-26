'use strict'
/* Conjugation of sound triliteral verbs, forms I–VIII and X. Checked against every matching verb in the
   Quran by tests/verbs.mjs. Selected weak verbs use explicit form I paradigms. */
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
// Form I, active voice. Rows follow PERSONS, with only second persons for commands.
const WEAK = {
  قول: {
    meaning: 'گفت', rule: 'در قُلْتُ و قُلْ مصوت بلند کوتاه می‌شود. به تفاوت قَالُوا و قُلْنَ دقت کن.',
    past: 'قَالَ قَالَتْ قَالُوا قُلْنَ قُلْتَ قُلْتِ قُلْتُمْ قُلْتُنَّ قُلْتُ قُلْنَا قَالَا قَالَتَا قُلْتُمَا',
    present: 'يَقُولُ تَقُولُ يَقُولُونَ يَقُلْنَ تَقُولُ تَقُولِينَ تَقُولُونَ تَقُلْنَ أَقُولُ نَقُولُ يَقُولَانِ تَقُولَانِ تَقُولَانِ',
    imperative: 'قُلْ قُولِي قُولُوا قُلْنَ قُولَا'
  },
  بيع: {
    meaning: 'فروخت', rule: 'در بَاعَ حرف میانی الف است و در يَبِيعُ یاء. با تاء فاعل می‌گویی بِعْتُ.',
    past: 'بَاعَ بَاعَتْ بَاعُوا بِعْنَ بِعْتَ بِعْتِ بِعْتُمْ بِعْتُنَّ بِعْتُ بِعْنَا بَاعَا بَاعَتَا بِعْتُمَا',
    present: 'يَبِيعُ تَبِيعُ يَبِيعُونَ يَبِعْنَ تَبِيعُ تَبِيعِينَ تَبِيعُونَ تَبِعْنَ أَبِيعُ نَبِيعُ يَبِيعَانِ تَبِيعَانِ تَبِيعَانِ',
    imperative: 'بِعْ بِيعِي بِيعُوا بِعْنَ بِيعَا'
  },
  وعد: {
    meaning: 'وعده داد', rule: 'واو اول وَعَدَ در مضارع يَعِدُ و امر عِدْ حذف می‌شود.',
    past: 'وَعَدَ وَعَدَتْ وَعَدُوا وَعَدْنَ وَعَدْتَ وَعَدْتِ وَعَدْتُمْ وَعَدْتُنَّ وَعَدْتُ وَعَدْنَا وَعَدَا وَعَدَتَا وَعَدْتُمَا',
    present: 'يَعِدُ تَعِدُ يَعِدُونَ يَعِدْنَ تَعِدُ تَعِدِينَ تَعِدُونَ تَعِدْنَ أَعِدُ نَعِدُ يَعِدَانِ تَعِدَانِ تَعِدَانِ',
    imperative: 'عِدْ عِدِي عِدُوا عِدْنَ عِدَا'
  },
  دعو: {
    meaning: 'فراخواند', rule: 'اصل الف پایانی دَعَا واو است. در دَعَوْتُ آشکار می‌شود و در امر مفرد مذکر اُدْعُ می‌افتد.',
    past: 'دَعَا دَعَتْ دَعَوْا دَعَوْنَ دَعَوْتَ دَعَوْتِ دَعَوْتُمْ دَعَوْتُنَّ دَعَوْتُ دَعَوْنَا دَعَوَا دَعَتَا دَعَوْتُمَا',
    present: 'يَدْعُو تَدْعُو يَدْعُونَ يَدْعُونَ تَدْعُو تَدْعِينَ تَدْعُونَ تَدْعُونَ أَدْعُو نَدْعُو يَدْعُوَانِ تَدْعُوَانِ تَدْعُوَانِ',
    imperative: 'اُدْعُ اُدْعِي اُدْعُوا اُدْعُونَ اُدْعُوَا'
  },
  رمي: {
    meaning: 'پرتاب کرد', rule: 'الف مقصورهٔ رَمَى در رَمَيْتُ به یاء برمی‌گردد. در امر مفرد مذکر اِرْمِ یاء حذف می‌شود.',
    past: 'رَمَى رَمَتْ رَمَوْا رَمَيْنَ رَمَيْتَ رَمَيْتِ رَمَيْتُمْ رَمَيْتُنَّ رَمَيْتُ رَمَيْنَا رَمَيَا رَمَتَا رَمَيْتُمَا',
    present: 'يَرْمِي تَرْمِي يَرْمُونَ يَرْمِينَ تَرْمِي تَرْمِينَ تَرْمُونَ تَرْمِينَ أَرْمِي نَرْمِي يَرْمِيَانِ تَرْمِيَانِ تَرْمِيَانِ',
    imperative: 'اِرْمِ اِرْمِي اِرْمُوا اِرْمِينَ اِرْمِيَا'
  },
  كون: {
    meaning: 'بود', rule: 'كَانَ در كُنْتُ کوتاه می‌شود. در مضارع يَكُونُ و در امر مفرد مذکر كُنْ داریم.',
    past: 'كَانَ كَانَتْ كَانُوا كُنَّ كُنْتَ كُنْتِ كُنْتُمْ كُنْتُنَّ كُنْتُ كُنَّا كَانَا كَانَتَا كُنْتُمَا',
    present: 'يَكُونُ تَكُونُ يَكُونُونَ يَكُنَّ تَكُونُ تَكُونِينَ تَكُونُونَ تَكُنَّ أَكُونُ نَكُونُ يَكُونَانِ تَكُونَانِ تَكُونَانِ',
    imperative: 'كُنْ كُونِي كُونُوا كُنَّ كُونَا'
  }
}
const COMMANDS = PERSONS.filter(p => p.startsWith('2'))
const TENSE = { past: 'ماضی', present: 'مضارع', imperative: 'امر' }
const verbOf = r => VERBS.find(v => v[0] === r)
const verbMeaning = r => WEAK[r]?.meaning || verbOf(r)?.[3]
function inflect(r, form, tense, person) {
  if (form === 1 && WEAK[r]) {
    const persons = tense === 'imperative' ? COMMANDS : PERSONS
    return WEAK[r][tense].split(' ')[persons.indexOf(person)] || null
  }
  const v = verbOf(r)
  return conj(r, form, tense, person, v && [v[1], v[2]])
}
function askVerb(id) {
  const [r, form, tense, p] = id.split(':')
  if (p === 'context') {
    const model = C.verbContext[r + '-' + tense]
    return {
      c: 'm:' + id, k: 'W', a: model.target, why: model.why,
      after: '<small>فصیح</small>' + ar(model.standard) + '<small>عراقی</small>' + ar(model.iraqi),
      ask: '<p>' + esc(model.meaning) + '</p>' +
        '<p>فعل فصیح را با ضمیرهای متصلش بنویس. حرکت لازم نیست.</p>' +
        ar(model.standard.replace(model.target, '…')) + '<small>' + TENSE[tense] + ' • ' + ar(rootLetters(r)) + '</small>'
    }
  }
  const f = person => inflect(r, +form, tense, person)
  const why = WEAK[r]?.rule || {
    past: 'در ماضی این فعل به شناسهٔ پایانی دقت کن.',
    present: 'در مضارع هم آغاز و هم پایان را ببین.',
    imperative: 'امر از مضارع مجزوم ساخته می‌شود.'
  }[tense]
  return { c: 'm:' + id, k: 'G', ask: `<p>${TENSE[tense]}، «${PERSON[p]}» از ${verbMeaning(r)}</p>${ar(rootLetters(r))}`,
    a: f(p), optAr: true, opts: distract(f(p), PERSONS.map(f).filter(Boolean), 3, id), why }
}
UNIT.verb = {
  track: 'form', min: 5, owns: c => /^m:/.test(c),
  ids: () => {
    const roots = VERBS.map(v => v[0])
    if (did('gram:18')) roots.push(...Object.keys(WEAK))
    return [['past', 9], ['present', 11], ['imperative', 13]].filter(([, id]) => did('gram:' + id))
      .flatMap(([tense]) => roots.map(r => r + '-' + tense))
  },
  info: id => { const [r, t] = id.split('-'); return { title: 'صرف ' + TENSE[t] + ' • ' + verbMeaning(r) } },
  steps(id, round = 0) {
    const [r, t] = id.split('-'), P = t === 'imperative' ? COMMANDS : PERSONS
    const context = C.verbContext[id]
    const model = '<div class="model"><small>کاربرد در جمله • فصیح</small>' +
      ar(context.standard, 'focus-word') + '<small>عراقی</small>' + ar(context.iraqi, 'focus-word') +
      '<p>' + esc(context.meaning) + '</p><small>' + esc(context.why) + '</small></div>'
    return [
      { title: UNIT.verb.info(id).title, html: model + conjTable(r, 1, [t]) },
      ...mix(P, id + round).slice(0, 5).map(p => ({ title: 'کدام شکل؟', q: askVerb(r + ':1:' + t + ':' + p) })),
      { title: 'از گفتار به جملهٔ فصیح', practiceOnly: true, q: askVerb(r + ':1:' + t + ':context') },
      production({ title: UNIT.verb.info(id).title, task: 'با این ریشه یک جملهٔ تازه در ' + TENSE[t] +
        ' بساز. پیام آن را برای یک دوست عراقی هم بگو.' }, '<details><summary>مقایسه با نمونه</summary>' + model + '</details>')
    ]
  }
}
function conjTable(r, form, tenses = ['past', 'present', 'imperative']) {
  return `<table><tr><th></th>${tenses.map(t => '<th>' + TENSE[t] + '</th>').join('')}</tr>${PERSONS.map(p => `<tr><td>${PERSON[p]}</td>${tenses.map(t => '<td class="ar">' + esc(inflect(r, form, t, p) || '—') + '</td>').join('')}</tr>`).join('')}</table>`
}
const BAGHDADI = [['من', 'كِتَبِتْ', 'أَكْتِبْ', 'رِحِتْ', 'أَرُوحْ'], ['تو (مرد)', 'كِتَبِتْ', 'تِكْتِبْ', 'رِحِتْ', 'تْرُوحْ'], ['تو (زن)', 'كِتَبْتِي', 'تْكِتْبِينْ', 'رِحْتِي', 'تْرُوحِينْ'], ['او (مرد)', 'كِتَبْ', 'يِكْتِبْ', 'رَاحْ', 'يْرُوحْ'], ['او (زن)', 'كِتْبَتْ', 'تِكْتِبْ', 'رَاحَتْ', 'تْرُوحْ'], ['ما', 'كِتَبْنَا', 'نِكْتِبْ', 'رِحْنَا', 'نْرُوحْ'], ['شما', 'كِتَبْتُوا', 'تْكِتْبُونْ', 'رِحْتُوا', 'تْرُوحُونْ'], ['ایشان', 'كِتْبَوْا', 'يْكِتْبُونْ', 'رَاحَوْا', 'يْرُوحُونْ']]
const baghdadiVerbs = () => `<table><tr><th></th><th>نوشت</th><th>می‌نویسد</th><th>رفت</th><th>می‌رود</th></tr>${BAGHDADI.map(r => '<tr>' + r.map((x, i) => `<td class="${i ? 'ar' : ''}">${x}</td>`).join('') + '</tr>').join('')}</table><p>${ar('دَ')} + مضارع: همین الان در حال انجام. ${ar('رَاحْ')} + مضارع: آینده. نفی فعل با ${ar('مَا')}، نفی اسم و صفت با ${ar('مُو')}. مثنای فعل در گفتار نیست.</p><small>این جدول را من از دستور عمومی گویش نوشته‌ام و گویشور بومی هنوز آن را تأیید نکرده است.</small>`
