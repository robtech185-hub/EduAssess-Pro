/* قفل الصفحة بعد انتهاء التجربة/الاشتراك — الدفع من الموقع فقط */
(function () {
  var C = window.Capacitor, native = !!(C && C.isNativePlatform && C.isNativePlatform());
  var client = function () { return typeof sbClient !== "undefined" ? sbClient : typeof sb !== "undefined" ? sb : null; };
  function show() {
    if (document.getElementById("eduSub")) return;
    var d = document.createElement("div"); d.id = "eduSub"; d.dir = "rtl";
    d.innerHTML = "<div><h2>🔒 انتهت فترتك المجانية أو اشتراكك</h2><p>بياناتك ونتائجك محفوظة.</p>" +
      '<button data-m="12">سنة كاملة — 300 ج.م</button><button data-m="1">شهر — 30 ج.م</button>' + (native ? "<p>الدفع عبر Google Play. يتجدد الاشتراك تلقائيًا ويمكنك إلغاؤه من اشتراكات Google Play.</p>" : "") +
      '<button class="q" data-out>تسجيل الخروج</button><p><a href="privacy.html">سياسة الخصوصية</a> · <a href="delete-account.html">حذف الحساب</a></p></div>';
    d.onclick = async function (e) {
      var b = e.target.closest("button"); if (!b) return;
      if (!b.dataset.m) { await client().auth.signOut({ scope: "local" }); return location.reload(); }
      b.disabled = true;
      if (native) { buy(+b.dataset.m, b); return; }
      var r = await client().functions.invoke("kashier-checkout", { body: { action: "create", months: +b.dataset.m } });
      if (r.data && r.data.url) location.href = r.data.url; else { b.disabled = false; alert("تعذر فتح صفحة الدفع الآن. لم يُخصم أي مبلغ، حاول مرة أخرى بعد قليل."); }
    };
    document.body.appendChild(d);
  }
  var store = null, ready = null;
  function billing() {
    if (ready) return ready;
    var P = window.CdvPurchase; if (!native || !P) return (ready = Promise.resolve(false));
    store = P.store;
    store.register([{ id: "edu_premium", type: P.ProductType.PAID_SUBSCRIPTION, platform: P.Platform.GOOGLE_PLAY }]);
    store.when().approved(verify);
    return (ready = store.initialize([P.Platform.GOOGLE_PLAY]).then(function () { return true; }));
  }
  async function verify(t) {
    var token = t.nativePurchase && t.nativePurchase.purchaseToken; if (!token) return;
    var r = await client().functions.invoke("play-verify", { body: { token: token } });
    if (!r.error && r.data && r.data.ok) { await t.finish(); if (document.getElementById("eduSub")) location.reload(); }
  }
  async function buy(m, b) {
    var why = "";
    try {
      if (!(await billing())) throw "مكتبة الدفع غير موجودة في هذه النسخة";
      var p = store.get("edu_premium", window.CdvPurchase.Platform.GOOGLE_PLAY);
      if (!p) { await store.update(); p = store.get("edu_premium", window.CdvPurchase.Platform.GOOGLE_PLAY); }
      if (!p) throw "المنتج edu_premium لم يصل من Google Play";
      var id = m === 12 ? "@yearly" : "@monthly";
      var o = p.offers.find(function (x) { return x.id.endsWith(id); });
      if (!o) throw "الخطة " + id.slice(1) + " غير موجودة. المتاح: " + p.offers.map(function (x) { return x.id; }).join(" ، ");
      var err = await o.order();
      if (err && err.code !== window.CdvPurchase.ErrorCode.PAYMENT_CANCELLED) throw err.code + " " + err.message;
    } catch (e) { why = String((e && e.message) || e); }
    if (why) { console.error("play:", why); alert("تعذر فتح الدفع من Google Play الآن.\nتأكد من تسجيل الدخول بحساب Google ثم حاول مرة أخرى."); }
    b.disabled = false;
  }
  async function restore() {
    if (await billing()) for (var t of store.localTransactions) await verify(t);
  }
  function streak() {
    try {
      var today = new Date().toDateString(), s = JSON.parse(localStorage.getItem("edu_streak") || "{}");
      if (s.d === today) return;
      s.n = s.d === new Date(Date.now() - 864e5).toDateString() ? s.n + 1 : 1; s.d = today;
      localStorage.setItem("edu_streak", JSON.stringify(s));
      var t = document.createElement("div"); t.id = "eduStreak"; t.dir = "rtl";
      t.textContent = "🔥 سلسلة التعلّم: " + (s.n === 1 ? "يوم واحد" : s.n === 2 ? "يومان متتاليان" : s.n + (s.n <= 10 ? " أيام متتالية" : " يومًا متتاليًا")) + " — واصل!";
      document.body.appendChild(t); setTimeout(function () { t.remove(); }, 4000);
    } catch (e) {}
  }
  window.EduSub = { native: native, show: show, buy: buy };
  var done = false, busy = false;
  setInterval(async function () {
    var c = client(); if (!c || busy) return; busy = true;
    try {
      var u = (await c.auth.getSession()).data.session;
      if (!u) done = false;
      else if (!done) { restore().catch(function () {}); var r = await c.rpc("edu_my_access"); if (!r.error) { done = true; r.data === false ? show() : streak(); } }
    } finally { busy = false; }
  }, 2500);
})();
