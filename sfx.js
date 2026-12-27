/* Edu — مؤثرات صوتية خفيفة (تُولَّد برمجيًا بـ WebAudio: بلا ملفات صوت ولا حقوق ولا حجم إضافي).
   - تعمل تلقائيًا مع: ضغط الأزرار، الإشعارات المنبثقة (نجاح/خطأ/تنبيه)، مفاتيح التشغيل، وصول إشعار جديد.
   - تُكتم تمامًا أثناء القراءة (وضع التركيز) وحين تكون الصفحة في الخلفية.
   - يمكن للمستخدم إيقافها من الإعدادات: EduSFX.setEnabled(false).
   - للاستدعاء اليدوي: EduSFX.play("success"|"coin"|"error"|"warn"|"notify"|"pop"|"send"|"open"|"tap"|"tap2"|"on"|"off") */
(function () {
  "use strict";
  if (window.EduSFX) return;
  var KEY = "edu_sfx", ctx = null, master = null, last = {};

  function ls(k, v) {
    try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; }
  }
  function enabled() { return ls(KEY) !== "0"; }
  function setEnabled(b) { ls(KEY, b ? "1" : "0"); }

  function ac() {
    if (!ctx) {
      var A = window.AudioContext || window.webkitAudioContext;
      if (!A) return null;
      try { ctx = new A(); master = ctx.createGain(); master.gain.value = 0.35; master.connect(ctx.destination); } catch (e) { ctx = null; return null; }
    }
    if (ctx.state === "suspended") { try { ctx.resume(); } catch (e) {} }
    return ctx.state === "running" || ctx.state === "suspended" ? ctx : null;
  }

  /* نغمة واحدة: تردد بداية ونهاية، مدة، شكل الموجة، علو، وتأخير */
  function tone(f0, f1, dur, type, vol, delay) {
    var t = ctx.currentTime + (delay || 0), o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || "sine";
    o.frequency.setValueAtTime(f0, t);
    if (f1 && f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(vol, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + dur + 0.03);
  }

  var S = {
    tap:     function () { tone(520, 380, 0.05, "sine", 0.09); },
    tap2:    function () { tone(700, 520, 0.07, "sine", 0.12); },
    pop:     function () { tone(400, 900, 0.09, "sine", 0.13); },
    on:      function () { tone(600, 900, 0.09, "sine", 0.12); },
    off:     function () { tone(900, 600, 0.09, "sine", 0.1); },
    open:    function () { tone(300, 620, 0.14, "sine", 0.1); },
    send:    function () { tone(500, 1000, 0.13, "sine", 0.12); },
    success: function () { tone(523.25, 0, 0.16, "triangle", 0.16, 0); tone(659.25, 0, 0.16, "triangle", 0.16, 0.08); tone(783.99, 0, 0.26, "triangle", 0.16, 0.16); },
    coin:    function () { tone(987.77, 0, 0.07, "triangle", 0.15, 0); tone(1318.5, 0, 0.3, "triangle", 0.15, 0.07); },
    error:   function () { tone(240, 170, 0.16, "triangle", 0.16, 0); tone(240, 160, 0.2, "triangle", 0.16, 0.14); },
    warn:    function () { tone(440, 330, 0.18, "triangle", 0.13); },
    notify:  function () { tone(880, 0, 0.1, "sine", 0.13, 0); tone(1174.66, 0, 0.24, "sine", 0.13, 0.1); }
  };

  function play(name, minGap) {
    try {
      if (!S[name] || !enabled() || document.hidden) return;
      if (window.EduFocus && window.EduFocus.active()) return;      /* القراءة: صمت تام */
      var now = Date.now(), gap = minGap || 60;
      if (last[name] && now - last[name] < gap) return;
      if (!ac()) return;
      last[name] = now;
      S[name]();
    } catch (e) {}
  }

  /* من الإشعارات المنبثقة */
  function toast(type) {
    play(type === "err" || type === "error" ? "error" : type === "warn" ? "warn" : type === "info" ? "notify" : "success", 150);
  }

  /* فتح الصوت عند أول لمسة (سياسة المتصفحات) */
  function unlock() { ac(); }
  ["pointerdown", "keydown", "touchstart"].forEach(function (ev) { document.addEventListener(ev, unlock, { once: true, passive: true }); });

  /* ضغط الأزرار: صوت خفيف. استثناء: عناصر داخل label (لها صوت مفتاح) وما وسمته data-sfx="off" */
  document.addEventListener("click", function (e) {
    var t = e.target && e.target.closest && e.target.closest("button,[role=button],a.btn,.btn,summary,[data-sfx]");
    if (!t || t.disabled || t.closest("label,.eu-tc") || t.getAttribute("aria-disabled") === "true") return;
    var n = t.getAttribute("data-sfx");
    if (n === "off") return;
    play(n || (/\b(go|gold|primary|ew-btn)\b/.test(t.className) ? "tap2" : "tap"), 50);
  }, true);

  document.addEventListener("change", function (e) {
    var t = e.target;
    if (t && t.type === "checkbox") play(t.checked ? "on" : "off", 50);
  }, true);

  /* وصول إشعار جديد والتطبيق مفتوح */
  window.addEventListener("edu-push", function () { play("notify", 2500); });

  window.EduSFX = { play: play, toast: toast, enabled: enabled, setEnabled: setEnabled };
})();

/* زر إظهار/إخفاء كلمة المرور — شكل موحّد في كل الصفحات */
(function () {
  var svg = function (p) { return '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>'; };
  var OPEN = svg('<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.500 12 18.500 2.500 12 2.500 12Z"/><circle cx="12" cy="12" r="3.200"/><circle cx="12" cy="12" r="1" fill="currentColor"/>');
  var SHUT = svg('<path d="M3 9.500c2.200 3 5.200 4.700 9 4.700s6.800-1.700 9-4.700"/><path d="M12 14.200V17M7 13.300 5.500 15.800M17 13.300l1.500 2.500"/>');
  var css = ".edu-pw{position:relative;display:block}.edu-pw>input{padding-left:52px!important}" +
    "html body .edu-pw>button.edu-eye{position:absolute!important;left:7px!important;right:auto!important;top:50%!important;transform:translateY(-50%)!important;width:36px!important;height:36px!important;min-height:0!important;margin:0!important;padding:0!important;display:grid!important;place-items:center;border:1px solid #DFE4FA!important;border-radius:11px!important;background:#F4F6FF!important;box-shadow:none!important;color:#0B2A7A!important;cursor:pointer;transition:background .2s,color .2s,border-color .2s}" +
    "html body .edu-pw>button.edu-eye:hover{border-color:#9DB4F5!important}" +
    "html body .edu-pw>button.edu-eye[aria-pressed=true]{background:#0B2A7A!important;border-color:#0B2A7A!important;color:#FFD15C!important}" +
    "html body .edu-pw>button.edu-eye:focus-visible{outline:2px solid #FFB400;outline-offset:2px}";
  function paint(i, b) {
    var on = i.type === "text";
    b.innerHTML = on ? SHUT : OPEN;
    b.setAttribute("aria-pressed", on);
    b.setAttribute("aria-label", on ? "إخفاء كلمة المرور" : "إظهار كلمة المرور");
  }
  function enhance() {
    document.querySelectorAll("input[type=password]:not([data-eyed])").forEach(function (i) {
      i.setAttribute("data-eyed", "1");
      var w = i.parentNode, b = w.querySelector("button.eye");
      if (!b) {
        var cs = getComputedStyle(i), m = cs.margin;
        w = document.createElement("div"); w.style.margin = m;
        i.parentNode.insertBefore(w, i); w.appendChild(i); i.style.margin = "0"; i.style.width = "100%"; i.style.boxSizing = "border-box";
        b = document.createElement("button"); b.type = "button"; w.appendChild(b);
        b.addEventListener("click", function () { i.type = i.type === "password" ? "text" : "password"; });
      }
      w.classList.add("edu-pw"); b.classList.add("edu-eye");
      b.addEventListener("click", function () { setTimeout(function () { paint(i, b); }, 0); });
      paint(i, b);
    });
  }
  function start() {
    var s = document.createElement("style"); s.textContent = css; document.head.appendChild(s);
    enhance(); new MutationObserver(enhance).observe(document.body, { childList: true, subtree: true });
  }
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", start) : start();
})();
