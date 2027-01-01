/* =====================================================================
   Edu — رسالة محبة
   - ولي الأمر: يكتب رسالة لابنه (مجانًا ما دام اشتراكه ساريًا) وتصل في الموعد الذي يحدده.
   - الطالب: تظهر له من حساب Edu الرسمي (علامة زرقاء) بتصميم دافئ مختلف عن الإعلانات،
     ويصله إشعار، ويستطيع الرد بـ «شكراً» فيصل ولي الأمر إشعار.
   ===================================================================== */
(function () {
  'use strict';
  var PRICE = 0;
  var NF = new Intl.NumberFormat('ar-EG', { maximumFractionDigits: 2 });
  var num = function (n) { return NF.format(Number(n) || 0); };
  var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var THEMES = {
    rose: { n: 'وردي', a: '#E0527A', bg: 'linear-gradient(160deg,#FFF1F4,#FFE0E8 55%,#FFD3DE)', ink: '#5A1530', soft: '#FFD9E2' },
    gold: { n: 'ذهبي', a: '#D99000', bg: 'linear-gradient(160deg,#FFFBEA,#FFF0C2 55%,#FFE49A)', ink: '#4D3200', soft: '#FFE9A8' },
    sky: { n: 'سماوي', a: '#2A7DE1', bg: 'linear-gradient(160deg,#F0F7FF,#DCEBFF 55%,#C8DEFF)', ink: '#0F2E63', soft: '#D3E5FF' },
    palm: { n: 'أخضر', a: '#14946F', bg: 'linear-gradient(160deg,#F0FBF6,#D9F3E8 55%,#C3EBD9)', ink: '#0B3D2E', soft: '#CDEFE0' }
  };
  var VERIFIED = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="#1F63E0" d="M12 1.8l2.4 1.7 2.9-.2 1 2.8 2.4 1.7-.6 2.9 1 2.7-2.2 2-.4 2.9-2.9.7-1.8 2.3-2.7-1.2-2.7 1.2-1.8-2.3-2.9-.7-.4-2.9-2.2-2 1-2.7-.6-2.9 2.4-1.7 1-2.8 2.9.2z"/><path d="M8.2 12.2l2.5 2.5 5-5.2" fill="none" stroke="#fff" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  var HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 21s-7.5-4.7-9.6-9.2C.9 8.4 2.7 4.5 6.4 4.5c2 0 3.5 1 4.6 2.6l1 1.4 1-1.4c1.1-1.6 2.6-2.6 4.6-2.6 3.7 0 5.5 3.9 4 7.3C19.5 16.3 12 21 12 21z"/></svg>';

  function ui() { return window.EduDialog || window.EduUI || null; }
  function toast(t, k) { var u = ui(); if (u && u.toast) u.toast(t, k); else if (window.toast) window.toast(t, k); }
  function ask(o) { var u = ui(); if (u && u.confirm) return Promise.resolve(u.confirm(o)); return window.EduMsg.confirm(o.text || o.title, { title: o.title }); }
  function dt(d, opt) { try { return new Date(d).toLocaleString('ar-EG', opt || { weekday: 'long', day: 'numeric', month: 'long', hour: 'numeric', minute: '2-digit' }); } catch (_) { return ''; } }
  function dday(d) { try { return new Date(d).toLocaleDateString('ar-EG', { day: 'numeric', month: 'long', year: 'numeric' }); } catch (_) { return ''; } }

  /* ---------- الأنماط ---------- */
  var CSS = '@import url("https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=Aref+Ruqaa:wght@400;700&display=swap");' +
    /* الرسالة (واجهة مشتركة بين المعاينة والطالب) */
    '.lv-letter{position:relative;border-radius:26px;padding:22px 20px 20px;text-align:right;direction:rtl;overflow:hidden;box-shadow:0 18px 44px rgba(60,20,40,.2),inset 0 0 0 1.5px rgba(255,255,255,.7);font-family:"IBM Plex Sans Arabic",sans-serif}' +
    '.lv-letter::before,.lv-letter::after{content:"";position:absolute;width:150px;height:150px;border-radius:50%;opacity:.35;pointer-events:none}' +
    '.lv-letter::before{top:-60px;left:-50px;background:radial-gradient(circle,var(--lv-soft),transparent 70%)}.lv-letter::after{bottom:-70px;right:-40px;background:radial-gradient(circle,var(--lv-soft),transparent 70%)}' +
    '.lv-from{display:flex;align-items:center;gap:10px;position:relative;z-index:1;padding-bottom:12px;border-bottom:1.5px dashed rgba(0,0,0,.12)}' +
    '.lv-from img{width:42px;height:42px;border-radius:14px;flex:none}' +
    '.lv-from b{display:flex;align-items:center;gap:5px;font-size:16px;font-weight:800;color:#0B1633}.lv-from b span{width:18px;height:18px;display:inline-flex}.lv-from b span svg{width:100%;height:100%}' +
    '.lv-from small{display:block;font-size:12px;color:#55627F;font-weight:600}' +
    '.lv-seal{margin-inline-start:auto;width:38px;height:38px;border-radius:50%;display:grid;place-items:center;color:#fff;flex:none;box-shadow:0 6px 14px rgba(0,0,0,.18)}.lv-seal svg{width:20px;height:20px}' +
    '.lv-t{position:relative;z-index:1;font:700 26px "Aref Ruqaa","Amiri",serif;margin:16px 0 6px;line-height:1.5}' +
    '.lv-b{position:relative;z-index:1;font:400 19px/2.05 "Amiri","IBM Plex Sans Arabic",serif;white-space:pre-line;word-break:break-word;min-height:60px}' +
    '.lv-sig{position:relative;z-index:1;margin-top:16px;text-align:left;font:700 22px "Aref Ruqaa","Amiri",serif}.lv-sig small{display:block;font:500 12px "IBM Plex Sans Arabic",sans-serif;opacity:.65;margin-top:2px}' +
    /* واجهة ولي الأمر */
    '.lv *{box-sizing:border-box;min-width:0}.lv{font-family:"IBM Plex Sans Arabic",sans-serif;color:#0B1633;line-height:1.7}.lv button{font-family:inherit}' +
    '.lv-hero{position:relative;overflow:hidden;border-radius:24px;padding:22px 20px;color:#fff;background:radial-gradient(120% 140% at 100% 0%,#FF7DA0 0%,transparent 55%),radial-gradient(90% 100% at 0% 100%,rgba(255,180,0,.4),transparent 60%),linear-gradient(135deg,#B0264F,#E0527A);box-shadow:0 16px 36px rgba(176,38,79,.28)}' +
    '.lv-hero h2{margin:0 0 4px;font:700 22px "Readex Pro",sans-serif;color:#fff;display:block}.lv-hero p{margin:0;font-size:13.5px;color:#FFE3EB}' +
    '.lv-hero .big{position:absolute;left:-10px;bottom:-22px;width:130px;height:130px;color:rgba(255,255,255,.16);transform:rotate(-14deg)}.lv-hero .big svg{width:100%;height:100%}' +
    '.lv-price{display:inline-flex;align-items:center;gap:6px;margin-top:12px;background:rgba(255,255,255,.2);border:1px solid rgba(255,255,255,.35);border-radius:99px;padding:4px 14px;font-weight:800;font-size:13px}' +
    '.lv-new{display:flex;width:100%;align-items:center;justify-content:center;gap:8px;margin:14px 0;border:0;border-radius:16px;padding:15px;font-weight:800;font-size:16px;cursor:pointer;color:#fff;background:linear-gradient(135deg,#E0527A,#B0264F);box-shadow:0 12px 26px rgba(176,38,79,.3)}' +
    '.lv-new:active{transform:scale(.98)}.lv-new svg{width:20px;height:20px}' +
    '.lv-card{background:#fff;border:1px solid #E3EAF7;border-radius:20px;padding:16px;margin-bottom:12px;box-shadow:0 8px 24px rgba(10,34,96,.05)}' +
    '.lv-card h3{margin:0 0 10px;font:700 16px "Readex Pro",sans-serif;color:#0A2260}' +
    '.lv-note{background:#FFF4DC;border:1px solid #FFE0A0;color:#6B4A00;border-radius:14px;padding:11px 13px;font-size:13px;line-height:1.75;margin-bottom:12px}' +
    '.lv-item{display:flex;gap:12px;align-items:flex-start;padding:12px 0;border-bottom:1px dashed #E3EAF7}.lv-item:last-child{border:0}' +
    '.lv-dot{flex:none;width:42px;height:42px;border-radius:14px;display:grid;place-items:center;color:#fff}.lv-dot svg{width:21px;height:21px}' +
    '.lv-it{flex:1}.lv-it b{display:block;font-size:14.5px}.lv-it p{margin:2px 0 4px;font-size:13px;color:#33405A;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;white-space:pre-line}' +
    '.lv-it small{display:block;color:#5A6785;font-size:12px}' +
    '.lv-st{display:inline-block;margin-top:4px;padding:2px 11px;border-radius:99px;font-size:11.5px;font-weight:800}' +
    '.lv-st.sch{background:#FFF1C9;color:#8A5A00}.lv-st.done{background:#E6F6F0;color:#07745A}.lv-st.love{background:#FFE0E8;color:#B0264F}.lv-st.off{background:#EEF1F7;color:#5A6785}' +
    '.lv-x{margin-top:8px;border:1.5px solid #E3EAF7;background:#fff;border-radius:10px;padding:6px 13px;font-weight:700;font-size:12.5px;color:#B0264F;cursor:pointer}' +
    '.lv-empty{text-align:center;padding:22px 8px;color:#5A6785}.lv-empty i{font-style:normal;font-size:40px;display:block}.lv-empty b{display:block;color:#0A2260;font-size:15px}' +
    /* النموذج */
    '.lv-ov{position:fixed;inset:0;z-index:100010;background:rgba(8,18,48,.55);backdrop-filter:blur(5px);display:flex;align-items:flex-end;justify-content:center;opacity:0;transition:opacity .22s}.lv-ov.in{opacity:1}' +
    '.lv-sh{width:min(100%,560px);max-height:94vh;overflow-y:auto;background:#FBFCFF;border-radius:26px 26px 0 0;padding:18px 16px calc(22px + env(safe-area-inset-bottom,0px));transform:translateY(40px);transition:transform .28s cubic-bezier(.2,.8,.2,1);direction:rtl}.lv-ov.in .lv-sh{transform:none}' +
    '.lv-sh .hd{display:flex;align-items:center;gap:10px;margin-bottom:6px}.lv-sh .hd h3{margin:0;flex:1;font:700 19px "Readex Pro",sans-serif;color:#0A2260}' +
    '.lv-sh .hd button{border:0;background:#EEF2FB;width:36px;height:36px;border-radius:50%;font-size:18px;cursor:pointer;color:#33405A}' +
    '.lv-sh label{display:block;font-size:13.5px;font-weight:800;margin:16px 0 7px;color:#0A2260}.lv-sh label em{font-style:normal;font-weight:500;color:#5A6785;font-size:12px}' +
    '.lv-sh input[type=text],.lv-sh textarea,.lv-sh select,.lv-sh input[type=datetime-local]{width:100%;padding:12px 14px;border-radius:12px;border:1.5px solid #E3EAF7;font:inherit;font-size:15px;background:#fff;color:#0B1633}' +
    '.lv-sh textarea{min-height:150px;resize:vertical;line-height:1.9;font-family:"Amiri","IBM Plex Sans Arabic",serif;font-size:18px}' +
    '.lv-sh input:focus,.lv-sh textarea:focus,.lv-sh select:focus{outline:0;border-color:#E0527A;box-shadow:0 0 0 3px rgba(224,82,122,.15)}' +
    '.lv-chips{display:flex;flex-wrap:wrap;gap:8px}.lv-chip{border:1.5px solid #E3EAF7;background:#fff;border-radius:99px;padding:7px 14px;font-weight:700;font-size:13px;color:#33405A;cursor:pointer}' +
    '.lv-chip.on{background:#B0264F;border-color:#B0264F;color:#fff}.lv-chip.tpl{background:#FFF4F7;border-color:#FFD0DC;color:#B0264F}' +
    '.lv-th{display:flex;gap:10px}.lv-sw{flex:1;border:2px solid transparent;border-radius:14px;padding:10px 4px;text-align:center;font-weight:700;font-size:12.5px;cursor:pointer;color:#33405A}.lv-sw.on{border-color:#0A2260}' +
    '.lv-sw i{display:block;width:26px;height:26px;border-radius:50%;margin:0 auto 4px;box-shadow:0 3px 8px rgba(0,0,0,.2)}' +
    '.lv-sh input.lv-oth,.lv-sh input.lv-nm{margin-top:10px}.lv-sh input.lv-oth{display:none}' +
    '.lvs-later{display:block;margin:14px auto 0;border:0;background:transparent;color:#FFD9E2;font-size:13.5px;font-weight:600;font-family:inherit;text-decoration:underline;cursor:pointer;padding:6px 14px}' +
    '.lv-cnt{text-align:left;font-size:12px;color:#5A6785;margin-top:4px}' +
    '.lv-sum{margin-top:18px;background:#fff;border:1.5px solid #FFD0DC;border-radius:16px;padding:12px 14px;display:grid;gap:6px;font-size:13.5px}.lv-sum div{display:flex;justify-content:space-between}.lv-sum .t{font-weight:800;color:#B0264F;border-top:1px dashed #FFD0DC;padding-top:6px}' +
    '.lv-err{min-height:20px;color:#C0392B;font-size:13px;margin:10px 0 0;font-weight:600}' +
    '.lv-go{width:100%;margin-top:8px;border:0;border-radius:16px;padding:15px;font-weight:800;font-size:16px;color:#fff;cursor:pointer;background:linear-gradient(135deg,#E0527A,#B0264F);box-shadow:0 12px 26px rgba(176,38,79,.3)}.lv-go:disabled{opacity:.6;cursor:wait}' +
    '.lv-pv{margin-top:6px}.lv-pv .lv-letter{box-shadow:0 10px 26px rgba(60,20,40,.14)}.lv-pvl{font-size:12.5px;color:#5A6785;text-align:center;margin:18px 0 8px;font-weight:700}' +
    /* واجهة الطالب: ظرف + رسالة */
    '.lvs-ov{position:fixed;inset:0;z-index:2147482500;display:grid;place-items:center;padding:18px;background:radial-gradient(circle at 50% 30%,rgba(80,20,50,.55),rgba(8,12,30,.78));backdrop-filter:blur(6px);opacity:0;transition:opacity .3s;overflow-y:auto}.lvs-ov.in{opacity:1}' +
    '.lvs-box{width:min(100%,400px);margin:auto;position:relative}' +
    '.lvs-env{text-align:center;color:#fff;cursor:pointer;animation:lvFloat 3s ease-in-out infinite}.lvs-env .e{position:relative;width:210px;height:140px;margin:0 auto 18px;border-radius:14px;background:linear-gradient(160deg,#FFE9EF,#FFC6D5);box-shadow:0 24px 50px rgba(0,0,0,.4)}' +
    '.lvs-env .e::before{content:"";position:absolute;inset:0;border-radius:14px;background:linear-gradient(to bottom right,transparent 49.5%,rgba(176,38,79,.18) 50%) ,linear-gradient(to bottom left,transparent 49.5%,rgba(176,38,79,.18) 50%);}' +
    '.lvs-env .e .h{position:absolute;left:50%;top:50%;width:54px;height:54px;margin:-27px 0 0 -27px;border-radius:50%;display:grid;place-items:center;color:#fff;background:linear-gradient(135deg,#E0527A,#B0264F);box-shadow:0 8px 20px rgba(176,38,79,.5);animation:lvBeat 1.4s ease-in-out infinite}.lvs-env .e .h svg{width:28px;height:28px}' +
    '.lvs-env h3{margin:0;font:700 22px "Readex Pro",sans-serif;color:#fff!important}.lvs-env p{margin:4px 0 0;color:#FFD9E2;font-size:14px}' +
    '.lvs-card{animation:lvUp .7s cubic-bezier(.2,.8,.2,1) both}' +
    '.lvs-acts{display:flex;gap:10px;margin-top:14px}.lvs-acts button{flex:1;border:0;border-radius:15px;padding:13px;font-weight:800;font-size:15px;cursor:pointer;font-family:inherit}' +
    '.lvs-thx{background:linear-gradient(135deg,#E0527A,#B0264F);color:#fff;box-shadow:0 10px 22px rgba(176,38,79,.4)}.lvs-thx:disabled{background:#E6F6F0;color:#07745A;box-shadow:none}.lvs-ok{background:rgba(255,255,255,.92);color:#0A2260}' +
    '.lvs-fl{position:fixed;bottom:-30px;font-size:22px;pointer-events:none;animation:lvRise 4.5s linear forwards;z-index:2147482501}' +
    '.lvs-in{border:1px solid #FFD0DC;border-radius:18px;padding:12px;margin-bottom:10px;display:flex;gap:12px;align-items:center;cursor:pointer;background:linear-gradient(135deg,#FFF6F8,#fff);animation:none}.lvs-in.new{border-color:#E0527A;box-shadow:0 0 0 3px rgba(224,82,122,.12)}' +
    '.lvs-in .ic{flex:none;width:46px;height:46px;border-radius:15px;display:grid;place-items:center;color:#fff;background:linear-gradient(135deg,#E0527A,#B0264F)}.lvs-in .ic svg{width:23px;height:23px}' +
    '.lvs-in b{display:flex;align-items:center;gap:5px;font-size:14.5px;color:#0B1633}.lvs-in b span{width:16px;height:16px;display:inline-flex}.lvs-in b span svg{width:100%;height:100%}.lvs-in p{margin:2px 0 0;font-size:13px;color:#55627F;display:-webkit-box;-webkit-line-clamp:1;-webkit-box-orient:vertical;overflow:hidden}.lvs-in small{font-size:11.5px;color:#8A93AA}' +
    /* قسم «رسائلي» عند الطالب */
    '.lvb{font-family:"IBM Plex Sans Arabic",sans-serif;color:#0B1633;line-height:1.7}.lvb *{box-sizing:border-box;min-width:0}.lvb button{font-family:inherit}' +
    '.lvb-fl{display:flex;gap:8px;flex-wrap:wrap;margin:4px 0 14px}' +
    '.lvb-c{background:#fff;border:1px solid #FFD0DC;border-radius:20px;padding:14px;margin-bottom:12px;box-shadow:0 8px 22px rgba(176,38,79,.06)}.lvb-c.new{border-color:#E0527A;box-shadow:0 0 0 3px rgba(224,82,122,.12)}' +
    '.lvb-top{display:flex;gap:12px;align-items:flex-start;cursor:pointer}.lvb-ic{flex:none;width:46px;height:46px;border-radius:15px;display:grid;place-items:center;color:#fff}.lvb-ic svg{width:23px;height:23px}' +
    '.lvb-tx{flex:1}.lvb-tx b{display:flex;align-items:center;gap:5px;flex-wrap:wrap;font-size:14.5px}.lvb-tx b span.v{width:16px;height:16px;display:inline-flex}.lvb-tx b span.v svg{width:100%;height:100%}' +
    '.lvb-tx p{margin:3px 0 2px;font:400 16px/1.8 "Amiri","IBM Plex Sans Arabic",serif;color:#33405A;display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;white-space:pre-line}.lvb-tx small{font-size:11.5px;color:#8A93AA}' +
    '.lvb-bd{display:inline-block;border-radius:99px;padding:1px 9px;font-size:11px;font-weight:800}.lvb-bd.n{background:#FFE0E8;color:#B0264F}.lvb-bd.k{background:#FFF1C9;color:#8A5A00}' +
    '.lvb-acts{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px;padding-top:10px;border-top:1px dashed #FFD0DC}' +
    '.lvb-b{border:1.5px solid #FFD0DC;background:#fff;border-radius:12px;padding:7px 12px;font-weight:700;font-size:12.5px;color:#B0264F;cursor:pointer}.lvb-b.on{background:#FFF4DC;border-color:#FFE0A0;color:#8A5A00}.lvb-b.d{color:#C0392B;border-color:#F3C9C4}.lvb-b:disabled{opacity:.6;cursor:wait}' +
    '@keyframes lvFloat{50%{transform:translateY(-8px)}}@keyframes lvBeat{50%{transform:scale(1.14)}}@keyframes lvUp{from{opacity:0;transform:translateY(40px) scale(.94)}to{opacity:1;transform:none}}@keyframes lvRise{to{transform:translateY(-110vh) rotate(25deg);opacity:0}}' +
    '@media(prefers-reduced-motion:reduce){.lvs-env,.lvs-card,.lvs-env .e .h{animation:none}.lvs-fl{display:none}}';
  function injectCss() { if (document.getElementById('lv-css')) return; var s = document.createElement('style'); s.id = 'lv-css'; s.textContent = CSS; document.head.appendChild(s); }

  /* ---------- شكل الرسالة (يُستخدم في المعاينة وعند الطالب) ---------- */
  function letterHTML(l) {
    var T = THEMES[l.theme] || THEMES.rose;
    return '<div class="lv-letter" style="background:' + T.bg + ';color:' + T.ink + ';--lv-soft:' + T.soft + '">' +
      '<div class="lv-from"><img src="assets/icon-192.png" alt=""><div><b>Edu <span>' + VERIFIED + '</span></b><small>حساب رسمي · رسالة محبة</small></div><div class="lv-seal" style="background:' + T.a + '">' + HEART + '</div></div>' +
      (l.title ? '<div class="lv-t" style="color:' + T.a + '">' + esc(l.title) + '</div>' : '<div style="height:12px"></div>') +
      '<div class="lv-b">' + esc(l.body || '') + '</div>' +
      '<div class="lv-sig" style="color:' + T.a + '">— ' + esc(l.sender_label || 'ولي أمرك') + '<small>' + esc(l.date || '') + '</small></div></div>';
  }

  /* =====================================================================
     ولي الأمر
     ===================================================================== */
  var P = { ctx: null, list: [], loaded: false, err: false };
  /* صفة المرسل (الختم الذي يراه الطالب) */
  var RELS = ['أبوك', 'أمك', 'عمك', 'عمتك', 'خالك', 'خالتك', 'جدك لأبيك', 'جدتك لأبيك', 'جدك لأمك', 'جدتك لأمك', 'أخوك', 'أختك', 'ولي أمرك'];
  var TPL = [
    ['فخر', 'يا {n}، قرة عيني،\nأريد أن أقول لك ما قد لا أقوله كل يوم: فخري بك لا يوصف. أفخر بجهدك، وبأخلاقك، وبكل مرة تحاول فيها من جديد. أنت أجمل ما في أيامي، وحبي لك أكبر مما تتخيل.'],
    ['قبل اختبار', 'يا {n}،\nثقتي بك أكبر من أي شيء. اجتهادك واضح، والباقي يأتي بتوفيق الله. خذ نفساً عميقاً، وتذكّر أن قيمتك عندي لا تتغير بدرجة ولا بنتيجة. أنا معك في كل الأحوال.'],
    ['شكر', 'يا {n}،\nشكراً لأنك تتعب وتجتهد وتحاول كل يوم. أرى مجهودك حتى حين لا يراه أحد، وأقدّره كثيراً. استمر خطوة بعد خطوة، وسأظل بجانبك أشجعك وأدعو لك.'],
    ['حب', 'يا {n}،\nلا شيء في الدنيا يسعدني مثل رؤيتك تكبر وتتعلم وتضحك. أحبك حباً لا تغيّره الأيام ولا النتائج، ودعائي لك في كل وقت. كن كما أنت، فأنت كافٍ ومحبوب.']
  ];
  function pad(n) { return String(n).padStart(2, '0'); }
  function localISO(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()) + 'T' + pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function atHour(h, nextDay) { var d = new Date(); d.setHours(h, 0, 0, 0); if (nextDay || d.getTime() < Date.now() + 5 * 60000) d.setDate(d.getDate() + 1); return d; }

  function stateOf(x) {
    if (x.status === 'cancelled') return ['off', 'ملغاة · تم استرداد المبلغ'];
    if (x.thanks_at) return ['love', '💗 ردّ عليك بـ«شكراً»'];
    if (x.read_at) return ['done', '👁 قرأها'];
    if (new Date(x.deliver_at).getTime() <= Date.now()) return ['done', '✉️ وصلت'];
    return ['sch', '⏳ مجدولة'];
  }
  function renderParent() {
    var root = P.ctx.root, c = P.ctx;
    var h = '<div class="lv"><div class="lv-hero"><div class="big">' + HEART + '</div><h2>💌 رسالة محبة</h2><p>كلمات صادقة منك تصل ابنك من حساب Edu الرسمي في الوقت الذي تختاره، فتبقى في قلبه طويلاً.</p><span class="lv-price">مجانية ضمن الاشتراك</span></div>' +
      '<button type="button" class="lv-new" id="lv-new">' + HEART + ' اكتب رسالة جديدة</button>';
    if (P.err) h += '<div class="lv-note">⚙️ الخدمة غير مفعّلة بعد في قاعدة البيانات. نفّذ ملف <b>love-letters.sql</b> في Supabase.</div>';
    h += '<div class="lv-card"><h3>رسائلي</h3>' + (P.list.length ? P.list.map(function (x) {
      var T = THEMES[x.theme] || THEMES.rose, st = stateOf(x);
      return '<div class="lv-item"><div class="lv-dot" style="background:' + T.a + '">' + HEART + '</div><div class="lv-it"><b>' + esc(x.title || 'إلى ' + (x.student_name || 'ابنك')) + '</b><p>' + esc(x.body) + '</p><small>إلى ' + esc(x.student_name || 'ابنك') + ' · تصل ' + esc(dt(x.deliver_at)) + '</small><span class="lv-st ' + st[0] + '">' + st[1] + '</span>' +
        (x.status === 'scheduled' && new Date(x.deliver_at).getTime() > Date.now() ? '<div><button type="button" class="lv-x" data-x="' + esc(x.id) + '">إلغاء واسترداد ' + num(x.price) + ' ج.م</button></div>' : '') + '</div></div>';
    }).join('') : '<div class="lv-empty"><i>💝</i><b>لم ترسل رسالة بعد</b>اكتب أول رسالة، فكلمة حب واحدة قد تغيّر يومه كله.</div>') + '</div></div>';
    root.innerHTML = h;
    root.querySelector('#lv-new').onclick = openForm;
    [].forEach.call(root.querySelectorAll('[data-x]'), function (b) {
      b.onclick = async function () {
        if (!(await ask({ title: 'إلغاء الرسالة؟', text: 'لن تصل الرسالة إلى ابنك.', ok: 'إلغاء الرسالة', cancel: 'رجوع', tone: 'danger' }))) return;
        var r = await c.sb.rpc('edu_love_cancel', { p_id: b.dataset.x });
        if (r.error) return toast(/already_delivered/.test(r.error.message) ? 'وصلت الرسالة بالفعل ولا يمكن إلغاؤها' : 'تعذر الإلغاء', 'err');
        toast('تم الإلغاء واسترداد المبلغ', 'ok'); if (c.onSpent) c.onSpent(); loadParent();
      };
    });
  }
  async function loadParent() {
    var r = await P.ctx.sb.rpc('edu_love_sent');
    if (r.error) { P.err = true; P.list = []; } else { P.err = false; P.list = r.data || []; }
    P.loaded = true; renderParent();
  }

  function openForm() {
    var c = P.ctx, kids = c.kids(), ids = Object.keys(kids);
    if (!ids.length) return toast('اربط ابنك أولاً من تبويب «ربط طالب»', 'err');
    var F = { kid: ids[0], rel: 'أبوك', other: '', nm: '', sender: 'أبوك', title: '', body: '', theme: 'rose', when: atHour(20) };
    var ov = document.createElement('div'); ov.className = 'lv-ov';
    function first(n) { return String(n || 'ابني').trim().split(/\s+/)[0]; }
    ov.innerHTML = '<div class="lv lv-sh" role="dialog" aria-modal="true"><div class="hd"><h3>💌 رسالة محبة جديدة</h3><button type="button" data-cl aria-label="إغلاق">✕</button></div>' +
      (ids.length > 1 ? '<label>إلى من؟</label><select id="lv-kid">' + ids.map(function (id) { return '<option value="' + esc(id) + '">' + esc(kids[id]) + '</option>'; }).join('') + '</select>' : '') +
      '<label>تصل منك بصفتك <em>(الختم الذي يراه الطالب)</em></label><div class=\"lv-chips\" id=\"lv-snd\">' + RELS.concat(['أخرى…']).map(function (s, i) { return '<button type=\"button\" class=\"lv-chip' + (i === 0 ? ' on' : '') + '\" data-s=\"' + s + '\">' + s + '</button>'; }).join('') + '</div>' +
      '<input type=\"text\" class=\"lv-oth\" id=\"lv-oth\" maxlength=\"24\" placeholder=\"اكتب صفتك، مثال: زوج عمتك\">' +
      '<input type=\"text\" class=\"lv-nm\" id=\"lv-nm\" maxlength=\"20\" placeholder=\"اسمك (اختياري) — يفيد إن كان له أكثر من عم أو خال\">' +
      '<label>شكل الرسالة</label><div class="lv-th" id="lv-th">' + Object.keys(THEMES).map(function (k) { var T = THEMES[k]; return '<button type="button" class="lv-sw' + (k === 'rose' ? ' on' : '') + '" data-t="' + k + '" style="background:' + T.soft + '"><i style="background:' + T.a + '"></i>' + T.n + '</button>'; }).join('') + '</div>' +
      '<label>عنوان قصير <em>(اختياري)</em></label><input type="text" id="lv-title" maxlength="60" placeholder="مثال: أنا فخور بك">' +
      '<label>رسالتك</label><div class="lv-chips" style="margin-bottom:9px"><span style="font-size:12px;color:#5A6785;align-self:center">ابدأ بفكرة:</span>' + TPL.map(function (t, i) { return '<button type="button" class="lv-chip tpl" data-p="' + i + '">' + t[0] + '</button>'; }).join('') + '</div>' +
      '<textarea id="lv-body" maxlength="600" placeholder="اكتب من قلبك… كلمة تقدير، فخر، أو تشجيع."></textarea><div class="lv-cnt"><span id="lv-c">0</span> / ٦٠٠</div>' +
      '<label>متى تصل إليه؟</label><div class="lv-chips" id="lv-wh"><button type="button" class="lv-chip" data-w="now">الآن</button><button type="button" class="lv-chip on" data-w="night">الليلة ٨ م</button><button type="button" class="lv-chip" data-w="morn">صباح الغد ٧ ص</button><button type="button" class="lv-chip" data-w="cust">وقت آخر</button></div>' +
      '<input type="datetime-local" id="lv-when" style="margin-top:10px;display:none">' +
      '<div class="lv-pvl">هكذا ستظهر لابنك</div><div class="lv-pv" id="lv-pv"></div>' +
      '<div class="lv-sum" style="display:none"><div><span>رسالة محبة</span><b>' + num(PRICE) + ' ج.م</b></div><div><span>رصيدك الحالي</span><b id="lv-bal">—</b></div><div class="t"><span>الرصيد بعد الإرسال</span><b id="lv-aft">—</b></div></div>' +
      '<p class="lv-err" id="lv-e"></p><button type="button" class="lv-go" id="lv-go">أرسل رسالتي ❤️</button></div>';
    document.body.appendChild(ov); requestAnimationFrame(function () { ov.classList.add('in'); });
    var q = function (s) { return ov.querySelector(s); };
    function close() { ov.classList.remove('in'); setTimeout(function () { ov.remove(); }, 230); }
    ov.onclick = function (e) { if (e.target === ov || (e.target.closest && e.target.closest('[data-cl]'))) close(); };
    function bal() { return Number(c.balance()) || 0; }
    function label() { var r = F.rel === 'أخرى…' ? F.other.trim() : F.rel; r = r || 'ولي أمرك'; var n = F.nm.trim(); return (n ? r + ' ' + n : r).slice(0, 40); }
    function pv() {
      q('#lv-pv').innerHTML = letterHTML({ theme: F.theme, title: F.title, body: F.body || 'ستظهر رسالتك هنا أثناء الكتابة…', sender_label: label(), date: dday(F.when) });
      q('#lv-c').textContent = num(F.body.length); q('#lv-bal').textContent = num(bal()) + ' ج.م'; q('#lv-aft').textContent = num(bal() - PRICE) + ' ج.م';
      q('#lv-aft').style.color = bal() - PRICE < 0 ? '#C0392B' : '';
    }
    if (q('#lv-kid')) q('#lv-kid').onchange = function () { F.kid = this.value; };
    [].forEach.call(ov.querySelectorAll('#lv-snd .lv-chip'), function (b) { b.onclick = function () { F.rel = b.dataset.s; [].forEach.call(ov.querySelectorAll('#lv-snd .lv-chip'), function (x) { x.classList.toggle('on', x === b); }); var o = q('#lv-oth'); o.style.display = F.rel === 'أخرى…' ? 'block' : 'none'; if (F.rel === 'أخرى…') o.focus(); pv(); }; });
    q('#lv-oth').oninput = function () { F.other = this.value; pv(); };
    q('#lv-nm').oninput = function () { F.nm = this.value; pv(); };
    [].forEach.call(ov.querySelectorAll('#lv-th .lv-sw'), function (b) { b.onclick = function () { F.theme = b.dataset.t; [].forEach.call(ov.querySelectorAll('#lv-th .lv-sw'), function (x) { x.classList.toggle('on', x === b); }); pv(); }; });
    q('#lv-title').oninput = function () { F.title = this.value; pv(); };
    q('#lv-body').oninput = function () { F.body = this.value; pv(); };
    [].forEach.call(ov.querySelectorAll('[data-p]'), function (b) { b.onclick = function () { var t = TPL[+b.dataset.p][1].replace(/\{n\}/g, first(kids[F.kid])); F.body = t; q('#lv-body').value = t; pv(); }; });
    [].forEach.call(ov.querySelectorAll('#lv-wh .lv-chip'), function (b) {
      b.onclick = function () {
        var w = b.dataset.w; [].forEach.call(ov.querySelectorAll('#lv-wh .lv-chip'), function (x) { x.classList.toggle('on', x === b); });
        var inp = q('#lv-when'); inp.style.display = w === 'cust' ? 'block' : 'none';
        if (w === 'now') F.when = new Date(); else if (w === 'night') F.when = atHour(20); else if (w === 'morn') { F.when = atHour(7, true); }
        else { inp.min = localISO(new Date()); inp.value = localISO(F.when); }
        pv();
      };
    });
    q('#lv-when').onchange = function () { var d = new Date(this.value); if (!isNaN(d)) { F.when = d; pv(); } };
    q('#lv-go').onclick = async function () {
      var e = q('#lv-e'); e.textContent = '';
      if (F.rel === 'أخرى…' && F.other.trim().length < 2) return (e.textContent = 'اكتب صفتك (مثال: زوج عمتك) أو اختر من القائمة');
      F.sender = label();
      if (F.body.trim().length < 10) return (e.textContent = 'اكتب رسالتك (10 أحرف على الأقل)');
      if (F.when.getTime() < Date.now() - 120000) return (e.textContent = 'اختر وقتاً قادماً');
      if (bal() < PRICE) { e.innerHTML = 'رصيدك ' + num(bal()) + ' ج.م وتكلفة الرسالة ' + num(PRICE) + ' ج.م — <a href="#" id="lv-top" style="color:#B0264F;font-weight:800">اشحن محفظتك</a>'; var a = q('#lv-top'); if (a) a.onclick = function (ev) { ev.preventDefault(); close(); if (c.goWallet) c.goWallet(); }; return; }
      var btn = this; btn.disabled = true;
      var r = await c.sb.rpc('edu_love_create', { p_student: F.kid, p_sender: F.sender, p_title: F.title, p_body: F.body, p_theme: F.theme, p_deliver_at: F.when.toISOString() });
      btn.disabled = false;
      if (r.error) { var m = r.error.message || ''; if (/sub(scription)?_required/i.test(m)) { if (window.EduSub) window.EduSub.show(); return (e.textContent = 'رسائل المحبة مجانية للمشتركين — جدّد اشتراكك للإرسال.'); } return (e.textContent = /insufficient/i.test(m) ? 'الرصيد غير كافٍ' : /not_linked/.test(m) ? 'هذا الطالب غير مرتبط بحسابك' : /function|schema cache|does not exist/i.test(m) ? 'الخدمة غير مفعّلة بعد في قاعدة البيانات (love-letters.sql)' : 'تعذر إرسال الرسالة، حاول مرة أخرى'); }
      close(); toast('تم حفظ رسالتك وستصل في موعدها 💌', 'ok'); if (c.onSpent) c.onSpent(); loadParent();
    };
    pv();
  }

  /* =====================================================================
     الطالب
     ===================================================================== */

  /* ---------- حالة الطالب المحلية: احتفاظ / حذف (على هذا الجهاز) ---------- */
  var ST = { uid: null };
  async function uid(sb) {
    if (ST.uid) return ST.uid;
    try { var r = await sb.auth.getSession(); ST.uid = (r.data && r.data.session && r.data.session.user && r.data.session.user.id) || 'anon'; } catch (_) { ST.uid = 'anon'; }
    return ST.uid;
  }
  function stLoad(u) { try { return JSON.parse(localStorage.getItem('edu_love_st_' + u) || '{}') || {}; } catch (_) { return {}; } }
  function stSave(u, o) { try { localStorage.setItem('edu_love_st_' + u, JSON.stringify(o)); } catch (_) { } }
  function notDeleted(S) { return function (x) { return !(S[x.id] && S[x.id].d); }; }

  /* ---------- تنزيل الرسالة كصورة PNG ---------- */
  var PNGC = { rose: ['#FFF1F4', '#FFD3DE'], gold: ['#FFFBEA', '#FFE49A'], sky: ['#F0F7FF', '#C8DEFF'], palm: ['#F0FBF6', '#C3EBD9'] };
  function wrapLines(ctx, text, maxW) {
    var out = [];
    String(text || '').split('\n').forEach(function (par) {
      var line = '';
      par.split(/\s+/).forEach(function (w) { if (!w) return; var t = line ? line + ' ' + w : w; if (ctx.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t; });
      out.push(line);
    });
    return out;
  }
  async function makePNG(l) {
    var T = THEMES[l.theme] || THEMES.rose, G = PNGC[l.theme] || PNGC.rose, W = 1080, pad = 84, lh = 90;
    try { await Promise.all([document.fonts.load('700 56px "Aref Ruqaa"'), document.fonts.load('400 46px "Amiri"')]); } catch (_) { }
    var c = document.createElement('canvas'), ctx = c.getContext('2d');
    c.width = W; ctx.font = '400 46px "Amiri", serif'; ctx.direction = 'rtl';
    var lines = wrapLines(ctx, l.body, W - pad * 2 - 20);
    var titleH = l.title ? 120 : 30, H = 280 + titleH + lines.length * lh + 230;
    c.height = H; ctx = c.getContext('2d'); ctx.direction = 'rtl'; ctx.textAlign = 'right';
    var g = ctx.createLinearGradient(0, 0, W * 0.4, H); g.addColorStop(0, G[0]); g.addColorStop(1, G[1]);
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    /* الرأس */
    var y = 130;
    ctx.fillStyle = '#0B1633'; ctx.font = '800 50px "IBM Plex Sans Arabic", sans-serif'; ctx.fillText('Edu', W - pad - 70, y);
    ctx.fillStyle = '#1F63E0'; ctx.beginPath(); ctx.arc(W - pad - 190, y - 16, 20, 0, 7); ctx.fill();
    ctx.strokeStyle = '#fff'; ctx.lineWidth = 5; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(W - pad - 200, y - 16); ctx.lineTo(W - pad - 192, y - 8); ctx.lineTo(W - pad - 178, y - 25); ctx.stroke();
    ctx.fillStyle = '#55627F'; ctx.font = '600 30px "IBM Plex Sans Arabic", sans-serif'; ctx.fillText('حساب رسمي · رسالة محبة', W - pad - 70, y + 44);
    ctx.fillStyle = T.a; ctx.beginPath(); ctx.arc(pad + 40, y + 6, 40, 0, 7); ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '44px sans-serif'; ctx.textAlign = 'center'; ctx.fillText('♥', pad + 40, y + 22); ctx.textAlign = 'right';
    ctx.strokeStyle = 'rgba(0,0,0,.14)'; ctx.lineWidth = 3; ctx.setLineDash([12, 10]); ctx.beginPath(); ctx.moveTo(pad, y + 90); ctx.lineTo(W - pad, y + 90); ctx.stroke(); ctx.setLineDash([]);
    y += 90 + 40;
    if (l.title) { y += 70; ctx.fillStyle = T.a; ctx.font = '700 58px "Aref Ruqaa", "Amiri", serif'; ctx.fillText(l.title, W - pad, y); y += 40; }
    ctx.fillStyle = T.ink; ctx.font = '400 46px "Amiri", serif';
    lines.forEach(function (ln) { y += lh; ctx.fillText(ln, W - pad, y); });
    y += 120; ctx.textAlign = 'left'; ctx.fillStyle = T.a; ctx.font = '700 54px "Aref Ruqaa", "Amiri", serif'; ctx.fillText('— ' + (l.sender_label || 'ولي أمرك'), pad, y);
    ctx.fillStyle = T.ink; ctx.globalAlpha = .65; ctx.font = '500 28px "IBM Plex Sans Arabic", sans-serif'; ctx.fillText(dday(l.deliver_at), pad, y + 46); ctx.globalAlpha = 1;
    return new Promise(function (res) { c.toBlob(res, 'image/png'); });
  }
  async function downloadLetter(l) {
    var b = await makePNG(l); if (!b) throw new Error('png');
    var a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'edu-love-letter.png';
    document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  }

  var SQ = { busy: false, shown: {} };
  function hearts() {
    for (var i = 0; i < 14; i++) (function (i) {
      setTimeout(function () { var s = document.createElement('span'); s.className = 'lvs-fl'; s.textContent = ['💗', '💖', '💕', '❤️', '✨'][i % 5]; s.style.left = Math.random() * 92 + '%'; s.style.fontSize = 16 + Math.random() * 20 + 'px'; document.body.appendChild(s); setTimeout(function () { s.remove(); }, 4600); }, i * 140);
    })(i);
  }
  function viewLetter(sb, l, opt) {
    injectCss(); opt = opt || {};
    var ov = document.createElement('div'); ov.className = 'lvs-ov'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true');
    var box = document.createElement('div'); box.className = 'lvs-box'; ov.appendChild(box);
    document.body.appendChild(ov); requestAnimationFrame(function () { ov.classList.add('in'); });
    var closed = false, opened = !!opt.noEnvelope, done = opt.onClose || function () { };
    function close() { if (closed) return; closed = true; ov.classList.remove('in'); setTimeout(function () { ov.remove(); done(); }, 300); }
    function open() {
      opened = true; hearts();
      box.innerHTML = '<div class="lvs-card">' + letterHTML({ theme: l.theme, title: l.title, body: l.body, sender_label: l.sender_label, date: dday(l.deliver_at) }) +
        '<div class="lvs-acts"><button type="button" class="lvs-thx" id="lvs-t"' + (l.thanks_at ? ' disabled' : '') + '>' + (l.thanks_at ? 'وصل ردّك ✓' : '💗 شكراً، أحبك') + '</button><button type="button" class="lvs-ok" id="lvs-c">حسناً</button></div></div>';
      box.querySelector('#lvs-c').onclick = close;
      var t = box.querySelector('#lvs-t');
      t.onclick = async function () { t.disabled = true; var r = await sb.rpc('edu_love_thanks', { p_id: l.id }); if (r.error) { t.disabled = false; return toast('تعذر الإرسال', 'err'); } l.thanks_at = new Date().toISOString(); t.textContent = 'وصل ردّك ✓'; hearts(); };
      sb.rpc('edu_love_seen', { p_id: l.id }); l.read_at = l.read_at || new Date().toISOString();
    }
    ov.onclick = function (e) { if (e.target === ov && opened) close(); };   /* الظرف لا يُغلق بالضغط خارجه: يبقى حتى يفتحه الطالب أو يختار «لاحقاً» */
    if (opt.noEnvelope) open();
    else {
      box.innerHTML = '<div class="lvs-env" id="lvs-e"><div class="e"><div class="h">' + HEART + '</div></div><h3>وصلتك رسالة محبة 💌</h3><p>من ' + esc(l.sender_label || 'ولي أمرك') + ' · اضغط لفتحها</p></div><button type="button" class="lvs-later" id="lvs-l">لاحقاً</button>';
      box.querySelector('#lvs-e').onclick = open;
      box.querySelector('#lvs-l').onclick = close;     /* تظل غير مقروءة وتعود له عند الدخول التالي */
    }
  }
  async function check(sb, opts) {
    opts = opts || {};
    if (SQ.busy || (opts.blocked && opts.blocked())) return;
    SQ.busy = true;
    var keep = false;
    try {
      var r = await sb.rpc('edu_love_mine');
      if (r.error || !r.data) return;
      var U = await uid(sb), S = stLoad(U), visible = r.data.filter(notDeleted(S));
      var unread = visible.filter(function (x) { return !x.read_at; });
      if (opts.onCount) { try { opts.onCount(unread.length); } catch (_) { } }
      /* تبقى الرسالة تظهر حتى يفتحها الطالب فعلاً (read_at)، مهما مرّ من وقت منذ موعدها */
      var fresh = unread.filter(function (x) { return !SQ.shown[x.id]; });
      if (!fresh.length) return;
      var l = fresh[fresh.length - 1]; SQ.shown[l.id] = 1;       /* الأقدم أولاً */
      keep = true;                                                /* يبقى busy حتى تُغلق الرسالة */
      viewLetter(sb, l, { onClose: function () { SQ.busy = false; setTimeout(function () { check(sb, opts); }, 500); } });
    } catch (e) { } finally { if (!keep) SQ.busy = false; }
  }
  async function inbox(sb, host, opts) {
    opts = opts || {}; injectCss(); if (!host) return 0;
    var r = await sb.rpc('edu_love_mine');
    if (r.error || !(r.data || []).length) { host.innerHTML = ''; return 0; }
    var S = stLoad(await uid(sb)), L = r.data.filter(notDeleted(S));
    if (!L.length) { host.innerHTML = ''; return 0; }
    host.innerHTML = L.slice(0, 3).map(function (l, i) {
      return '<div class="lvs-in' + (l.read_at ? '' : ' new') + '" data-i="' + i + '" role="button" tabindex="0"><div class="ic">' + HEART + '</div><div style="flex:1;min-width:0"><b>رسالة محبة من ' + esc(l.sender_label) + ' <span>' + VERIFIED + '</span></b><p>' + esc(l.title || l.body) + '</p><small>' + esc(dt(l.deliver_at)) + '</small></div></div>';
    }).join('') + (opts.all ? '<button type="button" class="lv-x" id="lvs-all" style="width:100%;margin:0 0 10px;padding:10px">💌 كل رسائل المحبة (' + num(L.length) + ')</button>' : '');
    [].forEach.call(host.querySelectorAll('.lvs-in'), function (el) { el.onclick = function () { viewLetter(sb, L[+el.dataset.i], { noEnvelope: true, onClose: function () { inbox(sb, host, opts); } }); }; });
    var all = host.querySelector('#lvs-all'); if (all) all.onclick = opts.all;
    return L.length;
  }

  /* قسم «رسائلي»: كل رسائل المحبة محفوظة هنا؛ فتح، احتفاظ، تنزيل، حذف */
  async function section(sb, root) {
    injectCss(); if (!root) return;
    var U = await uid(sb), filter = section.f || 'all';
    root.innerHTML = '<div class="lvb"><div class="lv-empty"><i>💌</i>جارٍ التحميل…</div></div>';
    var r = await sb.rpc('edu_love_mine');
    if (r.error) { root.innerHTML = '<div class="lvb"><div class="lv-note">تعذر تحميل رسائل المحبة الآن، حاول مرة أخرى بعد قليل.</div></div>'; return; }
    var S = stLoad(U), L = (r.data || []).filter(notDeleted(S)).sort(function (a, b) { return new Date(b.deliver_at) - new Date(a.deliver_at); });
    function kept(l) { return !!(S[l.id] && S[l.id].k); }
    function paint() {
      var nNew = L.filter(function (l) { return !l.read_at; }).length, nKept = L.filter(kept).length;
      var vis = L.filter(function (l) { return filter === 'kept' ? kept(l) : filter === 'new' ? !l.read_at : true; });
      var fl = [['all', 'الكل (' + num(L.length) + ')'], ['new', 'غير مقروءة (' + num(nNew) + ')'], ['kept', '⭐ محفوظة (' + num(nKept) + ')']];
      var h = '<div class="lvb"><div class="lvb-fl">' + fl.map(function (f) { return '<button type="button" class="lv-chip' + (filter === f[0] ? ' on' : '') + '" data-f="' + f[0] + '">' + f[1] + '</button>'; }).join('') + '</div>';
      h += vis.length ? vis.map(function (l) {
        var T = THEMES[l.theme] || THEMES.rose, k = kept(l);
        return '<div class="lvb-c' + (l.read_at ? '' : ' new') + '" data-id="' + esc(l.id) + '"><div class="lvb-top" data-a="open"><div class="lvb-ic" style="background:' + T.a + '">' + HEART + '</div><div class="lvb-tx"><b>رسالة محبة من ' + esc(l.sender_label || 'ولي أمرك') + ' <span class="v">' + VERIFIED + '</span>' + (l.read_at ? '' : '<span class="lvb-bd n">جديدة</span>') + (k ? '<span class="lvb-bd k">⭐ محفوظة</span>' : '') + '</b><p>' + esc(l.title || l.body) + '</p><small>' + esc(dt(l.deliver_at)) + '</small></div></div>' +
          '<div class="lvb-acts"><button type="button" class="lvb-b" data-a="open">💌 فتح</button><button type="button" class="lvb-b' + (k ? ' on' : '') + '" data-a="keep">' + (k ? '⭐ إلغاء الاحتفاظ' : '☆ احتفاظ') + '</button><button type="button" class="lvb-b" data-a="dl">⬇ تنزيل</button><button type="button" class="lvb-b d" data-a="del">🗑 حذف</button></div></div>';
      }).join('') : '<div class="lv-empty"><i>' + (L.length ? '🔎' : '💝') + '</i><b>' + (L.length ? 'لا توجد رسائل في هذا التصنيف' : 'لا توجد رسائل محبة بعد') + '</b>' + (L.length ? '' : 'عندما يرسل لك أحد أهلك رسالة محبة ستصلك وتُحفظ هنا.') + '</div>';
      root.innerHTML = h + '</div>';
    }
    root.onclick = async function (e) {
      var f = e.target.closest && e.target.closest('[data-f]');
      if (f) { filter = section.f = f.dataset.f; return paint(); }
      var a = e.target.closest && e.target.closest('[data-a]'), card = e.target.closest && e.target.closest('[data-id]');
      if (!a || !card) return;
      var l = L.filter(function (x) { return String(x.id) === card.dataset.id; })[0]; if (!l) return;
      var act = a.dataset.a;
      if (act === 'open') return viewLetter(sb, l, { noEnvelope: true, onClose: function () { window.dispatchEvent(new Event('edu-push')); section(sb, root); } });
      if (act === 'keep') { S[l.id] = S[l.id] || {}; S[l.id].k = S[l.id].k ? 0 : 1; stSave(U, S); toast(S[l.id].k ? 'تم الاحتفاظ بالرسالة ⭐' : 'أُلغي الاحتفاظ', 'ok'); return paint(); }
      if (act === 'dl') { a.disabled = true; try { await downloadLetter(l); toast('تم تنزيل الرسالة كصورة', 'ok'); } catch (_) { toast('تعذر تنزيل الرسالة', 'err'); } a.disabled = false; return; }
      if (act === 'del') {
        if (!(await ask({ title: 'حذف الرسالة؟', text: kept(l) ? 'هذه الرسالة محفوظة عندك، وسيتم حذفها من قائمتك نهائياً.' : 'ستُحذف الرسالة من قائمتك. يمكنك تنزيلها أولاً إن أردت الاحتفاظ بنسخة.', ok: 'حذف', cancel: 'رجوع', tone: 'danger' }))) return;
        S[l.id] = { d: 1 }; stSave(U, S); if (!l.read_at) { try { sb.rpc('edu_love_seen', { p_id: l.id }); } catch (_) { } }
        L = L.filter(function (x) { return x !== l; }); toast('تم حذف الرسالة', 'ok'); window.dispatchEvent(new Event('edu-push')); return paint();
      }
    };
    paint();
  }

  window.LoveLetters = {
    price: PRICE,
    /* ولي الأمر: ctx = {sb, root, kids:()=>({id:name}), balance:()=>number, onSpent, goWallet} */
    parent: function (ctx) { injectCss(); P.ctx = ctx; renderParent(); loadParent(); },
    check: check, inbox: inbox, box: section
  };
})();
