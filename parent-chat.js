/* =====================================================================
   EduChatMenu — قائمة خيارات الرسالة بأسلوب واتساب (نسخ / حذف لدي / حذف للجميع)
   مشتركة بين نافذة الطالب/المعلم وبوابة ولي الأمر. تعمل بنقرة على السهم ⌄ أو ضغطة مطوّلة أو زر الفأرة الأيمن.
   ===================================================================== */
(function () {
  "use strict";
  if (window.EduChatMenu) return;
  var CSS = ".cm-ov{position:fixed;inset:0;z-index:2147482000;background:rgba(8,18,48,.5);display:flex;align-items:flex-end;justify-content:center;direction:rtl;font-family:'IBM Plex Sans Arabic','Readex Pro',sans-serif;opacity:0;transition:opacity .18s}.cm-ov.in{opacity:1}" +
    ".cm-sh{width:100%;max-width:520px;background:#fff;border-radius:22px 22px 0 0;padding:8px 12px calc(14px + env(safe-area-inset-bottom,0px));transform:translateY(30px);transition:transform .22s}.cm-ov.in .cm-sh{transform:none}" +
    "@media(min-width:700px){.cm-ov{align-items:center}.cm-sh{border-radius:22px;max-width:380px;padding-bottom:14px}}" +
    ".cm-gr{width:44px;height:5px;border-radius:5px;background:#D5DDEE;margin:4px auto 10px}" +
    ".cm-pv{margin:0 4px 8px;padding:9px 12px;border-radius:12px;background:#F0F2F5;color:#41525D;font-size:13px;line-height:1.6;max-height:64px;overflow:hidden;text-overflow:ellipsis}" +
    ".cm-b{display:flex;align-items:center;gap:14px;width:100%;border:0;background:transparent;padding:14px 12px;border-radius:14px;font:700 15.5px inherit;font-family:inherit;color:#0B1633;cursor:pointer;text-align:right}.cm-b:hover,.cm-b:active{background:#F3F6FC}" +
    ".cm-b svg{width:22px;height:22px;flex:none;color:#55627F}.cm-b.bad{color:#D6453D}.cm-b.bad svg{color:#D6453D}.cm-b.cn{justify-content:center;color:#55627F;margin-top:4px;border-top:1px solid #EEF1F7;border-radius:0 0 14px 14px}" +
    ".cm-dlg{width:min(92vw,360px);margin:auto;background:#fff;border-radius:22px;padding:22px 20px 16px;text-align:center;box-shadow:0 20px 60px rgba(0,0,0,.35);transform:scale(.94);transition:transform .2s}.cm-ov.in .cm-dlg{transform:none}.cm-ov.mid{align-items:center}" +
    ".cm-dlg h3{margin:0 0 6px;font-size:18px;color:#0A2260}.cm-dlg p{margin:0 0 16px;font-size:13.5px;line-height:1.8;color:#55627F}" +
    ".cm-dlg .r{display:flex;gap:10px}.cm-dlg .r button{flex:1;border:0;border-radius:14px;padding:13px;font:800 14.5px inherit;font-family:inherit;cursor:pointer}.cm-dlg .ok{background:#D6453D;color:#fff}.cm-dlg .no{background:#EEF1F7;color:#0A2260}" +
    ".cm-dd{border:0;background:transparent;color:inherit;opacity:.55;cursor:pointer;padding:0 1px;line-height:1;display:inline-grid;place-items:center}.cm-dd svg{width:15px;height:15px}.cm-dd:hover{opacity:1}" +
    ".cm-del{font-style:italic;color:#667781!important;display:flex;align-items:center;gap:6px}.cm-del svg{width:15px;height:15px;flex:none}";
  var st = document.createElement("style"); st.textContent = CSS; document.head.appendChild(st);
  var P = function (d) { return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + d + "</svg>"; };
  var ICO = {
    chev: P('<path d="M6 9l6 6 6-6"/>'),
    copy: P('<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>'),
    trash: P('<path d="M3 6h18"/><path d="M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6M14 11v6"/>'),
    x: P('<circle cx="12" cy="12" r="9"/><path d="M15 9l-6 6M9 9l6 6"/>'),
    ban: P('<circle cx="12" cy="12" r="9"/><path d="M5.6 5.6l12.8 12.8"/>')
  };
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function overlay(inner, mid) {
    var ov = document.createElement("div"); ov.className = "cm-ov" + (mid ? " mid" : ""); ov.innerHTML = inner; document.body.appendChild(ov);
    requestAnimationFrame(function () { ov.classList.add("in"); });
    return ov;
  }
  function close(ov) { ov.classList.remove("in"); setTimeout(function () { ov.remove(); }, 220); }
  function choose(m) {
    return new Promise(function (res) {
      var h = '<div class="cm-sh" role="dialog" aria-modal="true"><div class="cm-gr"></div>';
      if (!m.deleted_for_all) h += '<div class="cm-pv">' + esc(m.body) + "</div>";
      if (!m.deleted_for_all) h += '<button class="cm-b" data-k="copy">' + ICO.copy + "نسخ الرسالة</button>";
      h += '<button class="cm-b" data-k="me">' + ICO.x + "حذف لدي</button>";
      if (m.__mine && !m.deleted_for_all) h += '<button class="cm-b bad" data-k="all">' + ICO.trash + "حذف للجميع</button>";
      h += '<button class="cm-b cn" data-k="">إلغاء</button></div>';
      var ov = overlay(h);
      var done = function (v) { document.removeEventListener("keydown", kd); close(ov); res(v || null); };
      var kd = function (e) { if (e.key === "Escape") done(null); };
      document.addEventListener("keydown", kd);
      ov.addEventListener("click", function (e) { if (e.target === ov) return done(null); var b = e.target.closest("[data-k]"); if (b) done(b.dataset.k); });
    });
  }
  function confirmDel(all) {
    return new Promise(function (res) {
      var ov = overlay('<div class="cm-dlg" role="alertdialog" aria-modal="true"><h3>' + (all ? "حذف للجميع؟" : "حذف الرسالة لديك؟") + "</h3><p>" +
        (all ? "ستُحذف الرسالة نهائيًا لدى الطرفين ولن تظهر مرة أخرى." : "ستُحذف من حسابك فقط، وتبقى نسخة الطرف الآخر كما هي.") +
        '</p><div class="r"><button class="ok" data-v="1">حذف</button><button class="no" data-v="0">إلغاء</button></div></div>', true);
      var done = function (v) { document.removeEventListener("keydown", kd); close(ov); res(v); };
      var kd = function (e) { if (e.key === "Escape") done(false); };
      document.addEventListener("keydown", kd);
      ov.addEventListener("click", function (e) { if (e.target === ov) return done(false); var b = e.target.closest("[data-v]"); if (b) done(b.dataset.v === "1"); });
    });
  }
  /* o = { find(id) -> الرسالة, mine(m) -> bool, del(id, mode), toast(msg, kind) } */
  function attach(th, o) {
    if (!th || th._cm) return; th._cm = 1;
    var timer = null, last = 0;
    async function open(b) {
      if (!b || Date.now() - last < 600) return; last = Date.now();
      var id = b.getAttribute("data-id"), m = o.find(id); if (!m) return;
      var mm = Object.assign({}, m, { __mine: !!o.mine(m) });
      var k = await choose(mm); if (!k) return;
      if (k === "copy") { try { await navigator.clipboard.writeText(m.body); o.toast && o.toast("تم نسخ الرسالة", "ok"); } catch (e) { o.toast && o.toast("تعذر النسخ", "err"); } return; }
      if (await confirmDel(k === "all")) o.del(id, k);
    }
    th.addEventListener("click", function (e) { var d = e.target.closest && e.target.closest(".cm-dd"); if (d) { e.preventDefault(); open(d.closest("[data-id]")); } });
    th.addEventListener("contextmenu", function (e) { var b = e.target.closest && e.target.closest("[data-id]"); if (b) { e.preventDefault(); open(b); } });
    th.addEventListener("touchstart", function (e) { var b = e.target.closest && e.target.closest("[data-id]"); if (!b) return; clearTimeout(timer); timer = setTimeout(function () { open(b); }, 520); }, { passive: true });
    ["touchend", "touchmove", "touchcancel"].forEach(function (ev) { th.addEventListener(ev, function () { clearTimeout(timer); }, { passive: true }); });
  }
  /* HTML الفقاعة الداخلي: النص + الوقت + العلامات + السهم */
  function inner(m, time, tickHtml, label) {
    if (m.deleted_for_all) return '<span class="cm-del">' + ICO.ban + "تم حذف هذه الرسالة</span><small><span>" + esc(time) + "</span></small>";
    return (label || "") + esc(m.body) + "<small><span>" + esc(time) + "</span>" + (tickHtml || "") + '<button type="button" class="cm-dd" aria-label="خيارات الرسالة">' + ICO.chev + "</button></small>";
  }
  window.EduChatMenu = { attach: attach, inner: inner };
})();

/* =====================================================================
   Edu — مراسلة أولياء الأمور (تُحمَّل في بوابتي الطالب والمعلم)
   - زر مستقل بشارة غير المقروء بجوار زر الرسائل الحالي، دون المساس بنظام رسائل الطالب/المعلم.
   - الطالب: يراسل ولي أمره المرتبط. المعلم: يردّ على أولياء الأمور الذين بدأوا المحادثة.
   - يعتمد على edu_parent_center.sql (الجدول والدوال). إن لم يُنفَّذ فلن يظهر الزر.
   الاستخدام: EduParentChat.mount({ sb, role: "student"|"teacher", anchor: عنصر الزر المجاور, before: true|false })
   ===================================================================== */
(function () {
  "use strict";
  if (window.EduParentChat) return;

  var S = { sb: null, role: null, uid: null, btn: null, badge: null, ov: null, threads: [], rows: [], cur: null, poll: null, ch: null, busy: false, ready: false };
  var CSS = "" +
    ".pc-ov{position:fixed;inset:0;z-index:2147481000;background:rgba(8,18,48,.55);display:flex;align-items:flex-end;justify-content:center;direction:rtl;font-family:'IBM Plex Sans Arabic','Readex Pro',sans-serif;opacity:0;transition:opacity .2s}" +
    ".pc-ov.in{opacity:1}" +
    ".pc-sh{background:#fff;width:100%;max-width:560px;height:min(88vh,720px);border-radius:22px 22px 0 0;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 -12px 40px rgba(0,0,0,.25);transform:translateY(24px);transition:transform .25s}" +
    ".pc-ov.in .pc-sh{transform:none}" +
    "@media(min-width:700px){.pc-ov{align-items:center}.pc-sh{border-radius:22px;height:min(80vh,680px)}}" +
    ".pc-h{display:flex;align-items:center;gap:10px;padding:14px 16px;background:linear-gradient(135deg,#0A2260,#123C9C);color:#fff}" +
    ".pc-h b{flex:1;font-size:16px;display:flex;align-items:center;gap:10px;min-width:0}.pc-tt{min-width:0}.pc-h small{display:block;font-weight:400;font-size:11.5px;color:#B9C6EA}" +
    ".pc-x,.pc-bk{border:0;background:rgba(255,255,255,.14);color:#fff;width:34px;height:34px;border-radius:10px;font-size:16px;cursor:pointer}" +
    ".pc-body{flex:1;overflow-y:auto;background:#F3F6FC;padding:12px}" +
    ".pc-body.wall{background-color:#EFEAE2;background-image:radial-gradient(rgba(10,34,96,.055) 1.3px,transparent 1.3px),radial-gradient(rgba(255,180,0,.07) 1.3px,transparent 1.3px);background-size:22px 22px;background-position:0 0,11px 11px;padding:12px 10px}" +
    ".pc-note{background:#FFF4D6;border:1px solid #FFE3A0;color:#6B4E00;border-radius:12px;padding:9px 12px;font-size:12.5px;line-height:1.7;margin-bottom:10px}" +
    ".pc-it{display:flex;gap:12px;align-items:center;width:100%;text-align:right;background:#fff;border:0;border-bottom:1px solid #EEF1F7;border-radius:0;padding:11px 8px;margin:0;cursor:pointer;font:inherit;color:inherit}" +
    ".pc-it:hover{background:#F7F9FE}" +
    ".pc-av{flex:none;width:50px;height:50px;border-radius:50%;display:grid;place-items:center;font-weight:800;font-size:19px;background:linear-gradient(135deg,#FFB400,#E08A00);color:#2B1D00}" +
    ".pc-h .pc-av{width:40px;height:40px;font-size:16px;box-shadow:0 0 0 2px rgba(255,255,255,.5)}" +
    ".pc-mid{flex:1;min-width:0}.pc-mid b{display:flex;gap:6px;align-items:center;font-size:15px;color:#0A2260}" +
    ".pc-tag{font-size:10.5px;font-weight:800;padding:1px 8px;border-radius:99px;background:#FFF4D6;color:#7A5200}" +
    ".pc-mid small{display:block;color:#667781;font-size:13px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}" +
    ".pc-un{flex:none;min-width:22px;height:22px;border-radius:22px;background:#25D366;color:#fff;font:800 11.5px sans-serif;display:grid;place-items:center;padding:0 6px}" +
    ".pc-empty{text-align:center;color:#55627F;font-size:13.5px;line-height:1.9;padding:36px 14px}.pc-empty i{display:block;font-style:normal;font-size:38px;margin-bottom:6px}" +
    ".pc-th{display:flex;flex-direction:column;gap:3px}" +
    ".pc-b{position:relative;max-width:82%;padding:6px 10px 4px;border-radius:12px;font-size:14.5px;line-height:1.65;white-space:pre-wrap;word-break:break-word;align-self:flex-end;background:#fff;color:#111B21;box-shadow:0 1px 1px rgba(11,20,26,.16);border-top-left-radius:0;margin-left:8px;unicode-bidi:plaintext}" +
    ".pc-b::before{content:'';position:absolute;top:0;left:-8px;width:0;height:0;border-right:8px solid #fff;border-bottom:8px solid transparent}" +
    ".pc-b.me{align-self:flex-start;background:#D9FDD3;color:#111B21;border-top-left-radius:12px;border-top-right-radius:0;margin-left:0;margin-right:8px}" +
    ".pc-b.me::before{left:auto;right:-8px;border-right:0;border-left:8px solid #D9FDD3}" +
    ".pc-b em{display:block;font-style:normal;font-weight:800;font-size:12px;color:#B07400;margin-bottom:1px}" +
    ".pc-b small{display:flex;align-items:center;justify-content:flex-end;gap:3px;font-size:11px;color:#667781;margin-top:1px;direction:ltr;opacity:1;float:none}" +
    ".pc-tk{width:16px;height:16px;color:#8696A0;flex:none}.pc-tk.r{color:#53BDEB}" +
    ".pc-d{align-self:center;font-size:12px;color:#54656F;background:rgba(255,255,255,.92);box-shadow:0 1px 1px rgba(11,20,26,.13);border-radius:8px;padding:4px 12px;margin:8px 0}" +
    ".pc-sd{display:flex;gap:8px;padding:8px 10px calc(8px + env(safe-area-inset-bottom,0px));background:#F0F2F5;align-items:flex-end}" +
    ".pc-sd textarea{flex:1;resize:none;max-height:110px;padding:11px 16px;border-radius:24px;border:0;background:#fff;font:inherit;font-size:15px;line-height:1.55;box-shadow:0 1px 1px rgba(11,20,26,.1)}" +
    ".pc-sd textarea:focus{outline:0;box-shadow:0 0 0 2px rgba(0,168,132,.35)}" +
    ".pc-sd button{flex:none;width:46px;height:46px;border:0;border-radius:50%;display:grid;place-items:center;background:#00A884;color:#fff;cursor:pointer;box-shadow:0 3px 8px rgba(0,168,132,.4);transition:.15s}.pc-sd button:active{transform:scale(.92)}" +
    ".pc-sd button svg{width:22px;height:22px;transform:scaleX(-1)}" +
    ".pc-sd button:disabled{opacity:.55}" +
    ".pc-bdg{position:absolute;top:-5px;left:-5px;min-width:19px;height:19px;border-radius:19px;background:#E5484D;color:#fff;font:800 11px sans-serif;display:none;place-items:center;padding:0 5px}";

  var ICON = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="7" r="3.2"/><path d="M3 20v-1.5A4.5 4.5 0 0 1 7.5 14h3A4.5 4.5 0 0 1 15 18.5V20"/><circle cx="17.5" cy="8.5" r="2.4"/><path d="M17 13.4a3.6 3.6 0 0 1 4 3.4V18"/></svg>';

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function $(sel, root) { return (root || S.ov).querySelector(sel); }
  function toast(t, kind) { try { if (window.EduUI && EduUI.toast) return EduUI.toast(t, kind || "ok"); if (window.EduDialog && EduDialog.toast) return EduDialog.toast(t, kind || "ok"); } catch (e) {} }
  function clock(d) { try { return new Date(d).toLocaleTimeString("ar-EG-u-nu-latn", { hour: "numeric", minute: "2-digit" }); } catch (e) { return ""; } }
  function dayLbl(d) {
    var a = new Date(d), n = new Date(), f = function (x) { return new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime(); }, df = Math.round((f(n) - f(a)) / 864e5);
    return df === 0 ? "اليوم" : df === 1 ? "أمس" : a.toLocaleDateString("ar-EG", { weekday: "long", day: "numeric", month: "long" });
  }
  function tick(r) { return '<svg class="pc-tk' + (r ? " r" : "") + '" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1.5 9.5l3.5 3.5L12 5.5"/>' + (r ? '<path d="M7 12.6l.9.9L16.3 5.5"/>' : "") + "</svg>"; }
  function key(t) { return t.parent_id + "|" + t.student_id; }

  /* ---------- الشارة ---------- */
  function setBadge(n) {
    if (!S.badge) return;
    S.badge.textContent = n > 9 ? "9+" : n; S.badge.style.display = n ? "grid" : "none";
  }
  async function refreshBadge() {
    if (!S.sb) return;
    try { var r = await S.sb.rpc("edu_peer_parent_unread"); if (!r.error) setBadge(Number(r.data) || 0); } catch (e) {}
  }

  /* ---------- القائمة ---------- */
  async function loadThreads(quiet) {
    var body = $(".pc-body");
    if (!quiet) body.innerHTML = '<div class="pc-empty">جارٍ التحميل...</div>';
    var r = await S.sb.rpc("edu_peer_parent_threads");
    if (S.cur) return;
    if (r.error) { body.innerHTML = '<div class="pc-empty"><i>⚠️</i>تعذر تحميل المحادثات.</div>'; return; }
    S.threads = r.data || [];
    var un = S.threads.reduce(function (a, t) { return a + Number(t.unread || 0); }, 0); setBadge(un);
    renderThreads();
  }
  function renderThreads() {
    var body = $(".pc-body"), isS = S.role === "student";
    var note = isS
      ? '<div class="pc-note">👨‍👩‍👧 هنا تراسل ولي أمرك المرتبط بحسابك. رسائل ولي الأمر تظهر بلون وعلامة مميّزة ولا تختلط برسائل معلميك.</div>'
      : '<div class="pc-note">👨‍👩‍👧 هذه رسائل أولياء أمور طلابك. يمكنك الرد فقط على من بدأ المحادثة معك.</div>';
    if (!S.threads.length) {
      body.innerHTML = note + '<div class="pc-empty"><i>💬</i>' + (isS
        ? "لا يوجد ولي أمر مرتبط بحسابك بعد.<br>من «ربط ولي الأمر» أنشئ رمزاً وشاركه معه."
        : "لا توجد رسائل من أولياء الأمور بعد.") + "</div>";
      return;
    }
    body.innerHTML = note + S.threads.map(function (t, i) {
      var who = esc(t.parent_name || "ولي الأمر");
      return '<button class="pc-it" type="button" data-i="' + i + '"><div class="pc-av">' + esc(who.trim().charAt(0) || "و") + '</div><div class="pc-mid"><b>' + who +
        '<span class="pc-tag">ولي أمر</span></b><small>' + (isS ? "" : "بخصوص: " + esc(t.student_name) + " — ") +
        (t.last_body ? esc(t.last_body) : "ابدأ المحادثة") + "</small></div>" + (Number(t.unread) ? '<span class="pc-un">' + t.unread + "</span>" : "") + "</button>";
    }).join("");
  }

  /* ---------- المحادثة ---------- */
  function openThread(t) {
    S.cur = t; S.rows = [];
    var isS = S.role === "student", who = esc(t.parent_name || "ولي الأمر");
    $(".pc-ttl").innerHTML = '<span class="pc-av">' + esc((t.parent_name || "و").trim().charAt(0)) + '</span><span class="pc-tt">' + who + "<small>" + (isS ? "ولي أمرك" : "ولي أمر الطالب: " + esc(t.student_name)) + "</small></span>";
    $(".pc-bk").style.display = "block";
    $(".pc-body").classList.add("wall");
    $(".pc-body").innerHTML = '<div class="pc-th" id="pc-th"></div>';
    $(".pc-sd").style.display = "flex";
    var inp = $(".pc-sd textarea"); inp.value = ""; inp.style.height = "auto";
    EduChatMenu.attach($("#pc-th"), {
      find: function (id) { return S.rows.find(function (m) { return String(m.id) === String(id); }); },
      mine: function (m) { return m.sender_role === S.role; },
      toast: toast,
      del: async function (id, mode) {
        var r = await S.sb.rpc("edu_parent_delete_message", { p_id: Number(id), p_mode: mode });
        if (r.error) { toast("تعذر الحذف — نفّذ edu_parent_chat_delete.sql في Supabase", "err"); return; }
        toast(mode === "all" ? "تم حذف الرسالة للجميع" : "تم حذف الرسالة", "ok"); refreshThread(); refreshBadge();
      }
    });
    refreshThread(true);
    clearInterval(S.poll); S.poll = setInterval(function () { if (S.cur && !document.hidden) refreshThread(); }, 8000);
  }
  async function refreshThread(stick) {
    var t = S.cur; if (!t) return;
    var r = await S.sb.from("edu_parent_messages").select("*")
      .eq("parent_id", t.parent_id).eq("student_id", t.student_id).eq("peer_id", S.uid).order("created_at", { ascending: true }).limit(400);
    if (S.cur !== t || r.error) return;
    S.rows = (r.data || []).filter(function (m) { return !m.deleted_for_peer && !m.deleted_for_all; });
    var th = $("#pc-th"), body = $(".pc-body"); if (!th) return;
    var near = stick || body.scrollHeight - body.scrollTop - body.clientHeight < 90;
    if (!S.rows.length) th.innerHTML = '<div class="pc-empty"><i>💬</i>ابدأ المحادثة بكتابة أول رسالة.</div>';
    else {
      var h = "", pd = "";
      S.rows.forEach(function (m) {
        var dk = new Date(m.created_at).toDateString(); if (dk !== pd) { h += '<div class="pc-d">' + esc(dayLbl(m.created_at)) + "</div>"; pd = dk; }
        var me = m.sender_role === S.role;
        h += '<div class="pc-b' + (me ? " me" : "") + '" data-id="' + esc(m.id) + '">' + EduChatMenu.inner(m, clock(m.created_at), me ? tick(m.read) : "", me ? "" : "<em>ولي الأمر</em>") + "</div>";
      });
      th.innerHTML = h;
    }
    if (near) body.scrollTop = body.scrollHeight;
    if (S.rows.some(function (m) { return m.sender_role === "parent" && !m.read; })) {
      S.rows.forEach(function (m) { if (m.sender_role === "parent") m.read = true; });
      try { S.mark = S.sb.rpc("edu_parent_mark_thread_read", { p_parent: t.parent_id, p_student: t.student_id, p_peer: S.uid }); var mr = await S.mark; if (mr && mr.error && window.console) console.warn("mark_read", mr.error.message); } catch (e) {}
      refreshBadge();
    }
  }
  async function send() {
    if (S.busy || !S.cur) return;
    var inp = $(".pc-sd textarea"), v = inp.value.trim(); if (!v) return;
    S.busy = true; $(".pc-sd button").disabled = true;
    var t = S.cur, r = await S.sb.rpc("edu_peer_send_parent_message", { p_parent: t.parent_id, p_student: t.student_id, p_body: v });
    S.busy = false; $(".pc-sd button").disabled = false;
    if (r.error) { var m = r.error.message || ""; toast(/rate_limited/.test(m) ? "رسائل كثيرة، انتظر قليلاً" : /no_thread/.test(m) ? "يمكنك الرد فقط على من راسلك" : "تعذر الإرسال", "err"); return; }
    inp.value = ""; inp.style.height = "auto"; refreshThread(true);
  }
  function back() {
    S.cur = null; clearInterval(S.poll); S.poll = null;
    $(".pc-ttl").innerHTML = '<span class="pc-tt">أولياء الأمور<small>مراسلة منفصلة عن رسائل المعلمين والطلاب</small></span>'; $(".pc-body").classList.remove("wall");
    $(".pc-bk").style.display = "none"; $(".pc-sd").style.display = "none";
    Promise.resolve(S.mark).catch(function () {}).then(function () { return loadThreads(); });
  }

  /* ---------- النافذة ---------- */
  function open() {
    if (S.ov) return;
    var ov = document.createElement("div"); ov.className = "pc-ov"; ov.setAttribute("role", "dialog"); ov.setAttribute("aria-modal", "true");
    ov.innerHTML = '<div class="pc-sh"><div class="pc-h"><button class="pc-bk" type="button" aria-label="رجوع" style="display:none">→</button><b class="pc-ttl"><span class="pc-tt">أولياء الأمور<small>مراسلة منفصلة عن رسائل المعلمين والطلاب</small></span></b><button class="pc-x" type="button" aria-label="إغلاق">✕</button></div>' +
      '<div class="pc-body"></div><div class="pc-sd" style="display:none"><textarea rows="1" maxlength="1000" placeholder="اكتب رسالتك..."></textarea><button type="button" aria-label="إرسال"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4 20-7z"/></svg></button></div></div>';
    document.body.appendChild(ov); S.ov = ov;
    requestAnimationFrame(function () { ov.classList.add("in"); });
    ov.addEventListener("click", function (e) { if (e.target === ov) close(); });
    $(".pc-x").onclick = close; $(".pc-bk").onclick = back; $(".pc-sd button").onclick = send;
    var inp = $(".pc-sd textarea");
    inp.addEventListener("input", function () { inp.style.height = "auto"; inp.style.height = Math.min(inp.scrollHeight, 110) + "px"; });
    inp.addEventListener("keydown", function (e) { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); send(); } });
    S.cur = null; loadThreads();
    ov.addEventListener("click", function (e) { var b = e.target.closest && e.target.closest(".pc-it"); if (b) openThread(S.threads[+b.dataset.i]); });
    document.addEventListener("keydown", onKey);
  }
  function onKey(e) { if (e.key === "Escape") close(); }
  function close() {
    if (!S.ov) return;
    document.removeEventListener("keydown", onKey);
    clearInterval(S.poll); S.poll = null; S.cur = null;
    var ov = S.ov; S.ov = null; ov.classList.remove("in");
    setTimeout(function () { if (ov.parentNode) ov.parentNode.removeChild(ov); }, 220);
    refreshBadge();
  }

  /* ---------- التركيب ---------- */
  async function mount(o) {
    if (S.ready || !o || !o.sb || !o.anchor || !o.anchor.parentNode) return;
    S.sb = o.sb; S.role = o.role === "teacher" ? "teacher" : "student";
    var u; try { u = (await S.sb.auth.getUser()).data.user; } catch (e) {} if (!u) return; S.uid = u.id;
    /* عزل الأدوار: لا يظهر الزر إلا إذا طابق الدور المسجّل في الخادم دور هذه البوابة */
    var rr; try { rr = await S.sb.rpc("edu_my_role"); } catch (e) {}
    if (!rr || rr.error || rr.data !== S.role) return;
    var probe = await S.sb.rpc("edu_peer_parent_unread"); if (probe.error) return; /* ملف SQL غير منفَّذ */
    S.ready = true;
    var st = document.createElement("style"); st.textContent = CSS; document.head.appendChild(st);
    var b = document.createElement("button"); b.type = "button"; b.id = "pc-btn";
    b.className = o.anchor.className.replace(/\bhide\b/g, "").trim(); b.style.position = "relative"; b.style.display = o.anchor.style.display === "none" ? "" : o.anchor.style.display;
    b.setAttribute("aria-label", "رسائل أولياء الأمور"); b.title = "أولياء الأمور";
    b.innerHTML = ICON + '<span class="pc-bdg"></span>';
    if (o.before) o.anchor.parentNode.insertBefore(b, o.anchor); else o.anchor.parentNode.insertBefore(b, o.anchor.nextSibling);
    if (getComputedStyle(b).display === "none") b.style.display = "grid";
    S.btn = b; S.badge = b.querySelector(".pc-bdg"); b.onclick = open;
    setBadge(Number(probe.data) || 0);
    setInterval(function () { if (!document.hidden) refreshBadge(); }, 45000);
    try {
      S.ch = S.sb.channel("edu-pc-" + S.uid).on("postgres_changes", { event: "*", schema: "public", table: "edu_parent_messages", filter: "peer_id=eq." + S.uid }, function () {
        refreshBadge(); if (S.ov) { if (S.cur) refreshThread(); else loadThreads(true); }
      }).subscribe();
    } catch (e) {}
  }

  window.EduParentChat = { mount: mount, open: open, close: close, refresh: refreshBadge };
})();
