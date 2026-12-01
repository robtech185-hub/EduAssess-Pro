/* =====================================================================
   Edu — المحفظة (جنيه مصري فقط)
   - الطالب والمعلم: إضافة رصيد فقط
   - الشحن يتم آلياً عبر كاشير (Kashier): اختيار المبلغ ← صفحة الدفع ← يُضاف الرصيد تلقائياً فور نجاح الدفع.
   - إن لم تكن جداول Supabase منشورة بعد، تعمل المحفظة محليًا على الجهاز
     (وضع تجريبي) بدون أي خلل في باقي التطبيق.
   ===================================================================== */
(function () {
  "use strict";

  /* ------------------------------ أدوات ------------------------------ */
  var LS = {
    get: function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set: function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} }
  };
  function jget(k, d) { try { var v = JSON.parse(LS.get(k)); return v == null ? d : v; } catch (e) { return d; } }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function $(id) { return document.getElementById(id); }
  var NF = new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 });
  function money(n) { return NF.format(Number(n) || 0); }
  function sb() { return window.sbClient || null; }
  function WA() { return (window.EDU && window.EDU.WA) || "201012645837"; }
  function toast(msg, type) {
    try { if (window.EduUI && EduUI.toast) return EduUI.toast(msg, type || "ok", { ms: 3200 }); } catch (e) {}
    alert(msg);
  }

  var S = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';
  var IC = {
    wallet: S + '<path d="M20 7H5a2 2 0 0 1 0-4h13v4"/><path d="M3 5v14a2 2 0 0 0 2 2h15V7"/><path d="M17 14h.01"/></svg>',
    plus: S + '<path d="M12 5v14M5 12h14"/></svg>',
    minus: S + '<path d="M5 12h14"/></svg>',
    down: S + '<path d="M12 4v12"/><path d="M6 11l6 6 6-6"/><path d="M5 21h14"/></svg>',
    up: S + '<path d="M12 20V8"/><path d="M6 13l6-6 6 6"/><path d="M5 3h14"/></svg>',
    eye: S + '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>',
    eyeoff: S + '<path d="M17.9 17.9A10.1 10.1 0 0 1 12 19c-6 0-10-7-10-7a18 18 0 0 1 4.1-4.9"/><path d="M9.9 5.2A9.7 9.7 0 0 1 12 5c6 0 10 7 10 7a18 18 0 0 1-2.2 3.1"/><path d="M3 3l18 18"/></svg>',
    chev: S + '<path d="M15 18l-6-6 6-6"/></svg>',
    info: S + '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/></svg>',
    wa: '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M17.5 14.4c-.3-.1-1.7-.8-2-.9-.3-.1-.5-.1-.7.1-.2.3-.8.9-.9 1.1-.2.2-.3.2-.6.1-.3-.1-1.2-.4-2.3-1.4-.9-.8-1.4-1.7-1.6-2-.2-.3 0-.5.1-.6l.4-.5c.1-.2.2-.3.3-.5.1-.2 0-.4 0-.5-.1-.1-.7-1.6-.9-2.2-.2-.6-.5-.5-.7-.5h-.6c-.2 0-.5.1-.8.4-.3.3-1 1-1 2.5s1.1 2.9 1.2 3.1c.1.2 2.1 3.2 5.1 4.5 2.5 1 3 .8 3.5.7.5-.1 1.7-.7 1.9-1.4.2-.7.2-1.200.2-1.400-.1-.1-.3-.2-.6-.3zM12 2a10 10 0 0 0-8.600 15L2 22l5.200-1.400A10 10 0 1 0 12 2z"/></svg>',
    check: S + '<path d="M20 6L9 17l-5-5"/></svg>',
    book: S + '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>',
    cap: S + '<path d="M22 10L12 5 2 10l10 5 10-5z"/><path d="M6 12v5c3 2 9 2 12 0v-5"/></svg>',
    lock: S + '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>',
    play: S + '<path d="M8 5l11 7-11 7z"/></svg>',
    clock: S + '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>',
    cart: S + '<circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.7 13.4a2 2 0 0 0 2 1.600h9.700a2 2 0 0 0 2-1.600L23 6H6"/></svg>'
  };

  /* --------------------------- المستخدم الحالي --------------------------- */
  function role() { return document.getElementById("v-home") ? "student" : "teacher"; }
  async function me() {
    var id = "local", email = "";
    try {
      var c = sb(); if (c && c.auth) { var r = await c.auth.getSession(); var u = r && r.data && r.data.session && r.data.session.user; if (u) { id = u.id; email = u.email || ""; } }
    } catch (e) {}
    var nm = "";
    var el = $("hn") || $("user-name"); if (el) nm = (el.textContent || "").trim();
    return { id: id, email: email, name: nm && nm !== "—" ? nm : "مستخدم Edu", role: role() };
  }

  /* ----------------------- المخزن المحلي (احتياطي) ----------------------- */
  function lw(uid) { return jget("edu_w_" + uid, { bal: 0, tx: [] }); }
  function lwSave(uid, w) { LS.set("edu_w_" + uid, JSON.stringify(w)); }

  /* ------------------------------- البيانات ------------------------------- */
  var Data = {
    mode: "db",
    async balance() {
      var m = await me();
      var c = sb();
      if (c && m.id !== "local") {
        try {
          var r = await c.from("edu_wallets").select("balance").eq("user_id", m.id).maybeSingle();
          if (!r.error) { Data.mode = "db"; return Number(r.data && r.data.balance) || 0; }
        } catch (e) {}
      }
      Data.mode = "local";
      return Number(lw(m.id).bal) || 0;
    },
    async list() {
      var m = await me(), c = sb();
      if (c && m.id !== "local" && Data.mode === "db") {
        try {
          var q1 = c.from("edu_wallet_transactions").select("id,kind,amount,title,balance_after,created_at").eq("user_id", m.id).order("created_at", { ascending: false }).limit(60);
          var q2 = c.from("edu_wallet_requests").select("id,type,amount,status,created_at").eq("user_id", m.id).in("status", ["pending", "rejected"]).order("created_at", { ascending: false }).limit(20);
          var rr = await Promise.all([q1, q2]);
          if (!rr[1].error) {
            var rows = (rr[1].data || []).map(function (x) { return { id: x.id, kind: x.type, amount: x.amount, status: x.status, created_at: x.created_at, req: true }; });
            if (!rr[0].error) rows = rows.concat((rr[0].data || []).map(function (x) { return { id: x.id, kind: x.kind, amount: x.amount, title: x.title, status: "done", created_at: x.created_at, signed: true }; }));
            else { /* جدول المعاملات غير منشور بعد: اعرض الطلبات فقط */ }
            rows.sort(function (a, b) { return new Date(b.created_at) - new Date(a.created_at); });
            return rows;
          }
        } catch (e) {}
        Data.mode = "local";
      }
      return lw(m.id).tx.map(function (x) { return { id: x.id, kind: x.type, amount: x.amount, status: x.status, created_at: x.created_at, req: true }; });
    },
    async request(type, amount) {
      var m = await me(), c = sb(), ref;
      if (c && m.id !== "local" && Data.mode === "db") {
        try {
          var r = await c.from("edu_wallet_requests").insert({ user_id: m.id, role: m.role, type: type, amount: amount, status: "pending", user_name: m.name }).select("id").single();
          if (!r.error && r.data) { return { ref: "EW-" + String(r.data.id).replace(/-/g, "").slice(0, 6).toUpperCase(), local: false }; }
        } catch (e) {}
        Data.mode = "local";
      }
      var w = lw(m.id); ref = "EW-" + Date.now().toString(36).slice(-6).toUpperCase();
      w.tx.unshift({ id: ref, type: type, amount: amount, status: "pending", created_at: new Date().toISOString() });
      lwSave(m.id, w); return { ref: ref, local: true };
    }
  };

  /* --------------------------- الدفع عبر كاشير --------------------------- */
  var Pay = {
    async start(purpose, amount, role) {
      var c = sb();
      if (!c || !c.functions) return { msg: "خدمة الدفع غير متاحة الآن. حاول لاحقاً." };
      try {
        var r = await c.functions.invoke("kashier-checkout", { body: { action: "create", purpose: purpose, amount: amount, role: role } });
        if (r.error) {
          var det = ""; try { det = (await r.error.context.json()).error || ""; } catch (e) {}
          if (det === "invalid_amount") return { msg: "المبلغ يجب أن يكون بين 10 و50,000 ج.م" };
          if (det === "gateway_unavailable") return { msg: "بوابة الدفع غير متاحة مؤقتاً. حاول بعد قليل." };
          return { msg: "تعذر بدء الدفع. تأكد من الاتصال وحاول مرة أخرى." };
        }
        if (r.data && r.data.url) return { url: r.data.url };
      } catch (e) {}
      return { msg: "تعذر بدء الدفع. تأكد من الاتصال وحاول مرة أخرى." };
    }
  };

  /* ------------------------------ النوافذ ------------------------------ */
  var openSheets = [];
  var XB = '<button type="button" class="ew-x" data-x aria-label="إغلاق">' + '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M18 6L6 18M6 6l12 12"/></svg></button>';
  function onEsc(e) { if (e.key === "Escape" && openSheets.length) openSheets[openSheets.length - 1].close(); }
  function sheet(html, onMount) {
    var ov = document.createElement("div"); ov.className = "ew-ov";
    ov.innerHTML = '<div class="ew-sh" role="dialog" aria-modal="true">' + XB + '<div class="ew-grab"></div>' + html + "</div>";
    document.body.appendChild(ov);
    var closed = false;
    var api = {
      el: ov.querySelector(".ew-sh"),
      close: function () {
        if (closed) return; closed = true;
        ov.classList.remove("show"); setTimeout(function () { ov.remove(); }, 320);
        openSheets = openSheets.filter(function (x) { return x !== api; });
        if (!openSheets.length) { document.documentElement.style.overflow = ""; document.removeEventListener("keydown", onEsc); }
      },
      set: function (h) { api.el.innerHTML = XB + '<div class="ew-grab"></div>' + h; if (onMount) onMount(api); }
    };
    ov.addEventListener("click", function (e) { if (e.target === ov || (e.target.closest && e.target.closest("[data-x]"))) api.close(); });
    if (!openSheets.length) document.addEventListener("keydown", onEsc);
    openSheets.push(api); document.documentElement.style.overflow = "hidden";
    requestAnimationFrame(function () { requestAnimationFrame(function () { ov.classList.add("show"); }); });
    if (onMount) onMount(api);
    return api;
  }

  /* ----------------------------- تدفق الطلب ----------------------------- */
  /* ----------------------- رسوم الإيداع: 2% + 2 ج.م ----------------------- */
  var DEP_RATE = 0.02, DEP_FIXED = 2;
  function r2(n) { return Math.round(n * 100) / 100; }
  function depFees(a) { var p = r2(a * DEP_RATE); return { pct: p, fixed: DEP_FIXED, fee: r2(p + DEP_FIXED), net: Math.max(0, r2(a - p - DEP_FIXED)) }; }
  function feeCard(a) {
    var f = depFees(a);
    return '<div class="dfee">' +
      '<div class="dfee-h"><i>' + IC.wallet + '</i><div><b>تفاصيل الإيداع</b><small>اطّلع على الرسوم قبل المتابعة</small></div></div>' +
      '<div class="dfee-r"><span>المبلغ الذي ستدفعه</span><b>' + money(a) + ' ج.م</b></div>' +
      '<div class="dfee-r fee"><span>رسوم الإيداع<em dir="ltr">2%</em></span><b>− ' + money(f.pct) + ' ج.م</b></div>' +
      '<div class="dfee-r fee"><span>رسوم بوابة الدفع</span><b>− ' + money(f.fixed) + ' ج.م</b></div>' +
      '<div class="dfee-net"><span>سيصل إلى محفظتك<br>على تطبيق Edu</span><b>' + money(f.net) + '<small>ج.م</small></b></div>' +
      '</div>' +
      '<p class="dfee-msg">ستدفع <b>' + money(a) + ' ج.م</b>، وبعد خصم رسوم الإيداع (2%) ورسوم بوابة الدفع (' + DEP_FIXED + ' ج.م) سيصل <b>' + money(f.net) + ' ج.م</b> إلى محفظتك.</p>';
  }

  var QUICK = [50, 100, 200, 500, 1000];
  var LIMITS = { topup: { min: 10, max: 50000 } };

  async function flow(type) {
    var m = await me(), amount = 0;
    var title = "إضافة رصيد";

    function stepAmount(api, err) {
      api.set(
        '<h3>' + title + '</h3><p class="sub">' + 'اختر المبلغ الذي تريد إضافته بالجنيه المصري' + '</p>' +
        '<div class="amt-big"><span>ج.م</span><input id="ew-amt" type="number" inputmode="decimal" min="0" placeholder="0" value="' + (amount || "") + '"></div>' +
        '<div class="chips">' + QUICK.map(function (q) { return '<button type="button" data-q="' + q + '"' + (q === amount ? ' class="on"' : '') + '>' + q + '</button>'; }).join("") + '</div>' +
        '<div class="dfee-live off" id="ew-live"></div>' +
        '<p class="ew-err" id="ew-err">' + esc(err || "") + '</p>' +
        '<button type="button" class="ew-btn" id="ew-next">متابعة ' + IC.chev + '</button>'
      );
      var inp = api.el.querySelector("#ew-amt"), live = api.el.querySelector("#ew-live");
      function showLive() {
        var a = Number(inp.value) || 0;
        if (a >= LIMITS.topup.min) { live.className = "dfee-live"; live.innerHTML = '<span>يصل إلى محفظتك بعد الرسوم</span><b>' + money(depFees(a).net) + ' ج.م</b>'; }
        else { live.className = "dfee-live off"; live.innerHTML = '<span>تُخصم رسوم إيداع 2% + ' + DEP_FIXED + ' ج.م رسوم بوابة الدفع</span>'; }
      }
      showLive();
      api.el.querySelectorAll("[data-q]").forEach(function (b) { b.onclick = function () { amount = Number(b.dataset.q); inp.value = amount; showLive(); api.el.querySelectorAll("[data-q]").forEach(function (x) { x.classList.toggle("on", x === b); }); }; });
      inp.oninput = function () { amount = Number(inp.value) || 0; showLive(); api.el.querySelectorAll("[data-q]").forEach(function (x) { x.classList.toggle("on", Number(x.dataset.q) === amount); }); };
      api.el.querySelector("#ew-next").onclick = function () {
        var L = LIMITS[type], v = Math.round((Number(inp.value) || 0) * 100) / 100;
        if (v < L.min) return stepAmount(api, "أقل مبلغ " + L.min + " ج.م");
        if (v > L.max) return stepAmount(api, "أقصى مبلغ للطلب الواحد " + money(L.max) + " ج.م");
        amount = v; stepConfirm(api);
      };
    }
    function stepConfirm(api, err) {
      api.set(
        '<h3>رسوم الإيداع</h3><p class="sub">راجع المبلغ الذي سيصل إلى محفظتك قبل الانتقال للدفع الآمن</p>' +
        feeCard(amount) +
        '<div class="ew-sum"><div><span>الحساب</span><b>' + esc(m.name) + '</b></div></div>' +
        '<div class="w-note">' + IC.info + '<span>' + 'ادفع بالبطاقة أو المحفظة الإلكترونية، ويُضاف المبلغ الصافي إلى رصيدك تلقائياً خلال ثوانٍ من نجاح الدفع.' + '</span></div>' +
        '<p class="ew-err" id="ew-err">' + esc(err || "") + '</p>' +
        '<button type="button" class="ew-btn" id="ew-send">' + IC.lock + ' ادفع ' + money(amount) + ' ج.م</button>' +
        '<button type="button" class="ew-btn ghost" id="ew-back">تعديل المبلغ</button>'
      );
      api.el.querySelector("#ew-back").onclick = function () { stepAmount(api); };
      api.el.querySelector("#ew-send").onclick = async function (e) {
        var b = e.currentTarget; if (b.disabled) return; b.disabled = true; b.textContent = "جارٍ تجهيز الدفع…";
        var res = await Pay.start("topup", amount, m.role);
        if (res.url) { window.location.href = res.url; return; }
        stepConfirm(api, res.msg);
      };
    }
    sheet("", function (api) { if (!api.el.dataset.init) { api.el.dataset.init = 1; stepAmount(api); } });
  }

  /* ------------------------ ضغط بطاقة المحفظة: إضافة رصيد ------------------------ */
  function options() { return flow("topup"); }

  /* ----------------------- تحويل برمز المحفظة (رسوم 5%) ----------------------- */
  var FEE = 0.05;
  function fee2(a) { return Math.round(a * FEE * 100) / 100; }
  async function myCode() {
    var c = sb(); if (!c) return "";
    try { var r = await c.rpc("edu_my_wallet_code"); if (!r.error && r.data) return String(r.data); } catch (e) {}
    return "";
  }
  function transferErr(msg) {
    msg = String(msg || "");
    if (/insufficient_balance/i.test(msg)) return "رصيدك غير كافٍ لإتمام التحويل";
    if (/wallet_not_found/i.test(msg)) return "رمز المحفظة غير صحيح";
    if (/self_transfer/i.test(msg)) return "لا يمكن التحويل إلى محفظتك";
    if (/reason_required/i.test(msg)) return "اكتب سبب التحويل";
    if (/invalid_amount/i.test(msg)) return "المبلغ غير صحيح";
    if (/function|schema cache|does not exist/i.test(msg)) return "خدمة التحويل غير مفعّلة بعد في قاعدة البيانات";
    return "تعذر إتمام التحويل";
  }
  async function transferFlow() {
    var st = { code: "", amount: 0, reason: "" };
    function s1(api, err) {
      api.set(
        '<h3>تحويل رصيد</h3><p class="sub">أدخل رمز المحفظة المراد التحويل إليها</p>' +
        '<div class="ew-fld"><label>رمز المحفظة</label><input id="tf-code" type="text" dir="ltr" autocapitalize="characters" autocomplete="off" placeholder="EWXXXXXXXX" value="' + esc(st.code) + '"></div>' +
        '<div class="w-note">' + IC.info + '<span>يُخصم 5% من مبلغ التحويل كرسوم، ويصل الباقي إلى المحفظة المستلمة.</span></div>' +
        '<p class="ew-err" id="ew-err">' + esc(err || "") + '</p>' +
        '<button type="button" class="ew-btn" id="tf-n">متابعة ' + IC.chev + '</button>');
      api.el.querySelector("#tf-n").onclick = function () {
        var v = api.el.querySelector("#tf-code").value.trim().toUpperCase();
        if (v.length < 6) return s1(api, "اكتب رمز المحفظة بشكل صحيح");
        st.code = v; s2(api);
      };
    }
    function s2(api, err) {
      api.set(
        '<h3>مبلغ التحويل</h3><p class="sub">إلى المحفظة <b style="direction:ltr;unicode-bidi:isolate">' + esc(st.code) + '</b></p>' +
        '<div class="amt-big"><span>ج.م</span><input id="tf-amt" type="number" inputmode="decimal" min="0" placeholder="0" value="' + (st.amount || "") + '"></div>' +
        '<div class="ew-sum" id="tf-calc"></div>' +
        '<div class="ew-fld"><label>سبب التحويل (مطلوب)</label><input id="tf-rs" type="text" maxlength="120" placeholder="مثال: سداد مستحقات" value="' + esc(st.reason) + '"></div>' +
        '<p class="ew-err" id="ew-err">' + esc(err || "") + '</p>' +
        '<button type="button" class="ew-btn" id="tf-n">متابعة ' + IC.chev + '</button>' +
        '<button type="button" class="ew-btn ghost" id="tf-b">تعديل الرمز</button>');
      var amt = api.el.querySelector("#tf-amt"), calc = api.el.querySelector("#tf-calc");
      function upd() { var a = Number(amt.value) || 0, f = fee2(a); calc.innerHTML = '<div><span>رسوم التحويل (5%)</span><b>' + money(f) + ' ج.م</b></div><div><span>يصل للمستلم</span><b>' + money(a - f) + ' ج.م</b></div>'; }
      amt.oninput = upd; upd();
      api.el.querySelector("#tf-b").onclick = function () { st.amount = Number(amt.value) || 0; st.reason = api.el.querySelector("#tf-rs").value; s1(api); };
      api.el.querySelector("#tf-n").onclick = function () {
        var a = Math.round((Number(amt.value) || 0) * 100) / 100, r = api.el.querySelector("#tf-rs").value.trim();
        st.amount = a; st.reason = r;
        if (a < 1) return s2(api, "أقل مبلغ للتحويل 1 ج.م");
        if (r.length < 3) return s2(api, "اكتب سبب التحويل");
        s3(api);
      };
    }
    function s3(api, err) {
      var f = fee2(st.amount);
      api.set(
        '<h3>تأكيد التحويل</h3><p class="sub">راجع التفاصيل قبل التنفيذ</p>' +
        '<div class="ew-sum"><div><span>المحفظة المستلمة</span><b style="direction:ltr;unicode-bidi:isolate">' + esc(st.code) + '</b></div><div><span>المبلغ المخصوم منك</span><b>' + money(st.amount) + ' ج.م</b></div><div><span>رسوم التحويل (5%)</span><b>' + money(f) + ' ج.م</b></div><div><span>يصل للمستلم</span><b>' + money(st.amount - f) + ' ج.م</b></div><div><span>السبب</span><b>' + esc(st.reason) + '</b></div></div>' +
        '<p class="ew-err" id="ew-err">' + esc(err || "") + '</p>' +
        '<button type="button" class="ew-btn" id="tf-go">تأكيد التحويل</button>' +
        '<button type="button" class="ew-btn ghost" id="tf-b">رجوع</button>');
      api.el.querySelector("#tf-b").onclick = function () { s2(api); };
      api.el.querySelector("#tf-go").onclick = async function (e) {
        var b = e.currentTarget; b.disabled = true;
        var c = sb(), r = null;
        try { r = c ? await c.rpc("edu_wallet_transfer", { p_code: st.code, p_amount: st.amount, p_reason: st.reason }) : { error: { message: "function" } }; } catch (er) { r = { error: { message: String(er) } }; }
        if (r.error) return s3(api, transferErr(r.error.message));
        api.set(
          '<div style="text-align:center;padding:8px 0 4px"><div style="width:74px;height:74px;border-radius:50%;margin:0 auto 12px;display:grid;place-items:center;background:#E4F6EF;color:#0E9F7E"><span style="width:38px;height:38px;display:block">' + IC.check + '</span></div>' +
          '<h3>تم التحويل بنجاح</h3><p class="sub">وصل ' + money(st.amount - f) + ' ج.م إلى المحفظة ' + esc(st.code) + ' بعد خصم الرسوم.</p></div>' +
          '<button type="button" class="ew-btn" id="ew-ok">تم</button>');
        api.el.querySelector("#ew-ok").onclick = api.close;
        EduWallet.refresh();
      };
    }
    sheet("", function (api) { if (!api.el.dataset.init) { api.el.dataset.init = 1; s1(api); } });
  }

  /* ------------------------------ صفحة المحفظة ------------------------------ */
  var host = null, hostRole = "student", shown = 0;
  function countUp(el, to) {
    var from = shown, t0 = performance.now(), d = 700;
    if (from === to) { el.textContent = money(to); return; }
    (function f(t) { var p = Math.min(1, (t - t0) / d), e = 1 - Math.pow(1 - p, 3); el.textContent = money(from + (to - from) * e); if (p < 1) requestAnimationFrame(f); else shown = to; })(t0);
  }
  var KINDS = {
    topup:           { n: "إضافة رصيد",       ic: "down" },
    withdraw:        { n: "سحب رصيد",         ic: "up" },
    course_purchase: { n: "شراء كورس",        ic: "cart" },
    course_sale:     { n: "أرباح كورس",       ic: "down" },
    subscription:    { n: "اشتراك في المنصة", ic: "cart" },
    adjust:          { n: "تسوية من الإدارة", ic: "info" },
    ad:              { n: "إعلان",            ic: "up" },
    refund:          { n: "استرداد",          ic: "down" },
    book_purchase:   { n: "شراء كتاب",        ic: "cart" },
    book_sale:       { n: "أرباح كتاب",       ic: "down" },
    transfer_in:     { n: "رصيد من ولي الأمر", ic: "down" },
    transfer_out:    { n: "تحويل إلى الطالب", ic: "up" }
  };
  function txRow(x) {
    var k = KINDS[x.kind] || { n: x.title || "عملية", ic: "info" };
    var amt = Number(x.amount) || 0;
    var plus = x.signed ? amt >= 0 : (x.kind === "topup");
    var cls = plus ? "topup" : (x.kind === "withdraw" ? "withdraw" : "buy");
    var nm = x.title && x.signed && x.kind !== "topup" && x.kind !== "withdraw" ? x.title : k.n;
    var st = x.status || "done", stl = st === "pending" ? "قيد المراجعة" : st === "rejected" ? "مرفوض" : "مكتمل";
    var d = new Date(x.created_at).toLocaleDateString("ar-EG-u-nu-latn", { day: "numeric", month: "short", year: "numeric" });
    return '<div class="w-tx ' + cls + '"><i>' + IC[k.ic] + '</i><div class="t"><b>' + esc(nm) + '</b><small>' + d + '</small> <span class="w-st ' + st + '">' + stl + '</span></div><div class="a">' + (plus ? "+" : "−") + money(Math.abs(amt)) + ' ج.م</div></div>';
  }
  async function render() {
    if (!host) return;
    var m = await me(), bal = await Data.balance(), list = await Data.list();
    var wcode = await myCode();
    var hide = LS.get("edu_w_hide") === "1";
    var teacher = hostRole === "teacher";
    var tail = String(m.id).replace(/[^a-z0-9]/gi, "").slice(-4).toUpperCase() || "0000";
    host.innerHTML =
      '<div class="ew">' +
      '<div class="ew-head"><i>' + IC.wallet + '</i><div class="ew-grow"><h2>المحفظة</h2><p>' + (teacher ? 'أرباحك وطلبات الشحن' : 'اشحن رصيدك وتابع معاملاتك') + '</p></div></div>' +
      '<button type="button" class="wcard" id="ew-card" aria-label="خيارات المحفظة">' +
        '<div class="wc-top"><div class="wc-brand"><em>' + IC.cap + '</em>Edu Wallet</div><div class="wc-chip"></div></div>' +
        '<div class="wc-mid"><div class="wc-lbl">الرصيد الحالي <span class="wc-eye" id="ew-eye" role="button" tabindex="0">' + (hide ? IC.eyeoff : IC.eye) + '</span></div>' +
        '<div class="wc-bal"><span>EGP</span><b id="ew-bal">' + (hide ? "••••" : money(bal)) + '</b></div></div>' +
        '<div class="wc-bot"><div><div class="wc-name">' + esc(m.name) + '</div><div class="wc-id">•••• •••• •••• ' + tail + '</div></div>' + '<span class="wc-tap">' + (hostRole === "student" ? 'محفظتك التعليمية' : 'اضغط لإضافة رصيد ' + IC.chev) + '</span>' + '</div>' +
      '</button>' +
      (hostRole !== "student" ? '<div class="w-acts two"><button type="button" class="w-act add" data-t="topup"><i>' + IC.down + '</i><span><b>إضافة رصيد</b><small>دفع آمن عبر كاشير</small></span></button><button type="button" class="w-act out" data-t="transfer"><i>' + IC.up + '</i><span><b>تحويل</b><small>برمز المحفظة • رسوم 5%</small></span></button></div>' : '') +
      (wcode ? '<div class="w-code"><span>رمز محفظتك</span><b id="ew-code">' + esc(wcode) + '</b><button type="button" id="ew-copy">نسخ</button></div>' : '') +
      (Data.mode === "local" ? '<div class="w-note">' + IC.info + '<span>الوضع التجريبي: المحفظة تعمل على هذا الجهاز فقط. لتفعيلها شغّل ملفات SQL (wallet-courses ثم wallet-real ثم admin-ads) من Supabase.</span></div>' : '') +
      '<div class="ew-card"><h3>سجل العمليات</h3>' + (list.length ? list.map(txRow).join("") : '<div class="ew-empty">' + IC.wallet + 'لا توجد عمليات بعد</div>') + '</div>' +
      '</div>';
    var b = $("ew-bal"); if (!hide) { shown = 0; countUp(b, bal); } 
    $("ew-card").onclick = function (e) { if (e.target.closest("#ew-eye")) return; if (hostRole !== "student") options(); };
    $("ew-eye").onclick = function (e) { e.stopPropagation(); LS.set("edu_w_hide", hide ? "0" : "1"); render(); };
    host.querySelectorAll(".w-act").forEach(function (a) { a.onclick = function () { if (a.dataset.t === "transfer") transferFlow(); else flow(a.dataset.t); }; });
    var cp = $("ew-copy"); if (cp) cp.onclick = function () { try { navigator.clipboard.writeText(wcode); toast("تم نسخ رمز المحفظة", "ok"); } catch (e) { toast(wcode, "ok"); } };
    chip(bal);
  }

  /* ------------------------------ شريحة الرصيد ------------------------------ */
  var chipEl = null;
  function chip(bal) {
    if (!chipEl) return;
    var hide = LS.get("edu_w_hide") === "1";
    chipEl.innerHTML = IC.wallet + "<bdi>" + (hide ? "••••" : money(bal)) + "</bdi> <small style=\"font-weight:700\">ج.م</small>";
  }
  async function refreshChip() { if (chipEl) { try { chip(await Data.balance()); } catch (e) {} } }

  window.EduCore = { Pay: Pay, esc: esc, money: money, sheet: sheet, toast: toast, IC: IC, me: me, jget: jget, LS: LS, lw: lw, lwSave: lwSave, Data: Data, sb: sb, role: role };
  window.EduWallet = {
    mount: function (el, r) { host = el; hostRole = r; return render(); },
    mountStudent: function (el) { host = el; hostRole = "student"; return render(); },
    refresh: function () { if (host && host.offsetParent !== null) render(); else refreshChip(); },
    chip: function (el, onClick) { chipEl = el; el.classList.add("ew-chipbtn"); el.type = "button"; el.onclick = onClick; refreshChip(); },
    refreshChip: refreshChip,
    balance: function () { return Data.balance(); },
    topup: function () { return flow("topup"); },
    transfer: function () { return transferFlow(); }
  };
})();
