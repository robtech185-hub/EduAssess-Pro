/* =====================================================================
   Edu — الطبقة المشتركة (شاشة التحميل + الباقات + رسائل الترحيب)
   تُحمَّل في <head> بدون defer حتى تظهر شاشة التحميل فورًا.
   ===================================================================== */
(function () {
  "use strict";

  /* ------------------------- أدوات التخزين الآمن ------------------------- */
  var store = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }
  };

  /* ------------------------------ الباقات ------------------------------ */
  // الأسعار: دولار لخارج مصر — جنيه لداخل مصر
  var PLANS = [
    { m: 1, name: "شهر واحد",   egp: 200 },
    { m: 2, name: "شهران",      egp: 390 },
    { m: 3, name: "ثلاثة شهور", egp: 580 }
  ];
  // الأسعار بالجنيه المصري فقط (تُخصم من المحفظة)
  function getRegion() { return "eg"; }
  function setRegion() {}
  function price(plan) { return { n: plan.egp, cur: "ج.م", txt: plan.egp + " ج.م" }; }
  // أقل سعر شهري = الباقة «الأوفر»
  function bestPlan() {
    var best = PLANS[0];
    PLANS.forEach(function (p) { if (p.egp / p.m < best.egp / best.m) best = p; });
    return best;
  }
  function perMonth(plan) { var v = Math.round(plan.egp / plan.m * 100) / 100; return String(v).replace(/\.0+$/, "") + " ج.م / شهر"; }
  // التوفير مقارنةً بسعر الشهر الواحد × المدة
  function saving(plan) { var s = PLANS[0].egp * plan.m - plan.egp; return s > 0 ? s : 0; }

  /* --------------------------- رسائل الترحيب --------------------------- */
  var WELCOME = {
    0: { icon: "gift",   title: "أهلًا بك في Edu", text: "حسابك جاهز. جرّب كل المزايا مجانًا لمدة ٣ أيام." },
    1: { icon: "check",  title: "تم تفعيل باقة الشهر", text: "اشتراكك فعّال الآن. نتمنى لك شهرًا موفّقًا." },
    2: { icon: "check",  title: "تم تفعيل باقة الشهرين", text: "اشتراكك فعّال الآن. نتمنى لك شهرين موفّقين." },
    3: { icon: "check",  title: "تم تفعيل باقة الثلاثة شهور", text: "اشتراكك فعّال الآن. نتمنى لك فصلًا دراسيًا موفّقًا." }
  };

  function studentWelcome(teacher) {
    return { icon: "cap", title: "تم اشتراكك بنجاح", text: "ستصلك مواعيد اختبارات " + (teacher || "المعلم") + " أولًا بأول." };
  }

  /* ----------------------------- نافذة الترحيب ----------------------------- */
  // نافذة صغيرة بنفس شكل رسائل التطبيق (EduUI) — أيقونة + عنوان + سطر واحد + زر
  var WI = {
    gift: '<rect x="3" y="8" width="18" height="4" rx="1"/><path d="M12 8v13M19 12v9H5v-9"/><path d="M7.5 8a2.5 2.5 0 0 1 0-5C11 3 12 8 12 8s1-5 4.5-5a2.5 2.5 0 0 1 0 5"/>',
    check: '<path d="M20 6L9 17l-5-5"/>',
    cap: '<path d="M22 10L12 5 2 10l10 5 10-5z"/><path d="M6 12v5c3 2 9 2 12 0v-5"/>'
  };
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }

  // data: { icon, title, text } — opts: { name, closeLabel, actions:[{label,href,cls,target}], onClose }
  function showWelcome(data, opts) {
    opts = opts || {};
    var ov = document.createElement("div"); ov.className = "eu-ov"; ov.style.zIndex = 2147482000;
    var title = data.title;
    if (opts.name) title += "، " + opts.name;
    var acts = (opts.actions || []).map(function (a) {
      return '<a class="eu-b go" style="display:flex;align-items:center;justify-content:center;text-decoration:none" href="' + esc(a.href) + '"' + (a.target ? ' target="' + a.target + '" rel="noopener"' : "") + ">" + esc(a.label) + "</a>";
    }).join("");
    ov.innerHTML = '<div class="eu-dlg ok" role="dialog" aria-modal="true"><div class="eu-di"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (WI[data.icon] || WI.check) + '</svg></div>' +
      "<h3>" + esc(title) + '</h3><div class="eu-dm"><p>' + esc(data.text) + '</p></div><div class="eu-da">' + acts +
      '<button type="button" class="eu-b ' + (acts ? "ghost" : "go") + '" data-close>' + esc(opts.closeLabel || "ابدأ الآن") + "</button></div></div>";
    function close() { document.removeEventListener("keydown", onKey); ov.classList.remove("in"); setTimeout(function () { if (ov.parentNode) ov.parentNode.removeChild(ov); }, 220); if (opts.onClose) opts.onClose(); }
    function onKey(e) { if (e.key === "Escape") close(); }
    ov.addEventListener("click", function (e) { if (e.target === ov || (e.target.closest && e.target.closest("[data-close]"))) close(); });
    document.addEventListener("keydown", onKey);
    document.body.appendChild(ov);
    requestAnimationFrame(function () { ov.classList.add("in"); });
    return { close: close };
  }
  function confetti() {}

  /* ------------------------------ شاشة التحميل ------------------------------ */
  var scriptEl = document.currentScript;
  var MIN = scriptEl && +scriptEl.getAttribute("data-min") || 1200;
  var base = (scriptEl && scriptEl.src) ? scriptEl.src.replace(/[^\/]*$/, "") : "assets/";
  var started = Date.now();

  function buildLoader() {
    var el = document.createElement("div");
    el.id = "edu-loader"; el.setAttribute("role", "status"); el.setAttribute("aria-live", "polite"); el.setAttribute("aria-label", "جارٍ التحميل");
    var letters = "Edu".split("").map(function (c, i) { return '<span style="animation-delay:' + (0.25 + i * 0.06) + 's">' + c + "</span>"; }).join("");
    letters += '<span class="g" style="animation-delay:.85s">&nbsp;Pro</span>';
    el.innerHTML =
      '<div class="ld-wrap">' +
      '<div class="ld-stage"><div class="ld-ring r1"><i></i></div><div class="ld-ring r2"><i></i></div><div class="ld-ring r3"><i></i></div>' +
      '<div class="ld-badge"><img src="' + base + 'logo-sm.png" alt="شعار Edu" width="92" height="98"></div></div>' +
      '<div class="ld-name">' + letters + "</div>" +
      '<div class="ld-sub" id="ld-sub">نجهّز لك تجربة تعليمية مميزة…</div>' +
      '<div class="ld-bar"><b id="ld-fill"></b></div><div class="ld-pct" id="ld-pct">0%</div></div>';
    return el;
  }

  var loader = buildLoader();
  (document.body || document.documentElement).appendChild(loader);
  document.documentElement.classList.add("ld-on");
  // قفل التمرير حتى ينتهي التحميل
  var lockStyle = document.createElement("style"); lockStyle.textContent = "html.ld-on,html.ld-on body{overflow:hidden!important}"; document.head.appendChild(lockStyle);

  var msgs = ["نجهّز لك تجربة تعليمية مميزة…", "التعلّم رحلة… وأنت على الطريق الصحيح", "كل اختبار خطوة نحو التفوّق", "لحظات ونبدأ ✨"];
  var mi = 0, pct = 0, done = false;
  var tick = setInterval(function () {
    if (done) return;
    pct = Math.min(92, pct + (pct < 60 ? 6 : 2));
    paint();
  }, 130);
  var mt = setInterval(function () {
    var s = document.getElementById("ld-sub"); if (!s) return;
    mi = (mi + 1) % msgs.length; s.style.opacity = 0;
    setTimeout(function () { s.textContent = msgs[mi]; s.style.opacity = 1; }, 300);
  }, 1500);
  function paint() {
    var f = document.getElementById("ld-fill"), p = document.getElementById("ld-pct");
    if (f) f.style.width = pct + "%"; if (p) p.textContent = Math.round(pct) + "%";
  }
  function finish() {
    if (done) return; done = true;
    clearInterval(tick); clearInterval(mt);
    pct = 100; paint();
    setTimeout(function () {
      loader.classList.add("out");
      document.documentElement.classList.remove("ld-on");
      document.documentElement.classList.add("ld-done");
      setTimeout(function () { if (loader.parentNode) loader.parentNode.removeChild(loader); if (lockStyle.parentNode) lockStyle.parentNode.removeChild(lockStyle); }, 1000);
      try { window.dispatchEvent(new Event("edu:ready")); } catch (e) {}
    }, 320);
  }
  function onLoad() {
    var wait = Math.max(0, MIN - (Date.now() - started));
    setTimeout(finish, wait);
  }
  if (document.readyState === "complete") onLoad(); else window.addEventListener("load", onLoad);
  setTimeout(finish, 6500); // صمّام أمان: لا تعلق الشاشة أبدًا

  /* ------------------------------- واجهة عامة ------------------------------- */
  window.EDU = {
    WA: "201012645837",
    PLANS: PLANS, WELCOME: WELCOME,
    store: store, esc: esc,
    getRegion: getRegion, setRegion: setRegion,
    price: price, bestPlan: bestPlan, perMonth: perMonth, saving: saving,
    isEgyptName: function (s) { return /مصر|egypt|^eg$/i.test(String(s || "").trim()); },
    showWelcome: showWelcome, studentWelcome: studentWelcome, confetti: confetti
  };
})();
