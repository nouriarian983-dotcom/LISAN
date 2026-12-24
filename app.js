const $ = (s) => document.querySelector(s);
const esc = (s) =>
  String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
const fa = (n) => Number(n).toLocaleString("fa-IR");
const norm = (s) =>
  s
    .normalize("NFC")
    .replace(/[\u064b-\u065f\u0670ـ،!؟.\s]/g, "")
    .replace(/[یى]/g, "ي")
    .replace(/ک/g, "ك")
    .replace(/ٱ/g, "ا");
const day = 86400000,
  key = "lisan.v1",
  rows = data.rows,
  verses = data.q.slice(0, 7);
const uid = () => Array.from(crypto.getRandomValues(new Uint32Array(4))).join("-");
const initial = {
  version: 1,
  started: Date.now(),
  pos: [0, 0],
  events: [],
  done: [],
  items: [],
  times: [20, 15, 15, 10],
  font: 17,
  phon: true,
  drafts: {},
};
let state = initial,
  durable = true;
try {
  state = JSON.parse(localStorage.getItem(key)) || initial;
} catch {
  durable = false;
}
let page = "home",
  noticeTimer,
  player,
  recorder,
  heard = false,
  helped = false,
  missed = false,
  practice = null;
function notify(message) {
  $("#notice").textContent = message;
  clearTimeout(noticeTimer);
  noticeTimer = setTimeout(() => ($("#notice").textContent = ""), 4500);
}
function save() {
  try {
    localStorage.setItem(key, JSON.stringify(state));
    durable = true;
  } catch {
    durable = false;
    notify("ذخیره نشد. از تنظیمات پشتیبان بگیر.");
  }
  $("#status").textContent = durable ? "ذخیرهٔ محلی روی این دستگاه" : "حافظه در دسترس نیست • خروجی بگیر";
}
function button(label, action, cls = "") {
  return `<button class="${cls}" onclick="${esc(action)}">${esc(label)}</button>`;
}
const primary = (label, act) => button(label, act, "primary");
const arabic = (s) => `<div class="ar" lang="ar">${esc(s)}</div>`;
const tabs = { home: "درس", practice: "تمرین", library: "کتابخانه", progress: "پیشرفت" };
const tracks = ["گفتار و شنیدار", "خط و قرآن", "ساختار و متن", "مرور فعال"];
const steps = [
  "موقعیت",
  "شنیدن",
  "پاسخ هدایت‌شده",
  "نقش اول",
  "نقش دوم",
  "خط",
  "نوشتن",
  "قرآن",
  "معنی در آیه",
  "ساختار",
  "بازیابی",
  "کاربرد تازه",
];
const translations = [
  "به نام خداوند بخشندهٔ مهربان",
  "ستایش برای خدا، پروردگار جهانیان است.",
  "بخشندهٔ مهربان",
  "مالک روز جزا",
  "تنها تو را می‌پرستیم و تنها از تو یاری می‌خواهیم.",
  "ما را به راه راست هدایت کن.",
  "راه کسانی که به آنان نعمت دادی، نه آنان که بر ایشان خشم گرفته شده و نه گمراهان.",
];
function go(next) {
  if (recorder?.state === "recording") recorder.stop();
  player?.pause();
  heard = helped = missed = false;
  page = next;
  document.body.classList.toggle("dark", !!state.dark);
  document.documentElement.style.fontSize = state.font + "px";
  $("nav").innerHTML = Object.entries(tabs)
    .map(([id, title]) => button(title, `go('${id}')`, id === page ? "active" : "link"))
    .join("");
  $("header").hidden = page === "immersion";
  $("footer").hidden = page === "immersion";
  $("main").innerHTML = {
    home,
    lesson,
    practice: practicePage,
    review,
    library,
    progress,
    settings,
    sources,
    reader,
    immersion,
  }[page]();
  if ($("#pad")) draw();
  save();
  window.scrollTo(0, 0);
}
function start(i, s = 0) {
  state.pos = [i, s];
  go("lesson");
}
const weeks = ["سلام و صداها", "معرفی و خانواده", "خرید و پرسش", "مسیر و روایت"];
function home() {
  const [i, s] = state.pos,
    free = Math.floor((Date.now() - state.started) / day) % 7 === 6;
  const due = queue().filter((c) => c.due <= Date.now()).length;
  const minutes = state.busy ? [5, 4, 3, 3] : state.times;
  const completed = state.done.includes(i);
  return `<section class="hero"><svg class="art" viewBox="0 0 240 220" fill="none" stroke="currentColor" aria-hidden="true">
 <defs><pattern id="tile" width="42" height="42" patternUnits="userSpaceOnUse"><path d="M21 0 42 21 21 42 0 21Z M6 6H36V36H6Z" opacity=".32"/></pattern></defs>
 <path fill="url(#tile)" d="M24 220V99Q24 52 120 4Q216 52 216 99V220Z"/><path d="M35 220V101Q35 57 120 15Q205 57 205 101V220"/>
 <circle cx="120" cy="119" r="65" fill="#094c42"/><text x="120" y="150" text-anchor="middle" fill="currentColor" stroke="none" style="font:82px a">لِسان</text></svg>
 <div><small>هفتهٔ ${fa(1 + Math.floor(i / 6))}　 /　 جلسهٔ ${fa((i % 6) + 1)} از ۶</small>
 <h1>${free ? "روز آزاد" : rows[i][0]}</h1>
 <p>${free ? "برای جبران یا مرور وقت بگذار." : `امروز یاد می‌گیری بگویی «${rows[i][5]}» و «${rows[i][13]}» را بنویسی.`}</p>
 ${primary(s ? "ادامه از " + steps[s] : completed ? "تکرار جلسه" : "شروع درس　←", "go('lesson')")}</div></section>
 <div class="grid"><section><div class="row"><h2 class="grow">برنامهٔ امروز</h2><span class="tag">${fa(minutes.reduce((a, b) => a + b))} دقیقه</span></div>
 ${tracks.map((t, k) => `<div class="line"><b class="grow">${t}</b><small>${fa(minutes[k])} دقیقه</small></div>`).join("")}
 <p><small>از زمان ساختار، تا ۳ دقیقه را برای ریشه بگذار. زمان‌ها پیشنهادی‌اند.</small></p>
 ${button(state.busy ? "برنامهٔ عادی" : "روز شلوغ • ۱۵ دقیقه", "state.busy=!state.busy;go('home')")}</section>
 <section><small>مرور فاصله‌دار</small><h2>${fa(due)} کارت سررسید شده</h2><p>${due ? "اول خطاهای اخیر، حداکثر پنج کارت در هر نوبت." : "پس از تمرین، پاسخ‌های مستقل فردا و موارد دشوار زودتر برمی‌گردند."}</p>
 ${button("رفتن به تمرین", "go('practice')")}<p>جلسه‌های کامل　${fa(state.done.length)} از ${fa(rows.length)}</p><progress value="${state.done.length}" max="${rows.length}"></progress></section></div>
 <details><summary>از کجا شروع کنم؟</summary>اگر خواندن برایت دشوار است از جلسهٔ اول شروع کن. برای نوشتن، صفحه‌کلید عربی داخل تمرین را باز کن. بعد از اشتباه، راهنما را ببین و دوباره بنویس. در مقایسهٔ عبارت‌ها حرکت، فاصله و تفاوت ک و ی فارسی نادیده گرفته می‌شود. اگر جواب دیگری درست می‌دانی، اشکال سؤال را بزن.</details><h2>مسیر یادگیری</h2>${weeks
   .slice(0, Math.ceil(rows.length / 6))
   .map(
     (w, k) =>
       `<details ${Math.floor(i / 6) === k ? "open" : ""}><summary>${fa(k + 1)}　${w}</summary>${rows
         .slice(k * 6, k * 6 + 6)
         .map(
           (r, j) =>
             `<div class="line"><span class="grow">${fa(j + 1)}　${r[0]}</span>${button(state.done.includes(k * 6 + j) ? "تکرار" : i === k * 6 + j && s ? "ادامه" : "شروع", i === k * 6 + j ? "go('lesson')" : `start(${k * 6 + j})`)}</div>`,
         )
         .join("")}</details>`,
   )
   .join("")}`;
}
function sound(id) {
  const human = ["0-1", "1-1", "4-1"].includes(id);
  return `<div class="row">${primary("▶　پخش", `play('${id}')`)}${button("آهسته", `play('${id}',.75)`)}${button("۳ بار", `play('${id}',1,3)`)}${button("توقف", "player?.pause()")}</div><small>${id.startsWith("verse") ? "تلاوت Atcovi • مرز آیه تقریبی" : ["how", "good", "3-3", "5-1"].includes(id) ? "Al-jahbaḏ • عربی عراقی" : human ? "صدای انسانی • عربی عمومی" : "صدای مصنوعی • تقریبی، بدون سنجش لهجه"}</small>`;
}
async function play(id, speed = 1, count = 1) {
  player?.pause();
  const audio = (player = new Audio(data.sounds[id]));
  audio.playbackRate = speed;
  audio.onended = () => {
    if (player !== audio) return;
    if (page === "practice" && $("#iraqi")?.children.length && id === (iraqiIndex ? "good" : "how"))
      iraqiHeard = true;
    if (page === "review" || id === state.pos[0] + "-1") heard = true;
    if (--count > 0) audio.play().catch(() => notify("پخش نشد"));
  };
  try {
    await audio.play();
  } catch {
    notify("صوت پخش نشد. از رد تمرین استفاده کن.");
  }
}
const mic = () =>
  `<div class="line">${button("ضبط صدا", "record(this)")}<small>تا ۶۰ ثانیه • مقایسه با گوش خودت</small></div><div id="clips"></div>`;
async function record(btn) {
  if (recorder?.state === "recording") {
    recorder.stop();
    return;
  }
  let stream;
  try {
    btn.disabled = true;
    const label = rows[state.pos[0]][0];
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    if (!btn.isConnected) {
      stream.getTracks().forEach((t) => t.stop());
      return;
    }
    const rec = (recorder = new MediaRecorder(stream)),
      parts = [];
    rec.ondataavailable = (e) => parts.push(e.data);
    rec.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      btn.textContent = "ضبط صدا";
      const recording = new Blob(parts, { type: rec.mimeType });
      if (recording.size < 256) {
        notify("صدایی ثبت نشد. دوباره ضبط کن و دست‌کم دو ثانیه صحبت کن.");
        return;
      }
      const file = new FileReader();
      file.onload = () => {
        const clip = { id: uid(), kind: "clip", title: label, text: file.result };
        state.items.push(clip);
        save();
        if (!durable) {
          state.items.pop();
          save();
          notify("فضای ضبط پر است. صدای تازه فقط تا خروج از این صفحه پخش می‌شود.");
        }
        if ($("#clips")) $("#clips").innerHTML = showClip(clip);
      };
      file.readAsDataURL(recording);
    };
    rec.start();
    btn.textContent = "پایان ضبط";
    setTimeout(() => {
      if (rec.state === "recording") rec.stop();
    }, 60000);
  } catch {
    stream?.getTracks().forEach((t) => t.stop());
    notify("میکروفون در دسترس نیست. بلند تکرار کن و ادامه بده.");
  } finally {
    btn.disabled = false;
  }
}
function showClip(c) {
  return `<div class="line">${esc(c.title)}<audio controls src="${esc(c.text)}"></audio>${button("حذف", `removeClip('${c.id}')`)}</div>`;
}
function removeClip(id) {
  state.items = state.items.filter((x) => x.id !== id);
  if ($("#clips")) $("#clips").innerHTML = "";
  save();
  if (page === "practice") go(page);
}
function log(skill, concept, answer, status, given = "") {
  state.events.push({
    id: uid(),
    time: Date.now(),
    lesson: state.pos[0],
    skill,
    concept,
    answer,
    status,
    given,
  });
  save();
}
function advance() {
  const [i, s] = state.pos;
  delete state.assistance?.[i + "-" + s];
  delete state.drafts[i + "-" + s];
  if (s < steps.length - 1) return start(i, s + 1);
  if (!state.done.includes(i)) state.done.push(i);
  state.pos = [Math.min(i + 1, rows.length - 1), 0];
  go("home");
  notify("جلسه به پایان رسید. نتیجه در پیشرفت ثبت شد.");
}
function question() {
  const [i, s] = state.pos,
    r = rows[i];
  const word = verses[r[19] - 1].split(" ")[r[20]];
  return {
    1: ["شنیدن", "صوت " + (i + 1), r[2], r[5], r[1]],
    2: ["شناخت", r[5], r[3], r[11], r[12]],
    3: ["تولید", r[5], r[3], "", r[12]],
    4: ["تولید", r[5], r[3], "", r[6]],
    5: ["شناخت", r[15], r[13], r[14], r[15]],
    6: ["نوشتن", r[13], r[13], "", r[15]],
    8: ["شناخت", word, r[21], "نوشتن", r[22]],
    10: ["دستور", r[16], r[17], "", r[18]],
    11: ["تولید", r[5], r[3], "", r[12]],
  }[s];
}
function choices(a, b) {
  return [a, b]
    .sort(() => Math.random() - 0.5)
    .map((v) => button(v, `check(${JSON.stringify(v)})`, "ar"))
    .join(" ");
}
function entry(i, s) {
  return `<form onsubmit="check(this.elements.reply.value);return false" class="row"><input name="reply" dir="auto" placeholder="پاسخت را بنویس" class="grow" value="${esc(state.drafts[i + "-" + s] || "")}" oninput="state.drafts['${i}-${s}']=this.value;save()" required><button class="primary">بررسی</button></form>${s === 10 ? "" : keyboard()}`;
}
function lesson() {
  const [i, s] = state.pos,
    r = rows[i],
    q = question();
  helped = !!state.assistance?.[i + "-" + s];
  missed = state.assistance?.[i + "-" + s] === "missed";
  const verse = verses[r[19] - 1],
    word = verse.split(" ")[r[20]];
  const tr = state.phon && !state.done.includes(i) ? `<small>${r[4]}　•　${r[5]}</small>` : "";
  let body = "";
  switch (s) {
    case 0:
      body = `<p>${r[6]}</p><div class="focus">${arabic(r[3])}${tr || r[5]}</div>${sound(i + "-3")}<p>${r[7]}</p>${i === 2 ? arabic("شلون • چطور") + sound("how") : ""}نشانهٔ طرف مقابل ${arabic(r[1])}${r[2]}${sound(i + "-1")}`;
      break;
    case 1:
      body = `<p>قطعه را تا آخر بشنو. چه معنایی شنیدی؟</p>${sound(i + "-1")}<p>${choices(q[2], q[3])}</p>`;
      break;
    case 2:
      body = `<p>${r[8]} • عبارت هدف را انتخاب کن.</p>${choices(q[2], q[3])}`;
      break;
    case 3:
    case 4:
    case 11:
      body = `<p>${r[s === 11 ? 10 : s + 5]}</p>اول بلند بگو، سپس عبارت درس را بنویس. ${mic()}${compareVoice()}${entry(i, s)}`;
      break;
    case 5:
      body = `<p>${r[15]}</p><div class="focus">${arabic(r[13])}</div>کدام نشانه با سرمشق یکی است؟<p>${choices(q[2], q[3])}</p>`;
      break;
    case 6:
      body = `<p>از راست به چپ بنویس. حرکت را هم بگذار.</p>${arabic(r[13])}<canvas id="pad" width="840" height="310"></canvas><br>${button("پاک کردن", "draw()")}${button("نوشتم و مقایسه کردم", "selfWrite()")}`;
      break;
    case 7:
      body = verseView(+r[19]) + `<h3>تحلیل واژه</h3>${arabic(word)}${r[21]} • ${r[22]}${mic()}`;
      break;
    case 8:
      body = `${arabic(verse)}<p>«${word}» در این آیه چه معنایی دارد؟</p>${choices(q[2], q[3])}`;
      break;
    case 9:
      body = `<div class="focus">${arabic(r[16])}${r[17]}</div><p>${r[18]}</p>${weekly(i)}`;
      break;
    case 10:
      body = `${arabic(r[16])}<p>معنی را به فارسی بگو. شکل کلمه چه چیزی را نشان می‌دهد؟</p>${entry(i, s)}`;
      break;
  }
  return `<div class="row">${button("ذخیره و خروج", "go('home')")}<small>${r[0]}　•　${fa(s + 1)} / ${fa(steps.length)}</small></div><progress value="${s + 1}" max="${steps.length}"></progress><section><h1>${steps[s]}</h1>${body}
 <div id="feedback" aria-live="polite"></div><div class="line" id="actions">${s ? button("قبلی", `start(${i},${s - 1})`) : ""}${q ? button("راهنما", "hint()") + button("رد بدون امتیاز", "skip()") + button("اشکال سؤال", "skip(true)") : primary("ادامه　←", "advance()")}</div></section>`;
}
function verseView(n) {
  return `<small>فاتحه • آیهٔ ${fa(n)} • تنزیل</small><div class="focus">${arabic(verses[n - 1])}</div>${sound("verse" + n)}<details open><summary>برگردان آموزشی</summary>${translations[n - 1]}</details>`;
}
function rememberHelp() {
  state.assistance ||= {};
  state.assistance[state.pos.join("-")] = missed ? "missed" : "help";
  save();
}
function hint() {
  helped = true;
  rememberHelp();
  $("#feedback").innerHTML = `<div class="focus">${question()[4]}${arabic(question()[2])}</div>`;
}
function skip(broken = false) {
  const [skill, c, a] = question();
  log(skill, c, a, broken ? "اشکال سؤال" : "ناکافی");
  advance();
}
let drew = false;
function draw() {
  const pad = $("#pad"),
    ctx = pad.getContext("2d");
  ctx.clearRect(0, 0, pad.width, pad.height);
  drew = false;
  ctx.strokeStyle = getComputedStyle(document.body).color;
  ctx.lineWidth = 6;
  ctx.lineCap = "round";
  const point = (e) => [
    (e.offsetX * pad.width) / pad.clientWidth,
    (e.offsetY * pad.height) / pad.clientHeight,
  ];
  pad.onpointerdown = (e) => {
    pad.setPointerCapture(e.pointerId);
    ctx.beginPath();
    ctx.moveTo(...point(e));
  };
  pad.onpointermove = (e) => {
    if (pad.hasPointerCapture(e.pointerId)) {
      drew = true;
      ctx.lineTo(...point(e));
      ctx.stroke();
    }
  };
}
function selfWrite() {
  if (!drew) return notify("ابتدا روی کادر بنویس.");
  log(...question().slice(0, 3), "خودسنجی");
  advance();
}
function check(given) {
  const [skill, c, a, , explain] = question(),
    [i, s] = state.pos;
  if (s === 1 && !heard) return notify("صبر کن تا پخش کامل شود.");
  const valid = [1, 2, 5, 8].includes(s) ? given === a : norm(given) === norm(a);
  const synthetic = s === 1 && ![0, 1, 4, 5].includes(i);
  const status = synthetic
    ? "ناکافی"
    : !valid
      ? "نیاز به تمرین"
      : missed
        ? "اصلاح‌شده"
        : helped || [2, 5].includes(s)
          ? "با کمک"
          : "مستقل";
  log(skill, c, a, status, given);
  if (!valid) {
    missed = true;
    rememberHelp();
    $("#feedback").innerHTML =
      `<div class="focus">با پاسخ الگو فرق دارد. ${explain}<p>معنی را اشتباه گرفتی یا شکل نوشتن را؟</p>${button("معنی", "hint()")}${button("نوشتن", `helped=true;$('#feedback').innerHTML=arabic('${a}'.split('').join(' '))`)}<p>دوباره تلاش کن.</p></div>`;
    return;
  }
  delete state.assistance?.[i + "-" + s];
  delete state.drafts[i + "-" + s];
  $("main section").innerHTML =
    `<h2>با الگو هماهنگ است</h2>${arabic(a)}<p>${synthetic ? "تمرین با صدای مصنوعی • بدون امتیاز" : status}</p>${[3, 4, 11].includes(s) ? sound(i + "-3") : ""}<p>${primary("ادامه　←", "advance()")}</p>`;
}
function queue() {
  const cards = new Map();
  for (const item of state.items.filter((x) => x.kind === "card")) {
    cards.set("شناخت|" + item.title + "|" + item.text, {
      concept: item.title,
      answer: item.text,
      due: 0,
      level: 0,
      skill: "شناخت",
    });
  }
  for (const e of [...state.events].sort((a, b) => a.time - b.time)) {
    if (["ناکافی", "اشکال سؤال", "خودسنجی"].includes(e.status)) continue;
    const id = e.skill + "|" + e.concept + "|" + e.answer;
    const old = cards.get(id);
    const ok = e.status === "مستقل";
    const level = ok ? Math.min(6, (old?.level || 0) + (old && e.time < old.due ? 0 : 1)) : 0;
    const due = e.time + (level ? [0, 1, 3, 7, 14, 30, 60][level] * day : 600000);
    cards.set(id, { ...e, due, level });
  }
  return [...cards.values()].sort((a, b) => a.level - b.level || a.due - b.due);
}
function practicePage() {
  const due = queue().filter((c) => c.due <= Date.now());
  return `<h1>تمرین</h1><section><h2>مرور امروز • ${fa(due.length)}</h2>
 <p>بعد از یادآوری، پاسخ را ببین و صادقانه ثبت کن. فاصله از ده دقیقه تا شصت روز تغییر می‌کند.</p>
 <div class="row">${due.length ? primary("مرور تا پنج کارت", "beginReview(true)") : ""}${queue().length ? button("مرور آزاد", "beginReview(false)") : "از درس اول یا کارت شخصی شروع کن."}</div></section>
 <section><h2>کاربرد مستقل</h2>${button("تمرین تمام‌عربی", "go('immersion')")}${listeningLab()}${phonetics()}${delayed()}${dialogs.map((_, k) => conversation(k)).join("")}${notebook()}</section><section><h2>کارت شخصی</h2><form class="row" onsubmit="addCard(this);return false"><input name="front" required maxlength="160" placeholder="واژه یا پرسش"><input name="back" required maxlength="450" placeholder="معنی یا پاسخ"><button>افزودن</button></form></section>
 <section><h2>دفتر صوتی</h2>${mic()}${state.items
   .filter((c) => c.kind === "clip")
   .reverse()
   .map(showClip)
   .join("")}</section>`;
}
function addCard(form) {
  addItem("card", form.front.value, form.back.value);
  go("practice");
}
function beginReview(due) {
  practice = queue()
    .filter((c) => !due || c.due <= Date.now())
    .slice(0, due ? 5 : undefined);
  go("review");
}
function review() {
  const c = practice[0],
    audio = c.skill === "شنیدن";
  const reverse = !audio && c.level % 2 === 1;
  return `<section><small>${fa(practice.length)} کارت باقی است • ${esc(c.skill)}</small><h2>${audio ? "بشنو و معنی کن" : reverse ? "طرف دیگر کارت را به یاد بیاور" : "پاسخ را به یاد بیاور"}</h2>
 ${audio ? sound(c.clip || c.lesson + "-1") : arabic(reverse ? c.answer : c.concept)}
 ${audio && c.level % 2 ? "این بار واژهٔ شنیده‌شده را املا کن." : ""}<textarea placeholder="اول پاسخ خودت را بنویس یا بلند بگو"></textarea>
 ${button("نمایش پاسخ", "reveal()")}<div id="solution"></div></section>${button("خروج", "go('practice')")}`;
}
function reveal() {
  const c = practice[0];
  if (c.skill === "شنیدن" && !heard) return notify("ابتدا صوت را کامل بشنو.");
  $("#solution").innerHTML =
    arabic(
      c.skill === "شنیدن" && c.level % 2
        ? c.clip
          ? c.concept
          : rows[c.lesson][1]
        : c.skill !== "شنیدن" && c.level % 2
          ? c.concept
          : c.answer,
    ) +
    primary("مستقل یادم آمد", "rate(true)") +
    button("دوباره تمرین کنم", "rate(false)");
}
function rate(ok) {
  const c = practice.shift();
  state.events.push({
    ...c,
    id: uid(),
    time: Date.now(),
    status: ok ? "مستقل" : "نیاز به تمرین",
    given: $("textarea").value,
    review: true,
  });
  go(practice.length ? "review" : "practice");
}
function progress() {
  const recent = state.events.filter((e) => e.time > Date.now() - 7 * day);
  const independent = recent.filter((e) => e.status === "مستقل");
  const errors = recent.filter((e) => e.status === "نیاز به تمرین");
  return `<h1>هفت روز اخیر</h1><details><summary>کاربرد پس از فاصله</summary>${
    state.events
      .filter((e) => e.delayed)
      .map((e) => `<p>${esc(e.concept)} • ${esc(e.status)}</p>`)
      .join("") || "هنوز آزمون تأخیری انجام نشده است."
  }</details><section><h2>پاسخ‌های مستقل</h2>${[...new Set(independent.map((e) => esc(e.answer)))].join("، ") || "هنوز نمونه‌ای ثبت نشده است."}
 ${["شناخت", "شنیدن", "تولید", "نوشتن", "دستور", "تلفظ"]
   .map((skill) => {
     const group = recent.filter((e) => e.skill === skill);
     return `<div class="line"><b class="grow">${skill}</b><small>${
       group.length
         ? group
             .slice(-4)
             .map((e) => esc(e.status))
             .join(" ← ")
         : "شواهد ناکافی"
     }</small></div>`;
   })
   .join("")}</section><section><h2>خطاها و اقدام بعدی</h2>
 ${
   errors.length
     ? errors
         .slice(-8)
         .reverse()
         .map(
           (e) =>
             `<p>${esc(e.given)} ← ${esc(e.answer)} • ${fa(errors.filter((x) => x.answer === e.answer).length)} بار</p>`,
         )
         .join("") +
       button(
         "مرور خطاها",
         "practice=queue().filter(c=>c.level===0);if(practice.length)go('review');else notify('خطاهای باز مرور شده‌اند')",
       )
     : "تمرین بعدی را از درس ادامه بده."
 }
 <p><small>مرور با خودسنجی ثبت می‌شود. تطابق نوشتار نشانهٔ صحت تلفظ نیست.</small></p></section>`;
}
