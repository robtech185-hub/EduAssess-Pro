/* أرباح المعلم من الكتب والكورسات + طلب سحب الأرباح — EduEarnings.mount(hostEl) */
(function(){
  'use strict';
  var IMG='assets/brand/icons/';
  var METHODS={vodafone_cash:'فودافون كاش',instapay:'إنستا باي',bank:'تحويل بنكي',other:'وسيلة أخرى'};
  var RATE=0.5; /* نسبة المعلم من كل عملية بيع (كتب وكورسات) — مطابقة لقاعدة البيانات */
  var PRICES=[50,100,200,300,500,1000];
  var ST={pending:['قيد المراجعة','#8A5A00','#FFF1C9'],paid:['تم التحويل','#0E9F7E','#DDF0E6'],rejected:['مرفوض — أُعيد المبلغ','#D6453D','#FBEAE7']};
  function sb(){return window.sbClient||window.sb}
  function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]})}
  function n(v){return Number(v)||0}
  function money(v){return new Intl.NumberFormat('en-US',{minimumFractionDigits:0,maximumFractionDigits:2}).format(n(v))}
  function dt(d){try{return new Date(d).toLocaleDateString('ar-EG-u-nu-latn',{day:'numeric',month:'short',year:'numeric'})}catch(e){return''}}
  function countUp(el,to){var t0=null,dur=1100;function f(ts){if(!t0)t0=ts;var p=Math.min(1,(ts-t0)/dur),e=1-Math.pow(1-p,3);el.textContent=money(to*e);if(p<1)requestAnimationFrame(f);else el.textContent=money(to)}requestAnimationFrame(f)}
  var css=document.createElement('style');
  css.textContent=
  '.ern{--g1:#FFD15C;--g2:#FFB400;--nv:#0A2260;--ok:#0E9F7E;display:grid;gap:14px;font-family:inherit}'+
  '.ern *{box-sizing:border-box}'+
  '.ern-head{display:flex;align-items:center;gap:12px;margin:4px 2px 2px}.ern-head i{width:46px;height:46px;border-radius:15px;display:grid;place-items:center;background:linear-gradient(135deg,#FFD15C,#FFB400);box-shadow:0 8px 18px rgba(255,180,0,.35)}.ern-head i img{width:28px;height:28px;object-fit:contain}.ern-head h2{margin:0!important;font-size:21px!important;font-weight:800}.ern-head p{margin:2px 0 0;font-size:13px;color:#55627F}'+
  /* البطاقة الرئيسية */
  '.ern-hero{position:relative;overflow:hidden;border-radius:28px;padding:22px 20px 18px;color:#fff;background:radial-gradient(120% 140% at 100% 0%,#2D7BFF 0%,rgba(45,123,255,0) 55%),radial-gradient(90% 100% at 0% 100%,rgba(255,180,0,.42) 0%,rgba(255,180,0,0) 60%),linear-gradient(135deg,#071A4A,#0E3290 60%,#123C9C);box-shadow:0 22px 44px rgba(10,34,96,.34),inset 0 1px 0 rgba(255,255,255,.22)}'+
  '.ern-hero::before{content:"";position:absolute;inset:-40% auto auto -18%;width:300px;height:300px;border-radius:50%;border:1px solid rgba(255,255,255,.14);box-shadow:0 0 0 38px rgba(255,255,255,.04),0 0 0 80px rgba(255,255,255,.03);pointer-events:none}'+
  '.ern-hero::after{content:"";position:absolute;top:0;bottom:0;width:55%;left:-80%;background:linear-gradient(100deg,transparent,rgba(255,255,255,.14),transparent);transform:skewX(-18deg);animation:ernSh 6s ease-in-out infinite;pointer-events:none}@keyframes ernSh{0%,55%{left:-80%}100%{left:140%}}'+
  '.ern-top{position:relative;z-index:1;display:flex;align-items:center;gap:12px}.ern-top img{width:82px;height:82px;object-fit:contain;flex:none;filter:drop-shadow(0 12px 16px rgba(0,0,0,.4))}'+
  '.ern-lb{font-size:13px;color:#C9D6F6;font-weight:600}.ern-big{display:flex;align-items:baseline;gap:8px;direction:ltr;justify-content:flex-end;line-height:1.1;margin-top:4px}.ern-big b{font:800 46px "Readex Pro",sans-serif;color:#FFD15C;text-shadow:0 4px 16px rgba(0,0,0,.28);font-variant-numeric:tabular-nums;letter-spacing:-.5px}.ern-big small{font:700 16px "IBM Plex Sans Arabic";color:#fff;opacity:.9}'+
  '.ern-top>div{flex:1;min-width:0}'+
  '.ern-bar{position:relative;z-index:1;display:flex;height:10px;border-radius:10px;overflow:hidden;background:rgba(255,255,255,.14);margin:16px 0 8px}.ern-bar i{display:block;height:100%;transition:width .9s cubic-bezier(.2,.8,.2,1)}.ern-bar .c{background:linear-gradient(90deg,#6AA6FF,#9CC3FF)}.ern-bar .b{background:linear-gradient(90deg,#FFD15C,#FFB400)}'+
  '.ern-split{position:relative;z-index:1;display:grid;grid-template-columns:1fr 1fr;gap:10px}.ern-split>div{background:rgba(255,255,255,.1);border:1px solid rgba(255,255,255,.18);border-radius:18px;padding:10px 12px;display:flex;gap:10px;align-items:center;backdrop-filter:blur(8px);-webkit-backdrop-filter:blur(8px);min-width:0}'+
  '.ern-split img{width:34px;height:34px;object-fit:contain;flex:none}.ern-split section{min-width:0}.ern-split b{display:block;font:800 17px "Readex Pro";line-height:1.35;direction:ltr;text-align:right;white-space:nowrap}.ern-split span{display:block;font-size:11.5px;color:#C9D6F6;line-height:1.5}'+
  '.ern-dot{display:inline-block;width:8px;height:8px;border-radius:50%;margin-inline-end:5px}'+
  /* السحب */
  '.ern-wd{position:relative;overflow:hidden;background:#fff;border:1.5px solid #E1E8F6;border-radius:24px;padding:16px;box-shadow:0 10px 30px rgba(10,34,96,.06)}'+
  '.ern-wd-r{display:flex;align-items:center;gap:12px}.ern-wd .t{flex:1;min-width:0}.ern-wd .t span{font-size:12.5px;color:#55627F;font-weight:600}.ern-wd .t b{display:block;font:800 28px "Readex Pro";color:#0E9F7E;line-height:1.3;direction:ltr;text-align:right}.ern-wd .t b small{font:700 14px "IBM Plex Sans Arabic";margin-inline-start:6px}'+
  '.ern-btn{border:0;border-radius:16px;padding:14px 18px;font:800 15px "IBM Plex Sans Arabic";cursor:pointer;color:#2B1D00;background:linear-gradient(135deg,#FFD15C,#FFB400);box-shadow:0 10px 22px rgba(255,180,0,.35);display:inline-flex;align-items:center;gap:8px;white-space:nowrap;transition:.2s}.ern-btn:hover{transform:translateY(-1px)}'+
  '.ern-btn:disabled{opacity:.5;cursor:not-allowed;box-shadow:none;transform:none}'+
  '.ern-prog{margin-top:14px}.ern-prog .tr{height:9px;border-radius:9px;background:#EDF1F8;overflow:hidden}.ern-prog .tr i{display:block;height:100%;border-radius:9px;background:linear-gradient(90deg,#FFB400,#FFD15C);transition:width .9s cubic-bezier(.2,.8,.2,1)}.ern-prog p{margin:7px 0 0;font-size:12.5px;color:#55627F;display:flex;gap:6px;align-items:center}.ern-prog p img{width:20px;height:20px}'+
  '.ern-note{display:flex;gap:10px;align-items:flex-start;background:#FFF8E5;border:1px solid #FFE3A3;color:#6B4A00;border-radius:16px;padding:11px 13px;font-size:12.8px;line-height:1.7}.ern-note img{width:24px;height:24px;flex:none}'+
  /* مؤشرات */
  '.ern-mini{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}.ern-mini>div{background:#fff;border:1.5px solid #E1E8F6;border-radius:20px;padding:12px 6px;text-align:center;box-shadow:0 6px 18px rgba(10,34,96,.05)}.ern-mini .ic{width:34px;height:34px;border-radius:12px;margin:0 auto 6px;display:grid;place-items:center}.ern-mini .ic svg{width:18px;height:18px}.ern-mini b{display:block;font:800 17px "Readex Pro";color:#0A2260;direction:ltr}.ern-mini span{font-size:11.5px;color:#55627F}'+
  '.ern-mini .a{background:#E4F6EF;color:#0E9F7E}.ern-mini .b{background:#FFF1D2;color:#B87A00}.ern-mini .c{background:#E8EEFF;color:#1F63E0}'+
  /* البطاقات */
  '.ern-card{background:#fff;border:1.5px solid #E1E8F6;border-radius:24px;padding:18px;box-shadow:0 10px 30px rgba(10,34,96,.06)}.ern-card h3{display:flex;align-items:center;gap:10px;margin:0 0 12px!important;font-size:17px!important;font-weight:800}.ern-card h3 img{width:30px;height:30px;object-fit:contain}.ern-card h3 em{margin-inline-start:auto;font-style:normal;font-size:11.5px;font-weight:700;color:#55627F;background:#F1F4FB;border-radius:99px;padding:3px 11px}'+
  /* أسعار الأرباح */
  '.ern-pr{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-bottom:14px}.ern-pr>div{display:flex;align-items:center;gap:12px;border-radius:20px;padding:12px;border:1.5px solid #FFE3A3;background:linear-gradient(135deg,#FFF9E6,#fff)}'+
  '.ern-ring{flex:none;width:58px;height:58px;border-radius:50%;display:grid;place-items:center;background:conic-gradient(#FFB400 calc(var(--p)*1%),#F1E7C8 0);position:relative}.ern-ring::before{content:"";position:absolute;inset:6px;border-radius:50%;background:#fff}.ern-ring b{position:relative;font:800 14px "Readex Pro";color:#8A5A00;direction:ltr}'+
  '.ern-pr strong{display:block;font-size:14px;color:#0A2260}.ern-pr div div span{font-size:11.5px;color:#55627F;line-height:1.5;display:block}'+
  '.ern-tb{width:100%;border-collapse:separate;border-spacing:0;font-size:13.5px;border:1.5px solid #EDF1F8;border-radius:18px;overflow:hidden}.ern-tb th{font-size:12px;color:#55627F;font-weight:700;text-align:start;padding:10px 12px;background:#F6F8FD}.ern-tb td{padding:11px 12px;border-top:1px solid #EDF1F8;direction:rtl}.ern-tb td:first-child{font-weight:700;color:#0A2260}.ern-tb td:last-child{color:#0E9F7E;font-weight:800}.ern-tb tbody tr:nth-child(even) td{background:#FBFCFF}'+
  '.ern-calc{display:flex;align-items:center;gap:10px;flex-wrap:wrap;background:linear-gradient(135deg,#0A2260,#123C9C);border-radius:20px;padding:12px 14px;margin-top:14px;color:#fff}.ern-calc label{font-size:13px;font-weight:700;white-space:nowrap}.ern-calc input{flex:1 1 130px;min-width:0;border:0;border-radius:14px;padding:11px;font:700 15px "IBM Plex Sans Arabic";background:#fff;color:#0A2260;direction:ltr;text-align:center}.ern-calc input:focus{outline:3px solid rgba(255,209,92,.55)}.ern-calc output{font:800 16px "Readex Pro";color:#FFD15C;white-space:nowrap;min-width:90px;text-align:center}'+
  '.ern-fine{margin:12px 0 0;font-size:12.5px;color:#55627F;line-height:1.8}'+
  /* السجلات */
  '.ern-row{display:flex;align-items:center;gap:12px;padding:12px 2px;border-bottom:1px dashed #E1E8F6;font-size:14px}.ern-row:last-child{border:0}.ern-row .ri{width:42px;height:42px;border-radius:14px;display:grid;place-items:center;flex:none}.ern-row .ri svg{width:21px;height:21px}.ern-row .rm{flex:1;min-width:0}.ern-row .rm b{display:block}.ern-row .rm small{display:block;color:#55627F;font-size:12px;overflow:hidden;text-overflow:ellipsis}.ern-row .ra{font-weight:800;direction:ltr;white-space:nowrap}'+
  '.ern-tag{display:inline-block;padding:3px 11px;border-radius:99px;font-size:11.5px;font-weight:800;white-space:nowrap}'+
  '.ern-empty{text-align:center;color:#55627F;padding:22px 10px;font-size:13.5px;line-height:1.9}.ern-empty img{width:54px;height:54px;object-fit:contain;display:block;margin:0 auto 6px;opacity:.85}'+
  '@media(max-width:360px){.ern-big b{font-size:36px}.ern-pr{grid-template-columns:1fr}}@media(prefers-reduced-motion:reduce){.ern-hero::after{animation:none}}'+
  '.wd-sheet label{display:block;text-align:start;font-size:13px;font-weight:700;margin:10px 0 5px;color:#0A2260}.wd-sheet select,.wd-sheet input{box-sizing:border-box;width:100%;margin:0;padding:12px;border-radius:12px;border:2px solid #E1E8F6;font:600 15px "IBM Plex Sans Arabic";background:#F7F9FF;text-align:start}'+
  '.wd-sheet input:focus,.wd-sheet select:focus{outline:0;border-color:#1F63E0;background:#fff}';
  document.head.appendChild(css);

  function sheet(S){
    return new Promise(function(res){
      var bk=document.createElement('div');bk.className='edlg-bk';
      bk.innerHTML='<div class="edlg wd-sheet" role="dialog" aria-modal="true"><div class="em"><img src="'+IMG+'icon-trophy.png" alt=""></div><h3>سحب الأرباح</h3><p style="margin-bottom:6px">المتاح للسحب: <b>'+money(S.available)+' ج.م</b> — الحد الأدنى '+money(S.min_withdraw||50)+' ج.م</p>'+
      '<label>المبلغ (ج.م)</label><input id="wd-a" type="number" inputmode="decimal" min="'+(S.min_withdraw||50)+'" max="'+S.available+'" step="0.01" placeholder="مثال: 200" dir="ltr">'+
      '<label>وسيلة استلام الأرباح</label><select id="wd-m"><option value="vodafone_cash">فودافون كاش</option><option value="instapay">إنستا باي</option><option value="bank">تحويل بنكي</option><option value="other">وسيلة أخرى</option></select>'+
      '<label>رقم المحفظة / الحساب</label><input id="wd-c" dir="ltr" placeholder="01xxxxxxxxx أو IBAN" autocomplete="off">'+
      '<label>اسم صاحب الحساب</label><input id="wd-n" maxlength="100" placeholder="الاسم كما يظهر في الحساب">'+
      '<p id="wd-e" style="color:#D6453D;margin:10px 0 0;font-size:13px;min-height:18px"></p>'+
      '<div class="bt" style="margin-top:6px"><button class="b-ok" id="wd-go" type="button">إرسال طلب السحب</button><button class="b-no" id="wd-x" type="button">إلغاء</button></div></div>';
      document.body.appendChild(bk);var box=bk.firstChild;
      function close(v){box.classList.add('out');setTimeout(function(){bk.remove();res(v)},170)}
      bk.querySelector('#wd-x').onclick=function(){close(null)};
      bk.addEventListener('mousedown',function(e){if(e.target===bk)close(null)});
      bk.querySelector('#wd-go').onclick=function(){
        var a=n(bk.querySelector('#wd-a').value),acc=bk.querySelector('#wd-c').value.trim(),nm=bk.querySelector('#wd-n').value.trim(),er=bk.querySelector('#wd-e');
        if(a<(S.min_withdraw||50))return er.textContent='أقل مبلغ للسحب '+money(S.min_withdraw||50)+' ج.م';
        if(a>S.available)return er.textContent='المبلغ أكبر من المتاح للسحب.';
        if(acc.length<4)return er.textContent='اكتب رقم المحفظة أو الحساب بشكل صحيح.';
        if(nm.length<3)return er.textContent='اكتب اسم صاحب الحساب.';
        close({amount:a,method:bk.querySelector('#wd-m').value,account:acc,name:nm});
      };
      bk.querySelector('#wd-a').focus();
    });
  }
  function errText(e){var m=(e&&e.message)||'';
    if(/pending_exists/.test(m))return 'لديك طلب سحب قيد المراجعة بالفعل. انتظر اكتماله ثم قدّم طلبًا جديدًا.';
    if(/insufficient_earnings/.test(m))return 'المبلغ أكبر من أرباحك المتاحة للسحب.';
    if(/amount_too_small/.test(m))return 'المبلغ أقل من الحد الأدنى للسحب.';
    if(/function .* does not exist|schema cache|PGRST202/i.test(m))return 'ميزة السحب غير مفعّلة بعد. شغّل ملف edu_teacher_earnings.sql في Supabase.';
    return m||'تعذر إتمام العملية.'}

  var SV={
    dn:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v12"/><path d="M6 11l6 6 6-6"/><path d="M5 21h14"/></svg>',
    up:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20V8"/><path d="M6 13l6-6 6 6"/><path d="M5 3h14"/></svg>',
    cl:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></svg>',
    ck:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg>',
    bag:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><path d="M3 6h18"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>',
    bk:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>',
    cr:'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 10L12 5 2 10l10 5 10-5z"/><path d="M6 12v5c3 2 9 2 12 0v-5"/></svg>'};
  async function mount(host){
    if(!host)return;
    host.innerHTML='<div class="ern"><div class="ern-card ern-empty">جارٍ تحميل أرباحك…</div></div>';
    var c=sb(),r=await c.rpc('edu_teacher_earnings_summary');
    if(r.error){host.innerHTML='<div class="ern"><div class="ern-card ern-empty">'+esc(errText(r.error))+'</div></div>';return}
    var S=r.data||{};S.available=n(S.available);
    var uid=(await c.auth.getUser()).data.user.id;
    var q=await Promise.all([
      c.from('edu_withdrawal_requests').select('id,amount,method,account,status,admin_note,created_at').eq('teacher_id',uid).order('created_at',{ascending:false}).limit(30),
      c.from('edu_product_sales').select('product_type,seller_amount,created_at,status').eq('seller_id',uid).eq('status','paid').order('created_at',{ascending:false}).limit(12)]);
    var W=q[0].data||[],L=q[1].data||[];
    var pend=n(S.pending)>0,min=S.min_withdraw||50,tot=n(S.total_earned),cp=tot>0?Math.round(n(S.courses_earned)/tot*100):0,bp=tot>0?100-cp:0;
    var pr=Math.round(RATE*100),short=Math.max(0,min-S.available),pg=Math.min(100,Math.round(S.available/min*100));
    host.innerHTML='<div class="ern">'+
     '<div class="ern-head"><i><img src="'+IMG+'icon-trophy.png" alt=""></i><div><h2>أرباحي</h2><p>أرباح الكتب والكورسات وسحبها</p></div></div>'+
     '<div class="ern-hero"><div class="ern-top"><img src="'+IMG+'icon-trophy.png" alt=""><div><div class="ern-lb">إجمالي أرباحك من الكتب والكورسات</div><div class="ern-big"><small>ج.م</small><b id="ern-tot">0</b></div></div></div>'+
     '<div class="ern-bar" aria-hidden="true"><i class="c" style="width:'+cp+'%"></i><i class="b" style="width:'+bp+'%"></i></div>'+
     '<div class="ern-split"><div><img src="'+IMG+'icon-subject-language.png" alt=""><section><b>'+money(S.courses_earned)+' ج.م</b><span><i class="ern-dot" style="background:#9CC3FF"></i>الكورسات · '+n(S.courses_sales)+' بيع</span></section></div>'+
     '<div><img src="'+IMG+'icon-book.png" alt=""><section><b>'+money(S.books_earned)+' ج.م</b><span><i class="ern-dot" style="background:#FFD15C"></i>الكتب · '+n(S.books_sales)+' بيع</span></section></div></div></div>'+
     '<div class="ern-wd"><div class="ern-wd-r"><div class="t"><span>المتاح للسحب الآن</span><b>'+money(S.available)+'<small>ج.م</small></b></div><button class="ern-btn" id="ern-wd" type="button"'+((S.available<min||pend)?' disabled':'')+'><img src="'+IMG+'icon-medal.png" alt="" width="22" height="22">سحب الأرباح</button></div>'+
     (pend?'<div class="ern-note" style="margin-top:12px"><img src="'+IMG+'icon-shield-check.svg" alt=""><span>لديك طلب سحب بقيمة '+money(S.pending)+' ج.م قيد المراجعة، وسيصلك المبلغ بعد تأكيد الإدارة.</span></div>':
      (S.available<min?'<div class="ern-prog"><div class="tr"><i style="width:'+pg+'%"></i></div><p><img src="'+IMG+'icon-lock.png" alt="">باقي '+money(short)+' ج.م ليظهر لك زر السحب (الحد الأدنى '+money(min)+' ج.م)</p></div>':''))+'</div>'+
     '<div class="ern-mini"><div><div class="ic a">'+SV.ck+'</div><b>'+money(S.withdrawn)+'</b><span>تم سحبه</span></div><div><div class="ic b">'+SV.cl+'</div><b>'+money(S.pending)+'</b><span>قيد المراجعة</span></div><div><div class="ic c">'+SV.bag+'</div><b>'+(n(S.courses_sales)+n(S.books_sales))+'</b><span>عدد المبيعات</span></div></div>'+
     '<div class="ern-card"><h3><img src="'+IMG+'icon-medal.png" alt="">أسعار الأرباح<em>تُحتسب تلقائيًا</em></h3>'+
     '<div class="ern-pr"><div><span class="ern-ring" style="--p:'+pr+'"><b>'+pr+'%</b></span><div><strong>الكورسات</strong><span>تربح '+pr+'% من سعر كل اشتراك</span></div></div><div><span class="ern-ring" style="--p:'+pr+'"><b>'+pr+'%</b></span><div><strong>الكتب</strong><span>تربح '+pr+'% من سعر كل كتاب</span></div></div></div>'+
     '<table class="ern-tb"><thead><tr><th>سعر البيع</th><th>حصة المنصة</th><th>ربحك</th></tr></thead><tbody>'+PRICES.map(function(p){return '<tr><td>'+money(p)+' ج.م</td><td>'+money(p*(1-RATE))+' ج.م</td><td>+'+money(p*RATE)+' ج.م</td></tr>'}).join('')+'</tbody></table>'+
     '<div class="ern-calc"><label for="ern-cp">احسب ربحك</label><input id="ern-cp" type="number" inputmode="decimal" min="0" placeholder="السعر بالجنيه"><output id="ern-co">—</output></div>'+
     '<p class="ern-fine">يُضاف ربحك تلقائيًا بعد كل عملية شراء مدفوعة، والحد الأدنى للسحب '+money(min)+' ج.م.</p></div>'+
     '<div class="ern-card"><h3><img src="'+IMG+'icon-certificate.png" alt="">طلبات السحب<em>'+W.length+'</em></h3>'+(W.length?W.map(function(x){var s=ST[x.status]||ST.pending;return '<div class="ern-row"><div class="ri" style="background:'+s[2]+';color:'+s[1]+'">'+(x.status==='paid'?SV.ck:x.status==='rejected'?SV.dn:SV.cl)+'</div><div class="rm"><b>'+money(x.amount)+' ج.م</b><small>'+esc(METHODS[x.method]||x.method)+' · '+esc(x.account)+' · '+dt(x.created_at)+(x.admin_note?' · '+esc(x.admin_note):'')+'</small></div><span class="ern-tag" style="color:'+s[1]+';background:'+s[2]+'">'+s[0]+'</span></div>'}).join(''):'<div class="ern-empty"><img src="'+IMG+'icon-certificate.png" alt="">لا توجد طلبات سحب بعد.</div>')+'</div>'+
     '<div class="ern-card"><h3><img src="'+IMG+'icon-star.png" alt="">آخر المبيعات<em>'+L.length+'</em></h3>'+(L.length?L.map(function(x){var bk=x.product_type==='book';return '<div class="ern-row"><div class="ri" style="background:'+(bk?'#FFF1D2':'#E8EEFF')+';color:'+(bk?'#B87A00':'#1F63E0')+'">'+(bk?SV.bk:SV.cr)+'</div><div class="rm"><b>'+(bk?'بيع كتاب':'بيع كورس')+'</b><small>'+dt(x.created_at)+'</small></div><b class="ra" style="color:#0E9F7E">+'+money(x.seller_amount)+' ج.م</b></div>'}).join(''):'<div class="ern-empty"><img src="'+IMG+'icon-star.png" alt="">ستظهر هنا مبيعات كتبك وكورساتك. تحصل على '+pr+'% من سعر كل عملية بيع.</div>')+'</div></div>';
    countUp(host.querySelector('#ern-tot'),n(S.total_earned));
    var cp=host.querySelector('#ern-cp'),co=host.querySelector('#ern-co');
    if(cp)cp.oninput=function(){var v=n(cp.value);co.textContent=v>0?'ربحك '+money(Math.round(v*RATE*100)/100)+' ج.م':'—'};
    var b=host.querySelector('#ern-wd');
    if(b)b.onclick=async function(){
      var f=await sheet(S);if(!f)return;b.disabled=true;
      var z=await c.functions.invoke('kashier-withdraw',{body:{amount:f.amount,method:f.method,account:f.account,name:f.name}});
      if(z.error){b.disabled=false;var det=null;try{det=await z.error.context.json()}catch(_){}
       return EduDialog.alert({title:'تعذر إرسال الطلب',text:errText({message:(det&&(det.detail||det.error))||''}),tone:'err'})}
      var auto=z.data&&z.data.mode==='auto';
      EduDialog.toast(auto?'جارٍ تحويل أرباحك إلى محفظتك تلقائياً':'تم إرسال طلب السحب وسيُراجَع قريباً','ok');mount(host);
    };
  }
  window.EduEarnings={mount:mount};
})();
