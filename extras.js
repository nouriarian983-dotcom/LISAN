function keyboard() {
  return `<details><summary>صفحه‌کلید عربی</summary><div class="row keys">${Array.from(
    "ابتثجحخدذرزسشصضطظعغفقكلمنهويءأةإآؤئىچگپًَُِّْ",
  )
    .map((ch) => button(ch, `typeKey('${ch}')`))
    .join("")}${button("فاصله", "typeKey(' ')")}${button("حذف", "typeKey('')")}</div></details>`;
}
function typeKey(value) {
  const input = $("[name=reply]");
  const end = input.selectionEnd;
  let begin = input.selectionStart;
  if (!value && begin === end) begin = Math.max(0, end - 1);
  input.setRangeText(value, begin, end, "end");
  input.dispatchEvent(new Event("input"));
}
const dialogs = [
  [
    "حیاط خانه",
    "سلام",
    "از یک مرد استقبال کن یا بعد از سلام حالش را بپرس.",
    [
      ["هلا بيك", "شكراً", "عفواً", "پس از خوشامد تشکر شنیدی."],
      ["سلام، شلونك؟", "زين، شلونك؟", "زين", "حالا خودت از زبان علی جواب حال‌پرسی بده."],
    ],
  ],
  [
    "آشنایی در کلاس",
    "شنو اسمك؟",
    "اسم را بگو یا نام و زادگاهت را با هم بگو.",
    [
      ["اسمي علي", "إنت من وين؟", "آني من بغداد", "در نقش علیِ بغدادی جواب بده."],
      ["اسمي علي، آني من بغداد", "منو هذا؟", "هذا أخويَ", "برادرت را که کنار تو ایستاده معرفی کن."],
    ],
  ],
  [
    "خرید در دکه",
    "تفضل",
    "از قیمت بپرس یا آب سفارش بده.",
    [
      ["بيش هذا؟", "بألف دينار", "ممكن تنزّل شوية؟", "درخواست تخفیف مؤدبانه کن."],
      ["أريد ميّ", "شكد تريد؟", "واحد بس", "فروشنده تعداد لیوان‌ها را می‌پرسد، فقط یک لیوان می‌خواهی."],
    ],
  ],
  [
    "در راه بازار",
    "وين رحت؟",
    "سفر را در یک یا دو بخش تعریف کن.",
    [
      ["رحت للسوق", "وبعدين؟", "بعدين رجعت", "بعدش برگشتی."],
      ["رحت للسوق ورجعت", "وين السوق؟", "روح يمين", "به مخاطب مرد جهت راست را بگو."],
    ],
  ],
];
function conversation(k) {
  const [title, prompt, context, options] = dialogs[k];
  return `<details><summary>${title}</summary><p>${context}</p>${arabic(prompt)}
 ${options.map(([label], j) => button(label, `branch(${k},${j})`, "ar")).join(" ")}<div id="branch${k}"></div></details>`;
}
function branch(k, j) {
  const [, prompt, , hint] = dialogs[k][3][j];
  $("#branch" + k).innerHTML =
    `${arabic(prompt)}${hint}<textarea placeholder="با عبارت خودت پاسخ بده"></textarea>${button("نمونه و مقایسه", `compareLine(${k},${j})`)}<div class="compare"></div>`;
}
function compareLine(k, j) {
  const node = $("#branch" + k);
  const given = node.querySelector("textarea").value;
  if (!given.trim()) return notify("اول جواب خودت را بنویس.");
  const target = dialogs[k][3][j][2];
  node.querySelector(".compare").innerHTML =
    arabic(target) +
    (norm(given) === norm(target)
      ? "با نمونه مطابق است."
      : "صورت دیگری نوشتی. معنی و نقش گوینده را مقایسه کن. برای پاسخ آزاد نمره‌ای ثبت نمی‌شود.") +
    button("ذخیره در یادداشت", `addItem('note',dialogs[${k}][0],$('#branch${k} textarea').value)`);
}
const unseen = [
  "پیک مردی بسته را آورده و سلام کرده است. دو کلمه برای استقبال بگو.",
  "در ورودی جشن، از مهمان با دو کلمهٔ هم‌آهنگ استقبال کن.",
  "دوست مردی از بیمارستان مرخص شده است. فقط حالش را بپرس.",
  "علی هستی و مربی بعد از تمرین حالت را می‌پرسد. یک کلمه بگو.",
  "مداد کسی را از زمین برداشته‌ای. در پاسخ به سپاس او چه می‌گویی؟",
  "در آسانسور به همکار مردت سلام کن و بلافاصله حالش را بپرس.",
  "هنگام گرفتن شمارهٔ نوبت از زبان علی نامت را با جمله اعلام کن.",
  "در جمع گردشگران با آني بگو اهل بغداد هستی.",
  "در تماس تصویری به برادر کنار خود اشاره و او را معرفی کن.",
  "در عروسی به خواهرت اشاره کن و نسبت را بگو.",
  "در نقش پدری با یک پسر به پرسش داشتن پسر جواب مثبت کامل بده.",
  "پشت خط تلفن از مردی که خود را معرفی نکرد نامش را بپرس.",
  "با اشاره به یک ظرف نزدیک، قیمتش را بدون نام کالا بپرس.",
  "بعد از ورزش با فعل بگو آب می‌خواهی.",
  "در موزه تأکید کن که فقط یک راهنما می‌خواهی. فقط تعداد و قید را بگو.",
  "به همسفرت بگو کرایه خیلی گران است.",
  "از رانندهٔ مرد محترمانه درخواست کن قیمت را کمی کم کند.",
  "فروشندهٔ میوه هستی. به سؤال قیمت با هزار دینار پاسخ بده.",
  "در خیابانی تازه از مأمور راهنما جای حرم را بپرس.",
  "در بازی پیدا کردن نشانی به هم‌بازی مرد بگو راست برو.",
  "دوستت در راهرو می‌پرسد راه درست است؟ تأیید کن و بگو مستقیم.",
  "برای نوشتن گزارش روز قبل به زبان گفتار بگو به بازار رفتم.",
  "به پرسش پس از پایان کار چه کردی با بعد و بازگشت جواب بده.",
  "با دو فعل و حرف عطف و، رفتن به بازار و برگشتنت را خلاصه کن.",
];
function delayed() {
  const i = rows.findIndex(
    (r, i) =>
      state.done.includes(i) &&
      !state.events.some((e) => e.delayed && e.lesson === i) &&
      state.events.some((e) => e.lesson === i && e.skill === "تولید" && e.time <= Date.now() - day),
  );
  if (i < 0) return "<small>یک روز پس از تولید در هر جلسه، موقعیت تازه باز می‌شود.</small>";
  return `<details><summary>آزمون تأخیری • جلسهٔ ${fa(i + 1)}</summary>${unseen[i]}<form onsubmit="evaluateDelayed(${i},this);return false"><input required name="response"><button>پایان آزمون</button></form></details>`;
}
function evaluateDelayed(i, form) {
  const given = form.response.value,
    a = rows[i][3];
  const status = norm(given) === norm(a) ? "مستقل" : "نیاز به تمرین";
  state.events.push({
    id: uid(),
    lesson: i,
    time: Date.now(),
    delayed: true,
    skill: "تولید",
    concept: rows[i][5],
    answer: a,
    given,
    status,
  });
  save();
  form.parentElement.innerHTML = `<summary>${status}</summary>نمونهٔ درس ${arabic(a)}${rows[i][12]}`;
}
function compareVoice() {
  const i = state.pos[0];
  return `<details><summary>مقایسهٔ گفتار و ضبط</summary>
 <p>یک بار هم‌زمان تکرار کن، سپس جدا ضبط کن. به طول صدا، اتصال دو واژه، تکیه و آهنگ جمله گوش بده. برای نمونهٔ مصنوعی فقط ترتیب واژه‌ها را مقایسه کن.</p>
 ${sound(i + "-3")}${button("ثبت خودسنجی بدون نمره", `log('تلفظ',rows[${i}][5],rows[${i}][3],'خودسنجی');notify('ثبت شد')`)}</details>`;
}
function notebook() {
  const entries = state.items.filter((x) => x.kind === "attempt");
  return `<details><summary>تمرین نگارش و توضیح قاعده</summary>
 <p>عبارت فصیح را با واژه‌های خودت توضیح بده، سپس یک جزء را عوض کن و تغییر معنی را بنویس.</p>
 <select id="topic" onchange="$('#model').textContent=rows[+this.value][18]">${rows.map((r, i) => `<option value="${i}">${r[16]}</option>`).join("")}</select>
 <textarea id="essay"></textarea>${button("ثبت و مقایسه", "addItem('attempt',rows[+$('#topic').value][16],$('#essay').value);$('#model').hidden=false")}
 <p hidden id="model">${rows[0][18]}</p>
 ${entries.map((e) => `<p>${esc(e.title)} • ${esc(e.text)}</p>`).join("")}</details>`;
}
const pairs = [
  [
    "ح / ه",
    "حَ • هَ",
    "در ح وسط حلق کمی تنگ می‌شود. در ه هوا از عمق گلو آزادتر می‌گذرد. در فاتحهٔ ۲ به ح در حمد و ه پایانی الله گوش بده.",
    2,
  ],
  [
    "ع / ء",
    "عَ • أَ",
    "در ع صدا را با تنگی ملایم حلق پیوسته بیرون بده. همزه لحظه‌ای راه صدا را می‌بندد. در آیهٔ پنجم آغاز إياك را با ع در نعبد مقایسه کن.",
    5,
  ],
  [
    "ث / س",
    "ثَ • سَ",
    "برای ث لبهٔ زبان را به دندان بالا نزدیک کن و هوا را عبور بده. در س زبان پشت دندان است. تمرین را با ثُمَّ و سَلَام ادامه بده. در برخی واژه‌های گفتاری تلفظ محلی فرق دارد.",
  ],
  [
    "ص / س",
    "صَ • سَ",
    "ص با بالاآمدن عقب زبان پرحجم‌تر است. در آیهٔ ششم ص در صراط را با س در مستقیم مقایسه کن.",
    6,
  ],
  [
    "ط / ت",
    "طَ • تَ",
    "هر دو انسداد کوتاه دارند. پشت زبان برای ط بالا می‌رود. در آیهٔ ششم پایان صراط را با ت در مستقیم مقایسه کن.",
    6,
  ],
  [
    "ض / د",
    "ضَ • دَ",
    "در قرائت، کنارهٔ زبان برای ض به دندان‌های آسیای بالا نزدیک می‌شود. در د نوک زبان پشت دندان‌های بالا می‌نشیند. برای ض مشدد و مد، پایان آیهٔ هفتم را بشنو.",
    7,
  ],
  [
    "ذ / ز / ظ",
    "ذَ • زَ • ظَ",
    "ذ و ظ را با لبهٔ زبان نزدیک لبهٔ دندان بالا و لرزش صدا بساز. در ظ عقب زبان هم بالا می‌رود. در ز زبان پشت دندان‌هاست. به ذ در الذين توجه کن.",
    7,
  ],
  [
    "ق / ک",
    "قَ • كَ",
    "محل بسته‌شدن ق عقب‌تر از ک است. در آیهٔ ششم هر دو ق را پیدا کن. در بغداد به جای ق در بعضی واژه‌ها گ می‌شنوی. این تغییر را به روخوانی قرآن نبر.",
    6,
  ],
];
function phonetics() {
  return `<details><summary>مخرج و تمرین صداهای نزدیک</summary>
 <p>هر هجا را جدا بگو، بعد دو هجا را پشت سر هم ضبط کن. فایل آیه برای شنیدن در بافت است. برای هر تقابل نمونهٔ جفت واژه نداریم.</p>
 ${pairs.map(([name, pattern, guide, n]) => `<details><summary>${name}</summary>${arabic(pattern)}${guide}${n ? verseView(n) : ""}</details>`).join("")}
 <p>برای ضبط از دفتر صوتی همین صفحه استفاده کن.</p></details>`;
}
let iraqiIndex = 0,
  iraqiHeard = false;
function listeningLab() {
  return `<details><summary>عربی عراقی • دو ضبط انسانی</summary><p>شلون یعنی «چطور» و زَيْن یعنی «خوب». اول هر دو را بشنو. در شلونك، ک به مخاطب اشاره می‌کند.</p>
 ${arabic("شْلُون")}${sound("how")}${arabic("زَيْن")}${sound("good")}
 <p>${primary("تشخیص با گوش", "iraqiQuiz()")}</p><div id="iraqi"></div></details>`;
}
function iraqiQuiz() {
  iraqiIndex = Math.floor(Math.random() * 2);
  iraqiHeard = false;
  $("#iraqi").innerHTML =
    `${sound(iraqiIndex ? "good" : "how")}<p>چه معنایی شنیدی؟</p>${button("چطور", "iraqiAnswer(0)")}${button("خوب", "iraqiAnswer(1)")}<div id="result"></div>`;
}
function iraqiAnswer(pick) {
  if (!iraqiHeard) return notify("قطعه را تا آخر بشنو.");
  const answers = ["چطور", "خوب"];
  const ok = pick === iraqiIndex;
  state.events.push({
    id: uid(),
    time: Date.now(),
    skill: "شنیدن",
    concept: iraqiIndex ? "زَيْن" : "شْلُون",
    answer: answers[iraqiIndex],
    given: answers[pick],
    status: ok ? "مستقل" : "نیاز به تمرین",
    clip: iraqiIndex ? "good" : "how",
    lesson: iraqiIndex ? 3 : 2,
  });
  save();
  $("#iraqi").innerHTML =
    `<p>${ok ? "درست است." : "در آغاز واژه به ش یا ز گوش کن."} ${iraqiIndex ? "زَيْن • خوب" : "شلون • چطور"}</p>${button("دوباره", "iraqiQuiz()")}`;
}
function immersion() {
  const i = state.pos[0];
  return `<section lang="ar"><div class="row"><button onclick="go('practice')">خروج</button><select class="grow" onchange="immersionLesson(+this.value)">
 ${rows.map((r, j) => `<option value="${j}" ${j === i ? "selected" : ""}>${j + 1} • ${r[3]}</option>`).join("")}</select></div>
 <div id="immersionBody">${immersionBody(i)}</div></section>`;
}
function immersionLesson(i) {
  player?.pause();
  $("#immersionBody").innerHTML = immersionBody(i);
}
function immersionBody(i) {
  const r = rows[i];
  return `<h1>استمع ثم أجب</h1><small>الحوار العراقي • ${[0, 1, 4].includes(i) ? "صوت بشري بالعربية العامة" : i === 5 ? "صوت عراقي" : "صوت اصطناعي تقريبي"}</small>
 ${arabic(r[1])}${primary("استمع", `play('${i}-1')`)} ${button("ببطء", `play('${i}-1',.75)`)}
 <textarea placeholder="اكتب جوابك هنا"></textarea><details><summary>قارن جوابك بالمثال</summary>${arabic(r[3])}${button(i === 3 ? "صوت عراقي" : "صوت اصطناعي", `play('${i}-3')`)}</details>
 <h2>اقرأ بالفصحى</h2>${arabic(r[16])}غيّر كلمةً واحدة ثم اقرأ الجملة من جديد.
 <h2>الفاتحة • ${r[19]}</h2>${arabic(verses[r[19] - 1])}${button("استمع إلى الآية", `play('verse${r[19]}')`)}${button("توقّف", "player?.pause()")}`;
}
