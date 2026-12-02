/* =====================================================================
   Edu — غرفة المكتبة التفاعلية + جوائز القراءة (واجهة الطالب)
   - أرفف خشبية حقيقية بأظهر كتب متحركة، أمين مكتبة ينصح، أجواء (نافذة/مصباح/غبار).
   - جوائز: نقاط XP، مستويات، سلسلة أيام، هدف يومي + صندوق كنز، أوسمة، أختام، شهادات.
   - طبقة إضافية: لا تغيّر أي وظيفة في library.js / reader.js (تتصل بهما عبر
     EduLibrary.onPaint والأحداث edu:read-open / edu:read-page / edu:read-close).
   - التقدم يُحفظ على جهاز الطالب (localStorage) لكل حساب؛ لا يمس قاعدة البيانات.
   ===================================================================== */
(function () {
  "use strict";
  var L = window.EduLibrary, C = window.EduCore;
  if (!L || !C) return;
  var esc = C.esc;

  /* ===================== بيانات ثابتة ===================== */
  var TIPS = [
    "اقرأ ٥ صفحات كل يوم فقط، وستنهي أكثر من ١٠ كتب في السنة. الاستمرار أهم من السرعة.",
    "اختر مكانًا هادئًا ومضاءً جيدًا، وضع هاتفك بعيدًا. عقلك يحب التركيز.",
    "بعد كل فصل، أغلق الكتاب وقل بصوتك ما فهمته بكلماتك. هذه أسرع طريقة للحفظ.",
    "لا تقف طويلًا عند كلمة صعبة؛ خمّن معناها من السياق، ثم ارجع إليها في النهاية.",
    "حدّد وقتًا ثابتًا للقراءة كل يوم، مثل ربع ساعة قبل النوم. العادة تصنع القارئ.",
    "اقرأ بعين المسافر الفضولي: ما الجديد الذي تعلمته اليوم؟ اكتبه في جملة واحدة.",
    "نوّع قراءتك بين العلوم واللغة والتاريخ؛ المعرفة تتصل ببعضها وتقوّي بعضها.",
    "إن شعرت بالملل فخذ استراحة ٥ دقائق ثم عد؛ الدماغ يستوعب أفضل على دفعات قصيرة.",
    "شارك صديقك بما قرأت. من يشرح فكرة لغيره يفهمها مرتين.",
    "ضع علامة عند الصفحة التي توقفت عندها لتكمل من نفس المكان بسهولة.",
    "اقرأ العنوان والمقدمة أولًا لتعرف الخريطة قبل أن تبدأ الرحلة.",
    "الأسئلة تُقوّي الفهم: اسأل نفسك «لماذا؟» و«كيف؟» أثناء القراءة.",
    "قراءة نصف ساعة قبل النوم بدل الشاشات تساعدك على نوم أهدأ وذاكرة أقوى.",
    "ابدأ بكتاب يشدّك حتى لو كان صغيرًا. إنهاء كتاب يمنحك حماسًا لكتاب بعده.",
    "الصبر مفتاح الفهم؛ الصفحة الصعبة اليوم ستصبح سهلة غدًا مع التكرار.",
    "لخّص كل كتاب في ٣ أسطر: الفكرة الكبرى، أهم معلومة، وماذا ستفعل بها.",
    "حين تقرأ بصوت منخفض تتحسن لغتك ونطقك وتتذكر أكثر.",
    "كل كتاب تنهيه يضيف ختمًا جديدًا إلى مجموعتك. اجمعها كلها!",
    "اجعل هدفك صغيرًا وواضحًا اليوم، فالأهداف الصغيرة تُنجَز، والكبيرة تُؤجَّل."
  ];
  var QUOTES = [
    "﴿ اقْرَأْ بِاسْمِ رَبِّكَ الَّذِي خَلَقَ ﴾",
    "«وخيرُ جليسٍ في الزمانِ كتابُ» — أبو الطيب المتنبي",
    "القراءة غذاء العقل، فلا تجعله جائعًا.",
    "كتاب واحد في اليوم يفتح لك عالمًا جديدًا."
  ];
  var LEVELS = [
    [0, "قارئ مبتدئ"], [60, "قارئ نشيط"], [160, "محب الكتب"], [320, "دودة الكتب"],
    [550, "باحث صغير"], [850, "عالِم المكتبة"], [1250, "حكيم المكتبة"], [1900, "أمير القرّاء"]
  ];
  var DAILY_GOAL = 5, DWELL_MS = 6000;
  var BADGES = [
    ["first_page", "📖", "أول خطوة", "قرأت أول صفحة", function (r) { return r.pages >= 1; }],
    ["page_25", "📚", "قارئ نشيط", "٢٥ صفحة", function (r) { return r.pages >= 25; }],
    ["page_100", "💯", "مئة صفحة", "١٠٠ صفحة", function (r) { return r.pages >= 100; }],
    ["page_500", "🏃", "ماراثون القراءة", "٥٠٠ صفحة", function (r) { return r.pages >= 500; }],
    ["book_1", "🏁", "أنهيت كتابًا", "أنهِ كتابًا كاملًا", function (r) { return doneCount(r) >= 1; }],
    ["book_3", "🥉", "ثلاثة كتب", "أنهِ ٣ كتب", function (r) { return doneCount(r) >= 3; }],
    ["book_10", "🥇", "رفّ كامل", "أنهِ ١٠ كتب", function (r) { return doneCount(r) >= 10; }],
    ["streak_3", "🔥", "٣ أيام متتالية", "اقرأ ٣ أيام وراء بعض", function (r) { return r.best >= 3; }],
    ["streak_7", "🌟", "أسبوع التميّز", "اقرأ ٧ أيام متتالية", function (r) { return r.best >= 7; }],
    ["streak_30", "👑", "شهر الإصرار", "اقرأ ٣٠ يومًا متتالية", function (r) { return r.best >= 30; }],
    ["goal_1", "🎯", "هدف اليوم", "حقّق هدفك اليومي", function (r) { return r.goals >= 1; }],
    ["goal_7", "🏅", "سبعة أهداف", "حقّق الهدف اليومي ٧ مرات", function (r) { return r.goals >= 7; }],
    ["variety", "🧭", "متنوّع المعرفة", "اقرأ من ٣ تخصصات", function (r) { return Object.keys(r.cats).length >= 3; }]
  ];
  var STICKERS = [["🦉", "ختم البومة"], ["🌙", "ختم الهلال"], ["⭐", "ختم النجمة"], ["🔭", "ختم المرصد"], ["🧭", "ختم البوصلة"], ["🗝️", "ختم المفتاح"],
    ["🏺", "ختم الآثار"], ["🪐", "ختم الكوكب"], ["🧪", "ختم المختبر"], ["🦋", "ختم الفراشة"], ["🌳", "ختم الشجرة"], ["🏆", "ختم الكأس"]];
  var SPINES = ["#7b1e2b", "#1f4e79", "#2f6b4f", "#8a5a14", "#4b2e83", "#a8432a", "#1c6f73", "#5b3a29", "#26335c", "#6f7b2b"];
  var GOLDS = ["linear-gradient(180deg,#f4de9a,#c99a2e)", "linear-gradient(180deg,#e9e9ee,#9aa0ad)", "linear-gradient(180deg,#f4de9a,#c99a2e)"];

  /* ===================== أدوات ===================== */
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  function hash(s) { s = String(s); var h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return Math.abs(h); }
  function today(off) { var d = new Date(); if (off) d.setDate(d.getDate() + off); return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function doneCount(r) { var n = 0; for (var k in r.books) if (r.books[k].done) n++; return n; }
  function levelOf(xp) { var i = 0; for (var j = 0; j < LEVELS.length; j++) if (xp >= LEVELS[j][0]) i = j; return i; }
  function arn(n) { return String(n).replace(/\d/g, function (d) { return "٠١٢٣٤٥٦٧٨٩"[d]; }); }
  function sfx(n) { try { window.EduSFX && EduSFX.play(n, 80); } catch (e) {} }
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion:reduce)").matches;

  /* ===================== مخزن الجوائز (لكل حساب) ===================== */
  var R = null, uid = "local", uname = "", ready = null;
  function blank() { return { xp: 0, pages: 0, books: {}, days: {}, badges: {}, stickers: [], chests: {}, goals: 0, goalDays: {}, best: 0, cats: {} }; }
  function key() { return "edu_lib_rw1_" + uid; }
  function init() {
    if (!ready) ready = (async function () {
      try { var m = await C.me(); uid = m.id || "local"; uname = m.name || ""; } catch (e) {}
      var d = null; try { d = JSON.parse(ls(key()) || "null"); } catch (e) {}
      R = blank(); if (d && typeof d === "object") for (var k in R) if (d[k] != null) R[k] = d[k];
      /* ترحيل: آخر صفحة وصل لها الطالب (يحفظها القارئ) تُحتسب كأبعد صفحة، فتصحّ النسبة للكتب المقروءة سابقًا */
      for (var bk in R.books) { var rr = R.books[bk], sp = Number(ls("edu_rd_p_" + bk)) || 0; if (sp > (rr.max || 0)) rr.max = sp; }
      setTimeout(syncAll, 2500);
      return R;
    })();
    return ready;
  }
  function save() { if (R) ls(key(), JSON.stringify(R)); }
  /* التقدّم الحقيقي = أبعد صفحة وصل إليها الطالب (أو عدد الصفحات التي توقف عندها، أيهما أكبر).
     سابقًا كان يُحسب فقط من الصفحات التي بقي فيها ٦ ثوانٍ، فيظهر ٣٣٪ لمن قلّب الكتاب كاملًا بسرعة. */
  function cov(r) { return Math.max(r.seen ? r.seen.length : 0, r.max || 0); }
  function pctOf(r) { return r && r.total ? Math.min(100, Math.round(cov(r) / r.total * 100)) : 0; }
  /* مزامنة التقدّم مع قاعدة البيانات ليراه ولي الأمر */
  var syncT = 0;
  function syncRows(ids) {
    var c = window.sbClient; if (!c || !R || uid === "local") return;
    var rows = [];
    ids.forEach(function (id) { var r = R.books[id]; if (r && r.max > 0) rows.push({ user_id: uid, book_id: id, page: Math.min(r.max, r.total || r.max), total: r.total || 0, updated_at: new Date().toISOString() }); });
    if (!rows.length) return;
    try { Promise.resolve(c.from("edu_reading_progress").upsert(rows, { onConflict: "user_id,book_id" })).catch(function () {}); } catch (e) {}
  }
  var dirty = {};
  function syncSoon(id, now) {
    dirty[id] = 1; clearTimeout(syncT);
    var go = function () { var ids = Object.keys(dirty); dirty = {}; syncRows(ids); };
    if (now) go(); else syncT = setTimeout(go, 2500);
  }
  function syncAll() { if (R) syncRows(Object.keys(R.books)); }
  function streak() {
    var s = 0, off = R.days[today()] ? 0 : -1;
    while (R.days[today(off - s)]) s++;
    return R.days[today()] || R.days[today(-1)] ? s : 0;
  }
  function nextLevel(xp) { var i = levelOf(xp); return LEVELS[i + 1] || null; }

  /* ===================== احتفالات (تُؤجَّل أثناء القراءة) ===================== */
  var queue = [], showing = false;
  function reading() { return document.documentElement.classList.contains("rd-lock"); }
  function celebrate(ev) { queue.push(ev); flush(); }
  function flush() {
    if (showing || reading() || !queue.length) return;
    showing = true; var ev = queue.shift(); popup(ev);
  }
  function confetti() {
    if (reduce) return;
    var cv = document.createElement("canvas"); cv.className = "lr-conf"; document.body.appendChild(cv);
    var W = cv.width = innerWidth, H = cv.height = innerHeight, x = cv.getContext("2d"), P = [], cols = ["#FFD15C", "#FFB400", "#1F63E0", "#13B59B", "#E5484D", "#C084FC", "#fff"];
    for (var i = 0; i < 120; i++) P.push({ x: W / 2 + (Math.random() - .5) * 80, y: H * .42, vx: (Math.random() - .5) * 13, vy: -Math.random() * 14 - 4, s: 5 + Math.random() * 6, r: Math.random() * 6, vr: (Math.random() - .5) * .4, c: cols[i % cols.length] });
    var t0 = performance.now();
    (function f(t) {
      var e = t - t0; x.clearRect(0, 0, W, H);
      P.forEach(function (p) { p.vy += .3; p.x += p.vx; p.y += p.vy; p.vx *= .99; p.r += p.vr; x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.fillStyle = p.c; x.globalAlpha = Math.max(0, 1 - e / 2600); x.fillRect(-p.s / 2, -p.s / 3, p.s, p.s * .6); x.restore(); });
      if (e < 2700 && cv.isConnected) requestAnimationFrame(f); else cv.remove();
    })(t0);
  }
  var CHEST = '<svg viewBox="0 0 120 108" aria-hidden="true"><defs><linearGradient id="lrcw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a86a30"/><stop offset="1" stop-color="#5a3414"/></linearGradient>' +
    '<linearGradient id="lrcg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F7E08F"/><stop offset="1" stop-color="#C08A22"/></linearGradient></defs>' +
    '<ellipse class="gl" cx="60" cy="52" rx="46" ry="22" fill="#FFE39A" opacity=".85"/>' +
    '<rect x="12" y="52" width="96" height="48" rx="8" fill="url(#lrcw)" stroke="#3a210c" stroke-width="3"/>' +
    '<rect x="12" y="66" width="96" height="7" fill="url(#lrcg)"/><rect x="52" y="60" width="16" height="22" rx="4" fill="url(#lrcg)" stroke="#8a5f12" stroke-width="2"/><circle cx="60" cy="70" r="3" fill="#5a3414"/>' +
    '<g class="lid"><path d="M12 52V40a12 12 0 0 1 12-12h72a12 12 0 0 1 12 12v12z" fill="url(#lrcw)" stroke="#3a210c" stroke-width="3"/><rect x="12" y="40" width="96" height="7" fill="url(#lrcg)"/></g></svg>';

  function popup(ev) {
    sfx(ev.type === "level" ? "success" : "success");
    var ov = document.createElement("div"); ov.className = "lr-ov"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true");
    var big = ev.img ? '<img src="' + esc(ev.img) + '" alt="">' : esc(ev.icon || "🎉");
    ov.innerHTML = '<div class="lr-pop"><div class="big">' + big + '</div><small>' + esc(ev.kicker || "") + '</small><h3>' + esc(ev.title) + '</h3><p>' + esc(ev.text || "") + '</p>' +
      (ev.xp ? '<span class="xpb">+' + arn(ev.xp) + ' نقطة</span><br>' : "") +
      (ev.cert ? '<button type="button" class="lr-btn ghost" data-cert="1">🎓 احصل على الشهادة</button>' : "") +
      '<button type="button" class="lr-btn" data-ok="1">رائع!</button></div>';
    document.body.appendChild(ov);
    confetti();
    var done = function () { ov.remove(); showing = false; setTimeout(flush, 250); };
    ov.addEventListener("click", function (e) {
      if (e.target.closest("[data-ok]") || e.target === ov) done();
      else if (e.target.closest("[data-cert]")) { showCert(ev.cert.head, ev.cert.line, ev.cert.sub); }
    });
    var ok = ov.querySelector("[data-ok]"); try { ok.focus({ preventScroll: true }); } catch (e) {}
  }

  /* ===================== منح النقاط والأوسمة ===================== */
  function addXP(n, why) {
    var before = levelOf(R.xp); R.xp += n;
    var after = levelOf(R.xp);
    if (after > before) {
      celebrate({ type: "level", img: "assets/brand/icons/icon-level-shield.png", kicker: "ترقية جديدة", title: "وصلت إلى «" + LEVELS[after][1] + "»", text: "المستوى " + arn(after + 1) + " — استمر، قراءتك تصنع الفرق!", cert: after >= 3 ? { head: "شهادة تقدير في القراءة", line: "لوصوله إلى لقب «" + LEVELS[after][1] + "»", sub: "المستوى " + arn(after + 1) } : null });
    }
  }
  function checkBadges() {
    BADGES.forEach(function (b) {
      if (!R.badges[b[0]] && b[4](R)) {
        R.badges[b[0]] = Date.now();
        celebrate({ type: "badge", icon: b[1], kicker: "وسام جديد", title: b[2], text: b[3] });
      }
    });
  }
  function bookRec(b) {
    var id = String(b.id), r = R.books[id];
    if (!r) { r = R.books[id] = { title: b.title || "", seen: [], max: 0, total: 0, done: false, cat: b.category_id != null ? String(b.category_id) : "" }; addXP(5, "open"); }
    return r;
  }
  function finishCheck(b, r) {
    if (!r.done && r.total >= 3 && cov(r) >= Math.ceil(r.total * .9)) {
      r.done = true; addXP(50, "done");
      celebrate({ type: "done", icon: "🏆", kicker: "إنجاز", title: "أنهيت كتاب «" + (b.title || "") + "»", text: "كتاب كامل في رصيدك. هذه شهادتك تذكارًا.", xp: 50, cert: { head: "شهادة إتمام قراءة", line: "لإتمامه قراءة كتاب «" + (b.title || "") + "»", sub: "" } });
    }
  }
  /* يُسجَّل فور تقليب الصفحة (دون انتظار ٦ ثوانٍ) */
  function trackPage(b, page, total) {
    var n = Number(page); if (!n || n < 1) return;
    var r = bookRec(b); if (total) r.total = total;
    if (n > (r.max || 0)) { r.max = n; }
    finishCheck(b, r); checkBadges(); save(); syncSoon(String(b.id)); refreshPanel();
  }
  function countPage(b, page, total) {
    var r = bookRec(b); if (total) r.total = total;
    if (r.seen.indexOf(page) >= 0) return;
    r.seen.push(page); if (r.seen.length > 3000) r.seen.shift();
    var td = today(); R.days[td] = (R.days[td] || 0) + 1; R.pages++;
    if (r.cat) R.cats[r.cat] = 1;
    addXP(2, "page");
    var st = streak(); if (st > R.best) R.best = st;
    if (R.days[td] >= DAILY_GOAL && !R.goalDays[td]) {
      R.goalDays[td] = 1; R.goals++;
      celebrate({ type: "goal", icon: "🎯", kicker: "هدف اليوم", title: "أحسنت! حققت هدفك اليومي", text: "قرأت " + arn(DAILY_GOAL) + " صفحات اليوم. افتح صندوق الكنز من لوحة الجوائز!" });
    }
    finishCheck(b, r);
    checkBadges(); save(); refreshPanel();
  }

  /* ===================== تتبّع القراءة ===================== */
  var cur = null;
  document.addEventListener("edu:read-open", function (e) {
    var b = e.detail && e.detail.book; if (!b) return;
    init().then(function () {
      if (cur) clearTimers();
      cur = { b: b, timer: 0, frame: 0, virt: 0, paged: false };
      bookRec(b); save();
      cur.frame = setTimeout(function () {         // وضع المعاينة الخارجية (بدون أحداث صفحات): صفحة افتراضية لكل دقيقة
        if (!cur || cur.paged) return;
        cur.vi = setInterval(function () { if (cur && !cur.paged && cur.virt < 20) { cur.virt++; countPage(cur.b, "v" + Date.now(), 0); } }, 60000);
      }, 9000);
    });
  });
  document.addEventListener("edu:read-page", function (e) {
    var d = e.detail; if (!d || !cur) return;
    cur.paged = true; clearTimeout(cur.timer);
    var b = d.book, p = d.page, n = d.total, c0 = cur;
    init().then(function () { trackPage(b, p, n); });
    cur.timer = setTimeout(function () { if (cur === c0) init().then(function () { countPage(b, p, n); }); }, DWELL_MS);
  });
  function clearTimers() { if (!cur) return; clearTimeout(cur.timer); clearTimeout(cur.frame); clearInterval(cur.vi); }
  document.addEventListener("edu:read-close", function () {
    clearTimers(); cur = null; syncSoon("", true);
    setTimeout(function () { flush(); refreshPanel(); try { if (host && mode === "shelves") renderShelves(); } catch (e) {} }, 450);
  });

  /* ===================== الغلاف (نافذة ومصباح وغبار) ===================== */
  var host = null, mode = ls("edu_lib_mode") === "cards" ? "cards" : "shelves", tipI = 0, tipTimer = 0, dustRaf = 0;
  function decorateHero() {
    var hero = host.querySelector(".lb-hero"); if (!hero || hero.querySelector(".lr-sc")) return;
    var sc = document.createElement("div"); sc.className = "lr-sc"; sc.setAttribute("aria-hidden", "true");
    sc.innerHTML = '<div class="lr-beam"></div><div class="lr-win"><span class="lr-cloud a"></span><span class="lr-cloud b"></span></div>' +
      '<div class="lr-lamp"><i></i><b></b><u></u></div><canvas class="lr-dust"></canvas>';
    hero.insertBefore(sc, hero.firstChild);
    dust(sc.querySelector(".lr-dust"), hero);
  }
  function dust(cv, hero) {
    if (reduce || !cv) return;
    cancelAnimationFrame(dustRaf);
    var x = cv.getContext("2d"), W = 0, H = 0, P = [], i;
    function size() { W = cv.width = hero.clientWidth; H = cv.height = hero.clientHeight; }
    size();
    for (i = 0; i < 34; i++) P.push({ x: Math.random() * W, y: Math.random() * H, r: .6 + Math.random() * 1.6, vx: (Math.random() - .5) * .25, vy: .08 + Math.random() * .22, a: .2 + Math.random() * .6, p: Math.random() * 6 });
    (function f() {
      if (!cv.isConnected) return;
      if (!document.hidden) {
        if (cv.width !== hero.clientWidth) size();
        x.clearRect(0, 0, W, H);
        P.forEach(function (p) { p.p += .02; p.x += p.vx + Math.sin(p.p) * .15; p.y += p.vy; if (p.y > H + 4) { p.y = -4; p.x = Math.random() * W; } if (p.x < -4) p.x = W + 4; if (p.x > W + 4) p.x = -4;
          x.beginPath(); x.fillStyle = "rgba(255,236,180," + (p.a * (.6 + .4 * Math.sin(p.p * 2))) + ")"; x.arc(p.x, p.y, p.r, 0, 6.3); x.fill(); });
      }
      dustRaf = requestAnimationFrame(f);
    })();
  }

  /* ===================== لوحة أمين المكتبة + الجوائز ===================== */
  function setTip(next) {
    var el = host && host.querySelector("#lr-tip"); if (!el) return;
    var pool = TIPS.length + QUOTES.length;
    tipI = next ? (tipI + 1) % pool : tipI;
    var t = tipI < TIPS.length ? TIPS[tipI] : QUOTES[tipI - TIPS.length];
    var words = t.split(" "), i = 0; clearInterval(el._t);
    if (reduce) { el.textContent = t; return; }
    el.textContent = "";
    el._t = setInterval(function () { i++; el.textContent = words.slice(0, i).join(" "); if (i >= words.length) clearInterval(el._t); }, 55);
  }
  function ring(p) { var c = 2 * Math.PI * 22; return '<svg viewBox="0 0 54 54"><circle class="bg" cx="27" cy="27" r="22"/><circle class="fg" cx="27" cy="27" r="22" stroke-dasharray="' + c.toFixed(1) + '" stroke-dashoffset="' + (c * (1 - p)).toFixed(1) + '"/></svg>'; }
  function inProgress() {
    var best = null;
    L.state.books.forEach(function (b) {
      var r = R && R.books[String(b.id)]; if (!r || r.done || !r.total || !cov(r)) return;
      if (!best || cov(r) > cov(best.r)) best = { b: b, r: r };
    });
    return best;
  }
  function panelHTML() {
    var xp = R.xp, li = levelOf(xp), cur0 = LEVELS[li][0], nx = nextLevel(xp);
    var pct = nx ? Math.round((xp - cur0) / (nx[0] - cur0) * 100) : 100;
    var td = R.days[today()] || 0, st = streak(), goalOk = !!R.goalDays[today()], chestOpen = !!R.chests[today()];
    var chestCls = goalOk && !chestOpen ? "ready" : "locked";
    var chestTxt = chestOpen ? "فُتح اليوم" : goalOk ? "افتح الصندوق!" : "صندوق الكنز";
    var g = host.querySelector(".lr-top") ? "" : "";
    var gi = (new Date().getDate() % 2) ? "teacher-female" : "teacher-male";
    var ip = inProgress();
    return '<div class="lr-guide"><div class="lr-lib"><img src="assets/brand/characters/' + gi + '.png" alt="أمين المكتبة" loading="lazy"></div>' +
      '<div class="lr-bubble"><h4>📚 نصيحة أمين المكتبة</h4><p id="lr-tip" aria-live="polite"></p><button type="button" id="lr-tipn">نصيحة أخرى ↻</button></div></div>' +
      '<div class="lr-rw"><div class="lr-lv"><div class="lr-shield"><img src="assets/brand/icons/icon-level-shield.png" alt=""><b>' + arn(li + 1) + '</b></div>' +
      '<div class="lr-lvt"><small>مستوى القراءة</small><h3>' + esc(LEVELS[li][1]) + '</h3><div class="lr-xp" role="progressbar" aria-valuenow="' + pct + '" aria-valuemin="0" aria-valuemax="100"><i style="width:' + pct + '%"></i></div>' +
      '<div class="lr-xpn"><span>' + arn(xp) + ' نقطة</span><span>' + (nx ? "التالي: " + esc(nx[1]) + " (" + arn(nx[0]) + ")" : "أعلى مستوى 🎉") + '</span></div></div></div>' +
      '<div class="lr-row2"><div class="lr-cell"><span class="lr-flame ' + (st ? "" : "off") + '">🔥</span><b>' + arn(st) + '</b><small>' + (st ? "أيام متتالية" : "ابدأ سلسلتك اليوم") + '</small></div>' +
      '<div class="lr-cell"><div class="lr-ring">' + ring(Math.min(1, td / DAILY_GOAL)) + '<span>' + arn(Math.min(td, DAILY_GOAL)) + '/' + arn(DAILY_GOAL) + '</span></div><small>هدف اليوم: صفحات</small></div>' +
      '<button type="button" class="lr-cell lr-chest ' + chestCls + '" id="lr-chest" ' + (chestCls === "locked" ? 'aria-disabled="true"' : "") + '>' + CHEST.replace(/id="lrc/g, 'id="lrx').replace(/url\(#lrc/g, "url(#lrx") + '<small>' + chestTxt + '</small></button></div>' +
      '<div class="lr-acts"><button type="button" class="lr-btn" id="lr-badges">🏅 أوسمتي وجوائزي</button></div></div>' +
      (ip ? '<button type="button" class="lr-cont" id="lr-cont" data-id="' + esc(ip.b.id) + '">' + L.coverHTML(ip.b) + '<div><small>أكمل من حيث توقفت</small><b>' + esc(ip.b.title) + '</b><div class="lr-bar"><i style="width:' + pctOf(ip.r) + '%"></i></div></div><em>' + arn(pctOf(ip.r)) + '٪</em></button>' : "") +
      '<div class="lr-mode"><div class="lr-seg" role="group" aria-label="طريقة العرض"><button type="button" data-m="shelves" class="' + (mode === "shelves" ? "on" : "") + '" aria-pressed="' + (mode === "shelves") + '">🗄️ رفوف المكتبة</button><button type="button" data-m="cards" class="' + (mode === "cards" ? "on" : "") + '" aria-pressed="' + (mode === "cards") + '">🗂️ بطاقات</button></div></div>';
  }
  function refreshPanel() {
    if (!host || !R) return; var top = host.querySelector("#lr-top"); if (!top) return;
    var t = top.querySelector("#lr-tip"), txt = t ? t.textContent : "";
    top.innerHTML = panelHTML(); setTip(false);
    var n = top.querySelector("#lr-tip"); if (n && txt && !reduce) { clearInterval(n._t); n.textContent = txt; }
  }
  function buildTop() {
    var hero = host.querySelector(".lb-hero"); if (!hero) return;
    var top = host.querySelector("#lr-top");
    if (!top) {
      top = document.createElement("section"); top.className = "lr-top"; top.id = "lr-top";
      hero.parentNode.insertBefore(top, hero.nextSibling);
      top.addEventListener("click", onTopClick);
      new MutationObserver(function () { top.hidden = hero.hidden; }).observe(hero, { attributes: true, attributeFilter: ["hidden"] });
      top.innerHTML = panelHTML(); setTip(false);
      clearInterval(tipTimer); tipTimer = setInterval(function () { if (!top.isConnected) return clearInterval(tipTimer); if (!document.hidden && !top.hidden) setTip(true); }, 14000);
    }
  }
  function onTopClick(e) {
    var t = e.target;
    if (t.closest("#lr-tipn")) { setTip(true); return; }
    if (t.closest("#lr-badges")) { openSheet(); return; }
    if (t.closest("#lr-chest")) { openChest(); return; }
    var m = t.closest("[data-m]"); if (m) { mode = m.dataset.m; ls("edu_lib_mode", mode); var ew2 = host.querySelector(".ew"); if (ew2) ew2.dataset.m = mode; host.querySelectorAll(".lr-seg button").forEach(function (b) { var on = b.dataset.m === mode; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on); }); L.repaint(); return; }
    var c = t.closest("#lr-cont"); if (c) L.openDetail(c.dataset.id);
  }

  /* ===================== صندوق الكنز ===================== */
  function openChest() {
    var td = today();
    if (!R.goalDays[td]) { C.toast("اقرأ " + arn(DAILY_GOAL) + " صفحات اليوم لتفتح الصندوق 🎯", "ok"); return; }
    if (R.chests[td]) { C.toast("فتحت صندوق اليوم. عُد غدًا!", "ok"); return; }
    R.chests[td] = 1;
    showing = true;                                  // لا تظهر احتفالات أخرى فوق الصندوق
    var bonus = 10 + Math.floor(Math.random() * 21), left = STICKERS.filter(function (s) { return R.stickers.indexOf(s[0]) < 0; }), st = left.length ? left[Math.floor(Math.random() * left.length)] : null;
    if (st) R.stickers.push(st[0]);
    var ov = document.createElement("div"); ov.className = "lr-ov"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true");
    ov.innerHTML = '<div class="lr-pop"><div class="lr-chestbox" id="lr-cb">' + CHEST.replace(/id="lrc/g, 'id="lry').replace(/url\(#lrc/g, "url(#lry") + '<div class="it">' + (st ? st[0] : "⭐") + '</div></div>' +
      '<small>صندوق اليوم</small><h3 id="lr-ct">اضغط لتفتح الصندوق</h3><p id="lr-cp">مفاجأة بانتظارك!</p><button type="button" class="lr-btn" id="lr-copen">افتح 🔑</button></div>';
    document.body.appendChild(ov);
    var box = ov.querySelector("#lr-cb"), btn = ov.querySelector("#lr-copen"), opened = false;
    function go() {
      if (opened) { ov.remove(); showing = false; refreshPanel(); flush(); return; }
      opened = true; box.classList.add("open"); sfx("success");
      setTimeout(function () {
        ov.querySelector("#lr-ct").textContent = st ? "حصلت على «" + st[1] + "»" : "مكافأة نقاط!";
        ov.querySelector("#lr-cp").textContent = "+" + arn(bonus) + " نقطة" + (st ? " وختم جديد في مجموعتك." : " (جمعت كل الأختام!).");
        btn.textContent = "رائع!"; confetti();
      }, 650);
      addXP(bonus, "chest"); checkBadges(); save();
    }
    btn.onclick = go; box.onclick = go;
    ov.addEventListener("click", function (e) { if (e.target === ov && opened) go(); });
    save();
  }

  /* ===================== ورقة الأوسمة والجوائز ===================== */
  function openSheet() {
    C.sheet("", function (sh) {
      if (sh.el.dataset.init) return; sh.el.dataset.init = 1;
      var doneBooks = []; for (var k in R.books) if (R.books[k].done) doneBooks.push([k, R.books[k].title]);
      var bad = BADGES.map(function (b) { var ok = !!R.badges[b[0]]; return '<div class="lr-b ' + (ok ? "" : "lk") + '"><i>' + b[1] + '</i><b>' + esc(b[2]) + '</b><small>' + esc(b[3]) + '</small></div>'; }).join("");
      var stk = STICKERS.map(function (s) { var ok = R.stickers.indexOf(s[0]) >= 0; return '<div class="lr-k ' + (ok ? "" : "lk") + '" title="' + esc(ok ? s[1] : "ختم مقفل") + '">' + (ok ? s[0] : "❓") + '</div>'; }).join("");
      var li = levelOf(R.xp);
      sh.set('<div class="lr-sheet"><h3>أوسمتي وجوائزي</h3><p class="sub">كل صفحة تقرأها تقرّبك من لقب جديد 🌟</p>' +
        '<div class="lr-stg"><div class="lr-st"><b>' + arn(R.pages) + '</b><small>صفحة</small></div><div class="lr-st"><b>' + arn(doneCount(R)) + '</b><small>كتاب منتهٍ</small></div><div class="lr-st"><b>' + arn(R.best) + '</b><small>أطول سلسلة</small></div></div>' +
        '<div class="lr-sh2">الأوسمة (' + arn(Object.keys(R.badges).length) + '/' + arn(BADGES.length) + ')</div><div class="lr-bg">' + bad + '</div>' +
        '<div class="lr-sh2">مجموعة الأختام (' + arn(R.stickers.length) + '/' + arn(STICKERS.length) + ')</div><div class="lr-sk">' + stk + '</div>' +
        '<div class="lr-sh2">شهاداتي</div>' +
        (li >= 3 ? '<div class="lr-cert"><span>🎓 شهادة لقب «' + esc(LEVELS[li][1]) + '»</span><button type="button" data-cl="1">عرض</button></div>' : "") +
        doneBooks.map(function (d) { return '<div class="lr-cert"><span>📗 ' + esc(d[1] || "كتاب") + '</span><button type="button" data-cb="' + esc(d[0]) + '">عرض</button></div>'; }).join("") +
        ((li < 3 && !doneBooks.length) ? '<p class="sub" style="margin:0">أنهِ كتابًا أو اصل لمستوى «دودة الكتب» لتحصل على شهادتك الأولى.</p>' : "") +
        '<div class="lr-sh2">كيف أكسب النقاط؟</div><ul class="lr-how"><li>📖 <b>٢ نقطة</b> لكل صفحة جديدة تقرؤها (ثوانٍ قليلة عليها)</li><li>🆕 <b>٥ نقاط</b> عند فتح كتاب لأول مرة</li><li>🏁 <b>٥٠ نقطة</b> عند إنهاء كتاب</li><li>🎁 صندوق الكنز عند قراءة ' + arn(DAILY_GOAL) + ' صفحات في اليوم</li></ul>' +
        '<button type="button" class="ew-btn ghost" id="lr-sx" style="margin-top:14px">إغلاق</button></div>');
      sh.el.querySelector("#lr-sx").onclick = sh.close;
      sh.el.addEventListener("click", function (e) {
        var cb = e.target.closest("[data-cb]"), cl = e.target.closest("[data-cl]");
        if (cb) showCert("شهادة إتمام قراءة", "لإتمامه قراءة كتاب «" + (R.books[cb.dataset.cb].title || "") + "»", "");
        else if (cl) showCert("شهادة تقدير في القراءة", "لوصوله إلى لقب «" + LEVELS[levelOf(R.xp)][1] + "»", "المستوى " + arn(levelOf(R.xp) + 1));
      });
    });
  }

  /* ===================== الشهادة (صورة قابلة للحفظ) ===================== */
  function showCert(head, line, sub) {
    var W = 1400, H = 990, cv = document.createElement("canvas"); cv.width = W; cv.height = H; var x = cv.getContext("2d");
    function draw(paper) {
      if (paper) { x.fillStyle = x.createPattern(paper, "repeat"); x.fillRect(0, 0, W, H); } else { x.fillStyle = "#F8EED6"; x.fillRect(0, 0, W, H); }
      x.strokeStyle = "#B98A2A"; x.lineWidth = 14; x.strokeRect(36, 36, W - 72, H - 72);
      x.strokeStyle = "#0A2260"; x.lineWidth = 4; x.strokeRect(62, 62, W - 124, H - 124);
      x.textAlign = "center"; x.direction = "rtl"; x.fillStyle = "#0A2260";
      x.font = "800 40px 'Readex Pro','IBM Plex Sans Arabic',Tahoma,sans-serif"; x.fillText("EDU PRO — المكتبة", W / 2, 150);
      x.fillStyle = "#B98A2A"; x.font = "800 92px 'Readex Pro','IBM Plex Sans Arabic',Tahoma,sans-serif"; x.fillText(head, W / 2, 300);
      x.fillStyle = "#33261a"; x.font = "600 40px 'Readex Pro','IBM Plex Sans Arabic',Tahoma,sans-serif"; x.fillText("تُمنح هذه الشهادة إلى", W / 2, 400);
      x.fillStyle = "#0A2260"; x.font = "800 84px 'Readex Pro','IBM Plex Sans Arabic',Tahoma,sans-serif"; x.fillText(uname || "قارئ المكتبة", W / 2, 520);
      x.fillStyle = "#33261a"; x.font = "600 44px 'Readex Pro','IBM Plex Sans Arabic',Tahoma,sans-serif";
      var words = line.split(" "), ln = "", y = 630;
      words.forEach(function (w) { var t = ln ? ln + " " + w : w; if (x.measureText(t).width > W - 300 && ln) { x.fillText(ln, W / 2, y); y += 64; ln = w; } else ln = t; });
      x.fillText(ln, W / 2, y);
      if (sub) { x.fillStyle = "#8A5A00"; x.font = "700 38px 'Readex Pro','IBM Plex Sans Arabic',Tahoma,sans-serif"; x.fillText(sub, W / 2, y + 70); }
      x.fillStyle = "#6b5a3e"; x.font = "600 32px 'Readex Pro','IBM Plex Sans Arabic',Tahoma,sans-serif";
      x.fillText(new Date().toLocaleDateString("ar-EG-u-nu-latn", { year: "numeric", month: "long", day: "numeric" }), W / 2, H - 120);
      x.font = "120px serif"; x.fillText("📚", W / 2, H - 190);
      var url = cv.toDataURL("image/png");
      var ov = document.createElement("div"); ov.className = "lr-ov"; ov.style.zIndex = 100002; ov.setAttribute("role", "dialog");
      ov.innerHTML = '<div class="lr-certbox"><img class="lr-certimg" alt="الشهادة" src="' + url + '"><p>اضغط مطولًا على الصورة لحفظها، أو استخدم الزر.</p><a class="lr-btn" download="edu-certificate.png" href="' + url + '">⬇️ حفظ الشهادة</a><button type="button" class="lr-btn ghost" data-x="1">إغلاق</button></div>';
      document.body.appendChild(ov);
      ov.addEventListener("click", function (e) { if (e.target === ov || e.target.closest("[data-x]")) ov.remove(); });
    }
    var im = new Image(); im.onload = function () { draw(im); }; im.onerror = function () { draw(null); }; im.src = "assets/library/paper.webp";
  }

  /* ===================== الأرفف ===================== */
  var DEC = [
    '<svg viewBox="0 0 60 90"><g class="lr-sway"><path d="M30 60C20 40 10 36 6 20c14 2 22 12 24 40z" fill="#3d8a4f"/><path d="M30 60C38 38 50 32 56 14c-16 4-24 16-26 46z" fill="#2f7a42"/><path d="M30 60c-2-20 2-34 4-50-8 10-10 30-4 50z" fill="#4aa361"/></g><path d="M16 60h28l-4 28H20z" fill="#b5532f"/><rect x="14" y="56" width="32" height="8" rx="3" fill="#cf6a40"/></svg>',
    '<svg viewBox="0 0 60 90"><ellipse cx="30" cy="84" rx="16" ry="4" fill="#2a170a"/><rect x="27" y="62" width="6" height="20" fill="#C08A22"/><rect x="18" y="80" width="24" height="5" rx="2" fill="#8a5a14"/><g class="lr-spin" style="transform-origin:30px 36px"><circle cx="30" cy="36" r="26" fill="#2c6fb5"/><path d="M14 28c8-4 10 4 18 2s6 8 2 12-12 2-14 10c-6-6-10-16-6-24z" fill="#4aa361"/><path d="M38 20c6 0 10 6 10 12-6 0-12-4-10-12z" fill="#4aa361"/><ellipse cx="22" cy="24" rx="8" ry="5" fill="rgba(255,255,255,.28)"/></g><path d="M6 36a24 24 0 0 0 48 0" fill="none" stroke="#C08A22" stroke-width="3" transform="rotate(-18 30 36)"/></svg>',
    '<svg viewBox="0 0 60 90"><rect x="10" y="78" width="40" height="8" rx="2" fill="#8a5a14"/><rect x="10" y="8" width="40" height="8" rx="2" fill="#8a5a14"/><rect x="14" y="16" width="3" height="62" fill="#a9761e"/><rect x="43" y="16" width="3" height="62" fill="#a9761e"/><path d="M17 16h26c0 18-10 22-13 30 3 8 13 12 13 30H17c0-18 10-22 13-30-3-8-13-12-13-30z" fill="rgba(180,225,255,.35)" stroke="#d8eefc" stroke-width="1.5"/><path d="M22 70h16c-2-6-6-8-8-12-2 4-6 6-8 12z" fill="#F0C46A"/><path d="M26 22h8c0 6-2 8-4 10-2-2-4-4-4-10z" fill="#F0C46A"/></svg>',
    '<svg viewBox="0 0 60 90"><ellipse cx="30" cy="85" rx="18" ry="4" fill="rgba(0,0,0,.5)"/><rect x="26" y="52" width="8" height="30" fill="#8a5a14"/><rect x="14" y="80" width="32" height="6" rx="3" fill="#a9761e"/><path d="M12 54c0-24 8-44 18-44s18 20 18 44z" fill="#F7E08F" stroke="#B98A2A" stroke-width="2"/><path d="M20 50c0-16 4-30 10-30" fill="none" stroke="rgba(255,255,255,.55)" stroke-width="4" stroke-linecap="round"/></svg>'
  ];
  function spineOf(b, i) {
    var h = hash(b.id), ic = L.parseIcon(b.cover_icon), t = String(b.title || ""), len = Math.min(t.length, 36);
    var w = 32 + (len > 13 ? 11 : 0) + (len > 26 ? 6 : 0) + (h % 6), ht = 150 + (h >> 3) % 46;
    var col = SPINES[(ic.g * 3 + h) % SPINES.length], gold = GOLDS[(h >> 5) % GOLDS.length];
    var rec = R && R.books[String(b.id)], pct = pctOf(rec);
    var free = (b.is_free !== false && !(Number(b.price) > 0)), owned = !free && L.state.owned && L.state.owned[String(b.id)];
    var isNew = b.published_at && (Date.now() - new Date(b.published_at).getTime()) < 7 * 864e5;
    return { html: '<button type="button" class="lr-bk" data-id="' + esc(b.id) + '" aria-label="' + esc((b.title || "") + " — " + L.priceText(b)) + '" style="--w:' + w + 'px;--h:' + ht + 'px;--c:' + col + ';--g:' + gold + ';--d:' + Math.min(i, 24) * 28 + 'ms">' +
      (rec && rec.done ? '<i class="mk dn" title="أنهيته"></i>' : owned ? '<i class="mk" title="اشتريته"></i>' : "") + (isNew ? '<span class="nw" aria-hidden="true">✨</span>' : "") +
      '<span class="lr-sp"><span class="em" aria-hidden="true">' + esc(ic.e) + '</span><span class="tt"><span>' + esc(t) + '</span></span><span class="pc ' + (pct ? "" : "none") + '"><i style="width:' + pct + '%"></i></span></span>' +
      '<span class="lr-tip" role="tooltip">' + L.coverHTML(b) + '<b>' + esc(t) + '</b><small class="' + (free ? "fr" : "") + '">' + esc(owned ? "تم الشراء ✓" : L.priceText(b)) + (pct ? " • قرأت " + arn(pct) + "٪" : "") + '</small></span></button>', w: w };
  }
  function groups(list) {
    var map = {}, order = [];
    L.state.categories.forEach(function (c) { map[String(c.id)] = { c: c, books: [] }; order.push(String(c.id)); });
    var misc = { c: { name: "كتب متنوعة", icon: "📚" }, books: [] };
    list.forEach(function (b) { var g = map[String(b.category_id)]; (g || misc).books.push(b); });
    var out = order.map(function (k) { return map[k]; }).filter(function (g) { return g.books.length; });
    if (misc.books.length) out.push(misc);
    return out;
  }
  function renderShelves() {
    var body = host && host.querySelector("#lb-body"); if (!body || mode !== "shelves") return;
    if (body.querySelector(".lb-state")) return;                       // حالة فارغة/لا نتائج: تُترك كما هي
    var list = L.visibleBooks(); if (!list.length) return;
    var avail = Math.max(220, body.clientWidth - 24 - 28), gs = groups(list), idx = 0, html = "";
    gs.forEach(function (g, gi) {
      var rows = [], row = [], used = 0;
      g.books.forEach(function (b) {
        var s = spineOf(b, idx++);
        if (row.length && used + s.w + 3 > avail) { rows.push({ items: row, used: used }); row = []; used = 0; }
        row.push(s.html); used += s.w + 3;
      });
      rows.push({ items: row, used: used });
      html += '<section class="lr-case" style="animation-delay:' + Math.min(gi, 6) * 90 + 'ms"><div class="lr-plaque"><span><i aria-hidden="true">' + esc(g.c.icon || "📘") + '</i>' + esc(g.c.name) + '<em>' + arn(g.books.length) + '</em></span></div>' +
        rows.map(function (r, ri) {
          var free = avail - r.used, dec = "";
          if (free > 74) { var di = (gi + ri) % DEC.length; dec = '<span class="lr-dec' + (di === 3 ? " glow" : "") + '" aria-hidden="true">' + DEC[di] + '</span>'; }
          return '<div class="lr-sh">' + r.items.join("") + dec + '</div>';
        }).join("") + '</section>';
    });
    html += '<div class="lr-floor" aria-hidden="true"></div>';
    body.innerHTML = '<div class="lr-shelves" id="lr-shelves">' + html + '</div>';
    var wrap = body.querySelector("#lr-shelves");
    wrap.addEventListener("error", function (e) { if (e.target && e.target.tagName === "IMG") e.target.remove(); }, true);
    wrap.addEventListener("click", function (e) { var b = e.target.closest(".lr-bk"); if (b && typeof L.onOpen === "function") L.onOpen(b.dataset.id, L.state.books); });
    wrap.addEventListener("mouseover", function (e) {            // إبقاء بطاقة المعاينة داخل الشاشة
      var b = e.target.closest(".lr-bk"); if (!b || b._pos) return; b._pos = 1;
      var tip = b.querySelector(".lr-tip"); if (!tip) return;
      var r = b.getBoundingClientRect(), cx = r.left + r.width / 2, m = 8, hw = 79, sx = 0;
      if (cx - hw < m) sx = m - (cx - hw); else if (cx + hw > innerWidth - m) sx = (innerWidth - m) - (cx + hw);
      tip.style.setProperty("--sx", sx + "px");
      setTimeout(function () { b._pos = 0; }, 400);
    });
  }

  /* ===================== الربط مع المكتبة ===================== */
  var ro = null, lastW = 0, rt = 0;
  function watchSize(body) {
    if (!window.ResizeObserver || !body) return;
    if (ro) ro.disconnect();
    lastW = body.clientWidth;
    ro = new ResizeObserver(function () {
      var w = body.clientWidth; if (Math.abs(w - lastW) < 8 || !w) return; lastW = w;
      clearTimeout(rt); rt = setTimeout(function () { if (body.isConnected && !body.hidden && mode === "shelves") renderShelves(); }, 160);
    });
    ro.observe(body);
  }
  function onPaint(h) {
    host = h;
    var ew = h.querySelector(".ew"); if (ew) { ew.classList.add("lr-on"); ew.dataset.m = mode; }
    decorateHero();
    init().then(function () {
      if (host !== h) return;
      buildTop();
      if (mode === "shelves") renderShelves();
      watchSize(h.querySelector("#lb-body"));
    });
  }
  var prev = L.onPaint;
  L.onPaint = function (h, s) { try { if (typeof prev === "function") prev(h, s); } catch (e) {} onPaint(h, s); };
  document.addEventListener("visibilitychange", function () { if (!document.hidden && host && R) refreshPanel(); });
})();
