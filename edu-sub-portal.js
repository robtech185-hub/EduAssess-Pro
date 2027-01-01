/* =====================================================================
   Edu — قسم الاشتراك + التجربة المجانية (7 أيام) + وضع القفل
   مشترك لبوابة الطالب (exam.html) وبوابة ولي الأمر (parent.html)
   بنفس آلية قسم اشتراك المعلم ونظام التصميم Material Design 3.
   ===================================================================== */
(function () {
  "use strict";

  var TRIAL_DAYS = 7;
  var DEFAULT_PLANS = [
    { m: 1,  name: "شهر واحد",  egp: 30  },
    { m: 12, name: "سنة كاملة", egp: 300 }
  ];

  var STATE = {
    role: null,         // "student" | "parent"
    sb: null,
    user: null,
    profile: null,
    root: null,
    goSub: null,
    onLockChange: null,
    locked: false,
    access: true,       // server result from edu_my_access
    hasServerAccess: false,
    paid: false,
    subEndsAt: null,
    trialEndsAt: null,
    end: null,
    timer: null,
    toastAt: 0,
    checking: false
  };

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }
  function lsGet(k) { try { return localStorage.getItem(k); } catch (_) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); } catch (_) {} }
  function dayNo() { var d = new Date(); return Math.floor((d.getTime() - d.getTimezoneOffset() * 6e4) / 864e5); }
  function isNative() { return !!(window.Capacitor && Capacitor.isNativePlatform && Capacitor.isNativePlatform()); }

  function getPlans() {
    if (window.EDU && Array.isArray(window.EDU.PLANS) && window.EDU.PLANS.length) return window.EDU.PLANS;
    return DEFAULT_PLANS;
  }

  function bestPlan(plans) {
    var best = plans[0];
    plans.forEach(function (p) { if (p.egp / p.m < best.egp / best.m) best = p; });
    return best;
  }

  function saving(plans, p) {
    var s = plans[0].egp * p.m - p.egp;
    return s > 0 ? s : 0;
  }

  function roleLabel(role) {
    return role === "parent" ? "ولي أمر" : "طالب";
  }

  function notify(msg, kind, title) {
    try {
      if (window.EduUI && window.EduUI.toast) {
        window.EduUI.toast(msg, kind || "info", { title: title || "", ms: 5000 });
        return;
      }
      if (window.EduDialog && window.EduDialog.toast) {
        window.EduDialog.toast(msg, kind || "info");
        return;
      }
    } catch (_) {}
    if (window.EduMsg) window.EduMsg.alert(msg, title); else alert(msg);
  }

  function firstName() {
    var nm = (STATE.profile && STATE.profile.name) ||
             (STATE.user && STATE.user.user_metadata && STATE.user.user_metadata.full_name) ||
             "";
    return nm.trim().split(/\s+/)[0] || (STATE.role === "parent" ? "ولي الأمر" : "بطلنا");
  }

  function daysLeft() {
    if (!STATE.end) return 0;
    return Math.max(0, Math.ceil((STATE.end.getTime() - Date.now()) / 864e5));
  }

  function daysSince() {
    if (!STATE.end) return 0;
    return Math.max(0, Math.floor((Date.now() - STATE.end.getTime()) / 864e5));
  }

  function lockedMessage() {
    var n = firstName();
    if (STATE.role === "parent") {
      return STATE.paid
        ? "أهلًا " + n + "! انتهى اشتراكك، ومتابعة أبنائك وتقاريرهم ورسائلهم محفوظة بالكامل. جدّد الآن وعُد فورًا."
        : "أهلًا " + n + "! انتهت تجربتك المجانية (7 أيام). اختر باقة الآن لتواصل متابعة تقارير أبنائك وشهاداتهم وتنبيهاتهم.";
    }
    return STATE.paid
      ? "أهلًا " + n + "! انتهى اشتراكك، ونتائجك وشهاداتك وتقدمك محفوظة بالكامل. جدّد الآن وأكمل رحلتك."
      : "أهلًا " + n + "! انتهت تجربتك المجانية (7 أيام). اختر باقة الآن لتفتح الاختبارات والإحصائيات والشهادات فورًا.";
  }

  /* ---------- قراءة حالة الاشتراك + التجربة المجانية 7 أيام ---------- */
  async function refreshStatus() {
    if (!STATE.sb || !STATE.user || STATE.checking) return;
    STATE.checking = true;
    try {
      var u = STATE.user;
      var createdAt = u.created_at ? new Date(u.created_at) : new Date();
      var defaultTrialEnd = new Date(createdAt.getTime() + TRIAL_DAYS * 864e5);
      var trialEnd = defaultTrialEnd;
      var subEnd = null;

      // محاولة قراءة أعمدة الاشتراك إن وجدت في ملف المستخدم
      try {
        if (STATE.role === "student") {
          var sr = await STATE.sb.from("student_profiles").select("trial_ends_at,subscription_ends_at").eq("user_id", u.id).maybeSingle();
          if (!sr.error && sr.data) {
            if (sr.data.trial_ends_at) trialEnd = new Date(sr.data.trial_ends_at);
            if (sr.data.subscription_ends_at) subEnd = new Date(sr.data.subscription_ends_at);
          }
        } else if (STATE.role === "parent") {
          var pr = await STATE.sb.from("parent_profiles").select("trial_ends_at,subscription_ends_at").eq("user_id", u.id).maybeSingle();
          if (!pr.error && pr.data) {
            if (pr.data.trial_ends_at) trialEnd = new Date(pr.data.trial_ends_at);
            if (pr.data.subscription_ends_at) subEnd = new Date(pr.data.subscription_ends_at);
          }
        }
      } catch (_) {}

      // المصدر المعتمد لتاريخ التجربة والاشتراك
      try {
        var st = await STATE.sb.rpc("edu_my_status");
        if (!st.error && st.data) {
          if (st.data.trial_end) trialEnd = new Date(st.data.trial_end);
          subEnd = st.data.sub_end ? new Date(st.data.sub_end) : null;
        }
      } catch (_) {}

      STATE.trialEndsAt = trialEnd;
      STATE.subEndsAt = subEnd;
      STATE.paid = !!(subEnd && subEnd.getTime() > Date.now());
      STATE.end = new Date(Math.max(trialEnd.getTime(), subEnd ? subEnd.getTime() : 0));

      // التحقق المعتمد من الخادم (edu_my_access)
      var serverOk = false;
      try {
        var r = await STATE.sb.rpc("edu_my_access");
        if (!r.error && typeof r.data === "boolean") {
          STATE.hasServerAccess = true;
          STATE.access = r.data;
          serverOk = true;
        }
      } catch (_) {}

      var shouldLock;
      if (serverOk) {
        shouldLock = STATE.access === false;
      } else {
        shouldLock = STATE.end.getTime() <= Date.now();
      }

      if (shouldLock) applyLock();
      else applyUnlock();
      render();
    } finally {
      STATE.checking = false;
    }
  }

  /* ---------- القفل / الفتح ---------- */
  function applyLock() {
    var changed = !STATE.locked;
    STATE.locked = true;
    document.body.classList.add("sub-locked");
    document.body.classList.add(STATE.role === "parent" ? "parent-sub-locked" : "student-sub-locked");
    try {
      if (window.EduParentChat && window.EduParentChat.close) window.EduParentChat.close();
    } catch (_) {}
    var moreOv = $("moreOv");
    if (moreOv) moreOv.hidden = true;
    if (changed && typeof STATE.onLockChange === "function") STATE.onLockChange(true);
    if (typeof STATE.goSub === "function") STATE.goSub();
    setTimeout(showDailyModal, 600);
  }

  function applyUnlock() {
    var changed = STATE.locked;
    STATE.locked = false;
    document.body.classList.remove("sub-locked", "parent-sub-locked", "student-sub-locked");
    var ov = $("spw-ov");
    if (ov) ov.remove();
    if (changed && typeof STATE.onLockChange === "function") STATE.onLockChange(false);
  }

  /* ---------- نافذة التذكير اليومية ---------- */
  function showDailyModal() {
    if (!STATE.locked || !STATE.user || $("spw-ov")) return;
    var key = "edu_spw_day_" + STATE.role + "_" + STATE.user.id;
    if (lsGet(key) === String(dayNo())) return;
    lsSet(key, String(dayNo()));

    var ov = document.createElement("div");
    ov.className = "spw-ov";
    ov.id = "spw-ov";
    ov.innerHTML =
      '<div class="spw-md" role="dialog" aria-modal="true">' +
        '<div class="spw-em">' + (STATE.paid ? "⏳" : "🎓") + "</div>" +
        "<h3>" + (STATE.paid ? "انتهى اشتراكك — جدّد الآن" : "انتهت تجربتك المجانية (7 أيام)") + "</h3>" +
        "<p>" + esc(lockedMessage()) + "</p>" +
        '<button type="button" class="btn g" id="spw-go">استعراض الباقات والتجديد</button>' +
        '<button type="button" class="spw-later" id="spw-lt">لاحقًا</button>' +
      "</div>";
    document.body.appendChild(ov);
    function close() { ov.remove(); }
    $("spw-go").onclick = function () { close(); scrollToPlans(); };
    $("spw-lt").onclick = close;
  }

  function scrollToPlans() {
    var el = STATE.root && STATE.root.querySelector(".spw-plans-card");
    if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  /* ---------- الدفع ---------- */
  async function buyPlan(months, btn) {
    if (!btn || btn.disabled) return;
    btn.disabled = true;
    var oldTxt = btn.textContent;
    btn.textContent = "جارٍ تجهيز الدفع…";
    try {
      if (isNative() && window.EduSub && window.EduSub.buy) {
        await window.EduSub.buy(months, btn);
        btn.textContent = oldTxt;
        return;
      }
      var r = await STATE.sb.functions.invoke("kashier-checkout", {
        body: { action: "create", months: months }
      });
      if (r.error || !r.data || !r.data.url) {
        var detail = "";
        try {
          if (r.error && r.error.context && r.error.context.json) {
            var j = await r.error.context.json();
            detail = j.detail || j.error || j.message || "";
          }
        } catch (_) {}
        if (!detail) detail = (r.error && r.error.message) || (r.data && r.data.error) || "حاول مرة أخرى";
        console.error("checkout:", detail);
        notify("تعذر فتح صفحة الدفع الآن. لم يُخصم أي مبلغ، حاول مرة أخرى بعد قليل.", "err", "الدفع");
        btn.disabled = false;
        btn.textContent = oldTxt;
        return;
      }
      lsSet("eduassess_plan_choice", String(months));
      location.href = r.data.url;
    } catch (e) {
      console.error("checkout:", e);
      notify("تعذر الاتصال ببوابة الدفع. تحقق من الإنترنت ثم حاول مرة أخرى.", "err", "الدفع");
      btn.disabled = false;
      btn.textContent = oldTxt;
    }
  }

  /* ---------- رسم قسم الاشتراك (بنفس تصميم قسم المعلم + M3) ---------- */
  function buildDaysGrid(left) {
    if (left <= 0) return '<p class="spw-expired-txt">لا توجد أيام متاحة حاليًا — جدّد باقتك لتفعيل الحساب فورًا.</p>';
    var maxDays = Math.min(left, 60);
    var html = '<div class="days spw-days">';
    var start = new Date();
    start.setHours(0, 0, 0, 0);
    for (var i = 0; i < maxDays; i++) {
      var d = new Date(start.getTime() + i * 864e5);
      html += '<div class="' + (i === 0 ? "t" : "") + '">' +
        d.getDate() + "/" + (d.getMonth() + 1) + "<br>" +
        d.toLocaleDateString("ar", { weekday: "short" }) +
      "</div>";
    }
    html += "</div>";
    return html;
  }

  function render() {
    var root = STATE.root;
    if (!root || !STATE.user) return;

    var left = daysLeft();
    var end = STATE.end || new Date();
    var created = STATE.user.created_at ? new Date(STATE.user.created_at) : new Date();
    var nm = (STATE.profile && STATE.profile.name) ||
             (STATE.user.user_metadata && STATE.user.user_metadata.full_name) ||
             STATE.user.email || "—";
    var email = (STATE.profile && STATE.profile.email) || STATE.user.email || "—";
    var statusLabel = STATE.locked ? "منتهي — مقفل" : (STATE.paid ? "مشترك" : "تجربة مجانية");
    var statusCls = STATE.locked ? "bad" : (STATE.paid ? "ok" : "tr");
    var plans = getPlans();
    var best = bestPlan(plans);
    var native = isNative();

    var banTitle = STATE.locked
      ? (STATE.paid ? "انتهى اشتراكك — الحساب في وضع القفل" : "انتهت تجربتك المجانية (7 أيام)")
      : (STATE.paid ? "اشتراكك فعّال" : "أنت في التجربة المجانية (7 أيام)");

    var banMsg = STATE.locked
      ? lockedMessage()
      : (STATE.paid
          ? "يمكنك استخدام جميع أقسام البوابة بلا قيود. ينتهي اشتراكك في " + end.toLocaleDateString("ar-EG") + "."
          : "تستمتع بكامل مزايا الحساب مجانًا لمدة 7 أيام منذ التسجيل. المتبقي: " + (left === 1 ? "يوم واحد" : left === 2 ? "يومان" : left + (left <= 10 ? " أيام" : " يومًا")) + ".");

    var plansHtml = plans.map(function (p) {
      var hot = p.m === best.m;
      var sv = saving(plans, p);
      var per = Math.round((p.egp / p.m) * 100) / 100;
      return (
        '<div class="plan spw-plan' + (hot ? " hot" : "") + '">' +
          (hot ? '<span class="ribbon">الأوفر شهريًا</span>' : "") +
          "<h3>" + esc(p.name) + "</h3>" +
          '<div class="pr price"><b>' + esc(p.egp) + "</b><small>ج.م</small></div>" +
          '<p class="pm per">≈ ' + per + " ج.م / شهر</p>" +
          (sv > 0 ? '<p class="sv save">وفّر ' + sv + " ج.م</p>" : '<p class="sv save off">&nbsp;</p>') +
          '<button type="button" class="btn ' + (hot ? "g" : "o") + ' block" data-spw-plan="' + p.m + '">' +
            (native ? "اشترك عبر Google Play" : "تجديد الباقة الآن") +
          "</button>" +
        "</div>"
      );
    }).join("");

    root.innerHTML =
      '<div class="spw-wrap">' +
        '<div class="sec-head">' +
          '<div class="sec-ic" aria-hidden="true">' +
            '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' +
              '<rect x="2" y="5" width="20" height="14" rx="3"/><path d="M2 10h20"/><path d="M7 15h4"/>' +
            "</svg>" +
          "</div>" +
          '<div class="sec-tx"><h2>الاشتراك والباقة</h2><p>إدارة تجربتك المجانية (7 أيام) وتجديد باقتك</p></div>' +
          '<span class="badge ' + statusCls + '">' + esc(statusLabel) + "</span>" +
        "</div>" +

        '<div class="spw-ban' + (STATE.locked ? " is-locked" : "") + '" role="' + (STATE.locked ? "alert" : "status") + '">' +
          '<div class="spw-ban-top">' +
            '<span class="spw-badge">' + (STATE.locked ? "🔒 وضع القفل" : (STATE.paid ? "✓ اشتراك نشط" : "🎁 تجربة 7 أيام")) + "</span>" +
          "</div>" +
          "<h3>" + esc(banTitle) + "</h3>" +
          '<p class="spw-msg">' + esc(banMsg) + "</p>" +
          '<div class="spw-act">' +
            '<button type="button" class="btn g" id="spw-btn-renew">جدّد باقتك الآن</button>' +
            '<button type="button" class="btn o" id="spw-btn-refresh">تحقق من الحالة</button>' +
          "</div>" +
          (STATE.locked
            ? '<p class="spw-note">الأقسام الأخرى متوقفة مؤقتًا حتى تجدّد باقتك. بياناتك محفوظة بالكامل وتُفتح جميع الصفحات فور التجديد.</p>'
            : "") +
        "</div>" +

        '<div class="spw-kpis">' +
          '<div class="stat"><b>' + esc(STATE.locked ? 0 : left) + "</b><span>يوم متبقٍ</span></div>" +
          '<div class="stat"><b>' + esc(roleLabel(STATE.role)) + "</b><span>نوع الحساب</span></div>" +
          '<div class="stat"><b>' + esc(STATE.locked ? "مقفل" : "نشط") + "</b><span>حالة الوصول</span></div>" +
        "</div>" +

        '<div class="card spw-plans-card">' +
          "<h3>باقات الاشتراك</h3>" +
          '<p class="hint" style="margin-top:0">كل حساب جديد يحصل على تجربة مجانية كاملة لمدة 7 أيام، وبعدها يمكنك التجديد بالباقة التي تناسبك.</p>' +
          '<div class="spw-plans">' + plansHtml + "</div>" +
          '<p class="muted spw-pay-note">' +
            (native
              ? "الدفع عبر Google Play، ويتجدد تلقائيًا ويمكنك إلغاؤه من اشتراكات Google Play."
              : "تنتقل إلى صفحة الدفع الآمنة (كاشير)، ويُفعَّل اشتراكك تلقائيًا فور إتمام الدفع.") +
          "</p>" +
          '<div class="edu-legal"><a href="privacy.html">سياسة الخصوصية</a><a href="delete-account.html">حذف الحساب</a></div>' +
        "</div>" +

        '<div class="card">' +
          "<h3>الأيام المتاحة</h3>" +
          '<p class="hint" style="margin-top:0">ينتهي ' + (STATE.paid ? "اشتراكك" : "فترة التجربة") + " في " + esc(end.toLocaleDateString("ar-EG")) + "</p>" +
          buildDaysGrid(STATE.locked ? 0 : left) +
        "</div>" +

        '<div class="card">' +
          "<h3>بيانات الحساب</h3>" +
          '<div class="sc"><table class="info">' +
            "<tr><td>الاسم</td><td>" + esc(nm) + "</td></tr>" +
            '<tr><td>البريد الإلكتروني</td><td dir="ltr" style="text-align:right">' + esc(email) + "</td></tr>" +
            "<tr><td>نوع الحساب</td><td>" + esc(roleLabel(STATE.role)) + "</td></tr>" +
            "<tr><td>تاريخ التسجيل</td><td>" + esc(created.toLocaleDateString("ar-EG")) + "</td></tr>" +
            "<tr><td>حالة الاشتراك</td><td><span class='badge " + statusCls + "'>" + esc(statusLabel) + "</span></td></tr>" +
            "<tr><td>تاريخ الانتهاء</td><td>" + esc(end.toLocaleDateString("ar-EG")) + "</td></tr>" +
          "</table></div>" +
          '<div class="spw-foot-acts">' +
            '<button type="button" class="btn o" id="spw-btn-logout">تسجيل الخروج</button>' +
          "</div>" +
        "</div>" +
      "</div>";

    var renewBtn = $("spw-btn-renew");
    if (renewBtn) renewBtn.onclick = scrollToPlans;
    var refBtn = $("spw-btn-refresh");
    if (refBtn) {
      refBtn.onclick = async function () {
        refBtn.disabled = true;
        refBtn.textContent = "جارٍ التحقق…";
        await refreshStatus();
        notify(STATE.locked ? "الحساب لا يزال بانتظار تجديد الباقة." : "حسابك نشط ومفتوح بالكامل ✓", STATE.locked ? "warn" : "ok");
        if ($("spw-btn-refresh")) { $("spw-btn-refresh").disabled = false; $("spw-btn-refresh").textContent = "تحقق من الحالة"; }
      };
    }
    var outBtn = $("spw-btn-logout");
    if (outBtn) {
      outBtn.onclick = async function () {
        try { await STATE.sb.auth.signOut({ scope: "local" }); } catch (_) {}
        location.reload();
      };
    }
    root.querySelectorAll("[data-spw-plan]").forEach(function (b) {
      b.onclick = function () { buyPlan(Number(b.dataset.spwPlan), b); };
    });
  }

  /* ---------- الواجهة العامة ---------- */
  function init(opts) {
    STATE.role = opts.role === "parent" ? "parent" : "student";
    STATE.sb = opts.sb;
    STATE.user = opts.user;
    STATE.profile = opts.profile || null;
    STATE.root = opts.root;
    STATE.goSub = opts.goSub;
    STATE.onLockChange = opts.onLockChange || null;
    STATE.locked = false;

    render();
    refreshStatus();

    if (STATE.timer) clearInterval(STATE.timer);
    STATE.timer = setInterval(function () {
      if (!STATE.user) return;
      if (STATE.end && STATE.end.getTime() <= Date.now() && !STATE.locked) {
        refreshStatus();
      }
    }, 30000);
  }

  function reset() {
    if (STATE.timer) { clearInterval(STATE.timer); STATE.timer = null; }
    STATE.user = null;
    STATE.profile = null;
    STATE.locked = false;
    STATE.end = null;
    document.body.classList.remove("sub-locked", "parent-sub-locked", "student-sub-locked");
    var ov = $("spw-ov");
    if (ov) ov.remove();
  }

  function canAccess(targetView) {
    if (!STATE.locked) return true;
    var allowed = STATE.role === "parent" ? ["sub"] : ["subscription", "auth", "loading"];
    if (allowed.indexOf(targetView) !== -1) return true;
    if (Date.now() - STATE.toastAt > 3500) {
      STATE.toastAt = Date.now();
      notify("هذا القسم يُفتح فور تجديد اشتراكك — بياناتك محفوظة بأمان.", "err", "الحساب في وضع القفل");
    }
    return false;
  }

  window.EduSubPortal = {
    init: init,
    reset: reset,
    refresh: refreshStatus,
    render: render,
    canAccess: canAccess,
    isLocked: function () { return STATE.locked; },
    daysLeft: daysLeft,
    scrollToPlans: scrollToPlans
  };
})();
