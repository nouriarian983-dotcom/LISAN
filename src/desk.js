'use strict'

const brand = '<span class="brand" dir="ltr"><svg viewBox="0 0 40 60" aria-hidden="true"><path d="M2 54V20q0-4 4-6L37 0zm35-48v32q0 4-4 6L2 60Z"/></svg>LISAN</span>'
function navigation() {
  return brand + NAV.map(([v, f, a]) => btn(icon(v) + '<span>' + (state.set.arabic ? a : f) +
    '</span>', 'go', [v], (PARENT[view] || view) === v ? 'on' : '')).join('')
}
function topbar() {
  return '<header class="topbar">' + btn(icon('me') + '<span class="sr">من</span>', 'go', ['me'], 'quiet') +
    brand + btn(icon('settings') + '<span class="sr">تنظیمات</span>', 'go', ['settings'], 'quiet') + '</header>'
}
const deskTools = () => '<div class="desk-tools">' + btn(icon('me') + '<span class="sr">من</span>', 'go', ['me'], 'quiet') +
  btn(icon('settings') + '<span class="sr">تنظیمات</span>', 'go', ['settings'], 'quiet') + '</div>'
const seals = [
  'M12 21q3-7 0-14M2 9q4-6 10-2 5-5 10 1M4 14q0-7 8-7 7-1 8 6M6 3q5-1 6 4 0-4 6-5M7 21h11',
  'M2 21V10h4v11m12 0V10h4v11M1 21h22M6 11h12M8 11Q5 7 12 3q7 4 4 8M10 21v-4q2-5 4 0v4M4 6v3m16-3v3',
  'M12 17V2L4 14h8m2-8 5 8h-5M2 17h20l-4 3H6ZM3 22h18',
  'M2 21h20M4 20V9l2-5 2 5v11m1-7q5-10 10 0v7M14 7V4m-5 11h10m-7 5v-2q2-3 4 0v2',
  'M12 9Q4-2 4 6q0 3 5 6-10 0-6 5 3 3 8-2-4 9 1 7 4 0 1-7 6 8 9 1 0-3-7-4 9-5 4-9-4 0-7 6Zm2 3a2 2 0 1 1-4 0 2 2 0 0 1 4 0',
  'M3 20q9 1 13-6l3-5 3-1-3-2q-3-2-6 4L3 3l1 5 5 6Zm8-6L3 8m4 9-5-1',
  'M20 15A9 9 0 0 1 9 3a9.5 9.5 0 1 0 11 12Zm-4-8h5m-2.5-2.5v5'
]
function dayStamp(i) {
  const d = new Date()
  d.setDate(d.getDate() - (d.getDay() + 1) % 7 + i)
  const active = !!state.sessions[today(d)]
  const seal = `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true"><path d="${seals[i]}"/></svg>`
  return '<div class="stamp' + (today(d) === today() ? ' current' : '') + (active ? ' studied' : '') + '">' +
    seal + '<span>' + d.toLocaleDateString('fa-IR', { weekday: 'long' }) + '<small>' +
    d.toLocaleDateString('fa-IR', { day: 'numeric', month: 'long' }) + (active ? ' ✓' : '') + '</small></span></div>'
}
function deskRow(title, example, extra, action, args, active = false) {
  return btn('<i></i><b>' + esc(title) + '</b><span>' + example + '</span><small>' + esc(extra) + '</small>',
    action, args, 'desk-row' + (active ? ' current' : ''))
}
function todayDesk(plan) {
  const time = Object.entries(state.study).reduce((ms, [key, v]) => key.startsWith(today() + '|') ? ms + v : ms, 0)
  const minutes = Math.floor(time / 60000), limit = dailyLimit(), due = dueCards()
  const goal = nextGoal(), session = goal && goalItem(goal)
  const next = plan[0]
  const title = next ? short([next.kind, next.id]) : 'تمرین آزاد'
  const head = next ? TRACKS[next.track].name : 'با انتخاب خودت'
  const action = next ? ['open', [next.kind, next.id]] : ['go', ['practice']]
  const period = '<span>' + fa(minutes) + (limit ? ' از ' + fa(limit) : '') + ' دقیقه</span>'
  const hero = `<div class="today-title"><h1>${state.set.arabic ? 'برنامج اليوم' : 'برنامهٔ امروز'}</h1>
    <div class="meter">${limit ? `<progress aria-label="زمان فعال امروز" value="${Math.min(limit, minutes)}" max="${limit}"></progress>` : ''}${period}</div></div>
    <section class="hero etching"><div class="city" aria-hidden="true"></div><div class="hero-copy">
    <div class="rubric">${esc(head)}${next ? ' <i></i> ' + fa(next.min) + ' دقیقه' : ''}</div>
    <h2 class="${title.length > 18 ? 'long' : ''}">${esc(title)}</h2>
    ${btn((next ? next.resume ? 'ادامهٔ درس' : next.kind === 'checkpoint' ? 'شروع آزمون' : next.kind === 'review' ? 'شروع مرور' : 'شروع درس' : 'انتخاب تمرین') + icon('arrow'), ...action, 'primary')}</div></section>`
  const picks = plan.map((item, i) => {
    const { kind, id } = item
    const sample = kind === 'read' ? ar(C.read.find(r => r.id === id).syll.slice(0, 4).join('  ·  ')) :
      kind === 'speak' ? ar(C.dlg.find(d => d.id === id).lines[0][1]) : esc(item.why)
    return deskRow(short([kind, id]), sample, fa(item.min) + ' دقیقه', 'open', [kind, id], i === 0)
  })
  if (session) {
    const day = session.lesson
    const target = day && state.set.busy ? 'short-' + goal : goal
    picks.push(deskRow(day ? 'مسیر چهار خروجی' : 'سنجش و بازیابی', esc(goal.startsWith('recall-') ? 'بازیابی یک‌روزه' : session.title),
      day ? 'جلسهٔ ' + fa(goal) : 'ادامه', 'go', ['goals', target]))
  }
  if (recallTurns().length) picks.push(deskRow('گفت‌وگوی عراقی', 'به‌جای گوینده پاسخ بده', 'نوبت تو', 'go', ['reply']))
  if (!foundationReady()) picks.push(deskRow('تمرین خط', ar('بَ   بُ   بِ'), 'نوشتن', 'go', ['writing']))
  if (!plan.some(a => a.kind === 'review') && due.length) picks.push(deskRow('مرور فعال', 'یادآوری از حافظه', fa(due.length) + ' کارت', 'open', ['review', 'due']))
  else picks.push(deskRow('واژه‌های من', 'یادآوری واژه در بافت', 'معجم', 'go', ['lexicon', '@mine']))
  return hero + '<div class="schedule">' + picks.join('') + '</div><div class="week-strip">' +
    seals.map((_, i) => dayStamp(i)).join('') + '</div><div class="desk-footer"><div class="row">' +
    btn(fa(streak()) + ' روز متوالی', 'go', ['progress'], 'quiet') +
    btn(state.set.busy ? 'برنامهٔ کامل' : 'امروز وقت کم دارم', 'busy', [], 'quiet') +
    (!state.log.length ? btn('تعیین سطح', 'open', ['place', 'now'], 'quiet') : '') +
    btn('همهٔ سنجش‌ها', 'go', ['goals'], 'quiet') + '</div>' + deskTools() + '</div>'
}

const mapColors = { speak: '#75bce6', quran: '#e493b2', form: '#ffcf76', read: '#85d5a3', review: '#a8abae' }
views.path = key => {
  const pending = state.set.gates && nextCheck()
  const current = pending || C.route.find(t => t.units.some(u => !did(u.join(':')))) || C.route[0]
  const topic = checkById.get(key) || current, level = +topic.level.slice(1)
  const options = stageTitles.map((title, n) => `<optgroup label="${esc(title)}">${checkpoints.filter(t => t.level === 'L' + n)
    .map(t => `<option value="${esc(t.id)}"${t === topic ? ' selected' : ''}>${passed(t.id) ? '✓ ' : ''}${esc(t.title)}</option>`).join('')}</optgroup>`).join('')
  const units = topic.final ? [] : topic.units
  const next = units.findIndex(u => !did(u.join(':')))
  const completed = next < 0 && passed(topic.id)
  const step = next === -1 ? ['checkpoint', topic.id] : units[next]
  const tasks = [...units, ['recap', topic.id], ['checkpoint', topic.id]]
  const locked = blockAfter(topic, pending)
  const nodes = tasks.map(([kind, id], i) => {
    const k = kind + ':' + id, track = kind === 'read' ? 'read' : UNIT[kind].track || 'review'
    const done = kind === 'checkpoint' ? passed(id) : state.done[k]
    const closed = prerequisite(k, kind, id)
    const active = !closed && !done && i === (next < 0 ? tasks.length - 1 : next)
    const title = kind === 'checkpoint' ? 'آزمون' : kind === 'recap' ? 'مرور' : short([kind, id])
    const marker = done ? icon('check') : closed ? icon('lock') : state.skip[k] ? 'م' : active ? '●' : ''
    const col = Math.floor(i / 3) % 2 ? 3 - i % 3 : i % 3 + 1
    const status = done ? 'تکمیل شد' : closed ? 'قفل' : state.skip[k] ? 'معاف' : active ? 'گام بعد' : ''
    const path = i === tasks.length - 1 ? '' : i % 3 === 2 ? 'down' : Math.floor(i / 3) % 2 ? 'right' : 'left'
    return `<div class="station ${path}" style="grid-area:${Math.floor(i / 3) + 1}/${col};--rail:${mapColors[track]}">` +
      btn(`<span>${esc(title)}</span><i>${marker}</i><small>${status}</small>`, 'open', [kind, id],
        (active ? 'next-stop' : done ? 'arrived' : '')) + '</div>'
  }).join('')
  const ix = checkpoints.indexOf(topic)
  const move = delta => checkpoints[ix + delta] ? btn(delta === -1 ? 'قبلی' : 'بعدی', 'go', ['path', checkpoints[ix + delta].id], 'quiet') : ''
  const blocked = prerequisite(step.join(':'), ...step)
  return `<div class="map-heading"><h1>نقشهٔ یادگیری <bdi>${topic.level}</bdi></h1>
    ${btn('چهار خروجی', 'go', ['goals'], 'quiet')}</div>
    <div class="row map-pick">${move(-1)}<select class="grow" aria-label="انتخاب مبحث" data-change="mapTopic">${options}</select>${move(1)}</div>
    <div class="railway"><section><div class="stations" dir="ltr">${nodes}</div>
    <div class="keyline">${Object.entries({ read: 'خط', speak: 'گفتار', quran: 'قرآن', form: 'ساختار و واژه' }).map(([k, t]) =>
      `<span style="--rail:${mapColors[k]}">${t}</span>`).join('')}</div></section>
    <aside><small>${locked ? 'مبحث پیش‌رو' : completed ? 'مبحث تکمیل شد' : 'ایستگاه بعدی'}</small>
    <h2>${esc(next < 0 ? topic.title : short(step))}</h2>
    <p>${esc(locked ? 'پیش‌نیاز: ' + pending.title : completed ? 'برای یادآوری، مرور مبحث را انجام بده.' : next < 0 ? 'مرور کن و برای قبولی در آزمون دست‌کم ۸۰٪ بگیر.' : learningGoal(...step))}</p>
    ${next >= 0 ? '<p>' + fa(UNIT[step[0]].min) + ' دقیقه</p>' : ''}
    ${blocked ? btn('بازگشت به پیش‌نیاز', 'go', ['path', pending.id], 'primary') : completed ? btn('مرور', 'open', ['recap', topic.id], 'primary') : btn(next < 0 ? 'آزمون' : 'شروع تمرین', 'open', step, 'primary')}</aside></div>
    <div class="map-meta">${esc(stageTitles[level])} · ${fa(topic.units.filter(u => state.done[u.join(':')]).length)} از ${fa(topic.units.length)} درس
    ${checkControls(topic)}${level > 1 ? goalStage(level) : ''}${btn('جست‌وجوی درس', 'go', ['practice', 'search'], 'quiet')}
    ${btn('مبحث جاری', 'go', ['path'], 'quiet')}</div>`
}
changes.mapTopic = id => go('path', id)

const writingLetters = C.letters.slice(1).concat(C.letters[0])
function writingSounds(l) {
  if (l === 'ا') return ['بَ', 'بَا']
  return Object.keys(C.syllables).filter(s => s.length === 2 && (l === 'ء' ? 'أإ'.includes(s[0]) : s.startsWith(l)))
}
views.writing = arg => {
  const n = writingLetters.some(x => x.l === arg) ? writingLetters.findIndex(x => x.l === arg) : 0
  const letter = writingLetters[n]
  const sounds = writingSounds(letter.l)
  return `<div class="row"><h1 class="grow">تمرین خط</h1>
    <select data-change="letter" aria-label="انتخاب حرف">${writingLetters.map((item, i) => `<option value="${item.l}"${i === n ? ' selected' : ''}>${item.name}</option>`).join('')}</select></div>
    <div class="row"><progress class="grow" max="${writingLetters.length}" value="${n + 1}" aria-label="جایگاه حرف"></progress>${fa(n + 1)} از ${fa(writingLetters.length)}</div>
    <div class="pad" data-letter="${letter.l}">${tracePad(letter.l)}
    <p>روی سرمشق بنویس، سپس هجا را بشنو و انتخاب کن.</p>
    <div class="row">${btn(icon('play') + ' بشنو', 'padPlay', [], 'say')}</div>
    <div class="pad-opts">${sounds.map(s => btn(ar(s), 'padSelect', [s])).join('')}</div>
    <p id="padFeedback" role="status"></p>${btn('بررسی هجا', 'padCheck', [], 'primary')}
    <small>فقط تشخیص صدا بررسی می‌شود. شکل خط را خودت با سرمشق بسنج.</small></div>`
}
changes.letter = l => go('writing', l)
actions.padPlay = async button => {
  const pad = button.closest('.pad')
  pad.dataset.answer ||= shuffle(writingSounds(pad.dataset.letter))[0]
  if (await play(C.syllables[pad.dataset.answer].id)) pad.dataset.heard = 'yes'
}
actions.padSelect = (sound, button) => {
  button.closest('.pad').dataset.picked = sound
  $$('.pad-opts button').forEach(b => b.setAttribute('aria-pressed', b === button))
}
actions.padCheck = button => {
  const pad = button.closest('.pad')
  const { answer, picked, heard, letter } = pad.dataset
  if (!heard) return toast('اول صدا را تا پایان بشنو.')
  if (!picked) return toast('یک هجا را انتخاب کن.')
  if (picked !== answer) {
    $('#padFeedback').textContent = 'دوباره بشنو و به حرکت توجه کن.'
    pad.dataset.retry = 'yes'
    return
  }
  record('writing:' + letter, 'L', pad.dataset.retry ? 'fixed' : 'solo', answer, picked, { noCard: true })
  $$('.pad-opts button').forEach(b => { b.disabled = true })
  const i = writingLetters.findIndex(x => x.l === letter)
  $('#padFeedback').innerHTML = 'درست شنیدی. ' + ar(answer) + ' · ' + esc(writingLetters[i].how)
  button.outerHTML = i + 1 < writingLetters.length ? btn('حرف بعد', 'go', ['writing', writingLetters[i + 1].l], 'primary') :
    btn('بازگشت به تمرین', 'go', ['practice'], 'primary')
}

const folioNotes = {
  hikma2: [
    ['قوم', 'اسم، مبتدا', 'قِيمَةُ', 'ارزش'],
    ['كلل', 'اسم، مضاف‌الیه و مضاف', 'كُلِّ', 'هر'],
    ['مرء', 'اسم، مضاف‌الیه', 'امْرِئٍ', 'شخص'],
    ['', 'اسم موصول، خبر', 'مَا', 'آنچه'],
    ['حسن', 'فعل مضارع، باب إفعال', 'يُـ + حْسِنُ + ـهُ', 'آن را نیکو انجام می‌دهد', 'أَحْسَنَ']
  ],
  hikma1: [
    ['قنع', 'اسم، مبتدا', 'الـ + قَنَاعَةُ', 'قناعت'],
    ['مول', 'اسم، خبر', 'مَالٌ', 'دارایی'],
    ['', 'حرف نفی', 'لَا', 'نه'],
    ['نفد', 'فعل مضارع', 'يَـ + نْفَدُ', 'پایان می‌یابد', 'نَفِدَ']
  ],
  hikma3: [
    ['أنس', 'اسم جمع، مبتدا', 'النَّاسُ', 'مردم'],
    ['عدو', 'جمع مکسّر، خبر', 'أَعْدَاءُ', 'دشمنان'],
    ['', 'اسم موصول، مضاف‌الیه', 'مَا', 'آنچه'],
    ['جهل', 'فعل ماضی، جمع مذکر', 'جَهِلَ + واو جمع', 'ندانستند', 'جَهِلَ']
  ]
}
function studyReader(t) {
  if (!t) return '<h1>این متن پیدا نشد.</h1>' + btn('کتابخانه', 'go', ['library'])
  const heading = t.ref.split('،')
  const lines = t.lines.map(([text, translation], line) => {
    const tokens = text.split(/\s+/)
    return `<section class="folio"><div class="ar ${tokens.length <= 9 ? 'short-quote' : ''}" lang="ar">` +
      tokens.map((w, i) => btn(esc(w), 'studyToken', [line, i], 'w')).join(' ') +
      '</div><div class="rosette" aria-hidden="true">۞</div><details><summary>ترجمه</summary><p>' +
      esc(translation) + '</p></details></section>'
  }).join('')
  const opening = t.id === 'hikma2' ? 4 : 0
  return `<div class="reader-tools row">${btn('کتابخانه', 'go', ['library'], 'quiet')}
    <h1 class="grow">مطالعه</h1>${btn('A−', 'scaleReader', [-1])}${btn('A+', 'scaleReader', [1])}
    ${btn('یادداشت', 'noteOn', [t.title], 'quiet')}</div>
    <div class="spread" data-text="${t.id}" data-opening="${opening}"><article>
    <div class="book-heading"><div><h2>${esc(heading.shift())}</h2><span>${esc(heading.join('، ') || t.title)}</span></div></div>
    ${lines}<div class="row">${(t.takes || []).map((clip, i) => say(clip, 'خوانش ' + fa(i + 1))).join('')}
    ${btn('تمرین این متن', 'open', ['text', t.id], 'primary')}
    ${t.dua ? btn('دعای کامل', 'go', ['library', 'sahifa/' + (t.dua - 1)], 'quiet') : ''}</div>
    <p><small>${esc(t.date)} · ${esc(t.src)} ${t.url ? link(t.url, 'بررسی منبع') : ''} · تحلیل زبان به معنای تأیید سند نیست.</small></p>
    </article><aside><div class="tabs lex-tabs">${['واژه', 'نحو', 'یادداشت'].map((s, i) => btn(s, 'studyTab', [i], i ? '' : 'on')).join('')}</div>
    <div id="margin"></div></aside></div>`
}
actions.scaleReader = delta => changes.font(clamp(state.set.font + delta, 14, 24))
actions.studyToken = (line, i, button, scroll = true) => {
  const spread = $('.spread')
  spread.dataset.line = line
  spread.dataset.token = i
  $$('.folio .w').forEach(el => el.classList.toggle('on', button === el))
  actions.studyTab(0)
  if (scroll && matchMedia('(max-width: 800px)').matches) $('.spread aside').scrollIntoView({ block: 'center' })
}
actions.studyTab = tab => {
  const { text, line, token } = $('.spread').dataset
  const t = C.texts.find(x => x.id === text)
  const word = t.lines[line][0].split(/\s+/)[token]
  $$('.spread .tabs button').forEach((el, i) => el.classList.toggle('on', i === tab))
  const note = 'مطالعه · ' + t.ref
  const box = $('#margin')
  if (tab === 1) {
    box.innerHTML = ar(word) + '<p>' + esc(t.lines[line][2]) + '</p>'
  } else if (tab === 2) {
    box.innerHTML = state.items.filter(n => n.kind === 'note' && n.title === note).map(n => '<p>' + esc(n.text) + '</p>').join('') +
      '<form data-do="marginNote"><label>برداشت من<textarea required name="text" maxlength="4000"></textarea></label><button class="primary">ثبت در دفتر</button></form>'
  } else {
    const [root, type, pieces, gloss, past] = folioNotes[text]?.[token] || []
    const pair = [...(t.preview || []), [t.term, t.gloss]].find(([w]) => w && norm(w) === norm(word))
    const meaning = gloss || pair?.[1] || ''
    box.innerHTML = '<div class="selected-word">' + ar(word) + '</div>' +
      (pieces ? '<div class="segments">' + ar(pieces) + '</div>' : '') +
      '<dl>' + (root ? '<dt>ریشه</dt><dd>' + ar(rootLetters(root)) + '</dd>' : '') +
      (type ? '<dt>نوع</dt><dd>' + esc(type) + '</dd>' : '') +
      (past ? '<dt>ماضی</dt><dd>' + ar(past) + '</dd>' : '') + '</dl>' +
      (meaning ? '<details><summary>معنی در این جمله</summary>' + esc(meaning) + '</details>' : '') +
      '<div class="row">' + btn('افزودن به مرور', 'cardFrom', [word, meaning], 'primary') +
      btn('معجم عربی', 'go', ['lexicon', root || word], 'quiet') +
      btn('هم‌شکل‌ها', 'lookup', [word], 'quiet') + '</div><small>برای بررسی، واژه‌ای از متن را انتخاب کن.</small>'
  }
  typesetExamples(box)
}
actions.marginNote = data => {
  const t = C.texts.find(x => x.id === $('.spread').dataset.text)
  const text = data.get('text').trim()
  if (!text) return
  state.items.push({ id: uid(), kind: 'note', title: 'مطالعه · ' + t.ref, text, t: Date.now() })
  save()
  actions.studyTab(2)
}
