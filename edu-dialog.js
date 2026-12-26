/* EduDialog — نوافذ ورسائل بتصميم مميز بدل رسائل المتصفح التقليدية
   EduDialog.confirm({title,text,ok,cancel,icon,tone}) → Promise<boolean>
   EduDialog.alert({title,text,icon,tone})              → Promise
   EduDialog.prompt({title,text,placeholder,type,value}) → Promise<string|null>
   EduDialog.toast(text,'ok'|'err'|'info')                                   */
(function(){
  if(window.EduDialog)return;
  var ICONS={ok:'assets/brand/icons/icon-medal.png',err:'assets/brand/icons/icon-lock.png',info:'assets/brand/icons/icon-star.png',money:'assets/brand/icons/icon-trophy.png',link:'assets/brand/icons/icon-link.svg',shield:'assets/brand/icons/icon-shield-check.svg',book:'assets/brand/icons/icon-book.png'};
  var css=document.createElement('style');
  css.textContent=
  '.edlg-bk{position:fixed;inset:0;z-index:100000;display:flex;align-items:flex-end;justify-content:center;padding:16px;background:rgba(5,15,43,.55);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);animation:edlgBk .2s both;font-family:"IBM Plex Sans Arabic","Readex Pro",Tahoma,sans-serif}'+
  '@media(min-width:600px){.edlg-bk{align-items:center}}'+
  '@keyframes edlgBk{from{opacity:0}to{opacity:1}}'+
  '.edlg{position:relative;width:min(420px,100%);background:#fff;border-radius:28px;padding:62px 22px 20px;text-align:center;box-shadow:0 30px 80px rgba(5,15,43,.45);animation:edlgIn .38s cubic-bezier(.2,1.3,.4,1) both;margin-top:46px}'+
  '@keyframes edlgIn{from{opacity:0;transform:translateY(40px) scale(.94)}to{opacity:1;transform:none}}'+
  '.edlg.out{animation:edlgOut .18s both}@keyframes edlgOut{to{opacity:0;transform:translateY(30px) scale(.96)}}'+
  '.edlg .em{position:absolute;top:-46px;inset-inline:0;margin:auto;width:92px;height:92px;border-radius:30px;display:grid;place-items:center;background:linear-gradient(145deg,#FFD15C,#FFB400);box-shadow:0 14px 30px rgba(255,180,0,.45),0 0 0 6px #fff;transform:rotate(-6deg)}'+
  '.edlg.err .em{background:linear-gradient(145deg,#FF8A7A,#D6453D);box-shadow:0 14px 30px rgba(214,69,61,.4),0 0 0 6px #fff}'+
  '.edlg.ok .em{background:linear-gradient(145deg,#5EE0C6,#0E9F86);box-shadow:0 14px 30px rgba(14,159,134,.4),0 0 0 6px #fff}'+
  '.edlg .em img{width:58px;height:58px;object-fit:contain;transform:rotate(6deg);filter:drop-shadow(0 4px 6px rgba(0,0,0,.25))}'+
  '.edlg h3{margin:0 0 6px;font:700 21px "Readex Pro","IBM Plex Sans Arabic",sans-serif;color:#0A2260}'+
  '.edlg p{margin:0 0 18px;color:#55627F;font-size:14.5px;line-height:1.85;white-space:pre-line}'+
  '.edlg input,.edlg select{box-sizing:border-box}.edlg input{width:100%;margin:0 0 16px;padding:14px;border-radius:14px;border:2px solid #E1E8F6;font:600 17px inherit;font-family:inherit;text-align:center;background:#F7F9FF}.edlg input:focus{outline:0;border-color:#1F63E0;background:#fff}'+
  '.edlg .bt{display:flex;gap:10px}.edlg .bt button{flex:1;border:0;border-radius:16px;padding:14px 10px;font:800 15.5px inherit;font-family:inherit;cursor:pointer;transition:transform .15s}'+
  '.edlg .bt button:active{transform:scale(.97)}'+
  '.edlg .b-ok{background:linear-gradient(135deg,#0A2260,#1F63E0);color:#fff;box-shadow:0 10px 22px rgba(10,34,96,.3)}.edlg.err .b-ok{background:linear-gradient(135deg,#D6453D,#FF7A59)}'+
  '.edlg .b-no{background:#EEF3FF;color:#0A2260}'+
  '.edtoast{position:fixed;top:calc(14px + env(safe-area-inset-top,0px));inset-inline:0;margin:auto;width:fit-content;max-width:calc(100% - 28px);z-index:100001;display:flex;align-items:center;gap:10px;padding:9px 18px 9px 10px;border-radius:99px;background:#0A2260;color:#fff;font:700 14px "IBM Plex Sans Arabic",sans-serif;box-shadow:0 14px 34px rgba(5,15,43,.4);border:1px solid rgba(255,209,92,.5);animation:edtIn .4s cubic-bezier(.2,1.4,.4,1) both;direction:rtl}'+
  '.edtoast img{width:30px;height:30px;object-fit:contain;flex:none;background:#fff;border-radius:50%;padding:3px}.edtoast.err{background:#8F1F18;border-color:#FF9A8F}.edtoast.ok{background:#07604F;border-color:#5EE0C6}'+
  '.edtoast.out{animation:edtOut .25s both}@keyframes edtIn{from{opacity:0;transform:translateY(-30px) scale(.9)}to{opacity:1;transform:none}}@keyframes edtOut{to{opacity:0;transform:translateY(-20px)}}'+
  '.edlg .dfee{background:#F3F6FC;border:1.5px solid #E1E8F6;border-radius:20px;padding:14px 14px 12px;margin:0 0 12px;text-align:start}'+
  '.edlg .dfee-h{display:flex;align-items:center;gap:10px;margin-bottom:4px}.edlg .dfee-h i{width:38px;height:38px;border-radius:12px;display:grid;place-items:center;background:linear-gradient(145deg,#FFD15C,#FFB400);color:#0A2260;flex:none}.edlg .dfee-h i svg{width:20px;height:20px}'+
  '.edlg .dfee-h b{display:block;font-size:15px;color:#0A2260}.edlg .dfee-h small{color:#55627F;font-size:12px}'+
  '.edlg .dfee-r{display:flex;justify-content:space-between;align-items:center;gap:10px;padding:10px 0;border-bottom:1px dashed #D5DDEE;font-size:14px;color:#0B1633}'+
  '.edlg .dfee-r span em{font-style:normal;background:#FFF1D2;color:#8A5A00;border-radius:999px;padding:1px 8px;font-size:11.5px;font-weight:800;margin-inline-start:6px}'+
  '.edlg .dfee-r b{font-weight:800;direction:ltr;unicode-bidi:isolate;white-space:nowrap}.edlg .dfee-r.fee b{color:#D6453D}'+
  '.edlg .dfee-net{display:flex;justify-content:space-between;align-items:center;gap:10px;margin-top:10px;padding:13px 14px;border-radius:16px;background:linear-gradient(135deg,#0E9F7E,#2BC9A0);color:#fff;box-shadow:0 10px 20px rgba(14,159,126,.25)}'+
  '.edlg .dfee-net span{font-size:13.5px;font-weight:700;line-height:1.5}.edlg .dfee-net b{font-size:24px;font-weight:800;white-space:nowrap}.edlg .dfee-net b small{font-size:13px;margin-inline-start:4px;font-weight:700}'+
  '.edlg .dfee-msg{margin:0 0 16px;font-size:13px;line-height:1.85;color:#55627F;text-align:center}.edlg .dfee-msg b{color:#0A2260}'+
  '@media(prefers-reduced-motion:reduce){.edlg,.edlg-bk,.edtoast{animation:none!important}}';
  document.head.appendChild(css);
  function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]})}
  function open(o,mode){
    return new Promise(function(res){
      var bk=document.createElement('div');bk.className='edlg-bk';
      var tone=o.tone||'';var ic=ICONS[o.icon]||o.icon||ICONS[tone]||ICONS.info;
      bk.innerHTML='<div class="edlg '+tone+'" role="dialog" aria-modal="true"><div class="em"><img src="'+esc(ic)+'" alt=""></div><h3>'+esc(o.title||'')+'</h3>'+(o.html?o.html:(o.text?'<p>'+esc(o.text)+'</p>':''))+
        (mode==='prompt'?'<input id="edlg-in" type="'+esc(o.type||'text')+'" placeholder="'+esc(o.placeholder||'')+'" value="'+esc(o.value||'')+'" inputmode="'+esc(o.inputmode||'')+'" autocomplete="off">':'')+
        '<div class="bt"><button class="b-ok" type="button">'+esc(o.ok||'حسنًا')+'</button>'+(mode!=='alert'?'<button class="b-no" type="button">'+esc(o.cancel||'إلغاء')+'</button>':'')+'</div></div>';
      document.body.appendChild(bk);var box=bk.firstChild,inp=bk.querySelector('#edlg-in'),prev=document.activeElement;
      function done(v){box.classList.add('out');setTimeout(function(){bk.remove();try{prev&&prev.focus&&prev.focus()}catch(e){}res(v)},170);document.removeEventListener('keydown',key)}
      function ok(){done(mode==='prompt'?inp.value:true)}
      function no(){done(mode==='prompt'?null:(mode==='alert'?true:false))}
      function key(e){if(e.key==='Escape')no();else if(e.key==='Enter'&&mode!=='alert')ok()}
      bk.querySelector('.b-ok').onclick=ok;var n=bk.querySelector('.b-no');if(n)n.onclick=no;
      bk.addEventListener('mousedown',function(e){if(e.target===bk&&mode!=='alert')no()});
      document.addEventListener('keydown',key);(inp||bk.querySelector('.b-ok')).focus();
    });
  }
  var tt=null;
  /* رسوم الإيداع: 2% + 2 ج.م — بطاقة تنبيه قبل الدفع. fmt(n) ينسّق الرقم */
  var DEP_RATE=0.02,DEP_FIXED=2;
  function r2(n){return Math.round(n*100)/100}
  function depositFees(a){var p=r2(a*DEP_RATE);return{pct:p,fixed:DEP_FIXED,fee:r2(p+DEP_FIXED),net:Math.max(0,r2(a-p-DEP_FIXED))}}
  function depositFeeHtml(a,fmt){
    fmt=fmt||function(n){return new Intl.NumberFormat('en-US',{maximumFractionDigits:2}).format(n)};var f=depositFees(a);
    var ic='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 7H5a2 2 0 0 1 0-4h13v4"/><path d="M3 5v14a2 2 0 0 0 2 2h15V7"/><path d="M17 14h.01"/></svg>';
    return '<div class="dfee"><div class="dfee-h"><i>'+ic+'</i><div><b>تفاصيل الإيداع</b><small>اطّلع على الرسوم قبل المتابعة</small></div></div>'+
      '<div class="dfee-r"><span>المبلغ الذي ستدفعه</span><b>'+fmt(a)+' ج.م</b></div>'+
      '<div class="dfee-r fee"><span>رسوم الإيداع<em dir="ltr">2%</em></span><b>− '+fmt(f.pct)+' ج.م</b></div>'+
      '<div class="dfee-r fee"><span>رسوم بوابة الدفع</span><b>− '+fmt(f.fixed)+' ج.م</b></div>'+
      '<div class="dfee-net"><span>سيصل إلى محفظتك<br>على تطبيق Edu</span><b>'+fmt(f.net)+'<small>ج.م</small></b></div></div>'+
      '<p class="dfee-msg">ستدفع <b>'+fmt(a)+' ج.م</b>، وبعد خصم رسوم الإيداع (2%) ورسوم بوابة الدفع ('+DEP_FIXED+' ج.م) سيصل <b>'+fmt(f.net)+' ج.م</b> إلى محفظتك.</p>';
  }
  window.EduDialog={
    depositFees:depositFees,depositFeeHtml:depositFeeHtml,
    confirm:function(o){return open(o||{},'confirm')},
    alert:function(o){return open(o||{},'alert')},
    prompt:function(o){return open(o||{},'prompt')},
    toast:function(text,kind){
      if(window.EduFocus&&window.EduFocus.blocked())return;
      kind=kind||'info';try{window.EduSFX&&window.EduSFX.toast(kind)}catch(e){}var old=document.querySelector('.edtoast');if(old)old.remove();clearTimeout(tt);
      var t=document.createElement('div');t.className='edtoast '+kind;t.setAttribute('role','status');
      t.innerHTML='<img src="'+(kind==='err'?ICONS.err:kind==='ok'?ICONS.ok:ICONS.info)+'" alt=""><span>'+esc(text)+'</span>';document.body.appendChild(t);
      tt=setTimeout(function(){t.classList.add('out');setTimeout(function(){t.remove()},260)},3200);
    }
  };
})();
