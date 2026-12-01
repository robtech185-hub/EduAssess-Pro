/* =====================================================================
   Edu — قارئ الكتب داخل التطبيق (غرفة المكتبة)
   - صفحة واحدة مثبّتة بلا تمرير، تقليب بالسحب أو بالحواف أو بالأسهم.
   - إضاءة مصباح قابلة للضبط (سطوع/دفء/وضع ليلي) وأجواء مكتبة.
   - حماية حقوق النشر:
       • أندرويد (APK): ExamLock.readerOn → FLAG_SECURE فتظهر لقطة الشاشة وتسجيلها سوداء بالكامل.
       • المتصفح: لا يمكن منع اللقطة تقنيًا، فنُظلم الشاشة عند مفاتيح اللقطة/مغادرة الصفحة،
         ونمنع النسخ والطباعة، ونضع علامة مائية باسم الطالب على كل صفحة.
   - يُفعَّل تلقائيًا عبر EduLibrary.onAction (زر «اقرأ الكتاب»).
   يعتمد على: wallet.js (EduCore) + library.js + reader.css + دالة edu_book_read_url (library-20-reader.sql).
   ===================================================================== */
(function () {
  "use strict";
  var C = window.EduCore || null;
  var CDN = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/";
  var R = null, pdfP = null;

  var I = {
    back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>',
    lamp: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.6 10.8c.7.6 1.1 1.4 1.1 2.2h5c0-.8.4-1.6 1.1-2.2A6 6 0 0 0 12 3z"/></svg>',
    lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><rect x="4" y="11" width="16" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>',
    l: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M15 5l-7 7 7 7"/></svg>',
    r: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 5l7 7-7 7"/></svg>',
    zoom: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5M11 8v6M8 11h6"/></svg>',
    plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
    bm: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h12v18l-6-4-6 4z"/></svg>',
    minus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"><path d="M5 12h14"/></svg>'
  };

  /* ---------- أدوات صغيرة ---------- */
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  function toast(m, t) { try { if (C && C.toast) { var f = function () { C.toast(m, t || "ok"); }; if (window.EduFocus) window.EduFocus.say(f); else f(); } } catch (e) {} }
  function clamp(n, a, b) { return Math.max(a, Math.min(b, n)); }
  function isNative() { var c = window.Capacitor; return !!(c && c.isNativePlatform && c.isNativePlatform()); }
  function lock() { var c = window.Capacitor; return (c && c.Plugins && c.Plugins.ExamLock) || null; }
  function driveId(u) {
    var m = String(u || "").match(/drive\.google\.com\/(?:file\/d\/|open\?(?:[^#]*&)?id=|uc\?(?:[^#]*&)?id=)([\w-]{10,})/i);
    return m ? m[1] : "";
  }

  var DEF = { theme: "paper", glow: .8, br: 1, warm: .1, rtl: true };
  function loadPrefs() { var p = {}; try { p = JSON.parse(ls("edu_rd_pref") || "{}") || {}; } catch (e) {} var o = {}; for (var k in DEF) o[k] = p[k] != null ? p[k] : DEF[k]; return o; }
  function savePrefs() { if (R) ls("edu_rd_pref", JSON.stringify(R.pf)); }
  var PRESETS = { paper: { theme: "paper", glow: .8, br: 1, warm: .1 }, warm: { theme: "paper", glow: 1, br: .95, warm: .55 }, night: { theme: "night", glow: .35, br: .85, warm: .35 } };

  /* ---------- الحصول على رابط الكتاب (لا يُجلب مع قائمة المكتبة؛ يُتحقق من الملكية في قاعدة البيانات) ---------- */
  function errText(e) { return String((e && (e.message || e.details)) || ""); }
  function isFreeBook(b) { return !(b && b.is_free === false && (Number(b.price) || 0) > 0); }
  async function directUrl(c, b) {
    try {
      var q = await c.from("edu_books").select("pdf_url").eq("id", b.id).maybeSingle();
      if (q && q.data && q.data.pdf_url) return String(q.data.pdf_url);
    } catch (e) {}
    return "";
  }
  async function getUrl(b) {
    var c = window.sbClient; if (!c) throw { code: "net" };
    var missing = false, free = isFreeBook(b);
    try {
      var r = await c.rpc("edu_book_read_url", { p_book: String(b.id) });
      if (!r.error && r.data) return String(r.data);
      if (r.error) {
        var m = errText(r.error);
        if (/not_purchased/i.test(m)) throw { code: "buy" };
        /* الكتاب المجاني لا يحتاج تسجيل دخول: نقرأ الرابط مباشرة */
        if (/not_authenticated/i.test(m)) {
          if (free) { var du = await directUrl(c, b); if (du) return du; }
          throw { code: "auth" };
        }
        if (/book_not_available/i.test(m)) throw { code: "gone" };
        if (/edu_book_read_url/i.test(m) && /(not exist|schema cache|could not find)/i.test(m)) missing = true;
        else if (!/no_file/i.test(m)) throw { code: "net" };
        else throw { code: "nofile" };
      }
    } catch (e) { if (e && e.code) throw e; throw { code: "net" }; }
    /* احتياط: إن لم تُنشأ الدالة بعد نحاول القراءة المباشرة (تنجح فقط إن سمحت سياسات الأمان) */
    try {
      var q = await c.from("edu_books").select("pdf_url").eq("id", b.id).maybeSingle();
      if (q && q.data && q.data.pdf_url) return String(q.data.pdf_url);
    } catch (e) {}
    throw { code: missing ? "setup" : "nofile" };
  }
  var MSG = {
    buy: ["اشترِ الكتاب أولًا", "هذا كتاب مدفوع. بعد الشراء يفتح لك فورًا داخل المكتبة."],
    auth: ["سجّل الدخول أولًا", "سجّل دخولك ثم أعد فتح الكتاب."],
    gone: ["الكتاب غير متاح", "ربما أخفاه المعلم أو الإدارة مؤقتًا."],
    nofile: ["لا يوجد ملف للكتاب", "لم يضف المعلم ملف الكتاب بعد أو لا تملك صلاحية قراءته."],
    setup: ["القراءة قيد التجهيز", "على مسؤول المنصة تشغيل ملف library-20-reader.sql في Supabase ثم أعد المحاولة."],
    net: ["تعذر تحميل الكتاب", "تحقق من اتصالك بالإنترنت وحاول مرة أخرى."]
  };

  /* ---------- مكتبة PDF.js (تُحمَّل عند أول قراءة فقط) ---------- */
  function loadPdfJs() {
    if (window.pdfjsLib && window.pdfjsLib.getDocument) return Promise.resolve(window.pdfjsLib);
    if (pdfP) return pdfP;
    pdfP = new Promise(function (res, rej) {
      var s = document.createElement("script"); s.src = CDN + "pdf.min.js"; s.async = true;
      s.onload = function () {
        var L = window.pdfjsLib; if (!L) return rej(new Error("pdfjs"));
        /* العامل (worker) من نطاق آخر لا يعمل مباشرة؛ نحمّله كـ Blob محلي */
        fetch(CDN + "pdf.worker.min.js").then(function (r) { return r.blob(); }).then(function (b) {
          L.GlobalWorkerOptions.workerSrc = URL.createObjectURL(new Blob([b], { type: "text/javascript" })); res(L);
        }).catch(function () { L.GlobalWorkerOptions.workerSrc = CDN + "pdf.worker.min.js"; res(L); });
      };
      s.onerror = function () { pdfP = null; rej(new Error("pdfjs")); };
      document.head.appendChild(s);
    });
    return pdfP;
  }

  /* ---------- بناء الواجهة ---------- */
  function build() {
    var S = R, el = document.createElement("div");
    el.className = "rd"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true"); el.setAttribute("aria-label", "قراءة الكتاب");
    var motes = ""; for (var i = 0; i < 14; i++) {
      motes += '<span class="rd-mote" style="left:' + (5 + Math.random() * 90).toFixed(1) + '%;width:' + (2 + Math.random() * 3).toFixed(1) + 'px;height:' + (2 + Math.random() * 3).toFixed(1) +
        'px;animation-duration:' + (14 + Math.random() * 14).toFixed(1) + 's;animation-delay:-' + (Math.random() * 20).toFixed(1) + 's"></span>';
    }
    el.innerHTML =
      '<div class="rd-room"></div><div class="rd-shelf a"></div><div class="rd-shelf b"></div><div class="rd-lamp"></div>' + motes +
      '<div class="rd-top"><button type="button" class="rd-ib" id="rd-back" aria-label="إغلاق الكتاب">' + I.back + '</button>' +
        '<div class="rd-ttl"><b>' + esc(S.b.title) + '</b><small>' + I.lock + 'محمي بحقوق الطبع والنشر</small></div>' +
        '<button type="button" class="rd-ib" id="rd-bm" aria-label="وضع شارة عند هذه الصفحة" aria-pressed="false" hidden>' + I.bm + '</button>' +
        '<button type="button" class="rd-ib" id="rd-lamp" aria-label="إضاءة القراءة" aria-expanded="false">' + I.lamp + '</button></div>' +
      '<div class="rd-stage" id="rd-stage"><div class="rd-book" id="rd-book"></div></div>' +
      '<button type="button" class="rd-nav l" id="rd-nl" aria-label="الصفحة التالية" disabled>' + I.l + '</button>' +
      '<button type="button" class="rd-nav r" id="rd-nr" aria-label="الصفحة السابقة" disabled>' + I.r + '</button>' +
      '<div class="rd-bot"><button type="button" class="rd-ib rd-zbtn" id="rd-zb" aria-label="تكبير الصفحة" aria-expanded="false">' + I.zoom + '<em id="rd-zl"></em></button>' +
        '<div class="rd-cnt" id="rd-cnt"><span id="rd-pg">—</span><i><s id="rd-pr"></s></i></div><span class="rd-ib" style="visibility:hidden" aria-hidden="true"></span></div>' +
      '<div class="rd-panel rd-zp" id="rd-zp" hidden><h4>' + I.zoom + 'تكبير الصفحة</h4>' +
        '<div class="rd-zr"><button type="button" class="rd-ib" id="rd-zo" aria-label="تصغير">' + I.minus + '</button>' +
        '<input type="range" id="rd-zs" min="1" max="3" step="0.25" aria-label="مستوى التكبير"><button type="button" class="rd-ib" id="rd-zi" aria-label="تكبير">' + I.plus + '</button></div>' +
        '<div class="rd-zf"><b id="rd-zv">100%</b><button type="button" id="rd-zrs">إعادة 100%</button></div>' +
        '<p class="rd-zn">يبقى التكبير ثابتًا على المستوى الذي تختاره حتى بعد إغلاق هذه اللوحة وفي كل الصفحات.</p></div>' +
      '<div class="rd-panel" id="rd-panel" hidden>' +
        '<h4>' + I.lamp + 'إضاءة القراءة</h4>' +
        '<div class="rd-pre" id="rd-pre"><button type="button" data-p="paper"><span>📄</span>ورق طبيعي</button><button type="button" data-p="warm"><span>🕯️</span>ضوء دافئ</button><button type="button" data-p="night"><span>🌙</span>قراءة ليلية</button></div>' +
        '<label class="rd-row"><span>ضوء المصباح</span><input type="range" id="rd-glow" min="0" max="1" step="0.05" aria-label="ضوء المصباح"></label>' +
        '<label class="rd-row"><span>سطوع الصفحة</span><input type="range" id="rd-br" min="0.5" max="1.15" step="0.01" aria-label="سطوع الصفحة"></label>' +
        '<label class="rd-row"><span>دفء اللون</span><input type="range" id="rd-warm" min="0" max="0.9" step="0.02" aria-label="دفء اللون"></label>' +
        '<div class="rd-row"><span>اتجاه التقليب</span><div class="rd-seg" id="rd-dir"><button type="button" data-d="1">كتاب عربي ←</button><button type="button" data-d="0">كتاب لاتيني →</button></div></div>' +
        '<div class="rd-row" id="rd-bmrow" hidden><span>الشارة: صفحة <b id="rd-bmn"></b></span><div class="rd-go"><button type="button" id="rd-bmgo">اذهب للشارة</button></div></div>' +
        '<div class="rd-row" id="rd-gorow"><span>اذهب إلى صفحة</span><div class="rd-go"><input id="rd-gn" type="number" inputmode="numeric" min="1" aria-label="رقم الصفحة"><button type="button" id="rd-gb">اذهب</button></div></div>' +
      '</div>' +
      '<div class="rd-load" id="rd-load"><div><div class="bk"><i></i><i></i><i></i></div><p>نفتح لك الكتاب…<br>اجلس براحة واستمتع بالقراءة</p></div></div>' +
      '<div class="rd-err" id="rd-err" hidden></div>' +
      '<div class="rd-veil" id="rd-veil">' + '<div>' + I.lock + '<b>المحتوى محمي بحقوق الطبع والنشر</b><p>عُد إلى الكتاب لمتابعة القراءة. يمنع التطبيق تصوير الصفحات أو نسخها.</p></div></div>';
    document.body.appendChild(el);
    S.el = el; S.stage = el.querySelector("#rd-stage"); S.book = el.querySelector("#rd-book");
    S.q = function (id) { return el.querySelector("#" + id); };
    applyPrefs(); bindUI(); updateZoomUI();
  }

  function applyPrefs() {
    var S = R, p = S.pf, el = S.el; if (!el) return;
    el.dataset.theme = p.theme;
    el.style.setProperty("--glow", p.glow); el.style.setProperty("--br", p.br); el.style.setProperty("--sp", (p.warm * .6).toFixed(2));
    var g = S.q("rd-glow"), b = S.q("rd-br"), w = S.q("rd-warm");
    if (g) g.value = p.glow; if (b) b.value = p.br; if (w) w.value = p.warm;
    [].forEach.call(el.querySelectorAll("#rd-pre button"), function (x) {
      var k = PRESETS[x.dataset.p], on = k.theme === p.theme && Math.abs(k.glow - p.glow) < .06 && Math.abs(k.br - p.br) < .03 && Math.abs(k.warm - p.warm) < .04;
      x.classList.toggle("on", on);
    });
    [].forEach.call(el.querySelectorAll("#rd-dir button"), function (x) { x.classList.toggle("on", (x.dataset.d === "1") === p.rtl); });
    var rtl = p.rtl, nl = S.q("rd-nl"), nr = S.q("rd-nr");
    if (nl) nl.setAttribute("aria-label", rtl ? "الصفحة التالية" : "الصفحة السابقة");
    if (nr) nr.setAttribute("aria-label", rtl ? "الصفحة السابقة" : "الصفحة التالية");
    updateNav();
  }

  function bindUI() {
    var S = R, el = S.el;
    S.q("rd-back").onclick = close;
    var panel = S.q("rd-panel"), lamp = S.q("rd-lamp"), zp = S.q("rd-zp"), zb = S.q("rd-zb");
    S.closePanels = function () { panel.hidden = true; zp.hidden = true; lamp.classList.remove("on"); zb.classList.remove("on"); lamp.setAttribute("aria-expanded", "false"); zb.setAttribute("aria-expanded", "false"); };
    lamp.onclick = function () { var open = panel.hidden; S.closePanels(); if (open) { panel.hidden = false; lamp.classList.add("on"); lamp.setAttribute("aria-expanded", "true"); } };
    zb.onclick = function () { var open = zp.hidden; S.closePanels(); if (open) { zp.hidden = false; zb.classList.add("on"); zb.setAttribute("aria-expanded", "true"); } };
    var zs = S.q("rd-zs");
    zs.addEventListener("input", function () { S.q("rd-zv").textContent = Math.round(Number(zs.value) * 100) + "%"; });
    zs.addEventListener("change", function () { setZoom(Number(zs.value)); });
    S.q("rd-zrs").onclick = function () { setZoom(1); };
    el.querySelector("#rd-pre").onclick = function (e) { var b = e.target.closest("button"); if (!b) return; var k = PRESETS[b.dataset.p]; for (var x in k) S.pf[x] = k[x]; applyPrefs(); savePrefs(); };
    ["glow", "br", "warm"].forEach(function (k) {
      S.q("rd-" + k).addEventListener("input", function (e) { S.pf[k] = Number(e.target.value); applyPrefs(); });
      S.q("rd-" + k).addEventListener("change", savePrefs);
    });
    el.querySelector("#rd-dir").onclick = function (e) { var b = e.target.closest("button"); if (!b) return; S.pf.rtl = b.dataset.d === "1"; applyPrefs(); savePrefs(); };
    S.q("rd-nl").onclick = function () { turn(S.pf.rtl ? 1 : -1); };
    S.q("rd-nr").onclick = function () { turn(S.pf.rtl ? -1 : 1); };
    S.q("rd-zi").onclick = function () { setZoom(S.zoom + .25); };
    S.q("rd-zo").onclick = function () { setZoom(S.zoom - .25); };
    var gn = S.q("rd-gn"), go = function () { var n = Math.round(Number(gn.value)); if (n >= 1 && S.n) { goTo(clamp(n, 1, S.n)); S.closePanels(); } };
    S.q("rd-bm").onclick = function () {
      if (S.mode !== "canvas" || !S.n) return;
      if (S.bm === S.page) { bmSave(S, 0); toast("تم إزالة الشارة", "ok"); }
      else { bmSave(S, S.page); toast("تم وضع الشارة عند صفحة " + S.page + " — سيفتح الكتاب منها", "ok"); }
      updateBm();
    };
    S.q("rd-bmgo").onclick = function () { if (S.bm >= 1 && S.bm <= S.n) { goTo(S.bm); S.closePanels(); } };
    S.q("rd-gb").onclick = go; gn.addEventListener("keydown", function (e) { if (e.key === "Enter") { e.preventDefault(); go(); } });
    /* السحب والنقر على المسرح */
    var d = null, st = S.stage;
    st.addEventListener("pointerdown", function (e) { if (e.pointerType === "mouse" && e.button !== 0) return; d = { x: e.clientX, y: e.clientY }; if (!panel.hidden || !zp.hidden) { S.closePanels(); d = null; } });
    st.addEventListener("pointercancel", function () { d = null; });
    st.addEventListener("pointerup", function (e) {
      if (!d) return; var dx = e.clientX - d.x, dy = e.clientY - d.y; d = null;
      var moved = Math.sqrt(dx * dx + dy * dy) > 10;
      if (moved) { if (S.mode === "canvas" && S.zoom === 1 && Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.4) turn((dx > 0 ? 1 : -1) * (S.pf.rtl ? 1 : -1)); return; }
      var w = window.innerWidth, x = e.clientX;
      if (S.mode === "canvas" && S.zoom === 1 && x < w * .26) turn(S.pf.rtl ? 1 : -1);
      else if (S.mode === "canvas" && S.zoom === 1 && x > w * .74) turn(S.pf.rtl ? -1 : 1);
      else el.classList.toggle("imm");
    });
    window.addEventListener("resize", S.onResize = function () { clearTimeout(S.rz); S.rz = setTimeout(function () { if (R !== S) return; if (S.mode === "canvas") render(); else frameLayout(S); }, 180); });
  }

  /* ---------- الحالات ---------- */
  function fail(code, retry) {
    var S = R; if (!S) return;
    var m = MSG[code] || MSG.net;
    S.q("rd-load").hidden = true;
    var box = S.q("rd-err"); box.hidden = false;
    box.innerHTML = '<div><h3>' + esc(m[0]) + '</h3><p>' + esc(m[1]) + '</p><div class="ac">' + (retry ? '<button type="button" class="pri" id="rd-re">إعادة المحاولة</button>' : "") + '<button type="button" id="rd-ex">رجوع</button></div></div>';
    var re = box.querySelector("#rd-re"); if (re) re.onclick = function () { box.hidden = true; S.q("rd-load").hidden = false; start(S); };
    box.querySelector("#rd-ex").onclick = close;
  }

  /* ---------- العلامة المائية باسم الطالب ---------- */
  async function watermark(S) {
    var label = "Edu"; try { var u = C && (await C.me()); if (u) label = (u.name && u.name !== "مستخدم Edu" ? u.name + " · " : "") + (u.email || String(u.id || "").slice(0, 8)); } catch (e) {}
    S.label = label; paintWm(S);
  }
  function paintWm(S) {
    if (!S.wm) return;
    var svg = '<svg xmlns="http://www.w3.org/2000/svg" width="340" height="190"><text x="170" y="95" text-anchor="middle" transform="rotate(-24 170 95)" font-family="sans-serif" font-size="14" font-weight="700" fill="#000" fill-opacity="0.08">' + esc(S.label || "Edu") + '</text></svg>';
    S.wm.style.backgroundImage = 'url("data:image/svg+xml;utf8,' + encodeURIComponent(svg) + '")';
  }
  function newWm(S) { var w = document.createElement("div"); w.className = "rd-wm"; S.wm = w; paintWm(S); return w; }

  /* ---------- تشغيل الكتاب ---------- */
  async function start(S) {
    try {
      var url = await getUrl(S.b); if (R !== S) return;
      var did = driveId(url);
      if (did) {
        var px = await proxyOpts(S); if (R !== S) return;
        return startPdf(S, px.url, { headers: px.headers, noFrame: true, alt: "https://drive.usercontent.google.com/download?id=" + encodeURIComponent(did) + "&export=download&confirm=t" });
      }
      await startPdf(S, url);
    } catch (e) { if (R !== S) return; fail(e && e.code ? e.code : "net", !(e && (e.code === "buy" || e.code === "setup" || e.code === "nofile" || e.code === "gone"))); }
  }

  /* ---------- الشارة: تحفظ الصفحة التي توقف عندها الطالب (لكل طالب ولكل كتاب) ---------- */
  function bmKey(S) { return "edu_rd_bm_" + (S.uid || "local") + "_" + S.id; }
  async function bmLoad(S) {
    S.uid = "local"; S.bm = 0;
    try { var u = C && (await C.me()); if (u && u.id) S.uid = String(u.id); } catch (e) {}
    var loc = Number(ls(bmKey(S))) || 0, dbp = 0, c = window.sbClient;
    if (c && S.uid !== "local") {
      try {
        var r = await Promise.race([
          c.from("edu_reading_bookmarks").select("page").eq("user_id", S.uid).eq("book_id", S.id).maybeSingle(),
          new Promise(function (res) { setTimeout(function () { res(null); }, 2500); })
        ]);
        if (r && !r.error && r.data) dbp = Number(r.data.page) || 0;
      } catch (e) {}
    }
    S.bm = dbp || loc || 0;
  }
  function bmSave(S, page) {
    S.bm = page || 0;
    try { if (page) localStorage.setItem(bmKey(S), String(page)); else localStorage.removeItem(bmKey(S)); } catch (e) {}
    var c = window.sbClient; if (!c || S.uid === "local") return;
    try {
      var q = page
        ? c.from("edu_reading_bookmarks").upsert({ user_id: S.uid, book_id: S.id, page: page, updated_at: new Date().toISOString() }, { onConflict: "user_id,book_id" })
        : c.from("edu_reading_bookmarks").delete().eq("user_id", S.uid).eq("book_id", S.id);
      Promise.resolve(q).catch(function () {});
    } catch (e) {}
  }
  function updateBm() {
    var S = R; if (!S || S.mode !== "canvas") return;
    var on = S.bm === S.page, b = S.q("rd-bm");
    b.hidden = false; b.classList.toggle("on", on); b.setAttribute("aria-pressed", on ? "true" : "false");
    b.setAttribute("aria-label", on ? "إزالة الشارة من هذه الصفحة" : "وضع شارة عند هذه الصفحة");
    b.classList.toggle("has", !on && S.bm >= 1);
    if (S.pageEl) S.pageEl.classList.toggle("bm", on);
    var row = S.q("rd-bmrow"); row.hidden = !(S.bm >= 1 && !on); S.q("rd-bmn").textContent = S.bm || "";
  }

  /* روابط Google Drive: نمرّر الملف عبر دالة آمنة (book-file) تتحقق من الشراء ثم تعيد الـ PDF، فيعرضه القارئ صفحة واحدة بصفحة.
     إن لم تُنشر الدالة بعد أو فشلت: نرجع تلقائيًا لمعاينة درايف القديمة. */
  async function proxyOpts(S) {
    var c = window.sbClient, base = c && (c.supabaseUrl || (window.EDU_SB && window.EDU_SB.url)) || "", tok = "";
    try { var r = await c.auth.getSession(); tok = r && r.data && r.data.session && r.data.session.access_token || ""; } catch (e) {}
    var key = (c && (c.supabaseKey || c.anonKey)) || (window.EDU_SB && (window.EDU_SB.key || window.EDU_SB.anonKey)) || "";
    var h = {}; if (key) h.apikey = key;
    if (tok) h.Authorization = "Bearer " + tok; else if (key) h.Authorization = "Bearer " + key;
    return { url: base + "/functions/v1/book-file?book=" + encodeURIComponent(S.id), headers: h };
  }
  async function startPdf(S, url, o) {
    /* روابط درايف: لا نستخدم أي إطار من Google لأنه يطلب تسجيل الدخول بحساب Google */
    var noFrame = !!(o && o.noFrame), alt = noFrame ? "" : "https://docs.google.com/gview?embedded=1&url=" + encodeURIComponent(url);
    function giveUp() { if (noFrame) { fail("net", true); return null; } return startFrame(S, alt); }
    var lib; try { lib = await loadPdfJs(); } catch (e) { return giveUp(); }
    if (R !== S) return;
    var doc;
    try { doc = await lib.getDocument({ url: url, withCredentials: false, httpHeaders: (o && o.headers) || undefined }).promise; }
    catch (e) {
      if (R !== S) return;
      if (o && o.alt) { try { doc = await lib.getDocument({ url: o.alt, withCredentials: false }).promise; } catch (e2) {} }
      if (!doc) { if (R !== S) return; return giveUp(); } /* غالبًا CORS */
    }
    if (R !== S) { try { doc.destroy(); } catch (x) {} return; }
    S.doc = doc; S.n = doc.numPages; S.mode = "canvas";
    await bmLoad(S); if (R !== S) return;
    var saved = Number(ls("edu_rd_p_" + S.id)), byBm = S.bm >= 1 && S.bm <= S.n;
    S.page = byBm ? S.bm : (saved >= 1 && saved <= S.n ? saved : 1);
    try { document.dispatchEvent(new CustomEvent("edu:read-page", { detail: { book: S.b, page: S.page, total: S.n, initial: true } })); } catch (e) {}
    var pg = document.createElement("div"); pg.className = "rd-page"; S.pageEl = pg; S.book.appendChild(pg);
    var rb = document.createElement("div"); rb.className = "rd-rib"; rb.setAttribute("aria-hidden", "true"); pg.appendChild(rb);
    pg.appendChild(newWm(S));
    S.q("rd-load").hidden = true;
    S.q("rd-gn").max = S.n;
    await render();
    if (R === S && S.page > 1) toast(byBm ? "فتحنا الكتاب عند الشارة — صفحة " + S.page : "أكملنا من صفحة " + S.page, "ok");
  }

  function startFrame(S, src) {
    if (R !== S) return;
    S.mode = "frame"; S.el.classList.add("fr");
    var pg = document.createElement("div"); pg.className = "rd-page"; S.pageEl = pg;
    var f = document.createElement("iframe"); f.className = "rd-frame"; f.src = src; f.setAttribute("title", S.b.title || "الكتاب");
    f.setAttribute("sandbox", "allow-scripts allow-same-origin"); f.setAttribute("referrerpolicy", "no-referrer"); f.setAttribute("allow", "");
    pg.appendChild(f);
    var cap = document.createElement("div"); cap.className = "rd-cap"; cap.innerHTML = I.lock; pg.appendChild(cap);
    pg.appendChild(newWm(S)); S.book.appendChild(pg); frameLayout(S);
    S.q("rd-cnt").innerHTML = '<span>مرّر داخل الكتاب لتقليب الصفحات</span>';
    S.q("rd-gorow").style.display = "none";
    f.addEventListener("load", function () { if (R === S) S.q("rd-load").hidden = true; });
    setTimeout(function () { if (R === S) S.q("rd-load").hidden = true; }, 9000);
  }

  /* ---------- الرسم والتقليب ---------- */
  async function render(dirCls) {
    var S = R; if (!S || !S.doc) return;
    var tok = ++S.rt, pn = S.page;
    var pg; try { pg = await S.doc.getPage(pn); } catch (e) { return; }
    if (R !== S || tok !== S.rt) return;
    var v1 = pg.getViewport({ scale: 1 });
    var aw = Math.max(120, S.stage.clientWidth - 24), ah = Math.max(160, S.stage.clientHeight - 146);
    var fit = Math.min(aw / v1.width, ah / v1.height), css = fit * S.zoom, dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    var vp = pg.getViewport({ scale: css * dpr });
    var cv = document.createElement("canvas"); cv.width = Math.floor(vp.width); cv.height = Math.floor(vp.height);
    cv.style.width = Math.floor(vp.width / dpr) + "px"; cv.style.height = Math.floor(vp.height / dpr) + "px";
    try { await pg.render({ canvasContext: cv.getContext("2d", { alpha: false }), viewport: vp }).promise; } catch (e) { return; }
    if (R !== S || tok !== S.rt) return;
    var old = S.pageEl.querySelector("canvas");
    if (old && dirCls) {
      var gh = document.createElement("div"); gh.className = "rd-page rd-ghost " + dirCls; gh.style.background = "none"; gh.style.boxShadow = "none";
      var oc = document.createElement("canvas"); oc.width = old.width; oc.height = old.height; oc.style.cssText = old.style.cssText;
      oc.style.filter = getComputedStyle(old).filter; try { oc.getContext("2d").drawImage(old, 0, 0); } catch (e) {}
      gh.appendChild(oc); S.pageEl.appendChild(gh); setTimeout(function () { if (gh.parentNode) gh.parentNode.removeChild(gh); }, 480);
      S.pageEl.classList.remove("in"); void S.pageEl.offsetWidth; S.pageEl.classList.add("in");
    }
    if (old) old.replaceWith(cv); else S.pageEl.insertBefore(cv, S.pageEl.firstChild);
    S.stage.classList.toggle("zoom", S.zoom > 1);
    S.stage.style.touchAction = S.zoom > 1 ? "pan-x pan-y" : "none";
    updateNav(); ls("edu_rd_p_" + S.id, String(S.page));
    if (pn < S.n) S.doc.getPage(pn + 1).catch(function () {}); /* تحضير الصفحة التالية */
  }

  function updateNav() {
    var S = R; if (!S) return;
    if (S.mode !== "canvas") return;
    S.q("rd-pg").textContent = "صفحة " + S.page + " من " + S.n;
    S.q("rd-pr").style.width = (S.n > 1 ? ((S.page - 1) / (S.n - 1)) * 100 : 100) + "%";
    var nxt = S.page < S.n, prv = S.page > 1, rtl = S.pf.rtl;
    S.q("rd-nl").disabled = !(rtl ? nxt : prv); S.q("rd-nr").disabled = !(rtl ? prv : nxt);
    updateBm();
  }
  /* ---------- التكبير: يبقى على المستوى المختار (يُحفظ ويُطبَّق على كل الصفحات وعند إعادة الفتح) ---------- */
  function loadZoom() { var z = Number(ls("edu_rd_zoom")); return z >= 1 && z <= 3 ? z : 1; }
  function updateZoomUI() {
    var S = R; if (!S || !S.q) return;
    var z = S.zoom, pc = Math.round(z * 100) + "%";
    S.q("rd-zs").value = z; S.q("rd-zv").textContent = pc;
    S.q("rd-zl").textContent = z > 1 ? pc : "";
    S.q("rd-zi").disabled = z >= 3; S.q("rd-zo").disabled = z <= 1; S.q("rd-zrs").disabled = z === 1;
  }
  /* وضع معاينة درايف: نوسّع عرض الإطار فيعيد العارض ترتيب الصفحات بمقياس أكبر، ويتحرك الطالب أفقيًا بالسحب */
  function frameLayout(S) {
    if (!S || S.mode !== "frame" || !S.pageEl) return;
    var bw = Math.min(S.stage.clientWidth - 24, 920), bh = Math.max(160, S.stage.clientHeight - 146), z = S.zoom;
    S.pageEl.style.width = Math.round(bw * z) + "px"; S.pageEl.style.height = bh + "px";
    S.stage.classList.toggle("zoom", z > 1); S.stage.style.touchAction = z > 1 ? "pan-x pan-y" : "auto";
  }
  function goTo(n, delta) {
    var S = R; if (!S || S.mode !== "canvas" || n === S.page) return;
    var d = delta != null ? delta : (n > S.page ? 1 : -1);
    S.page = n; if (S.zoom > 1) { S.stage.scrollTop = 0; }
    try { document.dispatchEvent(new CustomEvent("edu:read-page", { detail: { book: S.b, page: n, total: S.n } })); } catch (e) {}
    render((d > 0) === S.pf.rtl ? "r" : "l");
  }
  function turn(delta) { var S = R; if (!S || S.mode !== "canvas") return; var n = S.page + delta; if (n < 1 || n > S.n) return; goTo(n, delta); }
  function setZoom(z) {
    var S = R; if (!S) return;
    S.zoom = clamp(Math.round(z * 4) / 4, 1, 3); ls("edu_rd_zoom", String(S.zoom)); updateZoomUI();
    if (S.mode === "canvas") render(); else if (S.mode === "frame") frameLayout(S);
  }

  /* ---------- الحماية ---------- */
  function veil(ms) {
    var S = R; if (!S) return;
    S.el.classList.add("guard"); clearTimeout(S.vt);
    if (ms) S.vt = setTimeout(function () { if (R === S && !document.hidden) S.el.classList.remove("guard"); }, ms);
  }
  function unveil() { var S = R; if (S && !document.hidden) { clearTimeout(S.vt); S.el.classList.remove("guard"); } }
  function clipClear() { try { navigator.clipboard && navigator.clipboard.writeText && navigator.clipboard.writeText("© محمي بحقوق الطبع والنشر"); } catch (e) {} }

  async function protect(S) {
    var on = [];
    function add(t, fn, tgt, opt) { (tgt || document).addEventListener(t, fn, opt === undefined ? true : opt); on.push([tgt || document, t, fn, opt === undefined ? true : opt]); }
    S.off = function () { on.forEach(function (x) { x[0].removeEventListener(x[1], x[2], x[3]); }); on = []; };
    /* أندرويد APK: FLAG_SECURE — لقطة الشاشة وتسجيلها وعرض «التطبيقات الأخيرة» تظهر سوداء */
    var L = lock();
    if (isNative() && L && L.readerOn) { try { await L.readerOn(); S.native = true; } catch (e) {} }
    var stop = function (e) { if (R) e.preventDefault(); };
    add("contextmenu", stop); add("dragstart", stop);
    add("selectstart", function (e) { if (R && !(e.target && e.target.tagName === "INPUT")) e.preventDefault(); });
    add("copy", function (e) { if (R) { e.preventDefault(); clipClear(); } }); add("cut", stop);
    add("beforeprint", function () { veil(1500); });
    add("keydown", function (e) {
      if (!R) return;
      var k = String(e.key || ""), lk = k.toLowerCase();
      if (k === "PrintScreen" || k === "Snapshot") { veil(2500); clipClear(); return; }
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && (lk === "s" || lk === "3" || lk === "4" || lk === "5")) { veil(2500); return; } /* قصاصات الشاشة */
      if ((e.ctrlKey || e.metaKey) && ["s", "p", "u", "c", "a"].indexOf(lk) >= 0) { e.preventDefault(); if (lk === "p") veil(1500); return; }
      if (k === "F12") { e.preventDefault(); return; }
      if (k === "Escape") { if (!S.q("rd-panel").hidden || !S.q("rd-zp").hidden) S.closePanels(); else close(); return; }
      if (S.mode !== "canvas" || (e.target && e.target.tagName === "INPUT")) return;
      var rtl = S.pf.rtl;
      if (k === "ArrowLeft") { e.preventDefault(); turn(rtl ? 1 : -1); }
      else if (k === "ArrowRight") { e.preventDefault(); turn(rtl ? -1 : 1); }
      else if (k === "PageDown" || (k === " " && !(e.target && e.target.tagName === "BUTTON")) || k === "ArrowDown") { if (S.zoom === 1) { e.preventDefault(); turn(1); } }
      else if (k === "PageUp" || k === "ArrowUp") { if (S.zoom === 1) { e.preventDefault(); turn(-1); } }
    });
    add("keyup", function (e) { if (R && (e.key === "PrintScreen" || e.key === "Snapshot")) { veil(2500); clipClear(); } });
    /* مغادرة الصفحة/تبديل التطبيقات: تُغطى الشاشة فورًا */
    add("visibilitychange", function () { if (document.hidden) veil(); else { S.vt = setTimeout(unveil, 250); wake(S); } });
    add("blur", function () { if (S.mode === "canvas" && !S.native) veil(); }, window, false);
    add("focus", function () { setTimeout(unveil, 200); }, window, false);
    add("pagehide", function () { veil(); }, window, false);
    wake(S);
    /* ملء الشاشة بهدوء إن سمح المتصفح (يعزّز الاندماج) */
    try { if (!isNative() && document.documentElement.requestFullscreen && !document.fullscreenElement) document.documentElement.requestFullscreen({ navigationUI: "hide" }).catch(function () {}); } catch (e) {}
  }
  /* إبقاء الشاشة مضاءة أثناء القراءة */
  async function wake(S) {
    try { if (navigator.wakeLock && !document.hidden && R === S) { if (S.wl) { try { S.wl.release(); } catch (e) {} } S.wl = await navigator.wakeLock.request("screen"); } } catch (e) {}
  }

  /* ---------- فتح وإغلاق ---------- */
  async function open(b) {
    if (R || !b) return;
    var S = R = { b: b, id: String(b.id), page: 1, n: 0, zoom: loadZoom(), doc: null, mode: "", rt: 0, pf: loadPrefs() };
    try { document.dispatchEvent(new CustomEvent("edu:read-open", { detail: { book: b } })); } catch (e) {}
    build();
    document.documentElement.classList.add("rd-lock");
    try { window.EduFocus && window.EduFocus.enter("reader"); } catch (e) {}   /* وضع التركيز: كتم كل المشتتات */
    try { history.pushState({ lbRead: S.id }, ""); } catch (e) {}
    watermark(S);
    await protect(S);          /* الحماية تعمل قبل ظهور أي صفحة */
    if (R !== S) return;
    start(S);
  }
  function close() {
    if (!R) return;
    if (history.state && history.state.lbRead) { try { history.back(); return; } catch (e) {} }
    finish();
  }
  function finish() {
    var S = R; if (!S) return; R = null;
    try { document.dispatchEvent(new CustomEvent("edu:read-close", { detail: { book: S.b, page: S.page, total: S.n } })); } catch (e) {}
    clearTimeout(S.vt); clearTimeout(S.rz);
    try { window.removeEventListener("resize", S.onResize); } catch (e) {}
    try { S.off && S.off(); } catch (e) {}
    try { S.wl && S.wl.release(); } catch (e) {}
    try { S.doc && S.doc.destroy(); } catch (e) {}
    if (S.native) { var L = lock(); try { L && L.readerOff && L.readerOff(); } catch (e) {} }
    try { if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen(); } catch (e) {}
    document.documentElement.classList.remove("rd-lock");
    try { window.EduFocus && window.EduFocus.leave("reader"); } catch (e) {}
    if (S.el && S.el.parentNode) S.el.parentNode.removeChild(S.el);
    try { var btn = document.getElementById("lb-go"); if (btn) btn.focus({ preventScroll: true }); } catch (e) {}
  }
  /* زر الرجوع في الهاتف يغلق القارئ بدل مغادرة التطبيق */
  window.addEventListener("popstate", function () { if (R && !(history.state && history.state.lbRead)) finish(); });

  window.EduReader = { open: open, close: close };
  /* ربط زر «اقرأ الكتاب» في المكتبة */
  function hook() { if (window.EduLibrary) { window.EduLibrary.onAction = open; return true; } return false; }
  if (!hook()) document.addEventListener("DOMContentLoaded", hook);
})();
