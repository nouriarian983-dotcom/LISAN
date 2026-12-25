'use strict'

const goalTracks = {
  S: 'گفت‌وگو با عراقی', Q: 'خواندن و فهم قرآن',
  T: 'مطالعهٔ متن دینی', E: 'پژوهش تاریخ واژه'
}
const goalSteps = { S: ['listen', 'speak', 'respond'], Q: ['read', 'meaning'], T: ['text'], E: ['evidence'] }
const goalRatings = ['معیار را برآورده کردم', 'بخشی را باید تکرار کنم', 'برای داوری شاهد کافی ندارم']
const goalCriteria = {
  S: 'جزئیات خواسته‌شده را درست شنیدم، پاسخ مرتبط دادم و با تغییر موقعیت، حرفم را عوض کردم. اگر طرف مقابل لازم بود، فهم او را هم بررسی کردم.',
  Q: 'بخش خواسته‌شده را خواندم و برای برداشتم از خود آیه قرینه آوردم. اگر درستی خواندنم را نمی‌توانم بررسی کنم، شاهد بیشتری لازم دارم.',
  T: 'پیش از دیدن نمونه، معنی را با قرینه‌ای از متن توضیح دادم و به همهٔ بخش‌های پرسش پاسخ دادم.',
  E: 'هر ادعا را به شاهد مشخص وصل کردم و گفتم کدام نتیجه هنوز به مدرک بیشتری نیاز دارد.'
}
const goalKey = (id, track, step) => 'goal:' + id + ':' + track + ':' + step
const goalEvent = (events, id, track, step) => events.get(goalKey(id, track, step))
const goalLink = (id, label, cls = 'quiet') => btn(esc(label), 'go', ['goals', id], cls)
const goalBack = () => btn('مسیر چهار خروجی', 'go', ['goals'], 'quiet')
const goalOral = step => ['speak', 'respond', 'read'].includes(step)
const goalDays = Array.from({ length: 24 }, (_, i) => String(i + 1))
const goalChecks = Object.keys(C.goals).filter(id => /^(check|repeat)-/.test(id))
const goalAssessments = [...goalChecks, 'final']
const goalAdvanced = [2, 3, 4, 5].flatMap(n => ['bridge-' + n, 'level-' + n])
const goalItem = id => C.goals[id.replace(/^recall-/, 'check-')]

function goalEvents(log = state.log) {
  const tracks = new Map()
  for (const event of log) {
    if (!event.c.startsWith('goal:')) continue
    const [, id, track, step] = event.c.split(':')
    if (!Object.hasOwn(goalSteps, track)) continue
    const key = 'goal:' + id + ':' + track
    if (!tracks.has(key)) tracks.set(key, new Map())
    const steps = tracks.get(key)
    if (!steps.has(step)) steps.set(step, [])
    steps.get(step).push(event)
  }
  const events = new Map()
  for (const [key, steps] of tracks) {
    const track = key.split(':')[2]
    const sequence = [...goalSteps[track], 'rating']
    let paths = new Map()
    let best = []
    for (const [index, step] of sequence.entries()) {
      const rows = [...(steps.get(step) || [])].sort((a, b) => a.t - b.t || a.id.localeCompare(b.id))
      const previous = steps.get(sequence[index - 1])
      const next = new Map()
      for (const event of rows) {
        // Old events can only be joined when their preceding step is unambiguous.
        const parent = event.goalPrevious ?? (previous?.length === 1 ? previous[0].id : undefined)
        const path = index ? paths.get(parent) : []
        if (!path) continue
        const linked = parent && !event.goalPrevious ? { ...event, goalPrevious: parent } : event
        next.set(event.id, [...path, linked])
      }
      if (!next.size) break
      paths = next
      // Keep the most complete attempt. Break ties consistently across restores.
      best = next.values().next().value
    }
    for (const event of best) events.set(event.c, event)
  }
  return events
}
// A second device can make a unique predecessor ambiguous. Resolve each
// original history separately, without mutating either log during preview.
function mergeGoalLinks(local, incoming, merged) {
  const links = new Map()
  for (const log of [incoming, local]) {
    for (const event of goalEvents(log).values()) {
      if (event.goalPrevious) links.set(event.id, event.goalPrevious)
    }
  }
  return merged.map(event => event.goalPrevious || !links.has(event.id)
    ? event : { ...event, goalPrevious: links.get(event.id) })
}
function goalCompleted(events, id) {
  const ratings = Object.keys(goalTracks).map(track => goalEvent(events, id, track, 'rating'))
  return ratings.every(Boolean) ? Math.max(...ratings.map(e => e.t)) : 0
}
function goalDue(events, id) {
  const week = id.split('-')[1]
  const completed = goalCompleted(events, 'check-' + week)
  return completed ? completed + (id.startsWith('recall-') ? DAY : 7 * DAY) : 0
}
function goalAllowed(events, id) {
  if (!Object.hasOwn(C.goals, id.replace(/^recall-/, 'check-'))) return false
  if (!/^(recall|repeat)-/.test(id)) return true
  const due = goalDue(events, id)
  return due > 0 && Date.now() >= due
}
function goalHome() {
  const events = goalEvents(), next = goalDays.find(id => !goalCompleted(events, id))
  const advanced = [...goalAdvanced, 'final'].find(id => !goalCompleted(events, id))
  const due = goalChecks.flatMap(id => id.startsWith('check-') ? [id, id.replace('check-', 'recall-')] : [id])
    .find(id => !goalCompleted(events, id) && goalAllowed(events, id) &&
      (!id.startsWith('check-') || goalDays.slice(C.goals[id].after - 6, C.goals[id].after).every(day => goalCompleted(events, day))))
  return card('مسیر چهار خروجی',
    '<p>با یک گفت‌وگو، یک فراز قرآن، یک متن و یک پرسش از شواهد واژه پیش برو.</p><div class="row">' +
    (due ? goalLink(due, due.startsWith('recall-') ? 'بازیابی یک‌روزه' : C.goals[due].title, 'primary') :
      next ? goalLink(next, 'جلسهٔ ' + fa(next) + ' · ' + C.goals[next].title, 'primary') :
        advanced ? goalLink(advanced, C.goals[advanced].title, 'primary') : '') +
    btn('دیدن مسیر و سنجش‌ها', 'go', ['goals'], 'quiet') + '</div>')
}
function goalReport(events = goalEvents()) {
  const responses = [...events.values()].filter(e => !e.c.endsWith(':rating'))
  const answered = e => e?.s === 'self' && !!e.g
  const groups = [goalChecks.filter(id => id.startsWith('check-')), goalChecks.filter(id => id.startsWith('repeat-')), ['final']]
  const skills = [
    ['فهم شنیده', 'S', 'listen'], ['واکنش اول', 'S', 'speak'], ['پاسخ به تغییر', 'S', 'respond'],
    ['قرائت', 'Q', 'read'], ['فهم قرآن', 'Q', 'meaning'], ['متن دینی', 'T', 'text'], ['تاریخ واژه', 'E', 'evidence']
  ]
  const counts = skills.map(([title, track, step]) => [title, ...groups.map(ids =>
    fa(ids.filter(id => {
      const e = goalEvent(events, id, track, step)
      return answered(e) && !e.familiar
    }).length)
  )])
  const skipped = responses.filter(e => e.s === 'skipped').length
  const familiar = responses.filter(e => answered(e) && e.familiar).length
  const recalls = goalChecks.filter(id => id.startsWith('check-')).map(id => id.replace('check-', 'recall-'))
  const recalled = recalls.filter(id => goalCompleted(events, id)).length
  const practice = responses.filter(e => {
    const id = e.c.split(':')[1]
    return answered(e) && !goalAssessments.includes(id) && !recalls.includes(id)
  }).length
  const outcomes = Object.entries(goalTracks).map(([track, title]) => {
    const counts = groups.map(ids => fa(ids.filter(id => {
      const rating = goalEvent(events, id, track, 'rating')
      return rating?.g === goalRatings[0] && goalSteps[track].every(step => {
        const response = goalEvent(events, id, track, step)
        return answered(response) && !response.familiar
      })
    }).length))
    return '<li>' + esc(title) + ' · هفتگی ' + counts[0] + ' از ۴، بافت تازه ' + counts[1] + ' از ۴، پایانی ' + counts[2] + ' از ۱</li>'
  })
  const repeat = []
  for (const e of events.values()) {
    const [, id, track, step] = e.c.split(':')
    if (step !== 'rating' || e.g === goalRatings[0] || !goalAllowed(events, id) || !Object.hasOwn(goalTracks, track)) continue
    const label = id.startsWith('recall-') ? 'بازیابی هفتهٔ ' + fa(id.slice(-1)) : goalItem(id).title
    repeat.push('<li>' + goalLink(id, label + ' • ' + goalTracks[track]) + ' ' + esc(e.g) + '</li>')
  }
  return card('شواهد چهار خروجی',
    '<p><b>خودسنجی موفق</b> · فقط وقتی همهٔ مراحل یک خروجی را بدون علامت آشنایی یا کمک انجام دادی و معیار را برآورده دانستی.</p>' +
    '<ul class="goal-outcomes">' + outcomes.join('') + '</ul>' +
    '<p>جدول زیر تعداد پاسخ‌های پیش از نمونه و بدون علامت آشنایی یا کمک را با هر نتیجه‌ای نشان می‌دهد. گفتار و قرائت را خودت گزارش می‌کنی.</p>' +
    gramTable([['مهارت', 'هفتگی از ۴', 'بافت تازه از ۴', 'پایانی از ۱'], ...counts]) +
    '<p>بازیابی یک‌روزه با همان شاهد · ' + fa(recalled) + ' از ۴ جلسهٔ خودسنجی‌شده</p>' +
    '<p>تمرین روزانه و کارگاه‌های پیشرفته · ' + fa(practice) + ' پاسخ</p>' +
    '<p>کل مسیر · ' + fa(familiar) + ' پاسخ با علامت آشنایی یا کمک و ' + fa(skipped) + ' مرحلهٔ انجام‌نشده</p>' +
    (repeat.length ? '<details><summary>نیاز به تکرار یا شاهد بیشتر</summary><ul>' + repeat.join('') + '</ul></details>' : '') +
    '<p>برای داوری دربارهٔ درستی قرائت و طبیعی بودن مکالمه از قاری یا شریک مکالمه بازخورد بگیر.</p>' +
    (view === 'goals' ? '' : btn('پروندهٔ جلسه‌ها و پاسخ‌ها', 'go', ['goals'], 'quiet')))
}
function goalStage(n) {
  return goalAdvanced.filter(id => id.endsWith('-' + n)).map(id => goalLink(id, C.goals[id].title)).join(' ')
}
function goalIndex(events) {
  const reviewed = id => goalCompleted(events, id) ? ' <small>مرور شد</small>' : ''
  const total = goalDays.filter(id => goalCompleted(events, id)).length
  return '<h1>مسیر چهار خروجی</h1><p>چهار کار کوتاه در هر جلسه. درسِ پیوندخورده و منابع برای تمرین بیشتر در دسترس‌اند.</p>' +
    '<p>' + fa(total) + ' از ۲۴ جلسه مرور شده</p>' +
    [1, 2, 3, 4].map(week => {
      const start = (week - 1) * 6
      const key = 'check-' + week
      const delayed = [['recall-' + week, 'بازیابی پس از یک روز'], ['repeat-' + week, 'بافت تازه پس از یک هفته']]
      return card('هفتهٔ ' + fa(week), '<ol start="' + (start + 1) + '">' +
        goalDays.slice(start, start + 6).map(id => '<li>' + goalLink(id, C.goals[id].title) + reviewed(id) + '</li>').join('') +
        '</ol>' + goalLink(key, 'سنجش هفتگی', 'primary') + reviewed(key) +
        '<ul>' + delayed.map(([id, label]) => {
          const time = goalDue(events, id)
          return '<li>' + (goalAllowed(events, id) ? goalLink(id, label) :
            esc(label) + '<small> · ' + (time ? new Date(time).toLocaleDateString('fa-IR') : 'پس از سنجش هفته') + '</small>') +
            reviewed(id) + '</li>'
        }).join('') + '</ul>')
    }).join('') +
    card('خواندن و گفت‌وگو در سطح‌های بالاتر', goalAdvanced
      .map(id => goalLink(id, C.goals[id].title) + reviewed(id)).join(' ')) +
    card('سنجش پایانی', '<p>یک پیام عراقی، یک آیه، متن پیوستهٔ یک خطبه و مدخل مستند. برای بخش زنده از یک شریک مکالمه کمک بگیر.</p>' +
      goalLink('final', 'باز کردن سنجش پایانی', 'primary') + reviewed('final')) + goalReport(events)
}

function goalEntry(id, track, step) {
  const oral = goalOral(step)
  const label = oral ? 'یادداشت کوتاه (اختیاری)' : 'پاسخ کوتاه به فارسی یا عربی'
  const assessment = goalAssessments.includes(id)
  return `<form data-do="goalSubmit" data-id="${id}" data-track="${track}" data-step="${step}">
<label>${label}<textarea name="response" maxlength="4000" rows="3" ${oral ? '' : 'required'}></textarea></label>
${assessment ? '<label><input name="familiar" type="checkbox"> این شاهد را قبلاً دیده یا شنیده‌ام، یا از راهنما کمک گرفتم</label>' : ''}
<button type="submit" class="primary">${oral ? 'بلند انجام دادم، ادامه' : 'ثبت پاسخ'}</button>
<button type="button" class="quiet" data-do="goalSkip" data-a="${esc(JSON.stringify([id, track, step]))}">این مرحله را انجام ندادم</button></form>`
}
const goalQuote = text => text.split('/').map(line => '<p>' + ar(line) + '</p>').join('')
const goalRecord = (id, item, step) => recorder('', 'مسیر چهار خروجی · ' + (id.startsWith('recall-') ? 'بازیابی · ' : '') + item.title + ' · ' +
  { speak: 'نوبت اول', respond: 'پاسخ به تغییر', read: 'قرائت' }[step])
function goalSpeechReference(item) {
  if (item.lesson) {
    const [id, i] = item.source.split(':')
    const [who, arabic, meaning] = C.dlg.find(d => d.id === id).lines[+i]
    return '<p><small>عراقی آموزشی · DLI ۱۹۸۳ · ' + esc(who) + '</small></p>' + ar(arabic) + '<p>' + esc(meaning) + '</p>'
  }
  const key = item.clip.replace(/^(goal_|o_)/, '')
  const raw = C.goalAudio[key] || C.listen.find(x => 'o_' + x.id === item.clip || x.id === item.clip)?.ar
  return (raw ? ar(raw) : '') +
    '<p><small>برگزیدهٔ رونوشت آموزشی · Meta Omnilingual ASR · ' + esc(key) +
    ' · گروه گویندهٔ ' + fa(key[0]) + ' · شهر رشد گوینده مشخص نیست.</small></p>'
}
const goalModels = {
  S: item => '<p>' + esc(item.S[2]) + '</p>' + say(item.clip, 'بازشنوی شاهد') + goalSpeechReference(item),
  Q: item => {
    const [s, a, quote, , model] = item.Q
    return '<p class="q">' + ar(quote) + '</p><p>' + esc(model) + '</p>' + reciter(s, a) +
      '<p><small>ترجمهٔ فولادوند، ' + esc(SURA[s - 1]) + ' ' + fa(a) + '</small></p><p>' +
      esc(QURAN.suras[s - 1][a - 1][2]) + '</p>'
  },
  T: item => goalQuote(item.T[1]) + '<p>' + esc(item.T[3]) + '</p><small>' + esc(item.T[0]) + '</small>',
  E: item => '<p>' + esc(item.E[0]) + '</p><p>' + esc(item.E[1]) + '</p>'
}
function goalPrompt(id, item, track, step) {
  if (track === 'S') {
    if (step === 'listen') return btn('بشنو', 'goalHear', [id, 1], 'say') +
      btn('آهسته', 'goalHear', [id, 0.7], 'quiet') + '<p>' + esc(item.S[3] || item.S[0]) + '</p>'
    const prompt = step === 'respond' ? item.S[1] : item.lesson ? item.S[0] :
      'به عراقی جواب بده. در پاسخت یک جزئیات از حرف گوینده را به کار ببر و یک سؤال پیگیری بپرس.'
    return '<p>' + esc(prompt) + '</p>' +
      (step === 'speak' ? say(item.clip, 'بازشنوی') : '') + goalRecord(id, item, step)
  }
  if (track === 'Q') {
    const [s, a, quote, prompt] = item.Q
    const reading = '<p>' + (item.lesson || item.after <= 12 ? 'به اندازهٔ توانت یک هجا یا چند واژه از فراز را بلند بخوان.' :
      'فراز را بلند بخوان. اگر از پیش با آن آشنا بودی، در یادداشت ثبت کن. محل مکثت را هم ثبت کن.') + '</p>'
    return '<p><small>' + esc(SURA[s - 1]) + ' · ' + fa(a) + '</small></p><p class="q">' + ar(quote) + '</p>' +
      (step === 'read' ? reading + (id === '1' ? '<p>بَ کوتاه است. کسره زیر ب صدای کوتاه بِ می‌دهد. بَا را کشیده بگو. در آغاز فراز فقط بِـ را پیدا و تقلید کن.</p>' +
        audioTiles(['بَ', 'بِ', 'بَا']) : '') + (item.lesson && s === 1 ? reciter(s, a) : '') +
        goalRecord(id, item, step) : '<p>' + esc(prompt) + '</p>')
  }
  if (track === 'T') return goalQuote(item.T[1]) + '<p>' + esc(item.T[2]) + '</p>'
  const source = id === 'final' ? '<p class="q">' + ar(QURAN.suras[6][33][0]) + '</p>' : ''
  return source + '<p>' + esc(item.E[0]) + '</p>'
}
function goalTask(events, id, item, track) {
  const steps = goalSteps[track]
  const waiting = steps.find(step => !goalEvent(events, id, track, step))
  const rating = goalEvent(events, id, track, 'rating')
  const saved = steps.map(step => goalEvent(events, id, track, step)).filter(Boolean)
  const responses = saved.length ? '<details><summary>پاسخ‌های ثبت‌شده</summary><ol>' +
    saved.map(e => '<li>' + esc(e.g || 'انجام نشد') + (e.familiar ? ' • آشنا یا با کمک' : '') + '</li>').join('') + '</ol></details>' : ''
  if (waiting) return responses + goalPrompt(id, item, track, waiting) + goalEntry(id, track, waiting)
  // Both tasks can draw on the same passage. Keep the passage visible
  // but withhold both keys until the learner has answered both prompts.
  if (track === 'T' && !goalEvent(events, id, 'E', 'evidence')) {
    return responses + goalQuote(item.T[1]) + '<p>بعد از پاسخ به پرسش واژه، هر دو نمونه را ببین.</p>'
  }
  if (track === 'E' && !goalEvent(events, id, 'T', 'text')) {
    return responses + '<p>برای مقایسه، ابتدا به پرسش متن پاسخ بده.</p>'
  }
  return responses + '<details open class="note" tabindex="-1"><summary>مقایسه با نمونه و معیار</summary>' +
    goalModels[track](item) + '</details><p><b>معیار خودسنجی</b> · ' + goalCriteria[track] + '</p>' +
    (rating ? '<p><b>خودسنجی</b> · ' + esc(rating.g) + '</p>' +
      (rating.g === goalRatings[0] ? '' : btn('نوشتن پاسخ اصلاحی در دفتر', 'noteOn',
        [goalTracks[track] + ' • ' + item.title + ' • ' + id], 'quiet')) :
      '<div class="row">' + goalRatings.map((label, n) => n === 0 && saved.some(e => e.s === 'skipped') ? '' :
        btn(label, 'goalRate', [id, track, n], 'quiet')).join('') + '</div>')
}

views.goals = arg => {
  const events = goalEvents()
  const id = String(arg || '').replace(/^short-/, '')
  const short = String(arg || '').startsWith('short-')
  if (!id) return goalIndex(events)
  if (!goalAllowed(events, id)) return goalBack() + '<p>این جلسه در دسترس نیست. مرور زمان‌دار بعد از سنجش هفتگی باز می‌شود.</p>'
  const item = goalItem(id)
  const title = id.startsWith('recall-') ? 'بازیابی یک‌روزهٔ هفتهٔ ' + fa(id.split('-')[1]) :
    item.lesson ? 'جلسهٔ ' + fa(id) + ' · ' + item.title : item.title
  const intro = item.lesson
    ? short ? 'نسخهٔ کوتاه · در هر بخش یک پاسخ کوتاه بده و با نمونه مقایسه کن.'
      : 'در هر چهار بخش پاسخ بده و برای تمرین بیشتر، درس‌های پیوندخورده را باز کن.'
    : id.startsWith('recall-') ? 'از حافظه و با همان شاهدِ قبلی بازیابی کن.'
      : 'پاسخ را پیش از دیدن نمونه ثبت کن. اگر متن یا صدا را از قبل می‌شناسی، در پاسخت یادداشت کن.'
  const next = String(Number(id) + 1)
  const level = Number(id.split('-')[1])
  const workshop = id.startsWith('bridge-')
  const research = workshop ? C.research[level - 2] : null
  const finished = goalCompleted(events, id)
  const review = finished && goalAssessments.includes(id)
    ? card('بازبینی عملکرد', '<p>از روی پاسخ ثبت‌شده یک لغزش و یک تغییر برای تلاش بعدی بنویس. در گفتار، برداشت شنونده را با منظورت مقایسه کن.</p>' +
      btn('ثبت بازخورد در دفتر', 'noteOn', [title], 'quiet') + goalBack()) : ''
  return goalBack() + '<h1>' + esc(title) + '</h1><p>' + intro + '</p>' +
    (item.lesson && !short ? '<p><small>پیشنهاد یک ساعت تمرین با درس‌های پیوندخورده • گفتار ۲۰ دقیقه، قرآن ۱۵، متن و واژه ۱۵، مرور ۱۰</small></p>' : '') +
    (item.lesson ? goalLink(short ? id : 'short-' + id, short ? 'باز کردن نسخهٔ کامل' : 'نسخهٔ کوتاه') : '') +
    Object.entries(goalTracks).map(([track, title]) => card(title, goalTask(events, id, item, track), 'goal-task')).join('') +
    '<div class="row">' + btn('بازشنوی ضبط‌ها', 'go', ['lab', 'sound'], 'quiet') + '</div>' +
    (item.lesson && !short && goalCompleted(events, id) ? card('ادامهٔ تمرین',
      '<ol><li>گفتار · ضبط را دوباره بشنو و همان موقعیت را با یک پاسخ دیگر اجرا کن. ' +
      btn('موقعیت کامل گفت‌وگو', 'open', ['speak', item.source.split(':')[0]], 'quiet') +
      '</li><li>قرآن · پس از مقایسهٔ فراز، همان عبارت را در آیهٔ کامل دنبال کن. ' +
      btn('آیه در مصحف', 'go', ['quran', item.Q.slice(0, 2).join(':')], 'quiet') +
      '</li><li>متن و واژه · قرینه‌ای را که به فهم عبارت کمک کرد یادداشت کن و با یک مثال دیگر در درس مرتبط مقایسه کن. ' +
      btn('درس مرتبط', 'open', item.lesson, 'quiet') + '</li><li>مرور · نمونه‌ها را ببند و جمله و قرینه را از حافظه بازسازی کن.</li></ol>') : '') +
    review + (workshop && finished ? card('ادامهٔ کارگاه',
      wordHistory(research) + goalLink('level-' + level, 'تمرین بعدی در همین سطح', 'primary')) : '') +
    (id === 'level-5' && finished ? goalLink('final', 'سنجش پایانی', 'primary') : '') +
    (finished && item.lesson ? Number(id) % 6 === 0
      ? goalLink('check-' + Number(id) / 6, 'سنجش هفتگی', 'primary')
      : goalLink(short ? 'short-' + next : next, 'جلسهٔ بعد', 'primary') : '')
}

function writeGoal(id, track, step, response, familiar = false) {
  const events = goalEvents()
  if (!Object.hasOwn(goalTracks, track) || !goalAllowed(events, id) || goalEvent(events, id, track, step)) return
  const steps = goalSteps[track]
  if ((steps.find(s => !goalEvent(events, id, track, s)) || 'rating') !== step) return
  if (rec) return toast('پیش از ثبت پاسخ، ضبط صدا را پایان بده.')
  if (step === 'rating' && response === goalRatings[0] &&
      steps.some(s => goalEvent(events, id, track, s).s === 'skipped')) return
  const skill = { listen: 'L', speak: 'S', respond: 'S', read: 'P', meaning: 'R', text: 'R', evidence: 'W' }[step] ||
    { S: 'S', Q: 'R', T: 'R', E: 'W' }[track]
  const drafts = new Map($$('form[data-do="goalSubmit"]').map(form => [form.dataset.step, {
    text: form.elements.response.value, familiar: form.elements.familiar?.checked, heard: form.dataset.heard
  }]))
  // A previously known passage or clip also affects the follow-up answer.
  const previousHelp = steps.some(s => goalEvent(events, id, track, s)?.familiar)
  const evidence = { noCard: true, familiar: step !== 'rating' && (familiar || previousHelp) }
  const stepIndex = step === 'rating' ? steps.length : steps.indexOf(step)
  if (stepIndex > 0) evidence.goalPrevious = goalEvent(events, id, track, steps[stepIndex - 1]).id
  if (track === 'Q' && step === 'read') {
    evidence.verse = goalItem(id).Q.slice(0, 2).join(':')
    if (goalAssessments.includes(id) && state.log.some(e => e.verse === evidence.verse)) evidence.familiar = true
  }
  record(goalKey(id, track, step), skill, response === null ? 'skipped' : 'self', '', response || '', evidence)
  go('goals', viewArg, true)
  for (const form of $$('form[data-do="goalSubmit"]')) {
    const draft = drafts.get(form.dataset.step)
    if (!draft) continue
    form.elements.response.value = draft.text
    if (form.elements.familiar) form.elements.familiar.checked = draft.familiar
    if (draft.heard) form.dataset.heard = draft.heard
  }
  const section = $$('.goal-task')[Object.keys(goalTracks).indexOf(track)]
  const next = section?.querySelector('textarea, .note')
  if (next && step !== 'rating') next.focus()
  else {
    const pending = $('.goal-task textarea, .goal-task [data-do="goalRate"]')
    pending?.closest('.goal-task').scrollIntoView({ block: 'start' })
  }
}
actions.goalHear = async (id, rate) => {
  const form = $('form[data-step="listen"]')
  if (!form || form.dataset.id !== id) return
  if (await play(goalItem(id).clip, { rate })) form.dataset.heard = 'yes'
}
actions.goalSubmit = (data, form) => {
  if (!form.isConnected) return
  const { id, track, step } = form.dataset
  const text = String(data.get('response') || '').trim().slice(0, 4000)
  const oral = goalOral(step)
  if (step === 'listen' && !form.dataset.heard) return toast('اول صدا را تا پایان بشنو.')
  if (!text && !oral) return toast('یک پاسخ کوتاه بنویس.')
  writeGoal(id, track, step, text || 'بلند انجام دادم', data.has('familiar'))
}
actions.goalSkip = (id, track, step, button) => {
  if (button.isConnected) writeGoal(id, track, step, null, !!button.form?.elements.familiar?.checked)
}
actions.goalRate = (id, track, index, button) => {
  if (button.isConnected && goalRatings[index]) writeGoal(id, track, 'rating', goalRatings[index])
}
