'use strict'
function localDay(offset = 0) {
  const d = new Date()
  d.setDate(d.getDate() + offset)
  return today(d)
}
function streak() {
  let days = 0
  const start = state.sessions[localDay()] ? 0 : -1
  while (state.sessions[localDay(start - days)]) days++
  return days
}

// A page has its own counters. Merging the same backup twice takes the maximum per counter.
const studyPage = uid()
let studyClock = null
function tickStudy(now = Date.now()) {
  if (!studyClock || studyClock.owner !== state) return
  const clock = studyClock
  const end = Math.min(now, clock.activeUntil)
  let start = clock.start
  clock.start = now
  if (end <= start || now - start > 120000) return
  while (start < end) {
    const midnight = new Date(start)
    midnight.setHours(24, 0, 0, 0)
    const stop = Math.min(end, +midnight)
    const key = [today(start), studyPage, clock.topic].join('|')
    state.study[key] = (state.study[key] || 0) + stop - start
    start = stop
  }
  return true
}
function startStudy(now = Date.now()) {
  studyClock = null
  if (document.hidden) return
  let topic
  if (view === 'run' && run) {
    topic = topicOf.get(run.key)?.id || checkById.get(run.id)?.id || 'review'
  } else if (view === 'library' && viewArg) {
    topic = topicOf.get(String(viewArg).replace('text/', 'text:'))?.id || 'library'
  } else if (['quran', 'lab', 'role', 'shadow', 'reply', 'tutor', 'journal', 'goals', 'workshop', 'lexicon', 'writing'].includes(view)) {
    topic = 'practice'
  }
  if (topic) studyClock = { topic, start: now, activeUntil: now + 90000, owner: state }
}
for (const event of ['pointerdown', 'keydown', 'scroll', 'input']) {
  document.addEventListener(event, () => {
    if (!studyClock) return
    const now = Date.now()
    if (now > studyClock.activeUntil) tickStudy(now)
    studyClock.activeUntil = now + 90000
  }, { capture: true, passive: true })
}
function pauseStudy() {
  if (tickStudy()) save()
  studyClock = null
}
document.addEventListener('visibilitychange', () => document.hidden ? pauseStudy() : startStudy())
window.addEventListener('pagehide', pauseStudy)
window.addEventListener('pageshow', () => startStudy())
setInterval(() => { if (tickStudy()) save() }, 15000)

function studyReport() {
  const week = new Set(Array.from({ length: 7 }, (_, i) => localDay(-i)))
  const times = new Map()
  let total = 0, recent = 0, daily = 0
  for (const [key, ms] of Object.entries(state.study)) {
    const [date, , topic] = key.split('|')
    total += ms
    if (week.has(date)) recent += ms
    if (date === today()) daily += ms
    times.set(topic, (times.get(topic) || 0) + ms)
  }
  const duration = ms => ms < 60000 ? fa(Math.floor(ms / 1000)) + ' ثانیه' : fa(ms / 60000, 1) + ' دقیقه'
  const topics = checkpoints.map(t => {
    const lessons = t.final ? [] : t.units.map(u => state.done[u.join(':')]).filter(Boolean)
    const gained = lessons.filter(a => week.has(today(a[0]))).length
    const scores = state.scores.filter(s => s.topic === t.id)
    const last = scores.at(-1)
    const ms = times.get(t.id) || 0
    if (!lessons.length && !last && !ms) return ''
    return '<div class="line"><b>' + esc(t.title) + '</b><small>' + t.level + ' • ' + duration(ms) +
      (t.final ? '' : ' • ' + fa(lessons.length) + ' از ' + fa(t.units.length) + ' درس') +
      (gained ? ' • ' + fa(gained) + ' درس تازه در هفتهٔ اخیر' : '') +
      (last ? ' • آخرین نمره ' + fa(100 * last.right / last.total, 1) + '٪ • ' +
        (passed(t.id) ? 'قبولی ثبت شده' : 'نیاز به مرور') : '') + '</small>' +
      btn('مرور', 'open', ['recap', t.id], 'quiet') + '</div>'
  }).join('')
  const other = [['practice', 'تمرین آزاد'], ['library', 'کتابخانه'], ['review', 'مرور و سنجش عمومی']]
    .filter(([key]) => times.has(key)).map(([key, title]) => '<p>' + title + ' • ' + duration(times.get(key)) + '</p>').join('')
  return card('زمان فعال مطالعه', '<div class="stats">' +
    [[daily, 'امروز'], [recent, 'هفت روز اخیر'], [total, 'کل زمان ثبت‌شده']].map(([ms, label]) =>
      '<div><b>' + duration(ms) + '</b><small>' + label + '</small></div>').join('') +
    '</div><p>' + fa(streak()) + ' روز متوالی • هر روز با پاسخ یا خودسنجی ثبت می‌شود.</p>' +
    '<small>زمان از این نسخه به بعد در صفحه‌های مطالعه ثبت می‌شود. با پنهان شدن صفحه یا ۹۰ ثانیه بی‌فعالیتی متوقف می‌شود.</small>') +
    card('پیشرفت مبحث‌ها', topics + other || '<p>با شروع اولین درس گزارش اینجا می‌آید.</p>')
}
