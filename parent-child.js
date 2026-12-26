/* =====================================================================
   ملف الطالب الشامل لولي الأمر  —  parent-child.js
   يُرسم داخل #children ويستدعيه parent.js بعد تحميل الأبناء.
   الترتيب مبني على: (1) الطمأنة أولاً  (2) نقاط القوة قبل نقاط الدعم
   (3) التفاصيل عند الطلب فقط (تبويبات) حتى لا يُرهق ولي الأمر.
   ===================================================================== */
(function () {
  'use strict';
  var NF = new Intl.NumberFormat('ar-EG', { maximumFractionDigits: 1 });
  var num = function (n) { return NF.format(Number(n) || 0); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var DAY = 864e5;
  var KIND = { lesson: ['حصة', '🎓'], study: ['مذاكرة', '📖'], rest: ['راحة', '☕'], homework: ['واجب', '✏️'], task: ['مهمة', '✅'], exam: ['اختبار', '🎯'] };
  var DAYS = ['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'];
  var TABS = [['overview', '🏠', 'نظرة عامة'], ['read', '📚', 'ماذا يقرأ'], ['do', '🗓️', 'ماذا يفعل'], ['exams', '📝', 'اختباراته'], ['likes', '💛', 'ما يحبّه']];

  var S = { ctx: null, sel: null, tab: 'overview', ov: {}, certs: null, certsTried: false, flt: 'all', more: false };

  /* ---------- أدوات ---------- */
  function tone(p) { return p >= 80 ? 'ok' : p >= 65 ? 'blue' : p >= 50 ? 'sand' : 'warm'; }
  function word(p) { return p >= 90 ? 'ممتاز' : p >= 80 ? 'جيد جداً' : p >= 65 ? 'جيد' : p >= 50 ? 'مقبول' : 'يحتاج مراجعة'; }
  function ago(d) {
    var t = +new Date(d); if (!t) return '';
    var s = Math.max(0, (Date.now() - t) / 1000);
    if (s < 3600) return s < 120 ? 'قبل لحظات' : 'منذ ' + num(Math.floor(s / 60)) + ' دقيقة';
    if (s < 86400) { var h = Math.floor(s / 3600); return h === 1 ? 'منذ ساعة' : h === 2 ? 'منذ ساعتين' : 'منذ ' + num(h) + ' ساعات'; }
    var dd = Math.floor(s / 86400); if (dd === 1) return 'أمس'; if (dd < 11) return 'منذ ' + num(dd) + ' أيام';
    return new Date(t).toLocaleDateString('ar-EG', { day: 'numeric', month: 'long' });
  }
  function dShort(d) { try { return new Date(d).toLocaleDateString('ar-EG', { day: 'numeric', month: 'long' }); } catch (_) { return ''; } }
  function hm(s) { return s ? String(s).slice(0, 5) : ''; }
  function mins(a, b) { if (!a || !b) return 0; var x = String(a).split(':'), y = String(b).split(':'); var d = (+y[0] * 60 + +y[1]) - (+x[0] * 60 + +x[1]); return d > 0 ? d : 0; }
  function sIcon(name, size) { return (window.EduSubj ? window.EduSubj.img(name, size || 40) : '<span style="font-size:' + (size || 40) * .6 + 'px">📚</span>'); }
  function initial(n) { return (String(n || '؟').trim().charAt(0)) || '؟'; }
  function norm(s) { return String(s || '').trim(); }
  function hours(m) { var h = m / 60; return h >= 1 ? num(Math.round(h * 10) / 10) + ' ساعة' : num(m) + ' دقيقة'; }

  /* ---------- نموذج بيانات الطالب ---------- */
  function model(id) {
    var c = S.ctx, p = c.profiles.filter(function (x) { return x.user_id === id; })[0] || {};
    var ex = c.exams || {};
    var at = (c.attempts || []).filter(function (a) { return a.user_id === id; }).map(function (a) {
      var e = ex[a.exam_id] || {};
      return { name: e.exam_name || 'اختبار', subject: norm(e.subject) || 'مادة غير محددة', pct: Number(a.total_score) > 0 ? 100 * Number(a.score) / Number(a.total_score) : 0, date: a.finished_at };
    }).sort(function (a, b) { return +new Date(b.date) - +new Date(a.date); });
    var prog = (c.progress || []).filter(function (x) { return x.student_id === id; });
    var ov = S.ov[id] && S.ov[id].data || null;
    var m = { id: id, p: p, at: at, prog: prog, ov: ov, ovState: S.ov[id] ? S.ov[id].state : 'loading' };
    m.n = at.length;
    m.avg = m.n ? at.reduce(function (t, x) { return t + x.pct; }, 0) / m.n : 0;
    m.best = m.n ? Math.max.apply(null, at.map(function (x) { return x.pct; })) : 0;
    m.perfect = at.filter(function (x) { return x.pct >= 99.5; }).length;
    var rec = at.slice(0, 5), old = at.slice(5, 10);
    var ra = rec.length ? rec.reduce(function (t, x) { return t + x.pct; }, 0) / rec.length : 0;
    var oa = old.length ? old.reduce(function (t, x) { return t + x.pct; }, 0) / old.length : 0;
    m.trend = (rec.length >= 2 && old.length >= 2) ? (ra - oa >= 5 ? 'up' : oa - ra >= 8 ? 'down' : 'flat') : 'na';
    m.level = prog.reduce(function (t, x) { return Math.max(t, Number(x.level) || 0); }, 0);
    m.xp = prog.reduce(function (t, x) { return t + (Number(x.xp) || 0); }, 0);
    m.stars = prog.reduce(function (t, x) { return t + (Number(x.stars) || 0); }, 0);
    /* المواد */
    var map = {};
    at.forEach(function (a) { (map[a.subject] = map[a.subject] || { subject: a.subject, tests: [], pts: 0 }).tests.push(a); });
    prog.forEach(function (x) { var s = norm(x.subject); if (s) { (map[s] = map[s] || { subject: s, tests: [], pts: 0 }).prog = x; } });
    m.subjects = Object.keys(map).map(function (k) {
      var o = map[k]; o.avg = o.tests.length ? o.tests.reduce(function (t, x) { return t + x.pct; }, 0) / o.tests.length : (o.prog ? Number(o.prog.best_percent) || 0 : 0); return o;
    });
    /* القراءة والتعلّم */
    var O = ov || {};
    m.reading = mergeReading(O.reading || [], ov && ov.__rd || []); m.owned = O.owned_books || []; m.courses = O.courses || []; m.planner = O.planner || []; m.teachers = O.teachers || [];
    var now = Date.now(), wk = now - 7 * DAY;
    var tasks = m.planner.filter(function (i) { return i.due_at; });
    m.tasksDoneWeek = tasks.filter(function (i) { return i.done_at && +new Date(i.done_at) >= wk; }).length;
    m.tasksDone = tasks.filter(function (i) { return i.done_at; }).length;
    m.tasksLate = tasks.filter(function (i) { return !i.done_at && +new Date(i.due_at) < now; });
    m.upcoming = tasks.filter(function (i) { return !i.done_at && +new Date(i.due_at) >= now; }).sort(function (a, b) { return +new Date(a.due_at) - +new Date(b.due_at); });
    m.slots = { lesson: 0, study: 0, rest: 0 };
    m.planner.forEach(function (i) { if (m.slots[i.kind] != null) m.slots[i.kind] += mins(i.start_time, i.end_time); });
    /* آخر نشاط + نشاط الأسبوع */
    var ev = [];
    at.forEach(function (a) { ev.push({ t: a.date, ic: '📝', tx: 'أنهى «' + a.name + '» — ' + a.subject, tag: num(a.pct) + '٪', tone: tone(a.pct) }); });
    m.reading.forEach(function (r) { ev.push({ t: r.updated_at, ic: '📖', tx: 'قرأ في «' + (r.title || 'كتاب') + '» حتى صفحة ' + num(r.page), tone: 'blue' }); });
    tasks.forEach(function (i) { if (i.done_at) ev.push({ t: i.done_at, ic: '✅', tx: 'أنجز ' + (KIND[i.kind] ? KIND[i.kind][0] : 'مهمة') + ': ' + (i.title || ''), tone: 'ok' }); });
    m.owned.forEach(function (b) { if (b.bought_at) ev.push({ t: b.bought_at, ic: '📘', tx: 'أضاف كتاب «' + (b.title || '') + '» إلى مكتبته', tone: 'blue' }); });
    m.courses.forEach(function (k) { if (k.enrolled_at) ev.push({ t: k.enrolled_at, ic: '🎓', tx: 'سجّل في كورس «' + (k.title || '') + '»', tone: 'blue' }); });
    var certs = S.certs ? S.certs.filter(function (x) { return x.student_id === id; }) : [];
    m.certs = certs;
    certs.forEach(function (x) { ev.push({ t: x.created_at, ic: '🏅', tx: 'حصل على ' + (x.cert_type || 'شهادة'), tone: 'gold' }); });
    ev = ev.filter(function (e) { return +new Date(e.t); }).sort(function (a, b) { return +new Date(b.t) - +new Date(a.t); });
    m.events = ev; m.last = ev[0] ? ev[0].t : null;
    var days = {}; ev.forEach(function (e) { if (+new Date(e.t) >= wk) days[new Date(e.t).toDateString()] = 1; });
    m.activeDays = Object.keys(days).length;
    /* الاهتمامات: نقاط لكل مادة من كل ما يفعله فعلاً */
    var pts = {};
    var disp = {};
    function nk(s) { return s.split(/\s+/).map(function (w) { return w.replace(/^ال/, ''); }).join(' '); }
    function add(s, v) { s = norm(s); if (!s) return; var k = nk(s); if (!disp[k] || s.length > disp[k].length) disp[k] = s; pts[k] = (pts[k] || 0) + v; }
    at.forEach(function (a) { add(a.subject, 2); });
    prog.forEach(function (x) { add(x.subject, Math.min(8, (Number(x.xp) || 0) / 60)); });
    m.courses.forEach(function (k) { add(k.subject, 4); });
    m.planner.forEach(function (i) { add(i.subject, i.kind === 'study' ? 2 : 1); });
    m.reading.concat(m.owned).forEach(function (b) { if (b.category) add(b.category, 2); });
    var tot = Object.keys(pts).reduce(function (t, k) { return t + pts[k]; }, 0);
    m.likes = Object.keys(pts).map(function (k) { return { subject: disp[k], pts: pts[k], share: tot ? 100 * pts[k] / tot : 0 }; }).sort(function (a, b) { return b.pts - a.pts; }).slice(0, 5);
    var cats = {}; m.reading.concat(m.owned).forEach(function (b) { if (b.category) cats[b.category] = (cats[b.category] || 0) + 1; });
    m.cats = Object.keys(cats).map(function (k) { return { name: k, n: cats[k] }; }).sort(function (a, b) { return b.n - a.n; });
    return m;
  }

  /* ---------- الطمأنة + القوة + الدعم ---------- */
  function mood(m) {
    var has = m.n || m.events.length;
    if (!has) return { t: 'calm', ic: '🌱', h: 'بداية هادئة', p: 'لم يسجّل ابنك نشاطاً بعد، وهذا طبيعي في البداية. ما إن يبدأ أول اختبار أو يفتح كتاباً ستظهر هنا قصته كاملة.' };
    var recent = m.last && (Date.now() - +new Date(m.last)) < 8 * DAY;
    if (m.n && m.avg >= 75 && recent) return { t: 'ok', ic: '🌟', h: 'الصورة العامة مطمئنة جداً', p: 'متوسط نتائجه ' + num(m.avg) + '٪ ونشاطه مستمر. ما يحتاجه الآن هو كلمة تقدير تُبقي حماسه مشتعلاً.' };
    if (m.n && m.avg >= 50) return { t: 'blue', ic: '🌤️', h: 'الأمور مستقرة وهناك فرصة للتقدّم', p: 'متوسطه ' + num(m.avg) + '٪' + (m.trend === 'up' ? ' وفي تحسّن واضح' : '') + '. بخطوات صغيرة ومنتظمة سيصل إلى مستوى أعلى.' };
    if (m.n) return { t: 'sand', ic: '🤝', h: 'يحتاج دعماً لطيفاً منك', p: 'النتائج الحالية بداية وليست حكماً عليه. جلسة مراجعة قصيرة وكلمة تشجيع تصنعان فرقاً كبيراً.' };
    return { t: 'blue', ic: '🌤️', h: 'يتعلّم بهدوء', p: 'يقرأ ويتابع مهامه، ولم يدخل اختباراً بعد. شجّعه على أول اختبار عندما يكون جاهزاً.' };
  }
  function strengths(m) {
    var o = [];
    var top = m.subjects.filter(function (s) { return s.tests.length; }).sort(function (a, b) { return b.avg - a.avg; })[0];
    if (top && top.avg >= 75) o.push('متفوّق في «' + top.subject + '» بمتوسط ' + num(top.avg) + '٪');
    if (m.perfect) o.push('حقق الدرجة النهائية في ' + num(m.perfect) + ' اختبار');
    if (m.trend === 'up') o.push('نتائجه الأخيرة أفضل من السابقة');
    if (m.reading.length) o.push('يقرأ بانتظام — ' + num(m.reading.length) + ' كتاب بدأه');
    if (m.activeDays >= 3) o.push('نشط ' + num(m.activeDays) + ' أيام هذا الأسبوع');
    if (m.tasksDone >= 3 && m.tasksDone / Math.max(1, m.tasksDone + m.tasksLate.length) >= .7) o.push('ملتزم بإنجاز واجباته ومهامه');
    if (m.slots.rest > 0) o.push('ينظّم وقتاً للراحة وسط دراسته');
    if (m.certs.length) o.push('حصل على ' + num(m.certs.length) + ' شهادة');
    if (!o.length) o.push('خطا خطوته الأولى، وهذا أصعب جزء');
    return o.slice(0, 4);
  }
  function supports(m) {
    var o = [];
    var low = m.subjects.filter(function (s) { return s.tests.length && s.avg < 65; }).sort(function (a, b) { return a.avg - b.avg; })[0];
    if (low) o.push('مادة «' + low.subject + '» تحتاج دعماً بسيطاً — جلسة مراجعة ١٥ دقيقة معاً تكفي كبداية.');
    if (m.n && (!m.last || Date.now() - +new Date(m.last) > 7 * DAY)) o.push('لم يسجّل نشاطاً منذ أيام — اسأله بلطف عن يومه الدراسي دون ضغط.');
    if (m.tasksLate.length) o.push('لديه ' + num(m.tasksLate.length) + ' مهمة تنتظر الإنجاز — ساعده على ترتيب أولوياتها.');
    if (m.ovState === 'ok' && !m.reading.length && !m.owned.length) o.push('لم يبدأ كتاباً بعد — اقترح عليه كتاباً في موضوع يحبه.');
    if (m.ovState === 'ok' && m.planner.length && !m.slots.rest) o.push('جدوله بلا فترات راحة — الاستراحة تحسّن تركيزه.');
    return o.slice(0, 3);
  }

  /* ---------- مكوّنات صغيرة ---------- */
  function stat(ic, v, l, t) { return '<div class="pk-st ' + (t || '') + '"><i>' + ic + '</i><b>' + v + '</b><span>' + l + '</span></div>'; }
  function empty(ic, t, p) { return '<div class="pk-empty"><i>' + ic + '</i><b>' + t + '</b><p>' + p + '</p></div>'; }
  function head(ic, t, sub) { return '<div class="pk-sh"><i>' + ic + '</i><div><h4>' + t + '</h4>' + (sub ? '<p>' + sub + '</p>' : '') + '</div></div>'; }
  /* يدمج كتب RPC القديمة مع جدول التقدّم الجديد (الأحدث أولًا، دون تكرار) */
  function mergeReading(a, b) {
    var by = {}, out = [];
    (a || []).concat(b || []).forEach(function (r) {
      var k = String(r.id || r.book_id || r.title);
      if (!by[k]) { by[k] = r; out.push(r); return; }
      var o = by[k]; if ((Number(r.page) || 0) > (Number(o.page) || 0)) o.page = r.page;
      if (r.total) o.total = r.total;
      if (+new Date(r.updated_at) > +new Date(o.updated_at)) o.updated_at = r.updated_at;
      ['title', 'category', 'cover_url', 'cover_icon'].forEach(function (f) { if (!o[f] && r[f]) o[f] = r[f]; });
    });
    return out.sort(function (x, y) { return +new Date(y.updated_at) - +new Date(x.updated_at); });
  }
  function cover(b) {
    var ic = String(b.cover_icon || '');
    if (b.cover_url) return '<img src="' + esc(b.cover_url) + '" alt="" loading="lazy" onerror="this.replaceWith(Object.assign(document.createElement(\'span\'),{textContent:\'📘\'}))">';
    return '<span>' + (ic && ic.length <= 4 ? esc(ic) : '📘') + '</span>';
  }
  function pending(m, what) {
    if (m.ovState === 'loading') return '<div class="pk-card"><div class="pk-skel"></div><div class="pk-skel s"></div></div>';
    return '<div class="pk-card">' + empty('🛠️', 'هذا القسم قيد التجهيز', 'سيظهر هنا ' + what + ' فور تفعيل الخدمة.') + '<p class="pk-dev">للمشرف: نفّذ ملف parent-child-overview.sql في Supabase.</p></div>';
  }

  /* ---------- التبويبات ---------- */
  function tOverview(m) {
    var md = mood(m), sg = strengths(m), sp = supports(m);
    var kids = '<div class="pk-mood ' + md.t + '"><span class="e">' + md.ic + '</span><div><h3>' + md.h + '</h3><p>' + md.p + '</p>' +
      '<small>' + (m.last ? '🕒 آخر نشاط: ' + esc(ago(m.last)) : 'لا يوجد نشاط مسجّل بعد') + '</small></div></div>';
    var g = '<div class="pk-grid">' +
      stat('📝', num(m.n), 'اختبار أنهاه') + stat('📊', m.n ? num(m.avg) + '٪' : '—', 'متوسط النتائج', m.n ? tone(m.avg) : '') +
      stat('📚', m.ovState === 'ok' ? num(m.reading.length) : '—', 'كتاب يقرؤه') + stat('✅', m.ovState === 'ok' ? num(m.tasksDoneWeek) : '—', 'مهمة أنجزها هذا الأسبوع') + '</div>';
    var good = '<section class="pk-card good">' + head('💪', 'نقاط القوة', 'ابدأ بها عند الحديث معه') + '<ul class="pk-list">' + sg.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></section>';
    var help = sp.length ? '<section class="pk-card help">' + head('🤝', 'كيف تدعمه', 'اقتراحات هادئة وليست تقصيراً منه') + '<ul class="pk-list">' + sp.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul></section>' : '';
    var tl = '<section class="pk-card">' + head('🕘', 'آخر ما فعله', 'أحدث ٨ أنشطة داخل المنصة') + (m.events.length ? '<ol class="pk-tl">' + m.events.slice(0, 8).map(function (e) { return '<li class="' + e.tone + '"><i>' + e.ic + '</i><div><b>' + esc(e.tx) + '</b><small>' + esc(ago(e.t)) + '</small></div>' + (e.tag ? '<em>' + esc(e.tag) + '</em>' : '') + '</li>'; }).join('') + '</ol>' : empty('🌱', 'لا أنشطة بعد', 'ستظهر هنا أنشطته أولاً بأول.')) + '</section>';
    return kids + g + good + help + tl;
  }

  function tRead(m) {
    if (m.ovState !== 'ok') return pending(m, 'ما يقرؤه ويتعلّمه');
    var h = '';
    h += '<section class="pk-card">' + head('📖', 'يقرأ الآن', 'آخر الكتب التي فتحها ومكان توقفه') +
      (m.reading.length ? '<div class="pk-books">' + m.reading.slice(0, 6).map(function (b) {
        return '<div class="pk-book"><div class="cv">' + cover(b) + '</div><div class="bi"><b>' + esc(b.title || 'كتاب') + '</b>' + (b.category ? '<span class="tag">' + esc(b.category) + '</span>' : '') + '<small>وصل إلى صفحة ' + num(b.page) + (b.total ? ' من ' + num(b.total) + ' (' + num(Math.min(100, Math.round(b.page / b.total * 100))) + '٪)' : '') + ' · ' + esc(ago(b.updated_at)) + '</small></div></div>';
      }).join('') + '</div>' : empty('📚', 'لا قراءة حالية', 'عندما يفتح كتاباً سيظهر هنا مكان توقفه.')) + '</section>';
    h += '<section class="pk-card">' + head('🗃️', 'مكتبته', num(m.owned.length) + ' كتاب في مكتبته') +
      (m.owned.length ? '<div class="pk-shelf">' + m.owned.slice(0, 12).map(function (b) { return '<div class="pk-mini"><div class="cv">' + cover(b) + '</div><small>' + esc(b.title || '') + '</small></div>'; }).join('') + '</div>' : empty('📘', 'مكتبته فارغة', 'لم يشترِ كتباً بعد.')) + '</section>';
    h += '<section class="pk-card">' + head('🎓', 'الكورسات', num(m.courses.length) + ' كورس مسجّل') +
      (m.courses.length ? '<div class="pk-rows">' + m.courses.map(function (k) { return '<div class="pk-row">' + sIcon(k.subject || k.title, 36) + '<div><b>' + esc(k.title || 'كورس') + '</b><small>' + esc(k.subject || 'كورس') + (k.enrolled_at ? ' · سجّل ' + esc(ago(k.enrolled_at)) : '') + '</small></div></div>'; }).join('') + '</div>' : empty('🎓', 'لا كورسات بعد', 'لم يسجّل في كورسات حتى الآن.')) + '</section>';
    return h;
  }

  function tDo(m) {
    if (m.ovState !== 'ok') return pending(m, 'جدوله ومهامه');
    var h = '', tot = m.slots.lesson + m.slots.study + m.slots.rest;
    h += '<div class="pk-grid">' + stat('✅', num(m.tasksDoneWeek), 'مهمة أنجزها هذا الأسبوع', 'ok') + stat('⏳', num(m.upcoming.length), 'مهمة قادمة') + '</div>';
    h += '<section class="pk-card">' + head('⏰', 'القادم في جدوله', 'الواجبات والمهام والاختبارات المنتظرة') +
      (m.upcoming.length ? '<div class="pk-rows">' + m.upcoming.slice(0, 7).map(function (i) { var k = KIND[i.kind] || KIND.task; return '<div class="pk-row"><span class="ki">' + k[1] + '</span><div><b>' + esc(i.title || k[0]) + '</b><small>' + k[0] + (i.subject ? ' · ' + esc(i.subject) : '') + ' · ' + esc(dShort(i.due_at)) + '</small></div></div>'; }).join('') + '</div>' : empty('🌿', 'لا شيء معلّق', 'ليس لديه مهام قادمة الآن.')) + '</section>';
    if (m.tasksLate.length) h += '<section class="pk-card help">' + head('🕰️', 'تنتظر الإنجاز', 'ليست مشكلة — فقط تحتاج ترتيباً') + '<div class="pk-rows">' + m.tasksLate.slice(0, 4).map(function (i) { var k = KIND[i.kind] || KIND.task; return '<div class="pk-row"><span class="ki">' + k[1] + '</span><div><b>' + esc(i.title || k[0]) + '</b><small>' + k[0] + ' · كان موعدها ' + esc(dShort(i.due_at)) + '</small></div></div>'; }).join('') + '</div></section>';
    h += '<section class="pk-card">' + head('⚖️', 'توازن أسبوعه', 'كيف يوزّع وقته بين الدراسة والراحة') +
      (tot ? '<div class="pk-bal">' + [['lesson', 'حصص', 'blue'], ['study', 'مذاكرة', 'ok'], ['rest', 'راحة', 'gold']].map(function (x) { var v = m.slots[x[0]]; return v ? '<i class="' + x[2] + '" style="flex:' + v + '"></i>' : ''; }).join('') + '</div><div class="pk-leg">' +
        [['lesson', 'حصص', 'blue'], ['study', 'مذاكرة', 'ok'], ['rest', 'راحة', 'gold']].map(function (x) { return '<span><i class="' + x[2] + '"></i>' + x[1] + ' ' + hours(m.slots[x[0]]) + '</span>'; }).join('') + '</div>' +
        '<p class="pk-note">' + (m.slots.rest ? '👍 يخصّص وقتاً للراحة، وهذا علامة توازن صحي.' : '💡 لا توجد فترات راحة في جدوله، شجّعه على إضافتها.') + '</p>'
        : empty('🗓️', 'لم يضع جدولاً بعد', 'عندما ينظّم حصصه ومذاكرته سيظهر توازن وقته هنا.')) + '</section>';
    var byDay = {}; m.planner.forEach(function (i) { if (i.weekday != null && m.slots[i.kind] != null) (byDay[i.weekday] = byDay[i.weekday] || []).push(i); });
    var dk = Object.keys(byDay).sort(function (a, b) { return a - b; });
    if (dk.length) h += '<section class="pk-card">' + head('📆', 'جدوله الأسبوعي', 'الحصص والمذاكرة والراحة') + '<div class="pk-week">' + dk.map(function (d) {
      return '<div class="pk-day"><b>' + DAYS[d] + '</b>' + byDay[d].sort(function (a, b) { return String(a.start_time).localeCompare(String(b.start_time)); }).map(function (i) { var k = KIND[i.kind]; return '<span class="' + i.kind + '">' + k[1] + ' ' + esc(i.title || k[0]) + '<small>' + hm(i.start_time) + (i.end_time ? '–' + hm(i.end_time) : '') + '</small></span>'; }).join('') + '</div>';
    }).join('') + '</div></section>';
    h += '<section class="pk-card">' + head('👩‍🏫', 'معلموه', num(m.teachers.length) + ' معلم مشترك معهم') + (m.teachers.length ? '<div class="pk-chips">' + m.teachers.map(function (t) { return '<span class="pk-chip">' + esc(t.name || 'معلم') + '</span>'; }).join('') + '</div>' : empty('👩‍🏫', 'لا اشتراكات', 'لم يشترك مع معلم بعد.')) + '</section>';
    return h;
  }

  function tExams(m) {
    if (!m.n) return '<div class="pk-card">' + empty('📝', 'لا اختبارات بعد', 'لم يدخل ابنك اختباراً حتى الآن. عندما يفعل ستظهر كل نتائجه هنا بوضوح.') + '</div>';
    var subs = m.subjects.filter(function (s) { return s.tests.length; });
    var f = S.flt, list = m.at.filter(function (a) { return f === 'all' || a.subject === f; });
    var show = S.more ? list : list.slice(0, 8);
    var h = '<div class="pk-grid">' + stat('📝', num(m.n), 'اختبار أنهاه') + stat('📊', num(m.avg) + '٪', 'المتوسط العام', tone(m.avg)) + stat('🏆', num(m.best) + '٪', 'أفضل نتيجة', 'ok') +
      stat(m.trend === 'up' ? '📈' : m.trend === 'down' ? '🌦️' : '➡️', m.trend === 'up' ? 'في تحسّن' : m.trend === 'down' ? 'يحتاج دعماً' : m.trend === 'flat' ? 'ثابت' : '—', 'اتجاه آخر نتائجه', m.trend === 'up' ? 'ok' : m.trend === 'down' ? 'sand' : '') + '</div>';
    h += '<section class="pk-card">' + head('📚', 'مستواه في كل مادة', 'اضغط على المادة لترى اختباراتها') +
      subs.sort(function (a, b) { return b.avg - a.avg; }).map(function (s) {
        var best = Math.max.apply(null, s.tests.map(function (x) { return x.pct; }));
        return '<details class="pk-sub"><summary>' + sIcon(s.subject, 38) + '<div class="n"><b>' + esc(s.subject) + '</b><small>' + num(s.tests.length) + ' اختبار · أفضل ' + num(best) + '٪</small></div><span class="pill ' + tone(s.avg) + '">' + num(s.avg) + '٪</span></summary>' +
          '<div class="bd"><div class="pk-bar"><i class="' + tone(s.avg) + '" style="width:' + Math.min(100, s.avg) + '%"></i></div>' +
          (s.prog ? '<div class="pk-lvl"><span>🛡️ المستوى ' + num(s.prog.level) + '</span><span>✨ ' + num(s.prog.xp) + ' نقطة خبرة</span><span>⭐ ' + num(s.prog.stars) + '</span></div>' : '') +
          s.tests.slice(0, 5).map(function (t) { return '<div class="pk-ln"><span>' + esc(t.name) + '<small>' + esc(dShort(t.date)) + '</small></span><b class="' + tone(t.pct) + '">' + num(t.pct) + '٪</b></div>'; }).join('') + '</div></details>';
      }).join('') + '</section>';
    h += '<section class="pk-card">' + head('🧾', 'سجل الاختبارات', 'من الأحدث إلى الأقدم') +
      '<div class="pk-fl"><button type="button" data-f="all" class="' + (f === 'all' ? 'on' : '') + '">الكل</button>' + subs.map(function (s) { return '<button type="button" data-f="' + esc(s.subject) + '" class="' + (f === s.subject ? 'on' : '') + '">' + esc(s.subject) + '</button>'; }).join('') + '</div>' +
      '<div class="pk-rows">' + show.map(function (a) { return '<div class="pk-row ex"><div><b>' + esc(a.name) + '</b><small>' + esc(a.subject) + ' · ' + esc(dShort(a.date)) + '</small></div><span class="pill ' + tone(a.pct) + '">' + num(a.pct) + '٪ · ' + word(a.pct) + '</span></div>'; }).join('') + '</div>' +
      (list.length > 8 ? '<button type="button" class="pk-more" data-more="1">' + (S.more ? 'عرض أقل' : 'عرض كل الاختبارات (' + num(list.length) + ')') + '</button>' : '') + '</section>';
    return h;
  }

  function tLikes(m) {
    var h = '', L = m.likes;
    h += '<section class="pk-card">' + head('💛', 'المواد التي يحبّها', 'مستنتجة مما يختاره بنفسه: اختباراته وقراءته وكورساته ومذاكرته') +
      (L.length ? '<div class="pk-likes">' + L.map(function (x, i) { return '<div class="pk-lk"><span class="rk">' + num(i + 1) + '</span>' + sIcon(x.subject, 38) + '<div class="w"><b>' + esc(x.subject) + '</b><div class="pk-bar"><i class="gold" style="width:' + Math.max(8, Math.round(x.share)) + '%"></i></div></div><small>' + (i === 0 ? 'الأقرب لقلبه' : '') + '</small></div>'; }).join('') + '</div><p class="pk-note">💡 اسأله عن «' + esc(L[0].subject) + '» — الحديث عمّا يحبه يفتح باب الحوار بسهولة.</p>'
        : empty('🌱', 'ما زلنا نتعرّف عليه', 'كلما استخدم المنصة أكثر ظهرت اهتماماته هنا.')) + '</section>';
    var top = m.subjects.filter(function (s) { return s.tests.length; }).sort(function (a, b) { return b.avg - a.avg; })[0];
    if (top) h += '<section class="pk-card good">' + head('🏆', 'أقوى مادة عنده') + '<div class="pk-row">' + sIcon(top.subject, 44) + '<div><b>' + esc(top.subject) + '</b><small>متوسط ' + num(top.avg) + '٪ في ' + num(top.tests.length) + ' اختبار</small></div></div></section>';
    if (m.ovState === 'ok') {
      h += '<section class="pk-card">' + head('📘', 'نوع الكتب التي يميل إليها') + (m.cats.length ? '<div class="pk-chips">' + m.cats.map(function (c) { return '<span class="pk-chip">' + esc(c.name) + ' (' + num(c.n) + ')</span>'; }).join('') + '</div>' : empty('📘', 'لا بيانات بعد', 'ستظهر الأنواع المفضّلة بعد أن يقرأ أو يقتني كتباً.')) + '</section>';
      var kc = {}; m.planner.forEach(function (i) { kc[i.kind] = (kc[i.kind] || 0) + 1; });
      var ks = Object.keys(kc).filter(function (k) { return KIND[k]; }).sort(function (a, b) { return kc[b] - kc[a]; });
      if (ks.length) h += '<section class="pk-card">' + head('🧭', 'كيف ينظّم يومه') + '<div class="pk-chips">' + ks.map(function (k) { return '<span class="pk-chip">' + KIND[k][1] + ' ' + KIND[k][0] + ' (' + num(kc[k]) + ')</span>'; }).join('') + '</div></section>';
    }
    h += '<section class="pk-card">' + head('🏅', 'شهاداته وإنجازاته', num(m.certs.length) + ' شهادة · المستوى ' + num(m.level) + ' · ' + num(m.stars) + ' نجمة') +
      (m.certs.length ? '<div class="pk-rows">' + m.certs.slice(0, 6).map(function (c) { return '<div class="pk-row"><span class="ki">🏅</span><div><b>' + esc(c.cert_type || 'شهادة') + '</b><small>' + esc(dShort(c.created_at)) + (c.teacher_name ? ' · ' + esc(c.teacher_name) : '') + '</small></div></div>'; }).join('') + '</div>' : empty('🏅', 'لا شهادات بعد', 'أول شهادة ستكون لحظة جميلة تحتفلان بها معاً.')) + '</section>';
    return h;
  }

  /* ---------- الرسم ---------- */
  function paint() {
    var c = S.ctx, root = c.root;
    if (!c.profiles.length) return;
    var m = model(S.sel), p = m.p, nm = p.full_name || p.email || 'طالب';
    var sw = c.profiles.length > 1 ? '<div class="pk-sw" role="tablist">' + c.profiles.map(function (x) { var n = x.full_name || x.email || 'طالب'; return '<button type="button" data-k="' + esc(x.user_id) + '" class="' + (x.user_id === S.sel ? 'on' : '') + '"><i>' + esc(initial(n)) + '</i>' + esc(String(n).split(' ')[0]) + '</button>'; }).join('') + '</div>' : '';
    var hero = '<div class="pk-hero"><div class="av">' + esc(initial(nm)) + '</div><div class="t"><h3>' + esc(nm) + '</h3><small>' + esc(p.email || '') + '</small></div>' +
      '<div class="bd">' + (m.level ? '<span>🛡️ المستوى ' + num(m.level) + '</span>' : '') + (m.stars ? '<span>⭐ ' + num(m.stars) + '</span>' : '') + '</div></div>';
    var tabs = '<nav class="pk-tabs" role="tablist">' + TABS.map(function (t) { return '<button type="button" role="tab" data-t="' + t[0] + '" class="' + (S.tab === t[0] ? 'on' : '') + '"><i>' + t[1] + '</i>' + t[2] + '</button>'; }).join('') + '</nav>';
    var body = S.tab === 'read' ? tRead(m) : S.tab === 'do' ? tDo(m) : S.tab === 'exams' ? tExams(m) : S.tab === 'likes' ? tLikes(m) : tOverview(m);
    var y = window.scrollY;
    root.innerHTML = '<div class="pk">' + sw + hero + tabs + '<div class="pk-body" id="pk-body">' + body + '</div><p class="pk-foot">🔒 هذه البيانات للمتابعة والدعم فقط، وتُحدَّث تلقائياً. تذكّر أن الاهتمام والتشجيع أهم من الأرقام.</p></div>';
    window.scrollTo(0, y);
    bind(root);
  }
  function bind(root) {
    [].forEach.call(root.querySelectorAll('.pk-sw button'), function (b) { b.onclick = function () { S.sel = b.dataset.k; S.flt = 'all'; S.more = false; try { localStorage.setItem('edu_parent_kid', S.sel); } catch (_) { } fetchOv(S.sel); paint(); }; });
    [].forEach.call(root.querySelectorAll('.pk-tabs button'), function (b) { b.onclick = function () { S.tab = b.dataset.t; paint(); var el = root.querySelector('.pk-tabs'); if (el && el.getBoundingClientRect().top < 0) el.scrollIntoView({ block: 'start' }); }; });
    [].forEach.call(root.querySelectorAll('.pk-fl button'), function (b) { b.onclick = function () { S.flt = b.dataset.f; S.more = false; paint(); }; });
    [].forEach.call(root.querySelectorAll('[data-more]'), function (b) { b.onclick = function () { S.more = !S.more; paint(); }; });
  }

  /* ---------- جلب البيانات ---------- */
  function fetchOv(id) {
    if (S.ov[id]) return;
    S.ov[id] = { state: 'loading' };
    var sb = S.ctx.sb;
    var rdP = Promise.resolve(sb.rpc('edu_parent_child_reading', { p_student: id })).then(function (x) { return x && !x.error && Array.isArray(x.data) ? x.data : []; }).catch(function () { return []; });
    Promise.all([Promise.resolve(sb.rpc('edu_parent_child_overview', { p_student: id })), rdP]).then(function (a) {
      var r = a[0];
      if (r.error) { if (window.console) console.warn('child_overview', r.error.message); S.ov[id] = { state: 'err' }; }
      else { var d = r.data || {}; d.__rd = a[1]; S.ov[id] = { state: 'ok', data: d }; }
      if (S.sel === id) paint();
    }).catch(function () { S.ov[id] = { state: 'err' }; if (S.sel === id) paint(); });
  }
  function fetchCerts() {
    if (S.certsTried) return; S.certsTried = true;
    Promise.resolve(S.ctx.sb.rpc('edu_parent_student_certificates')).then(function (r) { if (!r.error) { S.certs = r.data || []; paint(); } }).catch(function () { });
  }

  window.ParentChild = {
    render: function (ctx) {
      S.ctx = ctx; S.ov = {}; S.certs = null; S.certsTried = false;
      var saved = null; try { saved = localStorage.getItem('edu_parent_kid'); } catch (_) { }
      S.sel = ctx.profiles.some(function (x) { return x.user_id === saved; }) ? saved : (ctx.profiles[0] && ctx.profiles[0].user_id);
      if (!S.sel) return;
      paint(); fetchOv(S.sel); fetchCerts();
    }
  };
})();
