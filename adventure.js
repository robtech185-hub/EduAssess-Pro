/* Edu — طبقة المغامرة: تُجمّل رؤوس الأقسام بأيقونات وشخصيات الهوية البصرية. لا تلمس البيانات ولا الوظائف. */
(function () {
  "use strict";
  var B = "assets/brand/";
  var MAP = {
    calendar:      { i: "icons/icon-level-shield.png", t: "🗓️ خريطة المواعيد" },
    teachers:      { i: "icons/icon-book.png", c: "characters/teacher-male.png", t: "🏫 قاعة المعلمين" },
    notifications: { i: "icons/icon-star.png", t: "📣 رسائل الحرس" },
    messages:      { i: "icons/icon-book.png", t: "✉️ بريد المغامرين" },
    leagues:       { i: "icons/icon-trophy.png", t: "⚔️ حلبة الأبطال" },
    subscriptions: { i: "icons/icon-medal.png", c: "characters/teacher-female.png", t: "🛡️ فريقك" },
    videos:        { i: "icons/icon-subject-science.png", t: "🔬 معمل الحلول" },
    certs:         { i: "icons/icon-certificate.png", t: "🏅 خزانة الأوسمة" },
    loves:         { i: "icons/icon-star.png", c: "characters/student-girl-hijab.png", t: "💌 صندوق المحبة" }
  };
  function decorate() {
    Object.keys(MAP).forEach(function (k) {
      var m = MAP[k], head = document.querySelector("#v-" + k + " > .sec-head");
      if (!head || head.dataset.adv) return;
      head.dataset.adv = "1"; head.classList.add("adv-head");
      var ic = head.querySelector(".sec-ic");
      if (!ic) { ic = document.createElement("div"); ic.className = "sec-ic"; head.insertBefore(ic, head.firstChild); }
      ic.innerHTML = '<img src="' + B + m.i + '" alt="" loading="lazy" decoding="async">';
      var tx = head.querySelector(".sec-tx");
      if (tx) tx.insertAdjacentHTML("afterbegin", '<span class="adv-chip">' + m.t + "</span>");
      if (m.c) head.insertAdjacentHTML("beforeend", '<img class="adv-fig" src="' + B + m.c + '" alt="" loading="lazy" decoding="async">');
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", decorate); else decorate();
})();
