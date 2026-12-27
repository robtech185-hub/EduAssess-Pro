/* =====================================================================
   Edu — جدول تنظيم الوقت الأسبوعي (قسم مدفوع داخل تطبيق الطالب)
   - يُفتح بعد الشراء من رصيد المحفظة (RPC: edu_buy_planner) ولنفس الطالب فقط.
   - حصص/مذاكرة أسبوعية متكررة + واجبات ومهام واختبارات بموعد.
   - تنبيهات: تنبيه داخل التطبيق + إشعار نظام (أندرويد LocalNotifications)
     + إشعارات الخادم عبر push_outbox (تعمل والتطبيق مغلق).
   - الجداول والدوال في planner.sql.
   ===================================================================== */
(function () {
  "use strict";

  /* ------------------------------ أدوات ------------------------------ */
  var DAYS = ["السبت", "الأحد", "الاثنين", "الثلاثاء", "الأربعاء", "الخميس", "الجمعة"];
  var DAYS_S = ["سبت", "أحد", "اثنين", "ثلاثاء", "أربعاء", "خميس", "جمعة"];
  var SUBJECTS = ["رياضيات", "علوم", "لغة عربية", "لغة إنجليزية", "دراسات اجتماعية", "تربية دينية", "حاسب آلي", "فيزياء", "كيمياء", "أحياء", "تاريخ", "جغرافيا", "فرنسي", "ألماني"];
  var HP = 56; /* ارتفاع الساعة بالبكسل في جدول الأسبوع */

  function $(s, r) { return (r || document).querySelector(s); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function pad(n) { return (n < 10 ? "0" : "") + n; }
  function sb() { return window.sbClient || null; }
  function money(n) { try { return new Intl.NumberFormat("en-US", { maximumFractionDigits: 2 }).format(Number(n) || 0); } catch (e) { return String(n); } }
  function toast(msg, type, title) {
    try { if (window.EduUI && EduUI.toast) return EduUI.toast(msg, type || "ok", { title: title, ms: 4200 }); } catch (e) {}
    try { alert((title ? title + "\n" : "") + msg); } catch (e) {}
  }

  function sod(d) { return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
  function addDays(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); }
  function wd(d) { return (d.getDay() + 1) % 7; } /* 0=السبت … 6=الجمعة */
  function weekStart(d) { return addDays(sod(d), -wd(d)); }
  function atTime(d, hhmm) { var p = String(hhmm).split(":"); return new Date(d.getFullYear(), d.getMonth(), d.getDate(), +p[0] || 0, +p[1] || 0, 0); }
  function minsOf(d) { return d.getHours() * 60 + d.getMinutes(); }
  function ymd(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function sameDay(a, b) { return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate(); }
  function t12(h, m) { return ((h % 12) || 12) + ":" + pad(m) + " " + (h < 12 ? "ص" : "م"); }
  function tDate(d) { return t12(d.getHours(), d.getMinutes()); }
  function tStr(s) { var p = String(s).split(":"); return t12(+p[0] || 0, +p[1] || 0); }
  function hhmm(s) { return s ? String(s).slice(0, 5) : ""; }
  function dateLabel(d) {
    var t = sod(new Date()), x = sod(d), diff = Math.round((x - t) / 864e5);
    if (diff === 0) return "اليوم"; if (diff === 1) return "غدًا"; if (diff === -1) return "أمس";
    return DAYS[wd(d)] + " " + d.getDate() + "/" + (d.getMonth() + 1);
  }
  function rel(ms) {
    var m = Math.round(ms / 6e4);
    if (m <= 0) return "الآن";
    if (m < 60) return "بعد " + m + " دقيقة";
    var h = Math.floor(m / 60);
    if (h < 24) return "بعد " + h + " ساعة" + (m % 60 ? " و" + (m % 60) + " دقيقة" : "");
    return "بعد " + Math.floor(h / 24) + " يوم";
  }

  var SV = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">';
  var IC = {
    cal: SV + '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/><path d="M12 14v3l2 1"/></svg>',
    plus: SV + '<path d="M12 5v14M5 12h14"/></svg>',
    bell: SV + '<path d="M18 8a6 6 0 0 0-12 0c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.7 21a2 2 0 0 1-3.4 0"/></svg>',
    next: SV + '<path d="M15 18l-6-6 6-6"/></svg>',
    prev: SV + '<path d="M9 18l6-6-6-6"/></svg>',
    check: SV + '<path d="M20 6L9 17l-5-5"/></svg>',
    cap: SV + '<path d="M22 10L12 5 2 10l10 5 10-5z"/><path d="M6 12v5c3 2 9 2 12 0v-5"/></svg>',
    book: SV + '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>',
    coffee: SV + '<path d="M17 8h1a4 4 0 0 1 0 8h-1"/><path d="M3 8h14v9a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4z"/><path d="M6 2v3M10 2v3M14 2v3"/></svg>',
    pen: SV + '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg>',
    task: SV + '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 12l3 3 5-6"/></svg>',
    target: SV + '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>',
    dots: SV + '<circle cx="12" cy="5" r="1.2"/><circle cx="12" cy="12" r="1.2"/><circle cx="12" cy="19" r="1.2"/></svg>',
    clock: SV + '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>',
    x: SV + '<path d="M18 6L6 18M6 6l12 12"/></svg>',
    info: SV + '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/></svg>',
    wallet: SV + '<path d="M20 7H5a2 2 0 0 1 0-4h13v4"/><path d="M3 5v14a2 2 0 0 0 2 2h15V7"/><path d="M17 14h.01"/></svg>',
    lock: SV + '<rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></svg>',
    trash: SV + '<path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>',
    star: SV + '<path d="M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"/></svg>'
  };

  var KINDS = {
    lesson:   { n: "حصة",    ic: "cap",    col: "blue",   slot: true,  rem: 15 },
    study:    { n: "مذاكرة", ic: "book",   col: "green",  slot: true,  rem: 10 },
    rest:     { n: "راحة",   ic: "coffee", col: "teal",   slot: true,  rem: 0 },
    homework: { n: "واجب",   ic: "pen",    col: "amber",  slot: false, rem: 180 },
    task:     { n: "مهمة",   ic: "task",   col: "violet", slot: false, rem: 60 },
    exam:     { n: "اختبار", ic: "target", col: "rose",   slot: false, rem: 1440 }
  };
  var REMS = [[0, "عند الموعد"], [5, "قبلها بـ 5 دقائق"], [10, "قبلها بـ 10 دقائق"], [15, "قبلها بـ 15 دقيقة"], [30, "قبلها بنصف ساعة"], [60, "قبلها بساعة"], [120, "قبلها بساعتين"], [180, "قبلها بـ 3 ساعات"], [1440, "قبلها بيوم"]];
  var COLORS = ["blue", "green", "amber", "rose", "violet", "teal"];

  /* ------------------------------ الحالة ------------------------------ */
  var S = { host: null, uid: null, access: null, price: 30, items: [], view: "week", weekStart: weekStart(new Date()), selDay: sod(new Date()), filter: "all", timers: [], err: null, busy: false };

  /* ------------------------------ البيانات ------------------------------ */
  async function loadItems() {
    var c = sb();
    var r = await c.from("edu_planner_items").select("*").eq("user_id", S.uid).order("created_at", { ascending: true }).limit(1500);
    if (!r.error) S.items = r.data || [];
    return r;
  }
  async function init() {
    var c = sb(); S.err = null;
    if (!c) { S.err = "offline"; return; }
    var sess = null;
    try { sess = await c.auth.getSession(); } catch (e) {}
    var u = sess && sess.data && sess.data.session && sess.data.session.user;
    if (!u) { S.err = "auth"; return; }
    S.uid = u.id;
    var r1 = await c.rpc("edu_my_access");
    if (r1.error) { S.err = "setup"; return; }
    S.access = !!r1.data;
    try {
      var r2 = await c.from("edu_planner_settings").select("price").eq("id", 1).maybeSingle();
      if (!r2.error && r2.data && r2.data.price != null) S.price = Number(r2.data.price);
    } catch (e) {}
    if (S.access) {
      await loadItems();
      try { Promise.resolve(c.rpc("edu_planner_set_tz", { p_tz: Intl.DateTimeFormat().resolvedOptions().timeZone })).catch(function () {}); } catch (e) {}
    }
  }

  /* ------------------ توسيع العناصر إلى مواعيد فعلية ------------------ */
  function expand(from, to) {
    var out = [];
    S.items.forEach(function (it) {
      if (it.start_time && it.weekday != null) {
        for (var d = sod(from); d <= to; d = addDays(d, 1)) {
          if (wd(d) !== it.weekday) continue;
          var s = atTime(d, it.start_time);
          var e = it.end_time ? atTime(d, it.end_time) : new Date(s.getTime() + 36e5);
          if (e < s) e = new Date(s.getTime() + 36e5);
          if (e >= from && s <= to) out.push({ it: it, s: s, e: e, due: false });
        }
      } else if (it.due_at) {
        var t = new Date(it.due_at);
        if (t >= from && t <= to) out.push({ it: it, s: t, e: new Date(t.getTime() + 30 * 6e4), due: true });
      }
    });
    out.sort(function (a, b) { return a.s - b.s; });
    return out;
  }
  function view(o) {
    var it = o.it, sM = minsOf(o.s), eM = sameDay(o.s, o.e) ? minsOf(o.e) : 1440;
    if (eM <= sM) eM = Math.min(1440, sM + 30);
    return { id: it.id, it: it, title: it.title, color: it.color || KINDS[it.kind].col, kind: it.kind, done: !!it.done_at, due: o.due, s: o.s, e: o.e, sM: sM, eM: eM };
  }
  function mm(x) { x = Math.max(0, Math.min(1439, Math.round(x))); return t12(Math.floor(x / 60), x % 60); }
  function rng(ev) { return mm(ev.sM) + ' – ' + mm(ev.eM); }
  var MQ = window.matchMedia ? window.matchMedia("(max-width:719px)") : null;
  function isPhone() { return !!(MQ && MQ.matches); }
  function plural(n, one, two, few, many) { return n === 1 ? one : n === 2 ? two : n <= 10 ? n + " " + few : n + " " + many; }
  function durTxt(m) { var h = Math.floor(m / 60), r = m % 60; return (h ? h + " س" : "") + (h && r ? " و" : "") + (r ? r + " د" : "") || "0"; }
  function layout(evs) {
    evs.sort(function (a, b) { return a.sM - b.sM || b.eM - a.eM; });
    var cl = [], cur = null, end = -1;
    evs.forEach(function (ev) {
      if (!cur || ev.sM >= end) { cur = { items: [], lanes: [] }; cl.push(cur); end = -1; }
      var lane = 0; while (cur.lanes[lane] !== undefined && cur.lanes[lane] > ev.sM) lane++;
      cur.lanes[lane] = ev.eM; ev.lane = lane; cur.items.push(ev); end = Math.max(end, ev.eM);
    });
    cl.forEach(function (c) { var n = c.lanes.length; c.items.forEach(function (ev) { ev.n = n; }); });
    return evs;
  }

  /* ------------------------------ جدول الأسبوع ------------------------------ */
  function gridHTML(per, todayIdx, nowMin) {
    var lo = 7, hi = 21;
    per.forEach(function (day) { day.forEach(function (ev) { lo = Math.min(lo, Math.floor(ev.sM / 60)); hi = Math.max(hi, Math.ceil(ev.eM / 60)); }); });
    lo = Math.max(0, lo); hi = Math.min(24, hi);
    if (hi - lo < 8) { hi = Math.min(24, lo + 8); lo = Math.max(0, hi - 8); }
    var H = (hi - lo) * HP, h = '';
    h += '<div class="pl-gridwrap"><div class="pl-scroll"><div class="pl-tbl" style="--pl-h:' + HP + 'px">';
    h += '<div class="pl-th"></div>';
    for (var i = 0; i < 7; i++) {
      var d = addDays(S.weekStart, i);
      h += '<div class="pl-th' + (i === todayIdx ? ' today' : '') + '">' + DAYS[i] + '<small>' + d.getDate() + '/' + (d.getMonth() + 1) + '</small></div>';
    }
    h += '<div class="pl-time" style="height:' + H + 'px">';
    for (var k = lo; k < hi; k++) h += '<span style="top:' + ((k - lo) * HP + (k === lo ? 8 : 0)) + 'px">' + t12(k, 0) + '</span>';
    h += '</div>';
    for (var di = 0; di < 7; di++) {
      h += '<div class="pl-col' + (di === todayIdx ? ' today' : '') + '" style="height:' + H + 'px">';
      layout(per[di]).forEach(function (ev) {
        var top = (ev.sM - lo * 60) / 60 * HP, ht = Math.max(26, (ev.eM - ev.sM) / 60 * HP - 2);
        var w = 100 / ev.n;
        h += '<button type="button" class="pl-ev c-' + esc(ev.color) + (ev.due ? ' due' : '') + (ev.done ? ' done' : '') + '" data-ev="' + esc(ev.id || '') + '" style="top:' + top + 'px;height:' + ht + 'px;inset-inline-start:calc(' + (ev.lane * w) + '% + 2px);width:calc(' + w + '% - 4px)">' +
          '<b>' + esc(ev.title) + '</b>' + (ht >= 44 ? '<em>' + (ev.due ? tDate(ev.s) : rng(ev)) + '</em>' : '') + '</button>';
      });
      if (di === todayIdx && nowMin != null && nowMin >= lo * 60 && nowMin <= hi * 60) h += '<div class="pl-now" style="top:' + ((nowMin - lo * 60) / 60 * HP) + 'px"></div>';
      h += '</div>';
    }
    h += '</div></div></div>';
    return h;
  }
  /* ---------- عرض الأسبوع للهواتف: شريط أيام + خط زمني عمودي ---------- */
  function phoneWeekHTML(per, todayIdx, nowMin, demo) {
    var si = demo ? (S.demoDay != null ? S.demoDay : Math.max(0, todayIdx)) : Math.round((sod(S.selDay) - sod(S.weekStart)) / 864e5);
    if (si < 0 || si > 6) { si = todayIdx >= 0 ? todayIdx : 0; if (!demo) S.selDay = addDays(S.weekStart, si); }
    var att = demo ? 'data-dday' : 'data-day', h = '<div class="pl-pw"><div class="pl-strip">';
    for (var i = 0; i < 7; i++) {
      var d = addDays(S.weekStart, i), evs = per[i], mins = 0, dots = '';
      evs.forEach(function (ev) { if (!ev.due) mins += ev.eM - ev.sM; });
      evs.slice(0, 3).forEach(function (ev) { dots += '<i class="c-' + esc(ev.color) + '"></i>'; });
      h += '<button type="button" class="pl-sc' + (i === si ? ' on' : '') + (i === todayIdx ? ' today' : '') + '" ' + att + '="' + (demo ? i : ymd(d)) + '" aria-label="' + DAYS[i] + '">' +
        '<span>' + DAYS_S[i] + '</span><b>' + d.getDate() + '</b><div class="pl-dots">' + (dots || '<i class="nil"></i>') + '</div>' +
        '<div class="pl-ld"><u style="width:' + Math.min(100, Math.round(mins / 480 * 100)) + '%"></u></div></button>';
    }
    h += '</div>';
    var day = per[si], d0 = addDays(S.weekStart, si), tot = 0, cnt = day.length;
    day.forEach(function (ev) { if (!ev.due) tot += ev.eM - ev.sM; });
    h += '<div class="pl-dh"><div><h3>' + DAYS[si] + ' · ' + d0.getDate() + '/' + (d0.getMonth() + 1) + '</h3><p>' +
      (cnt ? plural(cnt, 'موعد واحد', 'موعدان', 'مواعيد', 'موعدًا') + (tot ? ' · ' + durTxt(tot) + ' مجدولة' : '') : 'يوم خالٍ — وقت مثالي للمراجعة') + '</p></div>' +
      (si === todayIdx ? '<span class="pl-today-b">اليوم</span>' : '') + '</div>';
    if (!cnt) {
      h += '<div class="pl-tl-empty"><i>' + IC.coffee + '</i><b>لا مواعيد في هذا اليوم</b><span>استمتع بوقتك أو أضف حصة أو مذاكرة.</span>' + (demo ? '' : '<button type="button" class="pl-add" data-add="">' + IC.plus + 'إضافة موعد</button>') + '</div></div>';
      return h;
    }
    var HPH = 66, lo = 24, hi = 0;
    day.forEach(function (ev) { lo = Math.min(lo, Math.floor(ev.sM / 60)); hi = Math.max(hi, Math.ceil(ev.eM / 60)); });
    var showNow = !demo && si === todayIdx && nowMin != null;
    if (showNow) { lo = Math.min(lo, Math.floor(nowMin / 60)); hi = Math.max(hi, Math.ceil(nowMin / 60) + 1); }
    lo = Math.max(0, lo - 1); hi = Math.min(24, hi + 1);
    if (hi - lo < 5) hi = Math.min(24, lo + 5);
    if (hi - lo < 5) lo = Math.max(0, hi - 5);
    var H = (hi - lo) * HPH;
    h += '<div class="pl-tl" style="--hp:' + HPH + 'px"><div class="pl-rail" style="height:' + H + 'px">';
    for (var k = lo; k <= hi && k < 24 + 1; k++) h += '<span style="top:' + ((k - lo) * HPH) + 'px">' + t12(k % 24, 0) + '</span>';
    h += '</div><div class="pl-tb" style="height:' + H + 'px">';
    layout(day).forEach(function (ev, idx) {
      var top = (ev.sM - lo * 60) / 60 * HPH + 2, ht = Math.max(30, (ev.eM - ev.sM) / 60 * HPH - 4), w = 100 / ev.n, K = KINDS[ev.kind] || KINDS.lesson,
        sub = ev.it && ev.it.subject ? ev.it.subject : '', tight = ht < 64 || ev.n > 1;
      h += '<button type="button" class="pl-pev c-' + esc(ev.color) + (ev.due ? ' due' : '') + (ev.done ? ' done' : '') + (tight ? ' tight' : '') + (ht < 46 ? ' short' : '') + '" data-ev="' + esc(ev.id || '') + '" style="top:' + top + 'px;height:' + ht + 'px;inset-inline-start:calc(' + (ev.lane * w) + '% + 3px);width:calc(' + w + '% - 6px);animation-delay:' + Math.min(idx, 8) * 55 + 'ms">' +
        (ev.n > 1 ? '' : '<i class="pl-pic">' + IC[K.ic] + '</i>') +
        '<span class="pl-ptx"><b>' + esc(ev.title) + '</b><em>' + (ev.due ? K.n + ' · ' + tDate(ev.s) : rng(ev)) + '</em>' + (sub && !tight ? '<small>' + esc(sub) + '</small>' : '') + '</span>' +
        (ev.done ? '<span class="pl-pdone">' + IC.check + '</span>' : '') + '</button>';
    });
    if (showNow && nowMin >= lo * 60 && nowMin <= hi * 60) h += '<div class="pl-pnow" style="top:' + ((nowMin - lo * 60) / 60 * HPH) + 'px"><span>' + mm(nowMin) + '</span></div>';
    return h + '</div></div></div>';
  }
  function shiftDay(dir) {
    S.selDay = addDays(sod(S.selDay), dir); S.weekStart = weekStart(S.selDay); S.slide = dir > 0 ? 'n' : 'p'; renderBody();
  }
  function bindSwipe() {
    var el = $(".pl-pw", S.host); if (!el || el._sw) return; el._sw = 1;
    var x0 = 0, y0 = 0, t0 = 0;
    el.addEventListener("touchstart", function (e) { var t = e.touches[0]; x0 = t.clientX; y0 = t.clientY; t0 = Date.now(); }, { passive: true });
    el.addEventListener("touchend", function (e) {
      var t = e.changedTouches[0], dx = t.clientX - x0, dy = t.clientY - y0;
      if (Math.abs(dx) > 70 && Math.abs(dy) < 45 && Date.now() - t0 < 600) shiftDay(dx < 0 ? 1 : -1);
    }, { passive: true });
  }
  function weekNavHTML() {
    var a = S.weekStart, b = addDays(a, 6), cur = sameDay(a, weekStart(new Date()));
    var lbl = a.getDate() + "/" + (a.getMonth() + 1) + " — " + b.getDate() + "/" + (b.getMonth() + 1);
    return '<div class="pl-weeknav"><button type="button" data-wk="1" aria-label="الأسبوع التالي">' + IC.prev + '</button><b>' + lbl + (cur ? ' (هذا الأسبوع)' : '') + '</b>' +
      (cur ? '' : '<button type="button" class="pl-today" data-wk="0">اليوم</button>') +
      '<button type="button" data-wk="-1" aria-label="الأسبوع السابق">' + IC.next + '</button></div>';
  }
  function weekHTML() {
    var per = [], now = new Date(), todayIdx = -1;
    for (var i = 0; i < 7; i++) {
      var d = addDays(S.weekStart, i);
      if (sameDay(d, now)) todayIdx = i;
      per.push(expand(sod(d), new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999)).map(view));
    }
    var total = per.reduce(function (a, x) { return a + x.length; }, 0);
    var ph = isPhone();
    return weekNavHTML() + (ph ? phoneWeekHTML(per, todayIdx, todayIdx >= 0 ? minsOf(now) : null, false) : gridHTML(per, todayIdx, todayIdx >= 0 ? minsOf(now) : null)) +
      (total ? '<p class="pl-hint">' + (ph ? 'اسحب يمينًا أو يسارًا للتنقل بين الأيام • اضغط على أي موعد لتعديله' : 'اضغط على أي خانة لتعديلها • الخانات المنقّطة هي الواجبات والمهام') + '</p>' : emptyHTML("جدولك الأسبوعي فارغ", "أضف حصصك ووقت مذاكرتك وسيتكرر كل أسبوع تلقائيًا، وأضف الواجبات لتصلك تنبيهات قبل موعدها.", true));
  }

  /* ------------------------------ عرض اليوم ------------------------------ */
  function cardHTML(o, i, showDate) {
    var v = view(o), it = v.it, K = KINDS[it.kind], isTask = !K.slot;
    var late = isTask && !v.done && o.s < new Date();
    var time = isTask
      ? '<b>' + tDate(o.s) + '</b><span>' + (showDate ? dateLabel(o.s) : "موعد التسليم") + '</span>'
      : '<b>' + tDate(o.s) + '</b><span>حتى ' + tDate(o.e) + '</span>';
    return '<div class="pl-card c-' + esc(v.color) + (v.done ? ' done' : '') + (late ? ' late' : '') + '" style="animation-delay:' + Math.min(i, 8) * 40 + 'ms">' +
      '<span class="pl-bar"></span><div class="pl-tm">' + time + '</div>' +
      '<div class="pl-bd" data-ev="' + esc(v.id) + '"><h4>' + esc(it.title) + '</h4><div class="pl-tags"><span class="pl-tag">' + IC[K.ic] + K.n + '</span>' +
      (it.subject ? '<span class="pl-tag mut">' + esc(it.subject) + '</span>' : '') +
      (it.kind !== "rest" && Number(it.remind_min) >= 0 ? '<span class="pl-tag mut">' + IC.bell + (it.remind_min == 0 ? 'عند الموعد' : remTxt(it.remind_min)) + '</span>' : '') +
      (late ? '<span class="pl-tag" style="--bg:#FCE9E6;--fg:#C23F36">متأخر</span>' : '') + '</div></div>' +
      (isTask ? '<button type="button" class="pl-chk' + (v.done ? ' on' : '') + '" data-chk="' + esc(v.id) + '" aria-label="تم الإنجاز">' + IC.check + '</button>' : '') +
      '<button type="button" class="pl-more" data-ev="' + esc(v.id) + '" aria-label="تعديل">' + IC.dots + '</button></div>';
  }
  function remTxt(m) { m = Number(m); if (m < 60) return m + " د"; if (m < 1440) return (m / 60) + " س"; return (m / 1440) + " يوم"; }
  function dayHTML() {
    var now = new Date(), h = weekNavHTML() + '<div class="pl-days">';
    for (var i = 0; i < 7; i++) {
      var d = addDays(S.weekStart, i), has = expand(sod(d), new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999)).length > 0;
      h += '<button type="button" class="pl-dchip' + (sameDay(d, S.selDay) ? ' on' : '') + (sameDay(d, now) ? ' today' : '') + (has ? ' has' : '') + '" data-day="' + ymd(d) + '"><span>' + DAYS_S[i] + '</span><b>' + d.getDate() + '</b><i></i></button>';
    }
    h += '</div>';
    var d0 = sod(S.selDay), list = expand(d0, new Date(d0.getFullYear(), d0.getMonth(), d0.getDate(), 23, 59, 59, 999));
    h += '<div class="pl-sec">' + dateLabel(d0) + ' — ' + DAYS[wd(d0)] + '<em>' + list.length + '</em></div>';
    if (!list.length) return h + emptyHTML("يوم هادئ", "لا توجد حصص أو مهام في هذا اليوم. يمكنك إضافة مذاكرة أو واجب الآن.", true);
    return h + '<div class="pl-list">' + list.map(function (o, i) { return cardHTML(o, i, false); }).join("") + '</div>';
  }

  /* ------------------------------ المهام والواجبات ------------------------------ */
  function tasksHTML() {
    var now = new Date(), f = S.filter;
    var tasks = S.items.filter(function (it) { return it.due_at && (f === "all" || it.kind === f); }).map(function (it) { return { it: it, s: new Date(it.due_at), e: new Date(new Date(it.due_at).getTime() + 18e5), due: true }; });
    var late = tasks.filter(function (o) { return !o.it.done_at && o.s < now; }).sort(function (a, b) { return a.s - b.s; });
    var next = tasks.filter(function (o) { return !o.it.done_at && o.s >= now; }).sort(function (a, b) { return a.s - b.s; });
    var done = tasks.filter(function (o) { return o.it.done_at; }).sort(function (a, b) { return new Date(b.it.done_at) - new Date(a.it.done_at); }).slice(0, 15);
    var h = '<div class="pl-filter">' + [["all", "الكل"], ["homework", "الواجبات"], ["task", "المهام"], ["exam", "الاختبارات"]].map(function (x) { return '<button type="button" data-filter="' + x[0] + '" class="' + (f === x[0] ? 'on' : '') + '">' + x[1] + '</button>'; }).join("") + '</div>';
    if (!tasks.length) return h + emptyHTML("لا توجد مهام بعد", "أضف واجباتك واختباراتك بموعدها، وسنذكّرك قبل الموعد بالوقت الذي تختاره.", true, "homework");
    function sec(t, arr, cls) { return arr.length ? '<div class="pl-sec ' + (cls || '') + '">' + t + '<em>' + arr.length + '</em></div><div class="pl-list">' + arr.map(function (o, i) { return cardHTML(o, i, true); }).join("") + '</div>' : ''; }
    return h + sec("متأخرة", late, "late") + sec("القادمة", next) + sec("تمّ إنجازها", done) + (!late.length && !next.length ? '<p class="pl-hint">أحسنت! لا توجد مهام متبقية 🎉</p>' : '');
  }

  function emptyHTML(t, p, add, kind) {
    return '<div class="pl-empty"><i>' + IC.cal + '</i><h4>' + t + '</h4><p>' + p + '</p>' + (add ? '<button type="button" class="pl-add" data-add="' + (kind || '') + '" style="margin:0 auto">' + IC.plus + 'إضافة</button>' : '') + '</div>';
  }

  /* ------------------------------ الرأس والملخص ------------------------------ */
  function statsHTML() {
    var now = new Date(), t0 = sod(now), t1 = new Date(t0.getFullYear(), t0.getMonth(), t0.getDate(), 23, 59, 59, 999);
    var today = expand(t0, t1).filter(function (o) { return o.it.kind !== "rest"; }).length;
    var pend = S.items.filter(function (it) { return it.due_at && !it.done_at; }).length;
    var wk = new Date(now.getTime() - 7 * 864e5);
    var done = S.items.filter(function (it) { return it.done_at && new Date(it.done_at) >= wk; }).length;
    var nx = expand(now, new Date(now.getTime() + 7 * 864e5)).filter(function (o) { return o.it.kind !== "rest" && !o.it.done_at && o.e >= now; })[0];
    var nextH;
    if (nx) {
      var live = nx.s <= now;
      nextH = '<div class="pl-st pl-next"><span class="pl-dot">' + IC.clock + '</span><div><b>' + esc(nx.it.title) + '</b><span>' + (live ? 'جارٍ الآن' : rel(nx.s - now) + ' • ' + dateLabel(nx.s) + ' ' + tDate(nx.s)) + '</span></div></div>';
    } else nextH = '<div class="pl-st pl-next"><span class="pl-dot">' + IC.star + '</span><div><b>لا شيء قادم</b><span>أضف حصة أو واجبًا ليظهر هنا</span></div></div>';
    return nextH + '<div class="pl-st"><b>' + today + '</b><span>مواعيد اليوم</span></div><div class="pl-st"><b>' + pend + '</b><span>مهام متبقية</span></div><div class="pl-st"><b>' + done + '</b><span>أنجزتها هذا الأسبوع</span></div>';
  }
  function headHTML() {
    return '<div class="pl-head"><i>' + IC.cal + '</i><div><h2>جدولي الأسبوعي</h2><p>نظّم وقتك وتابع واجباتك</p></div><span class="pl-grow"></span>' +
      '<button type="button" class="pl-ibtn" data-bell="1" aria-label="التنبيهات">' + IC.bell + '</button>' +
      '<button type="button" class="pl-add" data-add="">' + IC.plus + 'إضافة</button></div>';
  }
  function segHTML() {
    return '<div class="pl-seg" role="tablist">' + [["week", "الأسبوع"], ["day", "اليوم"], ["tasks", "المهام"]].map(function (x) { return '<button type="button" role="tab" data-view="' + x[0] + '" class="' + (S.view === x[0] ? 'on' : '') + '">' + x[1] + '</button>'; }).join("") + '</div>';
  }

  /* ------------------------------ الرسم الرئيسي ------------------------------ */
  function render() {
    var h = S.host; if (!h) return;
    h.onclick = onClick;
    if (S.err) { h.innerHTML = '<div class="pl">' + errHTML() + '</div>'; return; }
    if (S.access === null) { h.innerHTML = '<div class="pl"><div class="pl-empty"><p>جارٍ التحميل…</p></div></div>'; return; }
    if (!S.access) { h.innerHTML = '<div class="pl">' + salesHTML() + '</div>'; return; }
    h.innerHTML = '<div class="pl">' + headHTML() + '<div id="pl-quest">' + questHTML() + '</div><div class="pl-stats" id="pl-stats">' + statsHTML() + '</div>' + segHTML() + '<div id="pl-body"></div></div>';
    renderBody();
    scheduleAlerts();
  }
  function renderBody() {
    var b = $("#pl-body", S.host); if (!b) return;
    b.innerHTML = S.view === "week" ? weekHTML() : S.view === "day" ? dayHTML() : tasksHTML();
    if (S.view === "week" && isPhone()) { bindSwipe(); var tl = $(".pl-tl,.pl-tl-empty", b); if (tl && S.slide) tl.classList.add("slide-" + S.slide); S.slide = null; }
    var st = $("#pl-stats", S.host); if (st) st.innerHTML = statsHTML();
    var qs = $("#pl-quest", S.host); if (qs) qs.innerHTML = questHTML();
    S.host.querySelectorAll("[data-view]").forEach(function (x) { x.classList.toggle("on", x.dataset.view === S.view); });
  }
  function errHTML() {
    var m = { offline: "تعذر الاتصال بالخادم.", auth: "سجّل الدخول أولًا لعرض جدولك.", setup: "هذا القسم قيد التجهيز. على مسؤول المنصة تشغيل ملف planner.sql في Supabase." }[S.err] || "حدث خطأ غير متوقع.";
    return '<div class="pl-empty"><i>' + IC.info + '</i><h4>لا يمكن فتح الجدول الآن</h4><p>' + m + '</p></div>';
  }

  /* ------------------------------ صفحة الشراء ------------------------------ */
  function demoWeek() {
    var demo = [[], [], [], [], [], [], []], d = function (di, t, c, s, e, k) { demo[di].push({ id: "", title: t, color: c, kind: k || "lesson", done: false, due: false, s: new Date(), e: new Date(), sM: Math.round(s * 60), eM: Math.round(e * 60), it: { subject: "" } }); };
    d(0, "رياضيات", "blue", 9, 10.5); d(0, "راحة قصيرة", "teal", 10.5, 11, "rest"); d(0, "مذاكرة علوم", "green", 16, 17.5, "study");
    d(1, "لغة عربية", "amber", 10, 11.25); d(1, "إنجليزي", "violet", 17, 18.5); d(1, "واجب النحو", "amber", 19, 19.5, "homework");
    d(2, "مراجعة الرياضيات", "green", 15, 16.5, "study"); d(2, "اختبار قصير", "rose", 18, 18.75, "exam");
    d(3, "حصة فيزياء", "rose", 11, 12.5); d(3, "مذاكرة", "green", 16, 17, "study");
    d(4, "راحة", "teal", 14, 15, "rest"); d(4, "كيمياء", "blue", 17, 18.5);
    d(5, "واجب العلوم", "amber", 13, 14, "homework"); d(5, "مذاكرة", "green", 18, 19.5, "study");
    d(6, "خطة الأسبوع", "violet", 20, 21, "task");
    return demo;
  }
  function demoView() {
    var tIdx = wd(new Date()); if (S.demoDay == null) S.demoDay = tIdx;
    return isPhone() ? phoneWeekHTML(demoWeek(), tIdx, null, true) : gridHTML(demoWeek(), -1, null);
  }
  /* ---------------- الرتب والتحدّي الأسبوعي (محسوبة من المهام المنجزة فقط) ---------------- */
  var RANKS = [[0, "مستكشف"], [5, "مغامر"], [15, "فارس"], [30, "بطل"], [60, "أسطورة"]];
  var WEEK_GOAL = 5;
  var BR = "assets/brand/";
  function rankOf(n) { var i = 0; for (var k = 0; k < RANKS.length; k++) if (n >= RANKS[k][0]) i = k; return i; }
  function questHTML() {
    var done = S.items.filter(function (it) { return it.done_at; }), total = done.length;
    var wk = weekStart(new Date()), thisWeek = done.filter(function (it) { return new Date(it.done_at) >= wk; }).length;
    var ri = rankOf(total), cur = RANKS[ri], nxt = RANKS[ri + 1];
    var pct = nxt ? Math.round((total - cur[0]) / (nxt[0] - cur[0]) * 100) : 100;
    var wpct = Math.min(100, Math.round(thisWeek / WEEK_GOAL * 100)), won = thisWeek >= WEEK_GOAL;
    return '<div class="pq-quest"><div class="pq-qrank"><img src="' + BR + 'icons/icon-level-shield.png" alt="" width="58" height="58"><div><small>رتبتك الآن</small><b>' + cur[1] + '</b></div></div>' +
      '<div class="pq-qbar"><div class="pq-qrow"><span>' + (nxt ? 'نجومك: ' + total + ' • للرتبة التالية «' + nxt[1] + '» ' + (nxt[0] - total) + ' ⭐' : 'وصلت لأعلى رتبة! 👑') + '</span></div><div class="pq-track"><u style="width:' + pct + '%"></u></div></div>' +
      '<div class="pq-qweek' + (won ? ' won' : '') + '"><img src="' + BR + 'icons/icon-trophy.png" alt="" width="40" height="40"><div><b>' + (won ? 'كسبت كأس الأسبوع! 🎉' : 'تحدّي الأسبوع: أنجز ' + WEEK_GOAL + ' مهام') + '</b><div class="pq-track gold"><u style="width:' + wpct + '%"></u></div></div><em>' + Math.min(thisWeek, WEEK_GOAL) + '/' + WEEK_GOAL + '</em></div></div>';
  }

  function salesHTML() {
    var demoHTML = demoView();
    var quests = [
      ["b", "book", "خريطة أسبوعك", "حصصك ومذاكرتك وراحتك في جدول يتكرر كل أسبوع."],
      ["g", "star", "مهام ونجوم", "كل واجب تنجزه يضيف نجمة ويقرّبك من الرتبة التالية."],
      ["y", "trophy", "تحدّي الأسبوع", "أنجز " + WEEK_GOAL + " مهام واكسب كأس الأسبوع."],
      ["v", "lock", "كنزك الخاص", "يُفتح لحسابك بعد الدفع ولا يراه أحد غيرك."]
    ];
    var buy = '<button type="button" class="pl-buy pq-buy" data-buy="1">' + IC.lock + 'ابدأ مغامرتي — افتح جدولي</button>';
    return '<div class="pq-hero"><div class="pq-sky" aria-hidden="true"><i class="a">✦</i><i class="b">★</i><i class="c">✦</i><i class="d">★</i></div>' +
      '<span class="pq-badge"><img src="' + BR + 'icons/icon-star.png" alt="" width="20" height="20"> مغامرة الأسبوع تبدأ هنا</span>' +
      '<h3>خريطة مغامرتك الأسبوعية</h3>' +
      '<p>حوّل أسبوعك الدراسي إلى رحلة ممتعة: رتّب حصصك، أنجز مهامك، واصعد في الرتب — مع تنبيهات تسبق كل موعد.</p>' +
      '<div class="pq-ranks" aria-label="الرتب">' + RANKS.slice(0, 4).map(function (r, i) { return '<span class="r' + i + '">' + r[1] + '</span>'; }).join('<em>›</em>') + '</div>' +
      '<div class="pq-chars" aria-hidden="true"><img src="' + BR + 'characters/student-girl-hijab.png" alt="" loading="lazy" decoding="async"><img src="' + BR + 'characters/student-boy.png" alt="" loading="lazy" decoding="async"></div>' +
      (window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform() ? '</div>' : '<div class="pq-buyrow"><div class="pl-price"><b>' + money(S.price) + '</b><span>جنيه مصري</span></div>' + buy + '<small>متاح ضمن الاشتراك</small></div></div>') +
      '<div class="pq-h">⚔️ ما الذي ستحصل عليه؟</div>' +
      '<div class="pq-grid">' + quests.map(function (q) { return '<div class="pq-q q-' + q[0] + '"><img src="' + BR + 'icons/icon-' + q[1] + '.png" alt="" width="54" height="54" loading="lazy"><b>' + q[2] + '</b><span>' + q[3] + '</span></div>'; }).join("") + '</div>' +
      '<div class="pq-alert"><i>' + IC.bell + '</i><div><b>منبّه الأبطال</b><span>إشعار يصلك قبل الحصة أو الواجب بالوقت الذي تختاره — فلا يفوتك أي موعد.</span></div></div>' +
      '<div class="pq-h">🗺️ هكذا تبدو خريطتك</div>' +
      '<div class="pq-frame"><div class="pq-fbar"><span>معاينة</span><b>أيام أسبوعك بنظرة واحدة</b></div><div class="pl-demo">' + demoHTML + '</div></div>' +
      '<div class="pq-cta"><img src="' + BR + 'icons/icon-trophy.png" alt="" width="64" height="64" loading="lazy"><div><b>جاهز تبدأ التحدّي؟</b><span>افتح خريطتك الآن وابدأ بأول مهمة.</span></div>' + buy + '</div>';
  }

  /* ------------------------------ النوافذ السفلية ------------------------------ */
  var sheets = [];
  function onEsc(e) { if (e.key === "Escape" && sheets.length) sheets[sheets.length - 1].close(); }
  function sheet(html) {
    var ov = document.createElement("div"); ov.className = "pl-ov";
    ov.innerHTML = '<div class="pl-sh pl" role="dialog" aria-modal="true"><button type="button" class="pl-x" data-x aria-label="إغلاق">' + IC.x + '</button><div class="pl-grab"></div><div class="pl-in-sh"></div></div>';
    document.body.appendChild(ov);
    var inner = $(".pl-in-sh", ov), closed = false;
    var api = {
      el: inner, ov: ov,
      set: function (h) { inner.innerHTML = h; },
      close: function () {
        if (closed) return; closed = true; ov.classList.remove("show"); setTimeout(function () { ov.remove(); }, 300);
        sheets = sheets.filter(function (x) { return x !== api; });
        if (!sheets.length) { document.documentElement.style.overflow = ""; document.removeEventListener("keydown", onEsc); }
      }
    };
    ov.addEventListener("click", function (e) { if (e.target === ov || (e.target.closest && e.target.closest("[data-x]"))) api.close(); });
    if (!sheets.length) document.addEventListener("keydown", onEsc);
    sheets.push(api); document.documentElement.style.overflow = "hidden";
    api.set(html);
    requestAnimationFrame(function () { requestAnimationFrame(function () { ov.classList.add("show"); }); });
    return api;
  }

  /* ------------------------------ الشراء من المحفظة ------------------------------ */
  async function openBuy() {
    var sh = sheet('<h3>فتح جدول تنظيم الوقت</h3><p class="sub">جارٍ تحميل رصيدك…</p>');
    var bal = null;
    try { if (window.EduWallet && EduWallet.balance) bal = await EduWallet.balance(); } catch (e) {}
    var price = S.price, enough = bal != null && bal >= price, after = bal != null ? bal - price : null;
    sh.set('<h3>فتح جدول تنظيم الوقت</h3><p class="sub">سيُخصم المبلغ من محفظتك فورًا، ويُفتح الجدول لحسابك أنت.</p>' +
      '<div class="pl-sum"><div><span>الجدول الأسبوعي</span><b>' + money(price) + ' ج.م</b></div><div><span>رصيدك الحالي</span><b>' + (bal != null ? money(bal) + ' ج.م' : '—') + '</b></div>' +
      (enough ? '<div><span>رصيدك بعد الدفع</span><b>' + money(after) + ' ج.م</b></div>' : '') + '</div>' +
      (bal != null && !enough ? '<div class="pl-note">' + IC.info + '<span>رصيدك غير كافٍ. ينقصك ' + money(price - bal) + ' ج.م — اشحن محفظتك ثم أعد المحاولة.</span></div>' : '') +
      '<p class="pl-err" id="pl-berr"></p>' +
      (bal != null && !enough ? '<button type="button" class="pl-btn gold" id="pl-topup">' + IC.wallet + 'اشحن المحفظة</button>' : '<button type="button" class="pl-btn gold" id="pl-pay">' + IC.check + 'تأكيد الدفع وفتح الجدول</button>') +
      '<button type="button" class="pl-btn ghost" data-x>إلغاء</button>');
    var tp = $("#pl-topup", sh.el);
    if (tp) tp.onclick = function () { sh.close(); try { if (window.EduWallet && EduWallet.topup) return setTimeout(EduWallet.topup, 250); } catch (e) {} var b = document.querySelector('.tab[data-tab="wallet"]'); if (b) b.click(); };
    var pay = $("#pl-pay", sh.el);
    if (pay) pay.onclick = async function () {
      if (S.busy) return; S.busy = true; pay.disabled = true; var old = pay.innerHTML; pay.textContent = "جارٍ الدفع…";
      var er = $("#pl-berr", sh.el);
      try {
        window.EduSub && window.EduSub.show(); return;
        if (r.error) throw r.error;
        if (!r.data || r.data.ok === false) throw { message: "failed" };
        S.busy = false; sh.close(); S.access = true; S.items = [];
        try { if (window.EduWallet && EduWallet.refresh) EduWallet.refresh(); } catch (e) {}
        await loadItems(); render();
        toast("تم فتح جدولك بنجاح. ابدأ بإضافة أول حصة 🎉", "ok", "مبروك");
      } catch (e) {
        S.busy = false;
        var m = String((e && (e.message || e.details)) || "");
        if (/insufficient_balance/i.test(m)) m = "رصيدك غير كافٍ. اشحن محفظتك أولًا.";
        else if (/not_authenticated/i.test(m)) m = "سجّل الدخول أولًا ثم أعد المحاولة.";
        else if (/edu_buy_planner/i.test(m) && /(not exist|schema cache|could not find)/i.test(m)) m = "الشراء قيد التجهيز. على مسؤول المنصة تشغيل ملف planner.sql في Supabase.";
        else m = "تعذر إتمام الشراء. تحقق من اتصالك وحاول مرة أخرى. لم يُخصم أي مبلغ.";
        if (er) er.textContent = m; pay.disabled = false; pay.innerHTML = old;
      }
    };
  }

  /* ------------------------------ نموذج الإضافة/التعديل ------------------------------ */
  var F = null;
  function newForm(kind, base) {
    var K = KINDS[kind || "lesson"], sel = S.selDay || sod(new Date()), dt = new Date(); dt.setHours(dt.getHours() + 1, 0, 0, 0);
    return { id: null, kind: kind || "lesson", title: "", subject: "", notes: "", color: K.col, colorTouched: false, days: [wd(sel)], multi: true, start: "16:00", end: "17:00",
      date: ymd(sameDay(sel, new Date()) ? dt : sel), time: sameDay(sel, new Date()) ? pad(dt.getHours()) + ":00" : "18:00", remind: K.rem };
  }
  function formFromItem(it) {
    var f = newForm(it.kind); f.id = it.id; f.title = it.title; f.subject = it.subject || ""; f.notes = it.notes || ""; f.color = it.color || KINDS[it.kind].col; f.colorTouched = true; f.remind = it.remind_min;
    if (KINDS[it.kind].slot) { f.days = [it.weekday]; f.multi = false; f.start = hhmm(it.start_time) || "16:00"; f.end = hhmm(it.end_time) || ""; }
    else { var d = new Date(it.due_at); f.date = ymd(d); f.time = pad(d.getHours()) + ":" + pad(d.getMinutes()); }
    return f;
  }
  function formHTML() {
    var K = KINDS[F.kind], edit = !!F.id;
    var h = '<h3>' + (edit ? 'تعديل' : 'إضافة إلى جدولك') + '</h3><div class="pl-f">';
    h += '<div><span class="pl-lbl">النوع</span><div class="pl-kinds">' + Object.keys(KINDS).map(function (k) { return '<button type="button" data-k="' + k + '" class="' + (F.kind === k ? 'on' : '') + '">' + IC[KINDS[k].ic] + KINDS[k].n + '</button>'; }).join("") + '</div></div>';
    h += '<div><label class="pl-lbl" for="pf-title">العنوان</label><input class="pl-in" id="pf-title" maxlength="120" placeholder="' + (K.slot ? 'مثال: حصة الرياضيات' : 'مثال: حل تمارين الوحدة الثالثة') + '" value="' + esc(F.title) + '"></div>';
    h += '<div><label class="pl-lbl" for="pf-sub">المادة (اختياري)</label><input class="pl-in" id="pf-sub" maxlength="60" list="pf-subs" placeholder="اختر أو اكتب" value="' + esc(F.subject) + '"><datalist id="pf-subs">' + SUBJECTS.map(function (s) { return '<option value="' + s + '">'; }).join("") + '</datalist></div>';
    if (K.slot) {
      h += '<div><span class="pl-lbl">' + (F.multi ? 'الأيام (يمكنك اختيار أكثر من يوم)' : 'اليوم') + '</span><div class="pl-dayc">' + DAYS.map(function (n, i) { return '<button type="button" data-d="' + i + '" class="' + (F.days.indexOf(i) >= 0 ? 'on' : '') + '">' + n + '</button>'; }).join("") + '</div></div>';
      h += '<div class="pl-row2"><div><label class="pl-lbl" for="pf-s">من</label><input class="pl-in" id="pf-s" type="time" value="' + esc(F.start) + '"></div><div><label class="pl-lbl" for="pf-e">إلى</label><input class="pl-in" id="pf-e" type="time" value="' + esc(F.end) + '"></div></div>';
    } else {
      h += '<div class="pl-row2"><div><label class="pl-lbl" for="pf-date">' + (F.kind === 'exam' ? 'تاريخ الاختبار' : 'تاريخ التسليم') + '</label><input class="pl-in" id="pf-date" type="date" value="' + esc(F.date) + '"></div><div><label class="pl-lbl" for="pf-time">الوقت</label><input class="pl-in" id="pf-time" type="time" value="' + esc(F.time) + '"></div></div>';
    }
    if (F.kind !== "rest") h += '<div><label class="pl-lbl" for="pf-rem">التنبيه</label><select class="pl-sel" id="pf-rem">' + REMS.map(function (r) { return '<option value="' + r[0] + '"' + (Number(F.remind) === r[0] ? ' selected' : '') + '>' + r[1] + '</option>'; }).join("") + '</select></div>';
    h += '<div><span class="pl-lbl">اللون</span><div class="pl-colors">' + COLORS.map(function (c) { return '<button type="button" data-c="' + c + '" class="c-' + c + (F.color === c ? ' on' : '') + '" aria-label="' + c + '"></button>'; }).join("") + '</div></div>';
    h += '<div><label class="pl-lbl" for="pf-notes">ملاحظات (اختياري)</label><textarea class="pl-ta" id="pf-notes" maxlength="500" placeholder="أي تفاصيل تريد تذكّرها">' + esc(F.notes) + '</textarea></div>';
    h += '</div><p class="pl-err" id="pf-err"></p><div class="pl-actions"><button type="button" class="pl-btn" id="pf-save">' + IC.check + (edit ? 'حفظ التعديلات' : 'إضافة') + '</button>' + (edit ? '<button type="button" class="pl-btn danger" id="pf-del">' + IC.trash + 'حذف</button>' : '') + '</div>';
    return h;
  }
  function readForm(sh) {
    var g = function (id) { var e = $(id, sh.el); return e ? e.value : null; }, v;
    if ((v = g("#pf-title")) != null) F.title = v; if ((v = g("#pf-sub")) != null) F.subject = v; if ((v = g("#pf-notes")) != null) F.notes = v;
    if ((v = g("#pf-s")) != null) F.start = v; if ((v = g("#pf-e")) != null) F.end = v;
    if ((v = g("#pf-date")) != null) F.date = v; if ((v = g("#pf-time")) != null) F.time = v; if ((v = g("#pf-rem")) != null) F.remind = Number(v);
  }
  function drawForm(sh) {
    sh.set(formHTML());
    var el = sh.el;
    el.querySelectorAll("[data-k]").forEach(function (b) {
      b.onclick = function () {
        readForm(sh); var k = b.dataset.k, was = KINDS[F.kind].slot, K = KINDS[k];
        F.kind = k; if (!F.colorTouched) F.color = K.col;
        F.remind = K.rem;
        if (was !== K.slot && F.id) { F.multi = false; }
        drawForm(sh);
      };
    });
    el.querySelectorAll("[data-d]").forEach(function (b) {
      b.onclick = function () {
        readForm(sh); var d = Number(b.dataset.d), i = F.days.indexOf(d);
        if (!F.multi) F.days = [d]; else if (i >= 0) { if (F.days.length > 1) F.days.splice(i, 1); } else F.days.push(d);
        el.querySelectorAll("[data-d]").forEach(function (x) { x.classList.toggle("on", F.days.indexOf(Number(x.dataset.d)) >= 0); });
      };
    });
    el.querySelectorAll("[data-c]").forEach(function (b) {
      b.onclick = function () { F.color = b.dataset.c; F.colorTouched = true; el.querySelectorAll("[data-c]").forEach(function (x) { x.classList.toggle("on", x === b); }); };
    });
    var sv = $("#pf-save", el); if (sv) sv.onclick = function () { saveForm(sh); };
    var dl = $("#pf-del", el); if (dl) dl.onclick = function () { confirmDelete(sh); };
  }
  function openForm(item, kind) {
    F = item ? formFromItem(item) : newForm(kind);
    var sh = sheet(""); drawForm(sh);
  }
  async function saveForm(sh) {
    readForm(sh);
    var er = $("#pf-err", sh.el), K = KINDS[F.kind], bad = function (m) { if (er) er.textContent = m; };
    if (!F.title.trim()) return bad("اكتب عنوانًا أولًا.");
    var base = { kind: F.kind, title: F.title.trim(), subject: F.subject.trim() || null, notes: F.notes.trim() || null, color: F.color, remind_min: F.kind === "rest" ? 0 : Number(F.remind) || 0 };
    var rows = [];
    if (K.slot) {
      if (!F.start) return bad("حدّد وقت البداية.");
      if (F.end && F.end <= F.start) return bad("وقت النهاية يجب أن يكون بعد البداية.");
      if (!F.days.length) return bad("اختر يومًا واحدًا على الأقل.");
      F.days.forEach(function (d) { rows.push(Object.assign({}, base, { weekday: d, start_time: F.start, end_time: F.end || null, due_at: null, done_at: null })); });
    } else {
      if (!F.date || !F.time) return bad("حدّد التاريخ والوقت.");
      var due = new Date(F.date + "T" + F.time); if (isNaN(due)) return bad("التاريخ أو الوقت غير صحيح.");
      rows.push(Object.assign({}, base, { weekday: null, start_time: null, end_time: null, due_at: due.toISOString() }));
    }
    var btn = $("#pf-save", sh.el); btn.disabled = true; if (er) er.textContent = "";
    try {
      var c = sb(), r;
      if (F.id) {
        var patch = rows[0]; if (!K.slot) patch.done_at = (S.items.filter(function (x) { return x.id === F.id; })[0] || {}).done_at || null;
        r = await c.from("edu_planner_items").update(patch).eq("id", F.id).select();
        if (r.error) throw r.error;
        if (r.data && r.data[0]) S.items = S.items.map(function (x) { return x.id === F.id ? r.data[0] : x; });
      } else {
        rows.forEach(function (x) { x.user_id = S.uid; });
        r = await c.from("edu_planner_items").insert(rows).select();
        if (r.error) throw r.error;
        S.items = S.items.concat(r.data || []);
      }
      sh.close(); renderBody(); scheduleAlerts();
      toast(F.id ? "تم حفظ التعديلات" : "تمت الإضافة إلى جدولك", "ok");
    } catch (e) {
      btn.disabled = false; bad("تعذر الحفظ. تحقق من اتصالك وحاول مرة أخرى.");
    }
  }
  function confirmDelete(sh) {
    sh.set('<h3>حذف هذا العنصر؟</h3><p class="sub">لن تصلك أي تنبيهات له بعد الحذف، ولا يمكن التراجع.</p><p class="pl-err" id="pd-err"></p><button type="button" class="pl-btn danger" id="pd-yes">' + IC.trash + 'نعم، احذف</button><button type="button" class="pl-btn ghost" id="pd-no">إلغاء</button>');
    $("#pd-no", sh.el).onclick = sh.close;
    $("#pd-yes", sh.el).onclick = async function () {
      var b = this; b.disabled = true;
      try {
        var r = await sb().from("edu_planner_items").delete().eq("id", F.id);
        if (r.error) throw r.error;
        S.items = S.items.filter(function (x) { return x.id !== F.id; }); sh.close(); renderBody(); scheduleAlerts(); toast("تم الحذف", "ok");
      } catch (e) { b.disabled = false; $("#pd-err", sh.el).textContent = "تعذر الحذف. حاول مرة أخرى."; }
    };
  }
  async function toggleDone(id) {
    var it = S.items.filter(function (x) { return x.id === id; })[0]; if (!it) return;
    var prev = it.done_at, nv = prev ? null : new Date().toISOString();
    it.done_at = nv; renderBody(); scheduleAlerts();
    try {
      var r = await sb().from("edu_planner_items").update({ done_at: nv }).eq("id", id);
      if (r.error) throw r.error;
      if (nv) toast("أحسنت! تم إنجاز المهمة ✓", "ok");
    } catch (e) { it.done_at = prev; renderBody(); scheduleAlerts(); toast("تعذر تحديث الحالة. حاول مرة أخرى.", "err"); }
  }

  /* ------------------------------ نافذة التنبيهات ------------------------------ */
  function openBell() {
    var sh = sheet('<h3>تنبيهات الجدول</h3><p class="sub">نذكّرك قبل كل حصة أو واجب أو اختبار بالوقت الذي اخترته عند إضافته.</p>' +
      '<div class="pl-bell-st">' + IC.bell + '<span>فعّل إشعارات التطبيق من الزر أدناه كي تصلك التنبيهات حتى لو كان التطبيق مغلقًا. وأثناء فتح التطبيق ستظهر لك رسالة تنبيه داخله.</span></div>' +
      '<div id="pl-push"></div><button type="button" class="pl-btn ghost" data-x>تم</button>');
    try { if (window.EduPush && EduPush.mountSettings) EduPush.mountSettings($("#pl-push", sh.el), "student"); } catch (e) {}
  }

  /* ------------------------------ التنبيهات ------------------------------ */
  function clearTimers() { S.timers.forEach(clearTimeout); S.timers = []; }
  function utcStamp(d) { return d.toISOString().slice(0, 16).replace(/[-T:]/g, ""); }
  function alertText(o) {
    var it = o.it, K = KINDS[it.kind], m = Number(it.remind_min) || 0;
    var title = it.kind === "homework" ? "📚 تذكير بواجب" : it.kind === "exam" ? "🎯 اقترب موعد الاختبار" : it.kind === "task" ? "📝 تذكير بمهمة" : it.kind === "study" ? "⏰ موعد المذاكرة" : "⏰ موعد الحصة";
    var left = m === 0 ? (K.slot ? "تبدأ الآن" : "الموعد الآن") : (K.slot ? "تبدأ " : "") + rel(m * 6e4).replace("بعد", K.slot ? "بعد" : "باقي");
    return { title: title, body: it.title + (it.subject ? " — " + it.subject : "") + " • " + left + " (" + tDate(o.s) + ")", tag: "planner:" + it.id + (K.slot ? ":" + utcStamp(o.s) : "") };
  }
  function alertNow(o) {
    if (!S.access || o.it.done_at) return;
    var t = alertText(o);
    if (!document.hidden) { toast(t.body, "ok", t.title); return; }
    try {
      if (window.Notification && Notification.permission === "granted" && navigator.serviceWorker) {
        navigator.serviceWorker.getRegistration().then(function (r) {
          if (r) r.showNotification(t.title, { body: t.body, tag: t.tag, icon: "assets/favicon.png", badge: "assets/badge.png", dir: "rtl", lang: "ar", vibrate: [120, 60, 120], data: { url: "exam.html#planner" } });
        });
      }
    } catch (e) {}
  }
  function scheduleAlerts() {
    clearTimers();
    if (!S.access) return;
    var now = Date.now(), horizon = now + 36 * 36e5;
    expand(new Date(now), new Date(horizon + 864e5)).forEach(function (o) {
      if (o.it.kind === "rest" || o.it.done_at) return;
      var fire = o.s.getTime() - (Number(o.it.remind_min) || 0) * 6e4;
      if (fire <= now || fire > horizon) return;
      S.timers.push(setTimeout(function () { alertNow(o); }, fire - now));
    });
    S.timers.push(setTimeout(scheduleAlerts, 20 * 6e4));
    scheduleNative();
  }
  /* تنبيهات أندرويد المحلية (تعمل والتطبيق مغلق). المعرّفات 700000+ لا تلمسها تنبيهات الاختبارات */
  async function scheduleNative() {
    try {
      var C = window.Capacitor; if (!C || !C.isNativePlatform || !C.isNativePlatform()) return;
      var LN = C.Plugins && C.Plugins.LocalNotifications; if (!LN) return;
      var p = await LN.checkPermissions(); if (p.display !== "granted") return;
      var pend = await LN.getPending();
      var old = (pend.notifications || []).filter(function (n) { return n.id >= 700000 && n.id < 800000; });
      if (old.length) await LN.cancel({ notifications: old.map(function (n) { return { id: n.id }; }) });
      var now = Date.now(), list = [];
      expand(new Date(now), new Date(now + 7 * 864e5)).forEach(function (o) {
        if (o.it.kind === "rest" || o.it.done_at) return;
        var fire = o.s.getTime() - (Number(o.it.remind_min) || 0) * 6e4; if (fire <= now + 5e3) return;
        list.push({ fire: fire, o: o });
      });
      list.sort(function (a, b) { return a.fire - b.fire; });
      var notes = list.slice(0, 50).map(function (x, i) { var t = alertText(x.o); return { id: 700000 + i, title: t.title, body: t.body, schedule: { at: new Date(x.fire), allowWhileIdle: true }, channelId: "edu" }; });
      if (notes.length) await LN.schedule({ notifications: notes });
    } catch (e) {}
  }

  /* ------------------------------ الأحداث ------------------------------ */
  function onClick(e) {
    var t = e.target, q = function (s) { return t.closest ? t.closest(s) : null; }, b;
    if ((b = q("[data-buy]"))) return openBuy();
    if ((b = q("[data-bell]"))) return openBell();
    if ((b = q("[data-add]"))) return openForm(null, b.dataset.add || "");
    if ((b = q("[data-view]"))) { S.view = b.dataset.view; return renderBody(); }
    if ((b = q("[data-wk]"))) {
      var n = Number(b.dataset.wk);
      S.weekStart = n === 0 ? weekStart(new Date()) : addDays(S.weekStart, n * 7);
      S.selDay = n === 0 ? sod(new Date()) : addDays(S.selDay, n * 7);
      return renderBody();
    }
    if ((b = q("[data-dday]"))) { S.demoDay = +b.dataset.dday; var dm = $(".pl-demo", S.host); return dm ? (dm.innerHTML = demoView()) : render(); }
    if ((b = q("[data-day]"))) { var p = b.dataset.day.split("-"); S.selDay = new Date(+p[0], +p[1] - 1, +p[2]); return renderBody(); }
    if ((b = q("[data-filter]"))) { S.filter = b.dataset.filter; return renderBody(); }
    if ((b = q("[data-chk]"))) return toggleDone(b.dataset.chk);
    if ((b = q("[data-ev]"))) {
      var id = b.dataset.ev, it = S.items.filter(function (x) { return x.id === id; })[0];
      if (it) openForm(it);
    }
  }

  if (MQ) { var onMq = function () { if (S.host && S.access !== null && S.host.offsetParent !== null) render(); }; if (MQ.addEventListener) MQ.addEventListener("change", onMq); else if (MQ.addListener) MQ.addListener(onMq); }

  /* ------------------------------ واجهة عامة ------------------------------ */
  async function mountStudent(el) {
    S.host = el;
    if (location.hash === "#planner") { try { history.replaceState(null, "", location.pathname + location.search); } catch (e) {} }
    render(); /* يعرض النسخة المخزّنة فورًا إن وُجدت */
    try { await init(); } catch (e) { S.err = S.err || "offline"; }
    if (S.host === el) render();
  }
  window.EduPlanner = {
    mountStudent: mountStudent,
    refresh: function () { if (S.host && S.host.offsetParent !== null) mountStudent(S.host); },
    reset: function () { clearTimers(); S.access = null; S.items = []; S.uid = null; S.err = null; if (S.host) S.host.innerHTML = ""; }
  };
  document.addEventListener("visibilitychange", function () { if (!document.hidden && S.access && S.host && S.host.offsetParent !== null) { var st = $("#pl-stats", S.host); if (st) st.innerHTML = statsHTML();
    var qs = $("#pl-quest", S.host); if (qs) qs.innerHTML = questHTML(); scheduleAlerts(); } });
})();
