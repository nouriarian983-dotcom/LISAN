'use strict'

function audioTiles(sounds) {
  return '<div class="sounds">' + sounds.map(s =>
    btn(icon('sound') + ar(s), 'play', [C.syllables[s].id], 'phoneme')).join('') + '</div>'
}

function letterSounds(letter) {
  const sounds = Object.keys(C.syllables).filter(s => letter === 'ء' ? 'أإ'.includes(s[0]) : s.startsWith(letter))
  if (letter === 'ا') return audioTiles(['بَ', 'بَا'])
  return audioTiles(sounds)
}

const contrastGroups = {
  1: ['بَ بَا', 'بَ نَ'], 2: ['مَ مِ', 'مِ مِي'], 3: ['نُ نُو', 'رُ رُو'],
  4: ['كَ كِ', 'سَ سِي'], 5: ['أَ عَ', 'عَ هَ'], 7: ['حَ هَ', 'جَ حَ خَ'],
  8: ['قَ كَ'], 9: ['صَ سَ', 'ضَ دَ', 'طَ تَ'], 10: ['ثَ سَ', 'ذَ زَ', 'ظَ زَ', 'غَ قَ']
}

function soundQuestion(id, index, turn) {
  const sounds = contrastGroups[id][index].split(' ')
  const a = sounds[turn % sounds.length]
  const cue = sounds[0][0] === sounds[1][0]
    ? 'اول حرکت را پیدا کن، بعد به کشش گوش کن. الف و ی و واوِ مدّی زمان صدا را بلندتر می‌کنند.'
    : C.letters.find(l => l.l === ('أإ'.includes(a[0]) ? 'ء' : a[0])).how
  return { c: 'cv:' + id + ':' + index, k: 'L', audio: C.syllables[a].id, optAr: true,
    ask: '<p>کدام صدا را شنیدی؟ یک بار هم خودت تکرار کن.</p>', a,
    opts: sounds.filter(s => s !== a), why: cue, after: audioTiles(sounds) }
}

function decodingQuestion(id) {
  const d = C.decoding[id]
  return { c: 'blend:' + id, k: 'R', ask: ar(d.parts, 'focus-word') + '<p>کدام صورت را می‌خوانی؟</p>',
    a: d.word, opts: [d.other], optAr: true, why: d.why, after: '<p>' + esc(d.meaning) + '</p>' }
}

function readingWorkshop(r, letters, round, practice) {
  const d = C.decoding[r.id]
  const intro = '<p class="mission">' + esc(d.goal) + '</p>' + audioTiles(d.models) +
    '<p>روی هر هجا بزن و بعد از گوینده تکرار کن.</p><small>برش کوتاه از گفتار پیوستهٔ فصیح • مرز صداها تقریبی است.</small>'
  const steps = [{ title: r.title, html: intro + '<p>' + esc(r.text) + '</p>' }]
  for (const l of letters) {
    steps.push({ title: 'شکل و صدای ' + l.name, html: letterCard(l) +
      '<details><summary>با انگشت یا قلم بنویس</summary>' + tracePad(l.l) + '</details>' })
  }
  const groups = contrastGroups[r.id] || []
  if (groups.length) {
    const [first, second] = groups[0].split(' ')
    steps.push({ title: 'تقلید و مقایسه', html: '<p>دو صدا را به نوبت پخش کن. هر بار گوش بده، خودت بگو و ضبطت را با همان نمونه مقایسه کن.</p>' +
      [first, second].map(sound => '<div class="line row">' + audioTiles([sound]) +
        recorder(C.syllables[sound].id, sound) + '</div>').join('') })
  }
  groups.forEach((group, i) => {
    const turn = round + i + Number(r.id)
    steps.push({ title: 'گوش بده و تشخیص بده', q: soundQuestion(r.id, i, turn) })
  })
  steps.push({ title: 'از صدا به واژه', q: decodingQuestion(r.id) })
  steps.push({ title: 'بخوان و مقایسه کن', html: ar(d.word, 'focus-word') + wordAudio(d.word) +
    '<p>' + esc(d.why) + '</p>' + '<div class="syll ar">' + r.syll.map(s => '<span>' + esc(s) + '</span>').join('') + '</div>' +
    '<table>' + r.words.map(w => '<tr><td>' + ar(w[0]) + '</td><td>' + esc(w[1]) + '</td><td>' + wordAudio(w[0]) + '</td></tr>').join('') + '</table>' })
  steps.push(...practice)
  const phrase = r.id === '13' ? ayahWords(1, 4).join(' ') : d.phrase
  steps.push({ title: 'بلند بخوان و تکرار کن', html:
    '<div class="model">' + ar(phrase, 'focus-word') + esc(d.translation) + '</div>' +
    '<p>' + esc(d.tip) + '</p>' + (r.id === '13' ? reciter(1, 4) : '') +
    '<details><summary>برگرد به صداهای این درس</summary>' + audioTiles(d.models) + '</details>' })
  const model = HUMAN(d.word)?.[0]?.id
  steps.push({ title: 'بدون نگاه به جدول', html: '<p class="mission">' + esc(d.task) + '</p>' +
    recorder('', d.task) + '<details><summary>بررسی دوباره</summary>' + ar(d.word) + ' • ' + esc(d.meaning) +
    (model ? say(model) : '') + '<p>' + esc(d.why) + '</p>' + (r.id === '13' ? reciter(1, 4) : '') + '</details>' })
  return steps
}

function foundationReady() {
  return C.read.slice(0, 10).every(r => did('read:' + r.id))
}

function readyForTrack(kind) {
  if (kind === 'read') return true
  // A disabled reading track is an explicit choice to study the other tracks independently.
  if (state.set.min.quran && !foundationReady()) return false
  if (kind === 'gram' || kind === 'sura') return !state.set.min.quran || (did('read:11') && did('read:12'))
  if (kind === 'root' || kind === 'verb') return did('gram:9')
  return true
}

function learningGoal(kind, id) {
  if (series[kind]) return followUp(kind, id).task
  if (kind === 'read') return C.decoding[id].goal
  if (kind === 'gram') return C.gram.find(g => g.id === id).work.goal
  if (kind === 'listen') return C.listen.find(x => x.id === id).q
  if (kind === 'speak') return C.dlg.find(d => d.id === id).ctx
  return TRACKS[UNIT[kind].track].name
}

function grammarWorkshop(g, round) {
  const w = g.work
  const model = '<div class="model"><small>' + (g.ch === 'بغدادی' ? 'گفتار عراقی' : 'فصیح') + '</small>' +
    ar(w.model, 'focus-word') + esc(w.meaning) + '</div>'
  const steps = [{ title: g.title, html: '<p class="mission">' + esc(w.goal) + '</p>' + model +
    '<p>' + esc(w.cue) + '</p>' }]
  steps.push({ title: 'دو جور گفتن', html:
    '<div class="model"><small>فصیح</small>' + w.standard.split(/(?<=\.|؟) /).map(line => ar(line, 'focus-word')).join('') + '</div><p>' +
    esc(w.analysis) + '</p><div class="bubble"><small>گفتار عراقی • نمونهٔ تألیفی</small>' +
    ar(w.iraqi) + '</div><p>' + esc(w.note) + '</p>' })
  const tasks = g.q.map((q, i) => ({ q: askGram(g, i, round), type: q.t || q.k }))
  const add = (types, title) => {
    for (const t of tasks) if (types.includes(t.type)) steps.push({ title, q: t.q })
  }
  const examples = g.ex.map(([text, faText, ref]) => '<div class="line">' +
    (ref ? '<small>شاهد قرآنی • ' + esc(ref) + '</small>' : '') +
    ar(text) + translit(text) + '<span>' + esc(faText) + '</span></div>').join('')
  add(['G', 'R'], 'معنا و ساخت را تشخیص بده')
  steps.push({ title: 'قاعده در جمله', html: '<p>' + esc(g.text) + '</p>' +
    examples + (g.tab.length ? '<details><summary>جدول و الگوهای بیشتر</summary>' +
      g.tab.map(gramTable).join('') + '</details>' : '') })
  add(['parse', 'ending'], 'نقش و حرکت را پیدا کن')
  add(['fix'], 'اشتباه را پیدا کن')
  add(['build'], 'با واژه‌های داده‌شده بساز')
  add(['W'], 'خودت بنویس')
  add(['transfer'], 'موقعیت عوض شد')
  steps.push({ title: 'حالا از خودت بگو', html: '<p class="mission">' + esc(w.task) + '</p>' +
    recorder('', w.task) + '<form data-do="teachBack"><input type="hidden" name="t" value="' + esc(g.title) +
    '"><textarea aria-label="جملهٔ من و دلیل انتخابم" placeholder="جمله‌ات و دلیل انتخابت را بنویس" name="v" required></textarea><button>ثبت در دفتر</button></form>' +
    '<details><summary>نمونه برای خودسنجی</summary>' + model + '<p>' + esc(w.cue) + '</p>' +
    '<p>در جملهٔ خودت کدام واژه را عوض کردی؟ آیا لازم بود شکل واژهٔ دیگری هم عوض شود؟</p></details>' })
  return steps
}

function listeningIntro(x, level) {
  const keywords = x.w.map(([word, meaning]) => '<div class="line">' + ar(word) + esc(meaning) + '</div>').join('')
  const guide = level === 1 ? '<div class="model transcript"><small>متن آموزشی • با صدا دنبال کن</small>' +
    ar(x.ar) + '<details><summary>رونویسی اصلی منبع با تکرارها</summary>' + ar(x.raw) + '</details><details><summary>ترجمه</summary>' + esc(x.fa) + '</details></div>' +
    '<details><summary>واژه‌های کلیدی</summary>' + keywords + '</details>'
    : level === 2 ? '<div class="model keywords"><small>فقط واژه‌های کلیدی</small>' + keywords + '</div>' : ''
  return '<small>گفتار عراقی • گویندهٔ ' + fa(x.id[0]) + ' • شهر نامشخص</small>' +
    '<p class="mission">' + esc(x.q) + '</p>' + say('o_' + x.id) + guide +
    '<p>یک بار برای معنی و بار دوم برای یافتن پاسخ گوش کن. بعد از تمرین، متن منبع را هم ببین.</p>'
}

function dialogueIntro(d, round) {
  const intro = '<p class="mission">' + esc(d.ctx) + '</p><p>به اولین سؤال دقت کن. آخر درس بدون متن جواب می‌دهی.</p>'
  if (!d.clips) return intro + '<p>این گفت‌وگو فقط متنی است. نوبت دو طرف را با صدای بلند بخوان.</p>'
  const level = C.dlg.indexOf(d) < 5 ? 1 : C.dlg.indexOf(d) < 17 ? 2 : 3
  const support = level + round
  const help = support === 1 ? d.lines.map(([person, speech]) =>
    '<div class="bubble"><small>' + esc(person) + '</small>' + ar(speech) + '</div>').join('')
    : support === 2 ? '<div class="keywords">' + d.vocab.slice(0, 3).map(v => ar(v[0])).join(' • ') + '</div>' : ''
  return intro + say('d' + d.id.replace('.', '_'), 'گفت‌وگو از نوار') +
    '<p><small>صدای DLI، ۱۹۸۳ • متن آموزشی و مرز صدا تقریبی‌اند. ممکن است توضیح انگلیسی بشنوی.</small></p>' + help
}

function registerQuestion(d, round) {
  const s = d.scene
  const formal = round % 2
  return { c: 'tone:' + d.id, k: 'G', optAr: true,
    ask: '<p>' + esc(s.context) + '</p><p>' + esc(s.ask) + '</p><b>' +
      (formal ? 'معادل فصیح را انتخاب کن.' : 'صورت گفتاری عراقی را انتخاب کن.') + '</b>',
    a: formal ? s.formal : s.local, opts: [formal ? s.local : s.formal],
    why: s.note, after: '<p>گفتاری</p>' + ar(s.local) + '<p>فصیح</p>' + ar(s.formal) }
}

function contextQuestion(d) {
  const s = d.scene
  return { c: 'context:' + d.id, k: 'R', optAr: true,
    ask: '<p>' + esc(s.prompt) + '</p>', a: s.answer, opts: [s.alternative], why: s.why }
}

function scenePractice(d, round) {
  const s = d.scene
  return [
    { title: 'در گفت‌وگوی امروز', html: '<small>تمرین تألیفی • بدون صدای مستقل</small><p>' +
      esc(s.context) + ' ' + esc(s.ask) + '</p><div class="bubble">' + ar(s.local) + '<small>' + esc(s.translation) + '</small>' +
      '</div><div class="bubble reply">' + ar(s.reply) + '<small>' + esc(s.meaning) +
      '</small></div><p>' + esc(s.note) + '</p>' },
    { title: 'عراقی و فصیح', q: registerQuestion(d, round) },
    { title: 'لحن و موقعیت در عراقی', q: contextQuestion(d) },
    { title: 'نوبت تو', html: ar(s.reply) + '<p class="mission">' + esc(s.task) + '</p>' +
      recorder('', s.task) + '<details><summary>برای مقایسه</summary>' + ar(s.local) +
      '<p>' + esc(s.note) + '</p></details>' }
  ]
}

// Local synthesis keeps interaction sounds independent of the speech player.
const chimes = {
  right: [587, 880],
  retry: [330, 262],
  skip: [440],
  finish: [523, 659, 784, 1046]
}
let feedbackContext
const playingChimes = new Set()
function stopFeedback() {
  for (const tone of playingChimes) tone.disconnect()
  playingChimes.clear()
}
function feedbackSound(event) {
  if (!state.set.effects || !window.AudioContext || rec) return
  stopFeedback()
  stopAudio()
  try {
    const ctx = feedbackContext ||= new AudioContext()
    if (ctx.state === 'suspended') ctx.resume().catch(() => {})
    const now = ctx.currentTime
    chimes[event].forEach((hz, i) => {
      const tone = ctx.createOscillator()
      const envelope = ctx.createGain()
      const start = now + i * .105
      const end = start + (event === 'finish' ? .27 : .15)
      tone.frequency.value = hz
      envelope.gain.setValueAtTime(0, start)
      envelope.gain.linearRampToValueAtTime(.055, start + .012)
      envelope.gain.exponentialRampToValueAtTime(.0001, end)
      tone.connect(envelope).connect(ctx.destination)
      playingChimes.add(tone)
      tone.onended = () => playingChimes.delete(tone)
      tone.start(start)
      tone.stop(end)
    })
  } catch {
    // Some embedded browsers restrict audio until the next user gesture.
  }
}

function soundSwitch() {
  return '<button class="effect-switch" data-do="toggleEffects" aria-label="صدای بازخورد" aria-pressed="' +
    !!state.set.effects + '">' + icon(state.set.effects ? 'speaker' : 'silent') + '</button>'
}
actions.toggleEffects = button => {
  state.set.effects = !state.set.effects
  save()
  button.setAttribute('aria-pressed', state.set.effects)
  button.innerHTML = icon(state.set.effects ? 'speaker' : 'silent')
  if (state.set.effects) feedbackSound('right')
  else stopFeedback()
  toast(state.set.effects ? 'صدای بازخورد روشن شد' : 'صدای بازخورد خاموش شد')
}

function stepHeading(step) {
  const skill = step.q?.k
  const icons = { L: 'listen', W: 'journal', R: 'library', G: 'gram', S: 'speak', P: 'sound' }
  const kind = icons[skill] || run.kind
  return '<div class="lesson-title"><span class="dot">' + icon(kind) +
    '</span><div>' + (skill ? '<small>' + SKILLS[skill] + '</small>' : '') +
    '<h1>' + step.title + '</h1></div></div>'
}
