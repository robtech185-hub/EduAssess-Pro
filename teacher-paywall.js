/* ============================================================
   وضع القفل للمعلم (Paywall)
   عند انتهاء التجربة المجانية أو الاشتراك:
   - لا يُسمح إلا بصفحة «حسابي» (me) لتجديد الاشتراك.
   - إخفاء الرسائل (الطلاب + أولياء الأمور) ومنع فتحها أو الرد عليها.
   - رسالة تحفيزية تتغير كل يوم (لافتة ثابتة + نافذة مرة يوميًا) حتى يجدّد.
   - يُفتح القفل تلقائيًا فور تجديد الاشتراك (boot() يستدعي apply من جديد).
   ملاحظة: هذا الملف يضبط الواجهة فقط؛ الحماية الفعلية على الخادم
   في teacher-paywall.sql (سياسات RLS).
   الاستخدام: EduPaywall.apply(meRow, endDate)
   ============================================================ */
(function () {
  "use strict";

  var ALLOWED = "me";                       /* الصفحة الوحيدة المسموحة وقت القفل */
  var S = { locked: false, me: null, end: null, paid: false, subs: null, unread: null, timer: null, orig: null, toastAt: 0 };

  /* ---------- أدوات ---------- */
  function $(id) { return document.getElementById(id); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  function dayNo() { var d = new Date(); return Math.floor((d.getTime() - d.getTimezoneOffset() * 6e4) / 864e5); }
  function firstName() { return ((S.me && S.me.full_name) || "").trim().split(/\s+/)[0] || "أيها المعلم"; }
  function daysSince() { return S.end ? Math.max(0, Math.floor((Date.now() - S.end.getTime()) / 864e5)) : 0; }

  /* ---------- الرسائل التحفيزية (واحدة لكل يوم، تتبدّل يوميًا) ----------
     {name} الاسم الأول · {subs} عدد المشتركين · {unread} رسائل الطلاب غير المقروءة · {days} أيام منذ الانتهاء
     أي رسالة تحوي متغيّرًا غير متوفر (أو صفرًا) تُتخطّى تلقائيًا. */
  var POOL_TRIAL = [
    "أهلًا {name}! انتهت تجربتك المجانية، وأثرك مع طلابك بدأ للتو. اشترك الآن وواصل رحلتك.",
    "طلابك ({subs} مشترك) بانتظار اختباراتك القادمة. جدّد الآن وأكمل ما بدأته.",
    "لديك {unread} رسالة من طلابك لم تُقرأ بعد. بتجديد اشتراكك تعود إليها فورًا.",
    "التجربة المجانية كانت البداية فقط. باقة واحدة تعيد لك الاختبارات والنتائج والشهادات كلها.",
    "كل يوم تأخير هو يوم بلا متابعة لطلابك. جدّد الآن بخطوة واحدة عبر كاشير.",
    "{name}، الطلاب الذين يتابعهم معلّم نشِط يتقدّمون أسرع. عُد لتكمل أثرك الطيب.",
    "حسابك محفوظ بكل بياناتك وطلابك، وبانتظار تجديدك فقط. أيام قليلة تفصلك عن العودة الكاملة.",
    "اختر الباقة الأوفر شهريًا ووفّر على نفسك، واختر المدة التي تناسبك.",
    "العلم نور، والمعلم الذي يستمر يصنع فرقًا. جدّد اشتراكك واستمر في عطائك.",
    "ما زلت على بعد خطوة من العودة: اختر باقتك وادفع عبر كاشير، وينفتح كل شيء فورًا."
  ];
  var POOL_SUB = [
    "أهلًا بعودتك {name}! انتهى اشتراكك، وطلابك ({subs}) يفتقدون اختباراتك. جدّد الآن وعُد في ثوانٍ.",
    "لديك {unread} رسالة من طلابك وأولياء أمورهم بانتظار ردك. جدّد اشتراكك لتقرأها وتجيب عنها.",
    "منذ {days} يوم وطلابك دون متابعة منك. تجديد واحد يعيد كل شيء كما كان.",
    "بياناتك وطلابك ونتائجك محفوظة بالكامل، وتنتظر تجديدك فقط. لا شيء ضاع.",
    "{name}، استمرارك هو سر ثقة طلابك بك. جدّد اليوم ولا تقطع الحبل.",
    "كل اختبار تنشره يبني ثقة أكبر. جدّد اشتراكك وواصل نجاحك مع طلابك.",
    "الأوفر شهريًا هو التجديد لعدة أشهر دفعة واحدة. اطّلع على الباقات أسفل هذه الصفحة.",
    "أولياء الأمور يتابعون تقدّم أبنائهم معك. جدّد لتعود إلى الرد عليهم والتواصل معهم.",
    "خطوة واحدة تفصلك عن العودة: اختر باقتك وادفع مباشرة، ويُفتح الحساب تلقائيًا.",
    "المعلم المتميز لا يتوقف. جدّد اشتراكك الآن وعُد لقيادة طلابك نحو التفوق."
  ];

  function todaysMessage() {
    if (window.Capacitor && Capacitor.isNativePlatform && Capacitor.isNativePlatform()) return "انتهت مدة اشتراكك. بياناتك محفوظة بالكامل.";
    var pool = S.paid ? POOL_SUB : POOL_TRIAL, n = pool.length, start = dayNo() % n;
    var vars = { name: firstName(), subs: S.subs, unread: S.unread, days: daysSince() };
    for (var i = 0; i < n; i++) {
      var txt = pool[(start + i) % n], ok = true;
      txt = txt.replace(/\{(\w+)\}/g, function (_, k) {
        var v = vars[k];
        if (k !== "name" && (v == null || Number(v) <= 0)) ok = false;
        return v == null ? "" : v;
      });
      if (ok) return txt;
    }
    return pool[0].replace(/\{\w+\}/g, "");
  }

  /* ---------- الأنماط ---------- */
  var CSS = [
    "body.sub-locked #tabs,body.sub-locked #moreOv,body.sub-locked #tm,body.sub-locked #tl,body.sub-locked #pc-btn,body.sub-locked #lock,body.sub-locked .pc-ov{display:none!important}",
    "#pw-box{margin:16px 0 0}",
    ".pw-ban{position:relative;overflow:hidden;border-radius:24px;padding:22px 20px;color:#fff;background:linear-gradient(135deg,#0A2260,#1F63E0 70%);border-bottom:4px solid var(--gold,#FFB400);box-shadow:0 18px 44px rgba(10,34,96,.25)}",
    ".pw-ban:before{content:'';position:absolute;inset-inline-end:-40px;top:-40px;width:160px;height:160px;border-radius:50%;background:rgba(255,255,255,.08)}",
    ".pw-ban h2{margin:0 0 6px;font-size:21px;line-height:1.5;color:#fff}",
    ".pw-ban .pw-msg{margin:0;font-size:15.5px;line-height:1.9;color:#EAF1FF;font-weight:600}",
    ".pw-chips{display:flex;flex-wrap:wrap;gap:8px;margin:14px 0 0}",
    ".pw-chips span{background:rgba(255,255,255,.14);border:1px solid rgba(255,255,255,.25);border-radius:99px;padding:5px 13px;font-size:13px;font-weight:700}",
    ".pw-act{display:flex;flex-wrap:wrap;gap:10px;margin-top:16px}",
    ".pw-act .btn{flex:1;min-width:150px}",
    ".pw-note{margin:12px 0 0;font-size:13px;color:#C9D8F5;line-height:1.8}",
    ".pw-ov{position:fixed;inset:0;z-index:99999;background:rgba(8,20,56,.72);backdrop-filter:blur(6px);display:grid;place-items:center;padding:18px;animation:pwIn .25s both}",
    ".pw-md{width:min(460px,100%);background:#fff;border-radius:28px;padding:26px 22px 20px;text-align:center;box-shadow:0 30px 80px rgba(0,0,0,.4);border-top:6px solid var(--gold,#FFB400);animation:pwUp .35s both}",
    ".pw-md .pw-em{font-size:46px;line-height:1}",
    ".pw-md h3{margin:10px 0 8px;font-size:20px;color:var(--deep,#0A2260)}",
    ".pw-md p{margin:0 0 16px;font-size:15.5px;line-height:1.9;color:var(--ink,#1c2540)}",
    ".pw-md .btn{width:100%;margin-top:8px}",
    ".pw-md .pw-later{display:block;margin:12px auto 0;background:none;border:0;color:var(--mut,#6b7690);font:600 13px IBM Plex Sans Arabic,sans-serif;cursor:pointer}",
    "@keyframes pwIn{from{opacity:0}to{opacity:1}}@keyframes pwUp{from{opacity:0;transform:translateY(24px) scale(.96)}to{opacity:1;transform:none}}"
  ].join("");
  function injectCss() {
    if ($("pw-css")) return;
    var st = document.createElement("style"); st.id = "pw-css"; st.textContent = CSS; document.head.appendChild(st);
  }

  /* ---------- لافتة التجديد في أعلى «حسابي» ---------- */
  function bannerHtml() {
    var kind = S.paid ? "انتهى اشتراكك" : "انتهت تجربتك المجانية";
    var chips = [];
    chips.push("<span>منذ " + (daysSince() || "اليوم") + (daysSince() ? " يوم" : "") + "</span>");
    if (S.subs > 0) chips.push("<span>" + S.subs + " مشترك ينتظرونك</span>");
    if (S.unread > 0) chips.push("<span>" + S.unread + " رسالة غير مقروءة</span>");
    return '<div class="pw-ban" role="alert">' +
      "<h2>🔒 " + kind + " — الحساب في وضع القفل</h2>" +
      '<p class="pw-msg">' + esc(todaysMessage()) + "</p>" +
      '<div class="pw-chips">' + chips.join("") + "</div>" +
      '<div class="pw-act"><button type="button" class="btn g" id="pw-renew">جدّد اشتراكك الآن</button>' +
      '<button type="button" class="btn o" id="pw-topup">اشحن رصيد المحفظة</button></div>' +
      '<p class="pw-note">الأقسام الأخرى والرسائل متوقفة مؤقتًا إلى أن تجدّد. بياناتك وطلابك محفوظون، ويُفتح كل شيء تلقائيًا فور التجديد.</p></div>';
  }
  function renderBanner() {
    var me = $("me"); if (!me) return;
    var box = $("pw-box");
    if (!box) { box = document.createElement("div"); box.id = "pw-box"; me.insertBefore(box, me.firstChild); }
    box.innerHTML = bannerHtml();
    var r = $("pw-renew"), t = $("pw-topup");
    if (r) r.onclick = scrollToPlans;
    if (t) t.onclick = topup;
  }
  function removeBanner() { var b = $("pw-box"); if (b) b.remove(); }
  function scrollToPlans() {
    var p = $("plans"), c = p && (p.closest(".card") || p);
    if (c) c.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  function topup() {
    try { if (window.EduWallet && EduWallet.topup) return EduWallet.topup(); } catch (e) {}
    scrollToPlans();
  }

  /* ---------- النافذة اليومية (مرة واحدة كل يوم) ---------- */
  function dailyModal() {
    if (!S.me || $("pw-ov")) return;
    var key = "edu_pw_day_" + S.me.id;
    if (lsGet(key) === String(dayNo())) return;
    lsSet(key, String(dayNo()));
    var ov = document.createElement("div"); ov.className = "pw-ov"; ov.id = "pw-ov";
    ov.innerHTML = '<div class="pw-md" role="dialog" aria-modal="true"><div class="pw-em">' + (S.paid ? "⏳" : "🎓") + "</div>" +
      "<h3>" + (S.paid ? "اشتراكك منتهٍ — عُد إلى طلابك" : "تجربتك المجانية انتهت") + "</h3>" +
      "<p>" + esc(todaysMessage()) + "</p>" +
      '<button type="button" class="btn g" id="pw-go">جدّد الآن</button>' +
      '<button type="button" class="pw-later" id="pw-lt">لاحقًا</button></div>';
    document.body.appendChild(ov);
    function close() { ov.remove(); }
    $("pw-go").onclick = function () { close(); scrollToPlans(); };
    $("pw-lt").onclick = close;
  }

  /* ---------- أرقام تحفيزية (تفشل بصمت إن لم تتوفر) ---------- */
  async function loadNumbers() {
    var sb = window.sbClient; if (!sb) return;
    try { var r = await sb.rpc("my_subscribers"); if (!r.error) S.subs = (r.data || []).length; } catch (e) {}
    try { var u = await sb.rpc("edu_teacher_locked_unread"); if (!u.error && u.data != null) S.unread = Number(u.data) || 0; } catch (e) {}
  }

  /* ---------- حارس التنقل (يلفّ showPg في آخر الصفحة ليكون الأخير) ---------- */
  function installGate() {
    if (S.orig || typeof window.showPg !== "function") return;
    S.orig = window.showPg;
    window.showPg = function (p) {
      if (S.locked && p !== ALLOWED) {
        var wasWallet = p === "wal";
        if (Date.now() - S.toastAt > 4000 && p !== "acc") {
          S.toastAt = Date.now();
          try { if (window.EduUI && EduUI.toast) EduUI.toast("هذا القسم يُفتح فور تجديد اشتراكك — بياناتك وطلابك محفوظون بأمان.", "err", { kind: "lock", icon: "lock", title: "الحساب في وضع القفل", ms: 5600, action: wasWallet ? null : { label: "جدّد الآن", onClick: scrollToPlans } }); } catch (e) {}
        }
        var r = S.orig.call(this, ALLOWED);
        if (wasWallet) setTimeout(topup, 250);        /* رصيد غير كافٍ أثناء الشراء → نافذة الشحن */
        return r;
      }
      return S.orig.apply(this, arguments);
    };
  }

  /* ---------- تعطيل الرسائل ---------- */
  function killMessages() {
    try { if (window.EduParentChat && EduParentChat.close) EduParentChat.close(); } catch (e) {}
    var b = $("tm-b"); if (b) b.style.display = "none";
    var pc = document.querySelector(".pc-ov"); if (pc) pc.remove();
  }

  /* ---------- القفل / الفتح ---------- */
  function lock() {
    if (S.locked) { renderBanner(); return; }
    S.locked = true;
    document.body.classList.add("sub-locked");
    killMessages();
    if (typeof window.showPg === "function") window.showPg(ALLOWED);
    renderBanner();
    setTimeout(dailyModal, 700);
    loadNumbers().then(function () { if (S.locked) renderBanner(); });
  }
  function unlock() {
    if (!S.locked) { removeBanner(); return; }
    S.locked = false;
    document.body.classList.remove("sub-locked");
    removeBanner();
    var ov = $("pw-ov"); if (ov) ov.remove();
    try { if (typeof window.showPg === "function") window.showPg("acc"); } catch (e) {}
  }

  function apply(meRow, endDate) {
    injectCss(); installGate();
    S.me = meRow || S.me; S.end = endDate || S.end;
    if (!S.me || !S.end) return;
    S.paid = !!S.me.subscription_ends_at;   /* سبق أن اشترك → «انتهى اشتراكك»، وإلا «انتهت التجربة» */
    if (S.end.getTime() > Date.now()) unlock(); else lock();
    /* مراقبة انتهاء الفترة أثناء بقاء الصفحة مفتوحة */
    if (!S.timer) S.timer = setInterval(function () { if (S.me && S.end && S.end.getTime() <= Date.now() && !S.locked) lock(); }, 20000);
  }

  window.EduPaywall = {
    apply: apply,
    locked: function () { return S.locked; },
    message: todaysMessage
  };
  injectCss(); installGate();
  /* boot() قد يسبق تحميل هذا الملف (جلسة سريعة): نطبّق ما تأجّل */
  if (window.__pw) { var q = window.__pw; window.__pw = null; apply(q[0], q[1]); }
})();
