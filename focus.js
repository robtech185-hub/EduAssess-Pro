/* Edu — وضع التركيز: يكتم كل المشتتات أثناء قراءة كتاب المكتبة.
   الاستخدام: EduFocus.enter("reader") عند فتح القارئ، EduFocus.leave("reader") عند إغلاقه.
   أثناء التركيز: لا إشعارات داخل الصفحة، لا لافتات، لا إعلانات منبثقة، لا اهتزاز، لا مؤثرات صوتية،
   ولا إشعارات نظام (Web Push / تنبيهات أندرويد المجدولة) ما دام التطبيق ظاهرًا أمام الطالب.
   الإشعارات لا تضيع: تبقى في جرس الإشعارات وتظهر بعد الخروج من القراءة. */
(function () {
  "use strict";
  if (window.EduFocus) return;
  var holds = {}, allow = 0, hb = 0;

  function active() { for (var k in holds) if (holds[k]) return true; return false; }

  /* رسائل مسموحة أثناء التركيز (مثل «تم وضع الشارة» التي يطلبها الطالب بنفسه) */
  function say(fn) { allow++; try { return fn(); } finally { allow--; } }
  function blocked() { return active() && allow === 0; }

  /* نخبر الـ Service Worker ليتخطى إشعارات Web Push أثناء القراءة (ينتهي مفعوله تلقائيًا إن اختفت الصفحة) */
  function tellSW(on) {
    try {
      if (!("serviceWorker" in navigator)) return;
      var msg = { type: "edu-focus", on: !!on };
      if (navigator.serviceWorker.controller) navigator.serviceWorker.controller.postMessage(msg);
      else navigator.serviceWorker.ready.then(function (r) { if (r.active) r.active.postMessage(msg); }).catch(function () {});
    } catch (e) {}
  }

  function emit() {
    var on = active();
    document.documentElement.classList.toggle("edu-focus", on);
    clearInterval(hb);
    if (on) hb = setInterval(function () { tellSW(true); }, 60000);
    tellSW(on);
    try { window.dispatchEvent(new CustomEvent("edu-focus", { detail: { on: on } })); } catch (e) {}
  }
  function enter(k) { holds[k || "x"] = 1; emit(); }
  function leave(k) { delete holds[k || "x"]; emit(); }

  /* إخفاء لافتة الإشعارات الداخلية فورًا */
  var st = document.createElement("style");
  st.textContent = "html.edu-focus #edu-push-bn{display:none!important}";
  (document.head || document.documentElement).appendChild(st);

  /* دالة eduPushQuiet تعرّفها الصفحات (مثل الاختبار)؛ ندمج معها التركيز بصرف النظر عن ترتيب التحميل */
  var prev = window.eduPushQuiet;
  try {
    Object.defineProperty(window, "eduPushQuiet", {
      configurable: true,
      get: function () { return function () { return active() || (typeof prev === "function" && !!prev()); }; },
      set: function (f) { prev = f; }
    });
  } catch (e) {}

  /* لا اهتزاز أثناء القراءة */
  try {
    var v = navigator.vibrate;
    if (v) navigator.vibrate = function () { return active() ? false : v.apply(navigator, arguments); };
  } catch (e) {}

  window.addEventListener("pagehide", function () { if (active()) tellSW(false); });

  window.EduFocus = { enter: enter, leave: leave, active: active, say: say, blocked: blocked };
})();
