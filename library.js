const excerpts = [
  [
    15,
    "فليقل خيرا أو ليصمت",
    "پس سخن نیک بگوید یا خاموش بماند.",
    "أو دو انتخاب می‌دهد. لام در لیصمت از دیگری می‌خواهد سکوت کند. قبل از گفت‌وگو در انتخاب سخن درنگ کن.",
    "أو",
    "یا",
  ],
  [
    36,
    "ومن سلك طريقا يلتمس فيه علما",
    "و هر کس راهی بپیماید که در آن دانشی می‌جوید…",
    "من اینجا شخص نامعین را معرفی می‌کند. فيه به راه برمی‌گردد. علما خواستهٔ جوینده است. ادامهٔ شرط در مأخذ آمده است.",
    "علما",
    "دانشی",
  ],
  [
    12,
    "من حسن إسلام المرء تركه ما لا يعنيه",
    "از نیکویی اسلام آدمی این است که آنچه به او مربوط نیست واگذارد.",
    "مِن در آغاز از بخشی از یک مجموعه خبر می‌دهد. ه در تركه به المرء برمی‌گردد. فرقش را با من در نقل هفتهٔ دوم ببین.",
    "تركه",
    "واگذاشتن او",
  ],
  [
    1,
    "إنما الأعمال بالنيات",
    "ارزش کارها به نیت‌هاست.",
    "إنما دایرهٔ سخن را محدود می‌کند. اعمال جمع عمل است. در ادامهٔ حدیث، مهاجرت با دو انگیزه مقایسه می‌شود.",
    "الأعمال",
    "کارها",
  ],
];
const rootNotes = [
  [
    "ک ت ب",
    "كَتَبَ، كِتَاب، كَاتِب، مَكْتَب، مَكْتُوب",
    "نوشتن، کتاب، نویسنده، دفتر، نوشته",
    "در كَتَبَ الرِّسالةَ مفعول نامه است. كاتب در فارسی گاه منشی است. در قرآن ۲:۲۸۲ کاتب در بافت ثبت بدهی آمده است.",
  ],
  [
    "ع ل م",
    "عَلِمَ، عِلْم، عَالِم، عَلَّمَ، مُعَلِّم",
    "دانست، دانش، داننده، یاد داد، آموزگار",
    "عَلِمَ الخَبَرَ یعنی خبر را دانست. در ۹۶:۴ فعل آموزش دادن را با ابزار قلم ببین. عالم بدون حرکت می‌تواند جهان یا داننده باشد.",
  ],
  [
    "ر ح م",
    "رَحِمَ، رَحْمَة، رَحِيم، رَحْمَٰن",
    "رحم کرد، مهربانی، مهربان، بخشنده",
    "رحمت را در ۷:۱۵۶ با دو وصف فاتحه مقایسه کن. در فارسی رحم گاهی به بخشش در برابر مجازات محدود می‌شود.",
  ],
  [
    "ذ ه ب",
    "ذَهَبَ، ذَهَاب، ذَاهِب",
    "رفت، رفتن، رونده",
    "ذَهَبَ إلى البيت یعنی به خانه رفت. متضاد بافتی رَجَعَ است. راح معادل گفتاری این کاربرد و از خانوادهٔ ر و ح است. ذَهَب اسم به معنای طلا هم هست.",
  ],
];
function excerptView(k) {
  const [id, t, m, n] = excerpts[k];
  return `<small>اربعین نووی • سدهٔ هفتم هجری • گزیدهٔ حدیث ${fa(id)}</small>${arabic(t)}<p>${m}</p>${n}<p><a href="https://sunnah.com/nawawi40:${id}" target="_blank" rel="noreferrer">جایگاه نقل در مجموعه</a></p>`;
}
function weekly(i) {
  const k = Math.floor(i / 6),
    [root, forms, mean, note] = rootNotes[k];
  return `<details ${i % 6 === 0 ? "open" : ""}><summary>سه دقیقه ریشه • ${root}</summary>${arabic(forms)}${mean}<p>${note}</p></details>
 <details ${i % 6 === 5 ? "open" : ""}><summary>خواندن متن دینی</summary>${excerptView(k)}</details>`;
}
function addItem(kind, title, text) {
  if (!title.trim() || !text.trim()) return notify("هر دو بخش را کامل کن.");
  if (state.items.some((x) => x.kind === kind && x.title === title && x.text === text))
    return notify("قبلاً ذخیره شده است.");
  state.items.push({ id: uid(), kind, title, text });
  save();
  if (durable) notify("ذخیره شد");
}
function books() {
  return [
    ...verses.map((text, j) => ({ title: "فاتحه • " + fa(j + 1), text, verse: j + 1 })),
    ...excerpts.map((r, k) => ({ title: "اربعین • " + fa(r[0]), text: r[1], excerpt: k })),
    ...state.items.filter((x) => x.kind === "book"),
    ...(state.pack?.books || []),
  ];
}
let current = 0,
  mode = 1,
  chunk = 0;
function dictionary() {
  const entries = [];
  rows.forEach((r, i) => {
    const ref = "لِسان • جلسهٔ " + fa(i + 1);
    entries.push(
      [r[3], r[5], r[6], ref],
      [r[16], r[17], r[18], ref],
      [verses[r[19] - 1].split(" ")[r[20]], r[21], r[22], "فاتحه • " + fa(r[19])],
    );
  });
  excerpts.forEach((r) => entries.push([r[4], r[5], r[3], "اربعین • " + fa(r[0])]));
  rootNotes.forEach(([root, forms, mean, note]) =>
    forms
      .split("، ")
      .forEach((form, i) =>
        entries.push([
          form,
          mean.split("، ")[i],
          root + " • " + forms + " • " + note,
          "لِسان • خانوادهٔ واژه",
        ]),
      ),
  );
  state.items
    .filter((x) => x.kind === "card")
    .forEach((x) => entries.push([x.title, x.text, "", "فرهنگ من"]));
  return entries;
}
function lookup(term) {
  const results = dictionary().filter((e) => norm(e[0]) === norm(term));
  return results.length
    ? results
        .map((e) => `<p><b>${esc(e[1])}</b> • ${esc(e[2])}<br><small>${esc(e[3])}</small></p>`)
        .join("")
    : "برای این صورت مدخل آماده نداریم.";
}
function search(term) {
  const matches = dictionary().filter((e) => norm(e.join(" ")).includes(norm(term)));
  $("#matches").innerHTML = term
    ? matches
        .slice(0, 40)
        .map(
          (e) =>
            `<details><summary>${esc(e[0])}　·　${esc(e[1])}</summary>${esc(e[2])}<br>${esc(e[3])}</details>`,
        )
        .join("") || "مدخلی پیدا نشد."
    : "";
}
function library() {
  return `<h1>کتابخانه</h1><input style="width:100%" type="search" placeholder="جست‌وجوی واژه، معنی یا ریشه" oninput="search(this.value)"><div id="matches"></div>
 <details><summary>ورود متن یا کتاب</summary><p>متن ساده، EPUB بدون قفل یا PDF متنی تا ۱۰ مگابایت. تصویر اسکن‌شده خوانده نمی‌شود. ترتیب سطر و اعراب PDF را با اصل مقابله کن.</p>
 <input type="file" accept=".txt,.epub,.pdf" onchange="loadBook(this.files[0])"><p id="loading"></p>
 <form onsubmit="addItem('book',this.bookTitle.value,this.bodyText.value);go('library');return false"><input id="bookTitle" name="bookTitle" placeholder="نام متن" required><textarea name="bodyText" id="bodyText" maxlength="800000" required placeholder="متن را اینجا وارد کن"></textarea><button>ذخیره</button></form></details>
 <section><h2>متن‌ها</h2>${books()
   .map(
     (book, i) =>
       `<div class="line"><span class="grow">${esc(book.title)}</span>${button("مطالعه", `current=${i};chunk=0;go('reader')`)}</div>`,
   )
   .join("")}</section>
 <section><h2>نشانک‌ها و یادداشت‌ها</h2>${
   state.items
     .filter((x) => ["note", "mark", "card"].includes(x.kind))
     .map((x) => `<p>${esc(x.title)}　·　${esc(x.text)}</p>`)
     .join("") || "در متن روی واژه بزن."
 }</section>
 ${workshops()}`;
}
async function loadBook(file) {
  if (!file) return;
  const status = $("#loading");
  status.textContent = "در حال استخراج روی دستگاه…";
  try {
    if (file.size > 10485760) throw Error();
    let text = "";
    if (/\.pdf$/i.test(file.name)) {
      const pdf = await import(data["pdf.min.mjs"]);
      pdf.GlobalWorkerOptions.workerSrc = data["pdf.worker.min.mjs"];
      const doc = await pdf.getDocument({
        data: await file.arrayBuffer(),
        isEvalSupported: false,
        useWorkerFetch: false,
      }).promise;
      for (let i = 1; i <= doc.numPages && text.length < 800000; i++) {
        const page = await doc.getPage(i);
        text += (await page.getTextContent()).items.map((t) => t.str).join(" ") + "\n";
      }
      await doc.destroy();
    } else if (/\.epub$/i.test(file.name)) {
      let total = 0;
      const files = fflate.unzipSync(new Uint8Array(await file.arrayBuffer()), {
        filter: (f) => {
          if (!/\.(xml|opf|x?html?)$/i.test(f.name)) return false;
          total += f.originalSize;
          if (total > 16000000) throw Error();
          return true;
        },
      });
      const xml = (p) => new DOMParser().parseFromString(fflate.strFromU8(files[p]), "application/xml");
      const path = xml("META-INF/container.xml").querySelector("rootfile").getAttribute("full-path");
      const opf = xml(path);
      for (const ref of opf.querySelectorAll("itemref")) {
        const item = [...opf.querySelectorAll("item")].find((t) => t.id === ref.getAttribute("idref"));
        const url = new URL(item.getAttribute("href"), "https://book.invalid/" + path);
        const doc = xml(decodeURIComponent(url.pathname.slice(1)));
        doc.querySelectorAll("script,style").forEach((t) => t.remove());
        doc.querySelectorAll("p,br,div,h1,h2").forEach((t) => t.append("\n"));
        text += (doc.querySelector("body")?.textContent || "") + "\n";
      }
    } else text = await file.text();
    if (!text.trim()) throw Error();
    $("#bookTitle").value = file.name;
    $("#bodyText").value = text.slice(0, 800000);
    status.textContent =
      text.length > 800000
        ? "فقط ۸۰۰ هزار نویسهٔ اول وارد شد."
        : "متن استخراج شد. پس از بررسی ذخیره کن.";
  } catch {
    status.textContent =
      "استخراج نشد. حجم، قفل، اسکن یا قالب فایل را بررسی کن. می‌توانی متن را بچسبانی.";
  }
}
function tokens(book) {
  return book.text.trim().split(/\s+/);
}
function clean(t) {
  return t.replace(/[،؛؟!.,:«»()]/g, "");
}
function reader() {
  const b = books()[current],
    all = tokens(b);
  const known = new Set(
    queue()
      .filter((c) => c.level > 0)
      .flatMap((c) => [norm(c.answer), norm(c.concept)]),
  );
  const count = all.filter((t) => known.has(norm(clean(t)))).length;
  const part = all.slice(chunk * 100, chunk * 100 + 100);
  const obstacles = all.filter((t) => /^(ال|و|ب|ل)|[ةه]$/.test(norm(t))).slice(0, 3);
  return `${button("کتابخانه", "go('library')")}<section><h1>${esc(b.title)}</h1>
 <small>صورت‌های مستقل آشنا • ${fa(Math.round((100 * count) / all.length))}٪ از ${fa(all.length)} واژه. فهم جمله جدا سنجیده می‌شود.</small>
 <p>${obstacles.length ? "در «" + esc(obstacles.join("، ")) + "» مرز حرف پیوسته، تعریف یا پایان اسم را بررسی کن." : ""}</p>
 <div class="row">${["کمک کامل", "لمس واژه", "متن اصلی"].map((t, i) => button(t, `mode=${i};go('reader')`, mode === i ? "active" : "")).join("")}</div>
 <p lang="ar">${mode === 2 ? arabic(b.verse ? b.text : part.join(" ")) : part.map((t, i) => button(t, `selectWord(${i})`, "word") + (mode === 0 ? `<small>${esc(dictionary().find((e) => norm(e[0]) === norm(clean(t)))?.[1] || "")}</small> ` : " ")).join("")}</p>
 ${chunk ? button("بخش قبل", "chunk--;go('reader')") : ""}${all.length > (chunk + 1) * 100 ? button("بخش بعد", "chunk++;go('reader')") : ""}
 <div id="selected"></div>
 ${b.verse ? sound("verse" + b.verse) + `<details><summary>برگردان آموزشی</summary>${translations[b.verse - 1]}</details>${button("افزودن به مرور حفظ", `addItem('card','${b.title}','${b.text}')`)}` : ""}
 ${b.excerpt != null ? excerptView(b.excerpt) : ""}
 <p><textarea id="note" placeholder="یادداشت این متن"></textarea>${button("ثبت یادداشت", "addItem('note',books()[current].title,$('#note').value);$('#note').value=''")}</p></section>`;
}
function selectWord(i) {
  const book = books()[current],
    term = clean(tokens(book)[chunk * 100 + i]);
  $("#selected").innerHTML = `<div class="focus">${arabic(term)}${lookup(term)}
 ${button("نشانک", `addItem('mark',books()[current].title,${JSON.stringify(term)})`)}
 <form onsubmit="addCard(this);return false"><input name="front" type="hidden" value="${esc(term)}"><input name="back" placeholder="معنی در این بافت" required><button>کارت بساز</button></form></div>`;
}
const labs = [
  [
    "غنه و وقف",
    "در نّ و مّ مشدد، صدا دو حرکت از بینی امتداد دارد. در ثُمَّ اول ثُ کوتاه است، زمان نگه داشتن م را از آن جدا کن. در إِنَّ همین کار را با ن انجام بده.",
    "ثُمَّ • إِنَّ",
    "در إِنَّمَا کشش بینی روی کدام حرف است؟",
    "نون مشدد. الف آخر کشش دهانی دارد. برای وقف در آخر آیهٔ دوم فاتحه به صدای پایانی گوش کن، سپس آیهٔ بعدی را از ابتدا بخوان.",
  ],
  [
    "نون و میم ساکن",
    "پس از ن ساکن اگر ب بیاید در قرائت حفص، ن به میم پنهان با غنه تبدیل می‌شود. اگر ع بیاید ن را آشکار بخوان. میم ساکن پیش از ب نیز اخفای شفوی دارد.",
    "مِنْ بَعْدِ • مِنْ عِنْدِ",
    "در مِنْ بَيْتٍ چه چیزی تغییر می‌کند؟",
    "ن ساکن پیش از ب، اقلاب می‌شود. در هُمْ بِـ از قبل م داریم، پس حکم اخفای شفوی است. مثال‌ها تمرین آوایی‌اند.",
  ],
  [
    "تغییر نقش و اعراب",
    "در جملهٔ فعلی، ضمه اغلب نشانهٔ فاعل و فتحه نشانهٔ مفعول مفرد است. ترتیب همیشه کافی نیست.",
    "زَارَ عَلِيٌّ خَالِدًا • زَارَ عَلِيًّا خَالِدٌ",
    "در قَابَلَ خَالِدًا عَلِيٌّ چه کسی ملاقات کرد؟",
    "علی فاعل است. حالا مفعول را اول بیاور و حرکت هر دو اسم را حفظ کن.",
  ],
  [
    "نواسخ و زمان",
    "در خبر ساده هر دو رکن مرفوع‌اند. إنّ اسم را منصوب می‌کند. كان زمان گذشته می‌آورد و خبر را منصوب می‌کند.",
    "إِنَّ الْبَيْتَ قَرِيبٌ • كَانَ الْبَيْتُ قَرِيبًا",
    "الطريقُ طويلٌ را با كان بازسازی کن.",
    "كَانَ الطَّرِيقُ طَوِيلًا. اگر به جای آن إنّ بیاوری، الطريقَ و طويلٌ می‌خوانی.",
  ],
  [
    "فعل معتل در شرط",
    "در شرط با إنْ، فعل مضارع شرط و جواب مجزوم می‌شوند. در فعل پایان‌معتل حرف آخر می‌افتد. يَدْعُو در حالت جزم يَدْعُ است.",
    "إِنْ تَكْتُبْ أَقْرَأْ • لَمْ يَدْعُ",
    "اگر فعل تَمْشِي بعد از لَمْ بیاید چه می‌ماند؟",
    "لَمْ تَمْشِ یعنی راه نرفتی. ی حذف می‌شود و کسره می‌ماند. در متن بی‌حرکت لم تمش دنبال همین نشانه باش.",
  ],
  [
    "سند، متن و نقل",
    "در مثال آموزشی زیر ابتدا ناقل‌ها و بعد گفته می‌آیند. عن میان نام‌ها مسیر نقل را نشان می‌دهد. پس از قال آخر به متن توجه کن.",
    "عن زيد عن خالد قال العلم نور",
    "استعاره در کدام بخش است؟ عبارت را بدون تصویر بازگو کن.",
    "علم نور است در متن آمده است. در خوانش بلاغی رایج این ترکیب تشبیه بلیغ است، زیرا دو طرف حاضرند. بازگویی ممکن «دانش راه را نشان می‌دهد» است. این مثال ساختهٔ آموزشی است.",
  ],
  [
    "حذف و تقدیم",
    "در پاسخ کوتاه، بخش قابل بازیابی از سؤال کنار می‌رود. تقدیم در بافت تقابل می‌تواند توجه را به یک جزء ببرد.",
    "مَنْ جَاءَ؟ عَلِيٌّ • الْكِتَابَ قَرَأْتُ",
    "در مَاذَا قَرَأْتَ؟ كِتَابًا چرا فتحه مانده؟",
    "فعل قرأتُ از پاسخ حذف شده و کتاباً مفعول آن است. برای تأکید در برابر روزنامه بگو الكتابَ قرأتُ لا الصحيفةَ.",
  ],
  [
    "زمان و شاهد واژه",
    "در متن قرآن سدهٔ هفتم میلادی، کتاب در ۲:۲ با اشاره همراه است. در ۲۷:۲۹ سیاق دریافت نوشته، معنی نامه را تقویت می‌کند. این دو شاهد برای تعیین اولین کاربرد کافی نیستند.",
    "كتاب • كاتب • مكتوب",
    "آیا با دیدن کتاب در فارسی و عربی می‌توان نیای مشترک نتیجه گرفت؟",
    "خیر. وام‌گیری و وراثت دو فرض متفاوت‌اند. برای مقایسه باید صورت تاریخ‌دار، مسیر تماس و تناظر آوایی منظم را ثبت کنی. برای شکل‌های عبری و آرامی در این بسته شواهد مقابله‌شده نداریم.",
  ],
];
function workshops() {
  return `<h2>پس از ماه اول • کارگاه‌های خودسنجی</h2>${labs.map(([title, text, example, task, answer], i) => `<details><summary>${title}</summary><p>${text}</p>${arabic(example)}${task}<textarea placeholder="پاسخت را با دلیل بنویس"></textarea><details><summary>مقایسه با پاسخ</summary>${answer}</details>${button("مرور دوباره", `addItem('card',labs[${i}][3],labs[${i}][4])`)}</details>`).join("")}`;
}
function settings() {
  return `<h1>تنظیمات</h1><section><div class="row">
 ${button(state.dark ? "روشن" : "تاریک", "state.dark=!state.dark;go(page)")}
 ${button("قلم بزرگ‌تر", "state.font=Math.min(24,state.font+1);go(page)")}
 ${button("قلم کوچک‌تر", "state.font=Math.max(14,state.font-1);go(page)")}
 ${button(state.phon ? "خاموش کردن آوانویسی" : "روشن کردن آوانویسی", "state.phon=!state.phon;go(page)")}</div>
 <h2>زمان پیشنهادی • دقیقه</h2>
 ${tracks.map((t, i) => `<label class="line"><span class="grow">${t}</span><input type="number" min="1" max="180" value="${state.times[i]}" onchange="if(this.checkValidity()&&this.value){state.times[${i}]=+this.value;save()}else this.value=state.times[${i}]"></label>`).join("")}
 <label class="line">یادآور در صفحهٔ باز<input type="time" value="${esc(state.reminder || "")}" onchange="state.reminder=this.value;save()"></label></section>
 <section><h2>انتقال بین دستگاه‌ها</h2><p>درس، یادداشت و مرور را در یک فایل بگیر. ضبط‌ها روی همین دستگاه می‌مانند. پیش از جابه‌جایی فایل برنامه یا پاک کردن حافظهٔ مرورگر، خروجی بگیر.</p>
 ${primary("دریافت پشتیبان", "backup()")}<p>پیش‌نمایش بازیابی</p><input type="file" accept=".json" onchange="preview(this.files[0])"><div id="restore"></div></section>`;
}
function backup() {
  const { events, done, pos, items, started } = state;
  const file = { version: 1, events, done, pos, started, items: items.filter((x) => x.kind !== "clip") };
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([JSON.stringify(file)], { type: "application/json" }));
  a.download = "Lisan-" + Date.now() + ".json";
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
const validIndex = (i, n) => Number.isInteger(i) && i >= 0 && i < n;
const strings = (...values) => values.every((x) => typeof x === "string");
function validFile(b) {
  return (
    b.version === 1 &&
    Number.isFinite(b.started) &&
    Array.isArray(b.pos) &&
    b.pos.length === 2 &&
    validIndex(b.pos[0], rows.length) &&
    validIndex(b.pos[1], steps.length) &&
    Array.isArray(b.done) &&
    b.done.every((i) => validIndex(i, rows.length)) &&
    Array.isArray(b.events) &&
    b.events.every(
      (e) =>
        strings(e.id, e.skill, e.concept, e.answer, e.status, e.given) &&
        [undefined, "how", "good"].includes(e.clip) &&
        Number.isFinite(e.time) &&
        (e.lesson === undefined ? e.skill === "شناخت" : validIndex(e.lesson, rows.length)),
    ) &&
    Array.isArray(b.items) &&
    b.items.every(
      (x) =>
        strings(x.id, x.title, x.text) && ["mark", "card", "note", "book", "attempt"].includes(x.kind),
    )
  );
}
let pending;
async function preview(file) {
  pending = null;
  const target = $("#restore");
  try {
    const b = JSON.parse(await file.text());
    if (!validFile(b)) throw Error();
    const newer = (old, other) => {
      const ids = new Map(old.map((e) => [e.id, JSON.stringify(e)]));
      return other.filter((e) => {
        const value = JSON.stringify(e);
        if (ids.has(e.id)) {
          if (ids.get(e.id) !== value) throw Error();
          return false;
        }
        ids.set(e.id, value);
        return true;
      });
    };
    const events = newer(state.events, b.events),
      items = newer(state.items, b.items);
    const done = [...new Set([...state.done, ...b.done])];
    pending = { events, items, done, pos: b.pos, started: b.started };
    target.innerHTML = `<p>${fa(events.length)} پاسخ و ${fa(items.length)} مورد تازه • ${fa(done.length)} جلسه پس از ادغام. موارد یکسان رد می‌شوند.</p>
 <p>این دستگاه • جلسهٔ ${fa(state.pos[0] + 1)}، مرحلهٔ ${fa(state.pos[1] + 1)}<br>فایل • جلسهٔ ${fa(b.pos[0] + 1)}، مرحلهٔ ${fa(b.pos[1] + 1)}</p>
 ${button("ادغام و حفظ جای فعلی", "merge(false)")}${button("ادغام و ادامه از فایل", "merge(true)")}`;
  } catch {
    target.textContent = "قالب نامعتبر یا تعارض شناسه‌ها. سوابق فعلی حفظ شد.";
  }
}
function commit(next) {
  try {
    localStorage.setItem(key, JSON.stringify(next));
    state = next;
    go(page);
    notify("ذخیره شد");
  } catch {
    notify("فضای ذخیره کافی نیست. نسخهٔ قبلی حفظ شد.");
  }
}
function merge(usePosition) {
  if (!pending) return;
  const b = pending;
  pending = null;
  commit({
    ...state,
    started: Math.min(state.started, b.started),
    pos: usePosition ? b.pos : state.pos,
    events: state.events.concat(b.events),
    items: state.items.concat(b.items),
    done: b.done,
  });
}
async function updatePack(file) {
  try {
    const p = JSON.parse(await file.text());
    if (
      !Number.isSafeInteger(p.version) ||
      p.version < 1 ||
      p.version <= (state.pack?.version || 0) ||
      !Array.isArray(p.books) ||
      !p.books.length
    )
      throw Error();
    for (const book of p.books) {
      if (
        !strings(book.title, book.text, book.source, book.license) ||
        !book.text.trim() ||
        !book.title.trim() ||
        !book.source.trim() ||
        !book.license.trim()
      )
        throw Error();
    }
    const books = p.books.map(({ title, text, source, license }) => ({
      title: title + " • " + source + " • " + license,
      text,
    }));
    if (
      confirm("جایگزینی بستهٔ مطالعاتی با نسخهٔ " + p.version + " شامل " + books.length + " متن مجاز؟")
    )
      commit({ ...state, previous: state.pack || null, pack: { version: p.version, books } });
  } catch {
    notify("بسته نامعتبر یا تکراری است.");
  }
}
function sources() {
  return `<h1>منابع و بسته‌ها</h1>
 <section><h2>بازبینی هفتگی</h2>آخرین بررسی شخصی • ${state.checked ? new Date(state.checked).toLocaleDateString("fa-IR") : "ثبت نشده"}<p>${button("امروز منابع را بررسی کردم", "state.checked=Date.now();go(page)")}</p>
 <details><summary>متن و صوت فاتحه</summary>
 <a href="https://tanzil.net/" target="_blank" rel="noreferrer">Tanzil Project</a> • عثمانی ۱٫۱ • فاتحه ۱–۷ • متن کامل بدون تغییر. معنی و نکته‌ها تألیفی‌اند. برای مقابلهٔ نقش‌های نحوی به <a href="https://corpus.quran.com/treebank.jsp?chapter=1&verse=1">پیکرهٔ قرآن</a> مراجعه کن.
 <p><a href="https://commons.wikimedia.org/wiki/File:Chapter_1,_Al-Fatiha_(Murattal)_-_Recitation_of_the_Holy_Qur%27an.mp3">Atcovi • ترتیل • CC0</a> • برش و تبدیل کیفیت. مرزهای ثانیه از مبدأ به ترتیب آیه</p><p dir="ltr">7.2 – 13.9 – 19.9 – 24.8 – 29.6 – 36.8 – 43.4 – 58.77</p>تقسیم بر پایهٔ مکث و مقابلهٔ ماشینی. آموزش بر مبنای حفص است. روایت این ضبط و مرز تک‌واژه‌ها تأیید تخصصی نشده است.
 <pre dir="ltr">${esc(data.q.slice(7).join("\n"))}</pre></details>
 <details><summary>گفتار • سطح آغازین</summary>
 <p>لِسان ۱، هفته‌های ۱ تا ۴، مثال‌ها و برگردان‌های تألیفی برای استفادهٔ شخصی. بازبینی بومی بغداد انجام نشده است. در هر جلسه قطعهٔ اول تمام عبارت طرف مقابل و قطعهٔ دوم تمام عبارت هدف است.</p>
 <p><a href="https://commons.wikimedia.org/wiki/File:Ar-سلام.ogg">۱ • سلام • Nhaily Mustapha, Vion Nicolas</a> • <a href="https://creativecommons.org/licenses/by/3.0/us/">CC BY 3.0 US</a></p>
 <p><a href="https://commons.wikimedia.org/wiki/File:Ar-أهلا.oga">۲ • أهلا • TwoThirty • دامنهٔ عمومی</a></p>
 <p><a href="https://commons.wikimedia.org/wiki/File:Ar-شُكْرًا.ogg">۵ • شكراً • 雞雞</a> • <a href="https://creativecommons.org/licenses/by-sa/4.0/">CC BY-SA 4.0</a></p>
 <p>Al-jahbaḏ، Lingua Libre، عربی عراقی، <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a> • <a href="https://commons.wikimedia.org/wiki/File:LL-Q56232_(acm)-Al-jahbaḏ-شلون.wav">شلون</a> در جلسهٔ ۳ و <a href="https://commons.wikimedia.org/wiki/File:LL-Q56232_(acm)-Al-jahbaḏ-زَيْن(plain).wav">زَيْن</a> در جلسه‌های ۴ و ۶. خاستگاه شهری احراز نشده است.</p>هر پنج قطعهٔ انسانی کامل و بدون تغییرند. سایر نمونه‌های مکالمه تولید محلی با <a href="https://huggingface.co/rhasspy/piper-voices/tree/main/ar/ar_JO/kareem/medium">Piper Kareem اردنی</a> هستند و ممکن است تلفظ بغدادی را اشتباه بخوانند.</details>
 <details><summary>متن کلاسیک و شواهد</summary>گزیده‌های کوتاه از اصل کهن اربعین نووی با املای آموزشی، در دامنهٔ عمومی. شماره و پیوند هر حدیث در کتابخانه آمده است. مقابلهٔ نسخه‌ها و داوری سندی انجام نشده است. نکته‌های دستور و کارگاه‌ها تألیفی و بازبینی‌نشده‌اند.</details></section>
 <section><h2>بستهٔ مطالعاتی ماهانه • ${fa(state.pack?.version || 0)}</h2>
 فقط متنی را وارد کن که اجازهٔ استفاده‌اش را داری. فایل محلی JSON با شمارهٔ نسخهٔ بزرگ‌تر و فهرست کتاب‌ها پذیرفته می‌شود.
 <pre dir="ltr">{"version":1,"books":[{"title":"نام","text":"متن","source":"مأخذ","license":"مجوز"}]}</pre>
 <input type="file" accept=".json" onchange="updatePack(this.files[0])">
 ${state.pack ? button("بازگشت به بستهٔ پیشین", "commit({...state,pack:state.previous,previous:null})") : ""}</section>`;
}
let reminded = "";
setInterval(() => {
  const now = new Date();
  if (state.reminder === now.toTimeString().slice(0, 5) && reminded !== now.toDateString()) {
    reminded = now.toDateString();
    notify("وقت مرور امروز لِسان است.");
  }
}, 15000);
go("home");
