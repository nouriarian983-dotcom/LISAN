'use strict'
// Follow-up lessons keep their own progress so older sessions can resume at the same step.
const series = {
  exchange: { name: 'مکالمهٔ امروز', rows: C.exchanges, track: 'speak', icon: 'speak', steps: exchangeSteps },
  duet: { name: 'شنیدن مقایسه‌ای', rows: C.duets, track: 'speak', icon: 'listen', steps: duetSteps },
  syntax: { name: 'ریزدرس دستور', rows: C.syntax, track: 'form', icon: 'gram', steps: contrastSteps },
  sense: { name: 'ظرافت واژه', rows: C.senses, track: 'form', icon: 'root', steps: contrastSteps }
}
const followUp = (kind, id) => series[kind]?.rows.find(x => x.id === id)
for (const [kind, group] of Object.entries(series)) {
  UNIT[kind] = {
    track: group.track, min: 6,
    owns: c => c.startsWith(kind + ':'),
    ids: () => group.rows.map(x => x.id),
    available: id => {
      const item = followUp(kind, id)
      if (kind === 'exchange') return did('speak:' + item.dialogue)
      if (kind === 'duet') return item.clips.some(key => did('listen:' + key))
      if (kind === 'sense') return did('syntax:' + item.focus)
      const previous = group.rows.filter(x => x.parent === item.parent)
      const before = previous[previous.indexOf(item) - 1]
      return did('gram:' + item.parent) && (!before || did('syntax:' + before.id))
    },
    info: id => ({ title: group.name + ' • ' + followUp(kind, id).title }),
    steps: (id, round = 0) => group.steps(followUp(kind, id), round, kind)
  }
}

function production(item, extra = '') {
  return { title: 'به زبان خودت', html: '<p class="mission">' + esc(item.task) + '</p>' +
    recorder('', item.title) + '<form data-do="teachBack"><input type="hidden" name="t" value="' +
    esc(item.title) + '"><textarea name="v" aria-label="پاسخ من" placeholder="پاسخ و دلیل انتخابت را بنویس" required></textarea><button>ثبت در دفتر</button></form>' + extra }
}

const listeningItem = id => C.listen.find(x => x.id === id)
function replay(x) {
  return '<div class="line"><small>عراقی • گویندهٔ ' + fa(x.id[0]) + ' • شهر نامشخص</small>' +
    '<div class="row">' + say('o_' + x.id) + btn('سه بار', 'loop', ['o_' + x.id], 'quiet') +
    '</div><details><summary>متن آموزشی و معنی</summary>' + ar(x.ar) + '<p>' + esc(x.fa) +
    '</p></details><details><summary>رونویسی منبع</summary>' + ar(x.raw) + '</details></div>'
}
function duetSteps(item, round) {
  const pair = item.clips.map(listeningItem)
  const steps = [{ title: item.title, html: '<p class="mission">هر دو ضبط را بشنو. تفاوت را در یک جمله برای خودت بگو.</p>' +
    pair.map((x, i) => (item.level === 'L1' && round === 0 ? '<small>متن آموزشی</small>' + ar(x.ar) :
      item.level === 'L1' && round === 1 ? ar(x.w.map(w => w[0]).join(' • ')) : '') +
      '<div class="row">' + say('o_' + x.id, 'ضبط ' + fa(i + 1)) + '</div>').join('') }]
  pair.forEach((x, i) => {
    const [ask, a, other] = item.items[i]
    steps.push({ title: 'شاهد شنیداری ' + fa(i + 1), q: {
      c: 'duet:' + item.id + ':' + i, k: 'L', audio: 'o_' + x.id,
      ask: '<p>' + esc(ask) + '</p>', a, opts: [other], why: x.fa, after: ar(x.ar)
    } })
  })
  steps.push({ title: 'مقایسهٔ دو پاسخ', html: '<p>' + esc(item.note) + '</p>' + pair.map(replay).join('') })
  for (const x of pair) {
    steps.push({ title: 'بازسازی از صدا', q: askHeard(x, 't') })
  }
  steps.push({ title: 'سایه‌خوانی و تغییر گوینده', html: '<p>هر عبارت را در ضبط پیدا کن، همراه گوینده بگو و یک بار به تنهایی ضبط کن.</p>' +
    pair.map(x => ar(x.ph, 'focus-word') + say('o_' + x.id) + recorder('o_' + x.id, x.ph)).join('') })
  steps.push(production(item, '<p>بازگویی خودت را با هر دو ضبط بسنج. چه نکته‌ای فقط در یکی از آن‌ها بود؟</p>'))
  return steps
}
function exchangeSteps(item, round) {
  const x = listeningItem(item.clip)
  const turns = item.lines
  const line = ([speech, meaning], i) => '<div class="bubble ' + (i % 2 ? 'reply' : '') + '"><small>' +
    (i % 2 ? 'ب' : 'الف') + '</small>' + ar(speech) + '<details><summary>معنی</summary>' + esc(meaning) + '</details></div>'
  const prefix = 'exchange:' + item.id + ':'
  const partner = round % 2
  return [
    { title: 'از گفتار واقعی شروع کن', html: '<p class="mission">' + esc(item.title) +
      '</p><p>یک ضبط هم‌موضوع بشنو. بعد در گفت‌وگوی تألیفی، نقش‌ها را عوض کن.</p>' + replay(x) },
    { title: 'خطاب و پاسخ', q: { c: prefix + 'reply', k: 'R',
      ask: line(turns[0], 0) + '<p>این پیام را برسان</p><p>' + esc(turns[1][1]) + '</p>',
      a: turns[1][0], opts: [item.other], optAr: true, why: item.why } },
    { title: 'گفت‌وگوی بغدادی', html: '<small>متن آموزشی تألیفی • بدون ضبط مستقل</small>' +
      turns.map(line).join('') + '<p>' + esc(item.why) + '</p>' },
    { title: 'نوبت بعدی را بساز', q: { c: prefix + 'next', k: 'W',
      ask: line(turns[1], 1) + '<p>نوبت سوم را مثل نمونه بازسازی کن. ' + esc(turns[2][1]) + '</p>',
      a: turns[2][0], tiles: turns[2][0].split(' '), why: turns[2][1] } },
    { title: 'از گفتار به فصیح', q: { c: prefix + 'register', k: 'G',
      ask: ar(item.local, 'focus-word') + '<p>معادل فصیح را انتخاب کن.</p>', a: item.standard,
      opts: distract(item.standard, C.exchanges.map(e => e.standard), 3, prefix), optAr: true,
      why: item.local + ' ← ' + item.standard } },
    { title: 'نقش تو • ' + (partner ? 'الف' : 'ب'), html: '<p>بدون باز کردن نمونه، جای خالی را با صدای خودت پر کن.</p>' +
      turns.map((turn, i) => i % 2 === partner ? line(turn, i) : '<div class="line"><p>' + esc(turn[1]) +
        '</p>' + recorder('', turn[0]) + '<details><summary>پاسخ نمونه</summary>' + ar(turn[0]) + '</details></div>').join('') },
    production(item)
  ]
}

function marked(model, hide = false) {
  const [left, target, right] = model.parts
  return '<div class="ar focus-word" dir="rtl" lang="ar">' + esc(left) +
    '<mark>' + (hide ? '…' : esc(target)) + '</mark>' + esc(right) + '</div>'
}
function modelCard(model) {
  return '<div class="model">' + marked(model) + esc(model.fa) + '</div>'
}
function contrastSteps(item, round, kind) {
  const prefix = kind + ':' + item.id + ':'
  const skill = kind === 'syntax' ? 'G' : 'R'
  const selected = item.models[1 - round % 2]
  const other = item.models[round % 2]
  const steps = [
    { title: item.title, html: '<p class="mission">بخش رنگی را بخوان و به معنی آن در جمله دقت کن.</p>' + modelCard(other) },
    { title: 'چه چیزی تغییر کرد؟', q: {
      c: prefix + 'contrast', k: 'R', ask: marked(selected) + '<p>کدام برگردان به واژه‌ها و ساخت نمونه نزدیک‌تر است؟</p>',
      a: selected.fa, opts: [other.fa], why: item.note
    } },
     { title: 'دو بافت را مقایسه کن', html: item.models.map(modelCard).join('') + '<p>' + esc(item.note) + '</p>' }
  ]
  item.models.forEach((model, i) => {
    steps.push({ title: 'عبارت نمونه را با کمک معنا کامل کن', q: {
      c: prefix + 'gap' + i, k: skill, ask: '<p>' + esc(model.fa) + '</p>' + marked(model, true),
      a: model.parts[1], opts: [item.models[1 - i].parts[1]], optAr: true, why: item.note
    } })
  })
  if (item.refs) {
    const { index, prompt, answer, wrong, why } = item.evidence
    const ref = item.refs[index]
    steps.push({ title: 'از روی شاهد استدلال کن', q: {
      c: prefix + 'evidence', k: 'R', a: answer, opts: [wrong], why,
      ask: '<small>' + reference(ref) + '</small>' + verseContext(ref, false) +
        '<details><summary>تمام آیه</summary>' + verseContext(ref) + '</details><p>' + esc(prompt) + '</p>',
      extra: { verse: ref.slice(0, 2).join(':') }
    } })
    steps.push({ title: 'شاهد در بافت', html: evidence(item) })
  }
  const sentence = selected.parts.join('')
  steps.push({ title: 'بازسازی نمونه', q: { c: prefix + 'build', k: 'W',
    ask: '<p>با همان ترتیب نمونه بساز. ' + esc(selected.fa) + '</p>', tiles: sentence.split(' '),
    a: sentence, why: item.note } })
  steps.push({ title: 'کاربرد در موقعیت تازه', q: { c: prefix + 'apply', k: skill,
    ask: '<p>' + esc(item.ask) + '</p>', a: item.answer, opts: [item.wrong], optAr: true, why: item.why } })
  if (item.retell) steps.push({ title: 'بازگویی به کمک واژهٔ تازه', html: senseAudio(item) })
  steps.push(production(item, '<details><summary>برای خودسنجی</summary><p>' + esc(item.note) +
    '</p><p>اگر عبارت رنگی را عوض کنی، معنا یا نقش چه تغییری می‌کند؟</p>' + modelCard(selected) + '</details>'))
  return steps
}

function reconstructFollowUp(kind, id, part) {
  const item = followUp(kind, id)
  if (!item) return null
  const c = [kind, id, part].join(':')
  const round = state.done[kind + ':' + id]?.length || 0
  return UNIT[kind].steps(id, round).find(s => s.q?.c === c)?.q
}

// The same links are used from a completed lesson, its source material and the lab.
const lessonLinks = new Map()
function connectLessons(a, b) {
  for (const [from, to] of [[a, b], [b, a]]) {
    if (!lessonLinks.has(from)) lessonLinks.set(from, new Set())
    lessonLinks.get(from).add(to)
  }
}
for (const x of C.listen) connectLessons('listen:' + x.id, 'syntax:' + x.analysis.focus)
const senseRoots = item => [...new Set(item.refs.map(ref => ana(...ref).root))]
for (const [kind, group] of Object.entries(series)) {
  for (const item of group.rows) {
    const key = kind + ':' + item.id
    connectLessons(key, 'gram:' + item.parent)
    if (item.focus) connectLessons(key, 'syntax:' + item.focus)
    if (item.dialogue) connectLessons(key, 'speak:' + item.dialogue)
    for (const id of item.clips || (item.clip ? [item.clip] : [])) connectLessons(key, 'listen:' + id)
    if (item.refs) {
      for (const root of senseRoots(item)) {
        if (C.lex.some(x => x.root === root)) connectLessons(key, 'root:' + root)
        if (C.research.some(x => x.id === root)) connectLessons(key, 'research:' + root)
      }
    }
  }
}
for (const [id, sense] of Object.entries({
  tea: 'desire', lane: 'way', late: 'time', noise: 'hear', game: 'question', bread: 'desire',
  leave: 'work', study: 'teach', privacy: 'guard', deadline: 'time', job: 'work', family: 'teach',
  review: 'opinion', village: 'home', verify: 'rumor', art: 'human', curriculum: 'change',
  empathy: 'hear', trust: 'guard', interview: 'estimate'
})) connectLessons('exchange:' + id, 'sense:' + sense)
for (const [id, sense] of Object.entries({
  hikma3: 'teach', dua7: 'askhelp', dua13: 'question', dua45: 'forgive', makarim: 'trust'
})) connectLessons('text:' + id, 'sense:' + sense)

function linkedLessons(key) {
  const links = lessonLinks.get(key)
  if (!links) return ''
  const rows = [...links].map(pair => {
    const [kind, id] = pair.split(':')
    return unitRow(kind, id, esc(UNIT[kind].info(id).title.split(' • ')[0]))
  })
  return '<details class="card"><summary>درس‌های مرتبط • ' + fa(rows.length) + '</summary>' + rows.join('') + '</details>'
}
function seriesCatalog(kind) {
  const group = series[kind]
  return '<details class="card"><summary>' + group.name + ' • ' + fa(group.rows.length) + '</summary>' +
    group.rows.map(item => unitRow(kind, item.id, item.level)).join('') + '</details>'
}

function evidence(item) {
  const roots = senseRoots(item).map(r => btn('خانوادهٔ ' + esc(r), 'go', ['lab', 'root/' + r], 'chip'))
  return '<small>پیکرهٔ عربی قرآن • برای دیدن ترجمه و تحلیل صرفی هر شاهد را باز کن.</small>' +
    item.refs.map(ref => '<details class="line"><summary>' + reference(ref) + verseContext(ref, false) +
      '</summary>' + rootExample(ref, true) + '</details>').join('') +
    '<p>' + esc(item.comment) + '</p><div class="row">' + roots.join('') + '</div>'
}
function senseAudio(item) {
  return '<p class="mission">' + esc(item.retell) + '</p><small>گفتار عراقی هم‌موضوع • واژهٔ هدف را خودت در پاسخ به کار ببر.</small>' +
    replay(listeningItem(item.clip)) + recorder('', item.retell)
}
function sensesForRoot(root) {
  return C.senses.filter(x => senseRoots(x).includes(root)).map(x =>
    btn('ظرافت واژه • ' + esc(x.title), 'go', ['lab', 'context/' + x.id])).join('')
}
function contextLab(id) {
  const item = followUp('sense', id) || followUp('sense', 'hear')
  const grammar = followUp('syntax', item.focus)
  const options = C.senses.map(x => '<option value="' + x.id + '"' + (item === x ? ' selected' : '') +
    '>' + x.level + ' • ' + esc(x.title) + '</option>').join('')
  return '<h2>واژه در بافت</h2><select class="sense-choice" aria-label="انتخاب مقایسه" data-change="sense">' +
    options + '</select>' + card(esc(item.title),
      '<small>نمونه و تحلیل آموزشی • بازبینی تخصصی در انتظار است</small><div class="contrasts">' +
      item.models.map(modelCard).join('') + '</div><p>' + esc(item.note) + '</p>' +
      btn('تمرین این تمایز', 'open', ['sense', item.id], 'primary') +
      btn('یادداشت من', 'noteOn', [item.title], 'quiet')) +
    card('ساخت جمله • ' + esc(grammar.title), '<div class="contrasts">' + grammar.models.map(modelCard).join('') +
      '</div><p>' + esc(grammar.note) + '</p>' + btn('تمرین دستور', 'open', ['syntax', item.focus])) +
    card('شاهد قرآنی', evidence(item)) + card('از شنیدن تا بازگویی', senseAudio(item)) +
    linkedLessons('sense:' + item.id)
}
function voiceLab(id) {
  const item = followUp('duet', id) || C.duets[0]
  const options = C.duets.map(x => '<option value="' + x.id + '"' + (item === x ? ' selected' : '') +
    '>' + x.level + ' • ' + esc(x.title) + '</option>').join('')
  return '<h2>مقایسهٔ دو گفتار</h2><select class="sense-choice" aria-label="انتخاب دو گفتار" data-change="duet">' +
    options + '</select><div class="contrasts">' + item.clips.map((clip, i) =>
      card('ضبط ' + fa(i + 1), '<p>' + esc(item.items[i][0]) + '</p>' + replay(listeningItem(clip)))).join('') +
    '</div><details class="card"><summary>سنجش برداشت من</summary><p>' + esc(item.note) + '</p></details>' +
    card('بازگویی', '<p>' + esc(item.task) + '</p>' + recorder('', item.title) +
      btn('تمرین شنیدن', 'open', ['duet', item.id], 'primary')) + linkedLessons('duet:' + item.id)
}

for (const [id, context] of Object.entries(C.verbContext)) {
  const [root, tense] = id.split('-')
  const key = 'verb:' + id
  connectLessons(key, 'text:' + context.reading)
  connectLessons(key, 'syntax:' + { past: 'past', present: 'future', imperative: 'prohibit' }[tense])
  if (C.lex.some(x => x.root === root)) connectLessons(key, 'root:' + root)
}
for (const t of C.texts.filter(t => t.focus)) {
  if (t.base) connectLessons('text:' + t.id, 'text:' + t.base)
  connectLessons('text:' + t.id, 'syntax:' + t.focus)
  connectLessons('text:' + t.id, 'listen:' + t.clip)
  for (const sense of C.senses.filter(x => x.focus === t.focus)) connectLessons('text:' + t.id, 'sense:' + sense.id)
}

function readingSteps(t, round) {
  const [quote, translation, explanation] = t.lines[0]
  const clip = listeningItem(t.clip)
  const prefix = 't:' + t.id + ':'
  const voice = t.takes?.[round % t.takes.length]
  const listen = t.takes?.map((id, i) => '<div class="row">' + say(id, 'خوانش ' + fa(i + 1)) + '</div>').join('') || ''
  const preview = [...t.preview, [t.term, t.gloss]]
  const { standard, iraqi } = t.retelling || t
  const local = (round + C.texts.indexOf(t)) % 2 === 0
  const steps = [
    { title: 'پیش از خواندن', html: '<small>' + esc(t.date) + ' • ' + esc(t.ref) + '</small>' +
      preview.map(([word, meaning]) => '<div class="line">' + ar(word) + ' • ' + esc(meaning) + '</div>').join('') +
      '<p>از روی عنوان «' + esc(t.title) + '» حدس بزن این عبارت‌ها چگونه به هم مربوط‌اند.</p>' },
    { title: 'معنی در بافت', q: { c: prefix + 'word', k: 'R', ask: ar(quote) + '<p>اینجا ' + ar(t.term) + ' چه معنایی دارد؟</p>',
      a: t.gloss, opts: [t.other], why: translation } },
    ...t.preview.map(([word, meaning], index) => ({
      title: 'شاهد را پیدا کن', q: {
        c: prefix + 'find' + index, k: 'R', ask: ar(quote) + '<p>کدام بخش معنی «' + esc(meaning) + '» می‌دهد؟</p>',
        optAr: true, a: word, opts: preview.filter(([w]) => w !== word).map(([w]) => w), why: translation
      }
    })),
    { title: 'از متن چه برمی‌آید؟', q: { c: prefix + 'infer', k: 'R',
      ask: ar(quote) + '<p>' + esc(t.ask) + '</p>', a: t.answer, opts: [t.wrong], why: t.why } },
    { title: 'عبارت را تحلیل کن', html: textView(t, true) + listen +
      (voice ? '<p>بار اول به جای مکث‌ها گوش بده. سپس با همان آهنگ بخوان و صدایت را مقایسه کن.</p>' + recorder(voice, t.title) : '') },
    { title: voice ? 'از روی صدا بنویس' : 'بازیابی واژه', q: {
      c: prefix + 'fill', k: voice ? 'L' : 'W', audio: voice, a: t.term,
      ask: ar(t.id === 'privacy' ? quote.split('. ')[0].replace(t.term, '…') + '.' : quote.replaceAll(t.term, '…')) +
        '<p>عبارت حذف‌شده را یک بار با حروف خود متن بنویس. حرکت لازم نیست.</p>' +
        (voice ? '' : '<small>' + esc(t.gloss) + '</small>'), why: explanation, after: ar(quote) } },
    { title: 'درک گفتار عراقی', q: askHeard(clip, 'q') },
    { title: 'از متن به گفتار', html: '<p>در ضبط عراقی به این عبارت گوش بده و آن را با لحن گوینده تکرار کن.</p>' +
      ar(clip.analysis.phrase) + replay(clip) + recorder('o_' + clip.id, clip.title) },
    { title: 'نشانهٔ گفتاری', practiceOnly: true, q: askHeard(clip, 'analysis') },
    ...(t.retelling ? [{
      title: 'بازنویسیِ متن کلاسیک', q: {
        c: prefix + 'retell', k: 'R', optAr: true,
        ask: ar(quote) + '<p>کدام بازگوییِ فصیح امروز با پیام این گزیده سازگار است؟</p>',
        a: strip(standard), opts: [strip(t.retelling.wrong)], why: translation
      }
    }] : []),
    { title: 'دو شیوهٔ بیان', html: '<small>' +
      (t.retelling ? 'بازگویی آموزشیِ بخشی از پیام' : 'نمونهٔ تألیفی در موقعیت مرتبط') +
      ' • فصیح معیار امروز</small>' + ar(standard, 'focus-word') +
      '<small>گفتار عراقی</small>' + ar(iraqi, 'focus-word') + '<p>' + esc(t.cue) + '</p>' },
    { title: 'تغییر لحن و موقعیت', q: {
      c: prefix + 'register', k: 'G', optAr: true,
      ask: local ? 'کدام بیان برای گفت‌وگوی خودمانی عراقی تنظیم شده؟' : 'کدام بیان به فصیح معیار نزدیک‌تر است؟',
      a: strip(local ? iraqi : standard), opts: [strip(local ? standard : iraqi)], why: t.cue,
      after: '<div>فصیح • ' + ar(standard) + '</div><div>عراقی • ' + ar(iraqi) + '</div>' } },
    production(t, '<details><summary>پاسخت را بسنج</summary><p>آیا زمان، مرجع ضمیر و میزان قطعیت را درست منتقل کردی؟</p>' +
      ar(t.standard) + '<br>' + ar(t.iraqi) + '</details>')
  ]
  return steps
}

function seminarSteps(t) {
  const [phrase, meaning, note] = t.lines[0]
  const text = C.texts.find(x => x.id === t.base)
  const clip = listeningItem(t.clip)
  const audio = 'o_' + clip.id
  const prefix = 't:' + t.id + ':'
  const evidence = '<small>متن • ' + esc(text.ref) + '</small>' + ar(text.lines[0][0], 'focus-word') +
    '<small>گفتار عراقی • ' + esc(clip.title) + '</small>' + ar(clip.ar, 'focus-word')
  const alternatives = C.texts.filter(x => x.base && x.id !== t.id)
  return [
    { title: 'اول فقط بشنو', html: '<p>لحن و موضع گوینده را در یک جمله خلاصه کن.</p>' + replay(clip) },
    { title: 'کدام تعبیر را شنیدی؟', q: { c: prefix + 'phrase', k: 'L', audio, a: phrase, optAr: true,
      opts: distract(phrase, alternatives.map(x => x.lines[0][0]), 3, t.id), ask: 'عبارت گوینده را پیدا کن.', why: meaning } },
    { title: 'از عراقی به فصیح', q: { c: prefix + 'transfer', k: 'R', ask: ar(phrase) + '<p>بیان فصیح نزدیک به این عبارت کدام است؟</p>',
      a: t.standard, opts: distract(t.standard, alternatives.map(x => x.standard), 2, t.id), optAr: true, why: note } },
    { title: 'حدود برداشت', q: { c: prefix + 'compare', k: 'R', ask: evidence + '<p>' + esc(t.ask) + '</p>',
      a: t.answer, opts: [t.wrong], why: t.why } },
    { title: 'بازسازی از روی صدا', q: { c: prefix + 'order', k: 'L', audio, ask: 'بر اساس گفتار عراقی مرتب کن.',
      a: phrase, tiles: phrase.split(' '), why: note } },
    { title: 'بازنویسیِ فصیح از حافظه', q: { c: prefix + 'write', k: 'W',
      ask: '<p>عبارت حذف‌شده را مطابق بازگویی فصیح درس بنویس. حرکت لازم نیست.</p>' +
        ar(t.standard.replace(t.target, '…')) + '<small>' + esc(meaning) + '</small>',
      a: t.target, why: note, after: ar(t.standard) + '<small>از ضبط عراقی</small>' + ar(phrase) } },
    { title: 'مکث و تکیه', html: replay(clip) + '<p>با گوینده تکرار کن و سپس همان پیام را با لحن رسمی بگو.</p>' +
      ar(phrase) + '<br>' + ar(t.standard) + recorder(audio, t.title) },
    production(t, '<details><summary>شاهد و تحلیل برای بازبینی پاسخ</summary>' + textView(text) + '<p>' + esc(t.why) + '</p></details>')
  ]
}
