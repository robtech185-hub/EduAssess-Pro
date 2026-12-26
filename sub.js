/* الاشتراك: الشراء على الموقع (كاشير) فقط — تطبيق أندرويد بلا أي بيع داخله */
(function () {
  var C = window.Capacitor, native = !!(C && C.isNativePlatform && C.isNativePlatform());
  var client = function () { return typeof sbClient !== "undefined" ? sbClient : typeof sb !== "undefined" ? sb : null; };
  function show() {
    if (document.getElementById("eduSub")) return;
    var d = document.createElement("div"); d.id = "eduSub"; d.dir = "rtl";
    d.style.cssText = "position:fixed;inset:auto 12px calc(80px + env(safe-area-inset-bottom,0px));z-index:9999;background:#fff;color:#123;border-radius:14px;padding:14px;box-shadow:0 6px 30px #0004;text-align:center";
    d.innerHTML = "<b>🔒 الشهادات ورسائل المحبة والجدول للمشتركين</b><p>" +
      (native ? "الاشتراك غير متاح من داخل التطبيق.</p>" : '</p><button data-m="1">شهر — 30 ج.م</button> <button data-m="12">سنة — 300 ج.م</button> ') +
      "<button data-x>إغلاق</button>";
    d.onclick = async function (e) {
      var b = e.target.closest("button"); if (!b) return;
      if (!b.dataset.m) return d.remove();
      b.disabled = true;
      var r = await client().functions.invoke("kashier-checkout", { body: { action: "create", months: +b.dataset.m } });
      if (r.data && r.data.url) location.href = r.data.url; else { b.disabled = false; alert("تعذر فتح صفحة الدفع"); }
    };
    document.body.appendChild(d);
  }
  window.EduSub = { native: native, show: show };
  var n = 0, t = setInterval(async function () {
    var c = client(); if (++n > 60) return clearInterval(t); if (!c) return;
    var s = await c.auth.getSession(); if (!s.data.session) return;
    clearInterval(t); var r = await c.rpc("edu_my_access"); if (r.data === false) show();
  }, 1500);
})();
