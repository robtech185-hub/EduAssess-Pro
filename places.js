/* =====================================================================
   Edu — عالم المواد (أماكن المواد في الصفحة الرئيسية للطالب)
   كل مادة مكان: جزيرة الرياضيات، أرض العلوم، غابة اللغات، روضة القرآن الكريم …
   يفتح المكان فيعرض اختبارات المادة المتاحة/القادمة ونتائج الطالب السابقة فيها.
   يعتمد على دوال الصفحة: fetchAttempts, openReview, onSignedIn, showView, state, sbClient
   ===================================================================== */
(function () {
  'use strict';
  var PLACES = [
    { k: 'math', n: 'جزيرة الرياضيات', s: 'الرياضيات', e: '🏝️', sc: '🌊 🧮 ➗', a: '#1CA7EC', b: '#0B5FA5', d: 'ارسُ على شاطئ الأرقام، وحلّ ألغاز المعادلات والهندسة.', re: /رياض|حساب|جبر|هندس|تفاضل|إحصاء|math/i },
    { k: 'science', n: 'أرض العلوم', s: 'العلوم', e: '🔬', sc: '🧪 🌍 ⚛️', a: '#7B61FF', b: '#3A239E', d: 'تجارب واكتشافات من الذرة إلى المجرة.', re: /علوم|علم |فيزياء|كيمياء|أحياء|احياء|science|physic|chem|bio/i },
    { k: 'lang', n: 'غابة اللغات', s: 'اللغات', e: '🌳', sc: '🦜 📖 🍃', a: '#43B94F', b: '#1B7A34', d: 'تجوّل بين الكلمات والحكايات بلغة الضاد ولغات العالم.', re: /عرب|لغة|لغات|إنجليز|انجليز|فرنس|ألمان|نحو|إملاء|قراءة|بلاغة|أدب|language|english|french|arabic|german/i },
    { k: 'quran', n: 'روضة القرآن الكريم', s: 'القرآن والتربية الإسلامية', e: '🕌', sc: '✨ 🌿 📿', a: '#E5B73F', b: '#8F5E05', d: 'روضة النور: تلاوة وتجويد وتفسير وأحكام.', re: /قرآن|قران|تجويد|تفسير|فقه|عقيدة|إسلام|اسلام|دينية|ديني|(^|\s)(ال)?دين(\s|$)|religio|quran/i },
    { k: 'history', n: 'قلعة التاريخ', s: 'التاريخ', e: '🏰', sc: '📜 ⚔️ 👑', a: '#D1783F', b: '#7A3A1A', d: 'سافر عبر العصور وتعرّف على صنّاع الحضارات.', re: /تاريخ|حضارة|history/i },
    { k: 'geo', n: 'قارة الجغرافيا', s: 'الجغرافيا', e: '🧭', sc: '🗺️ ⛰️ 🌋', a: '#14B8A6', b: '#0F6E66', d: 'خرائط وبلدان وبحار… استكشف العالم من مكانك.', re: /جغراف|دراسات|geo/i },
    { k: 'tech', n: 'مدينة التقنية', s: 'الحاسب والتقنية', e: '💻', sc: '🤖 ⚙️ 🌐', a: '#4A5F8C', b: '#141F3D', d: 'برمجة وحاسوب وإبداع رقمي في مدينة المستقبل.', re: /حاسب|حاسوب|برمج|تقنية|معلومات|computer|code|program|ict/i },
    { k: 'art', n: 'ساحة الفنون', s: 'الرسم والفنون', e: '🎨', sc: '🖌️ 🎭 🎶', a: '#F0508B', b: '#A81B58', d: 'ألوان وإبداع وخيال بلا حدود.', re: /رسم|فن|موسيق|art|draw|music/i },
    { k: 'other', n: 'حديقة المعارف', s: 'مواد أخرى', e: '📚', sc: '🌼 💡 🦋', a: '#8A94A8', b: '#4A5366', d: 'بقية موادك واختباراتك في مكان واحد.', re: null, hide: true }
  ];
  var BYK = {}; PLACES.forEach(function (p) { BYK[p.k] = p; });
  function keyOf() {
    var txt = [].slice.call(arguments).join(' ');
    if (/قرآن|قرءان|قران|تجويد|شرعي/.test(txt)) return 'quran';
  for (var i = 0; i < PLACES.length; i++) if (PLACES[i].re && PLACES[i].re.test(txt)) return PLACES[i].k;
    return 'other';
  }
  var E = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var NF = new Intl.NumberFormat('ar-EG', { maximumFractionDigits: 1 });
  var num = function (n) { return NF.format(Number(n) || 0); };
  function dt(d) { try { return new Date(d).toLocaleString('ar-EG', { weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit' }); } catch (_) { return ''; } }
  function dd(d) { try { return new Date(d).toLocaleDateString('ar-EG', { day: 'numeric', month: 'short', year: 'numeric' }); } catch (_) { return ''; } }
  function toast(t, k) { try { if (window.EduUI && EduUI.toast) return EduUI.toast(t, k); } catch (_) { } }

  var CSS =
    '.wp-wrap{margin:0 0 18px}.wp-head{display:flex;align-items:flex-end;justify-content:space-between;gap:10px;margin:0 2px 10px}.wp-head h3{margin:0;font-size:19px}.wp-head p{margin:2px 0 0;font-size:12.5px;color:#5A6785}' +
    '.wp-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}@media(min-width:760px){.wp-grid{grid-template-columns:repeat(4,minmax(0,1fr))}}' +
    '.wp-c{position:relative;overflow:hidden;border:0;border-radius:22px;padding:14px 13px 13px;min-height:158px;text-align:right;color:#fff;cursor:pointer;font:inherit;display:flex;flex-direction:column;gap:2px;background:linear-gradient(150deg,var(--a),var(--b));box-shadow:0 12px 26px -10px var(--b);transition:transform .18s}' +
    '.wp-c:active{transform:scale(.97)}.wp-c::before,.wp-c::after{content:"";position:absolute;border-radius:50%;background:rgba(255,255,255,.14);pointer-events:none}.wp-c::before{width:120px;height:120px;left:-40px;top:-44px}.wp-c::after{width:90px;height:90px;right:-30px;bottom:-36px}' +
    '.wp-e{position:relative;z-index:1;font-size:40px;line-height:1.1;filter:drop-shadow(0 4px 6px rgba(0,0,0,.25));animation:plF 3.6s ease-in-out infinite;align-self:flex-start}' +
    '.wp-sc{position:absolute;z-index:0;left:10px;top:12px;font-size:15px;opacity:.55;letter-spacing:3px;direction:ltr}' +
    '.wp-c b{position:relative;z-index:1;font-size:15.5px;font-weight:800;margin-top:6px;line-height:1.35}.wp-c small{position:relative;z-index:1;font-size:11.5px;opacity:.85}' +
    '.wp-bd{position:relative;z-index:1;margin-top:auto;padding-top:8px;display:flex;flex-wrap:wrap;gap:5px}.wp-bd i{font-style:normal;font-size:11px;font-weight:800;border-radius:99px;padding:2px 9px;background:rgba(255,255,255,.22);backdrop-filter:blur(2px)}.wp-bd i.live{background:#fff;color:#C0261D}.wp-bd i.live::before{content:"";display:inline-block;width:7px;height:7px;border-radius:50%;background:#E5484D;margin-inline-end:5px;animation:plP 1.2s infinite}' +
    /* صفحة المكان */
    '.pv-back{display:inline-flex;align-items:center;gap:6px;border:0;background:#EEF2FB;color:#0A2260;font:700 13.5px inherit;font-family:inherit;border-radius:99px;padding:7px 14px;cursor:pointer;margin-bottom:12px}' +
    '.pv-hero{position:relative;overflow:hidden;border-radius:26px;padding:22px 20px;color:#fff;background:linear-gradient(150deg,var(--a),var(--b));box-shadow:0 18px 38px -14px var(--b)}.pv-hero::before{content:"";position:absolute;width:190px;height:190px;border-radius:50%;background:rgba(255,255,255,.13);left:-60px;top:-70px}.pv-hero::after{content:"";position:absolute;width:140px;height:140px;border-radius:50%;background:rgba(255,255,255,.1);right:-40px;bottom:-60px}' +
    '.pv-hero .big{position:relative;z-index:1;font-size:56px;line-height:1;animation:plF 3.6s ease-in-out infinite;display:inline-block}.pv-hero h2{position:relative;z-index:1;margin:8px 0 2px;font-size:24px;color:#fff}.pv-hero p{position:relative;z-index:1;margin:0;font-size:13.5px;opacity:.92}.pv-hero .sc{position:absolute;z-index:0;left:16px;top:16px;font-size:20px;opacity:.5;letter-spacing:4px;direction:ltr}' +
    '.pv-k{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:14px 0}.pv-k div{background:#fff;border:1px solid #E3EAF7;border-radius:16px;padding:12px 6px;text-align:center}.pv-k b{display:block;font-size:20px;color:#0A2260}.pv-k span{font-size:11.5px;color:#5A6785}' +
    '.pv-sec{margin:18px 0 8px;font-size:16px;font-weight:800;color:#0A2260;display:flex;align-items:center;gap:8px}' +
    '.pv-ex{background:#fff;border:1px solid #E3EAF7;border-radius:18px;padding:13px 14px;margin-bottom:10px;display:flex;gap:12px;align-items:center;border-inline-start:5px solid var(--a)}.pv-ex .tx{flex:1;min-width:0}.pv-ex b{display:block;font-size:14.5px}.pv-ex small{display:block;color:#5A6785;font-size:12px;margin-top:2px}' +
    '.pv-st{display:inline-block;margin-top:5px;padding:2px 11px;border-radius:99px;font-size:11.5px;font-weight:800}.pv-st.live{background:#E6F6F0;color:#07745A}.pv-st.soon{background:#FFF1C9;color:#8A5A00}' +
    '.pv-go{flex:none;border:0;border-radius:13px;padding:10px 14px;font:800 13.5px inherit;font-family:inherit;color:#fff;background:linear-gradient(135deg,var(--a),var(--b));cursor:pointer}' +
    '.pv-rs{background:#fff;border:1px solid #E3EAF7;border-radius:16px;padding:12px 14px;margin-bottom:9px;display:flex;align-items:center;gap:10px;cursor:pointer}.pv-rs .tx{flex:1;min-width:0}.pv-rs b{display:block;font-size:14px}.pv-rs small{color:#5A6785;font-size:12px}.pv-rs .pc{font-weight:800;font-size:17px;color:#0A2260;text-align:left}' +
    '.pv-em{text-align:center;padding:22px 12px;background:#fff;border:1px dashed #CBD5EA;border-radius:18px;color:#5A6785;font-size:13.5px}.pv-em i{font-style:normal;display:block;font-size:34px;margin-bottom:4px}' +
    '.pv-tip{margin-top:12px;display:flex;gap:10px;align-items:center;background:#FFF4DC;border:1px solid #FFE0A0;color:#6B4A00;border-radius:14px;padding:11px 13px;font-size:13px}.pv-tip button{flex:none;border:0;background:#0A2260;color:#fff;border-radius:10px;padding:7px 12px;font:700 12.5px inherit;font-family:inherit;cursor:pointer}' +
    '@keyframes plF{50%{transform:translateY(-5px)}}@keyframes plP{50%{opacity:.35}}@media(prefers-reduced-motion:reduce){.wp-e,.pv-hero .big,.wp-bd i.live::before{animation:none}}';
  function injectCss() { if (document.getElementById('wp-css')) return; var s = document.createElement('style'); s.id = 'wp-css'; s.textContent = CSS; document.head.appendChild(s); }

  /* ---------------- البيانات ---------------- */
  var D = { att: [], items: [], ts: 0 };
  function itemStatus(x) {
    var now = Date.now(), st = x.starts_at && new Date(x.starts_at).getTime(), en = x.ends_at && new Date(x.ends_at).getTime();
    if (en && now > en) return 'past';
    if (st && now < st) return 'soon';
    return 'live';
  }
  async function loadAttempts() {
    try { var a = await fetchAttempts(false); D.att = (a || []).map(function (r) { var ex = (state.examMap && state.examMap[r.exam_id]) || {}; r._key = keyOf(ex.subject || '', r.examName || ''); return r; }); } catch (_) { D.att = []; }
  }
  async function loadItems() {
    var uid = state.user && state.user.id; if (!uid) return;
    var list = [], seen = {};
    function add(x) { var id = String(x.exam_id || x.id || x.secret_code || ''), k = id || (x.exam_name + '|' + x.starts_at); if (seen[k]) return; seen[k] = 1; list.push(x); }
    try {
      var r = await sbClient.from('student_notifications').select('*').eq('student_id', uid).order('created_at', { ascending: false }).limit(60);
      (r.data || []).forEach(function (n) { add({ id: n.exam_id || n.id, exam_name: n.exam_name, teacher_name: n.teacher_name, starts_at: n.starts_at, ends_at: n.ends_at, secret_code: n.secret_code, subject: n.subject || '' }); });
    } catch (_) { }
    try {
      var now = new Date(), to = new Date(now.getTime() + 45 * 864e5);
      var c = await sbClient.rpc('my_calendar_exams', { p_from: now.toISOString(), p_to: to.toISOString() });
      if (!c.error) (c.data || []).forEach(function (e) { add({ id: e.id, exam_name: e.exam_name, teacher_name: e.teacher_name || '', starts_at: e.starts_at, ends_at: e.ends_at, secret_code: '', subject: e.subject || '' }); });
    } catch (_) { }
    /* مادة الاختبار: من حقل المادة إن وُجد، وإلا من الجدول، وإلا من اسم الاختبار */
    var need = list.filter(function (x) { return !x.subject && x.id; }).map(function (x) { return x.id; });
    if (need.length) {
      try {
        var ex = await sbClient.from('exams').select('id,subject').in('id', need.slice(0, 80));
        var m = {}; (ex.data || []).forEach(function (e) { m[e.id] = e.subject; });
        list.forEach(function (x) { if (!x.subject && m[x.id]) x.subject = m[x.id]; });
      } catch (_) { }
    }
    list.forEach(function (x) { x._key = keyOf(x.subject, x.exam_name); x._st = itemStatus(x); });
    D.items = list.filter(function (x) { return x._st !== 'past'; }).sort(function (a, b) { return (a._st === 'live' ? 0 : 1) - (b._st === 'live' ? 0 : 1) || new Date(a.starts_at || 0) - new Date(b.starts_at || 0); });
  }
  function statsOf(k) {
    var A = D.att.filter(function (a) { return a._key === k; }), done = A.filter(function (a) { return a.done; });
    var avg = done.length ? done.reduce(function (s, a) { return s + (Number(a.pct) || 0); }, 0) / done.length : 0, best = done.length ? Math.max.apply(null, done.map(function (a) { return Number(a.pct) || 0; })) : 0;
    var I = D.items.filter(function (x) { return x._key === k; });
    return { att: A, done: done, avg: avg, best: best, items: I, live: I.filter(function (x) { return x._st === 'live'; }).length, soon: I.filter(function (x) { return x._st === 'soon'; }).length };
  }

  /* ---------------- الرئيسية: بطاقات الأماكن ---------------- */
  function renderHome() {
    var root = document.getElementById('places-root'); if (!root) return;
    var vis = PLACES.filter(function (p) { if (!p.hide) return true; var s = statsOf(p.k); return s.att.length || s.items.length; });
    root.innerHTML = '<div class="wp-wrap"><div class="wp-head"><div><h3>🗺️ عالم المواد</h3><p>اختر مكاناً وابدأ رحلتك واختباراتك فيه</p></div></div><div class="wp-grid">' +
      vis.map(function (p) {
        var s = statsOf(p.k), bd = '';
        if (s.live) bd += '<i class="live">' + num(s.live) + ' متاح الآن</i>';
        if (s.soon) bd += '<i>⏳ ' + num(s.soon) + ' قادم</i>';
        if (s.done.length) bd += '<i>✓ ' + num(s.done.length) + ' مكتمل</i>';
        if (!bd) bd = '<i>ابدأ الرحلة ›</i>';
        return '<button type="button" class="wp-c" data-k="' + p.k + '" style="--a:' + p.a + ';--b:' + p.b + '" aria-label="' + E(p.n) + '"><span class="wp-sc" aria-hidden="true">' + p.sc + '</span><span class="wp-e" aria-hidden="true">' + p.e + '</span><b>' + E(p.n) + '</b><small>' + E(p.s) + '</small><span class="wp-bd">' + bd + '</span></button>';
      }).join('') + '</div></div>';
  }

  /* ---------------- صفحة المكان ---------------- */
  function goCode(code) {
    try { onSignedIn(); } catch (_) { showView('home'); }
    var i = document.getElementById('code-input'); if (!i) return;
    if (code) i.value = code;
    setTimeout(function () { i.focus(); i.scrollIntoView({ block: 'center', behavior: 'smooth' }); }, 120);
  }
  function openPlace(k) {
    var p = BYK[k]; if (!p) return;
    var host = document.getElementById('v-place'); if (!host) return;
    injectCss();
    function paint() {
      var s = statsOf(k);
      var h = '<div style="--a:' + p.a + ';--b:' + p.b + '"><button type="button" class="pv-back" data-b="1">› عالم المواد</button>' +
        '<div class="pv-hero"><span class="sc" aria-hidden="true">' + p.sc + '</span><span class="big" aria-hidden="true">' + p.e + '</span><h2>' + E(p.n) + '</h2><p>' + E(p.d) + '</p></div>' +
        '<div class="pv-k"><div><b>' + num(s.done.length) + '</b><span>اختبار مكتمل</span></div><div><b>' + (s.done.length ? num(s.avg) + '%' : '—') + '</b><span>متوسط درجاتك</span></div><div><b>' + (s.done.length ? num(s.best) + '%' : '—') + '</b><span>أفضل نتيجة</span></div></div>' +
        '<div class="pv-sec">📝 اختبارات هذا المكان</div>';
      if (s.items.length) {
        h += s.items.map(function (x) {
          var live = x._st === 'live';
          return '<div class="pv-ex"><div class="tx"><b>' + E(x.exam_name || 'اختبار') + '</b><small>' + (x.teacher_name ? 'المعلم: ' + E(x.teacher_name) + ' · ' : '') + (x.starts_at ? 'يبدأ ' + E(dt(x.starts_at)) : '') + '</small><span class="pv-st ' + x._st + '">' + (live ? 'متاح الآن' : 'لم يبدأ بعد') + '</span></div>' +
            (live && x.secret_code ? '<button type="button" class="pv-go" data-code="' + E(x.secret_code) + '">ادخل الاختبار</button>' : '') + '</div>';
        }).join('');
        if (s.items.some(function (x) { return !x.secret_code; })) h += '<div class="pv-tip"><span>🔑 الاختبار الذي لا يظهر زر دخوله سيصلك رمزه من معلمك. أدخله من الرئيسية وقت الاختبار.</span><button type="button" data-code="">أدخل رمزاً</button></div>';
      } else {
        h += '<div class="pv-em"><i>🌤️</i>لا توجد اختبارات متاحة في هذا المكان الآن.<br>عندما يرسل لك معلمك اختباراً في هذه المادة سيظهر هنا.</div><div class="pv-tip"><span>🔑 معك رمز اختبار؟ أدخله من الرئيسية.</span><button type="button" data-code="">أدخل رمزاً</button></div>';
      }
      h += '<div class="pv-sec">🏅 نتائجك السابقة هنا</div>';
      h += s.att.length ? s.att.slice(0, 12).map(function (a) {
        return '<div class="pv-rs" data-r="' + E(a.id) + '" data-d="' + (a.done ? 1 : 0) + '"><div class="tx"><b>' + E(a.examName || 'اختبار') + '</b><small>' + E(dd(a.started_at)) + '</small></div>' +
          (a.done ? '<div class="pc">' + num(a.pct) + '%<div><span class="pill ' + (a.grade ? a.grade.c : '') + '">' + E(a.grade ? a.grade.t : '') + '</span></div></div>' : '<span class="pill g-inc">غير مكتمل</span>') + '</div>';
      }).join('') : '<div class="pv-em"><i>🌱</i>لم تدخل اختباراً في هذا المكان بعد. رحلتك تبدأ من أول اختبار!</div>';
      host.innerHTML = h + '</div>';
    }
    paint(); showView('place');
    Promise.all([loadAttempts(), loadItems()]).then(function () { if (host.style.display === 'block') paint(); });
  }

  /* ---------------- ربط الأحداث ---------------- */
  document.addEventListener('click', function (e) {
    var c = e.target.closest && e.target.closest('.wp-c'); if (c) return openPlace(c.dataset.k);
    var host = document.getElementById('v-place'); if (!host || !host.contains(e.target)) return;
    if (e.target.closest('[data-b]')) { showView('home'); renderHome(); return; }
    var go = e.target.closest('[data-code]'); if (go) return goCode(go.dataset.code);
    var r = e.target.closest('[data-r]'); if (r) { if (r.dataset.d === '1' && typeof openReview === 'function') openReview(r.dataset.r); else if (typeof openStats === 'function') openStats(); }
  });

  var busy = false;
  async function mount() {
    injectCss(); renderHome();
    if (busy) return; busy = true;
    try { await Promise.all([loadAttempts(), loadItems()]); D.ts = Date.now(); renderHome(); } catch (_) { } finally { busy = false; }
  }
  window.addEventListener('edu-push', function () { var h = document.getElementById('v-home'); if (h && h.style.display === 'block') mount(); });
  window.EduPlaces = { mount: mount, open: openPlace, places: PLACES };
})();
