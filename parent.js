(function(){'use strict';
const CFG=window.EDU_SB||{url:'https://mwyipgbvtiyefazcmofh.supabase.co',key:'sb_publishable_UfPdJwKpbKYyF92Z2YT50Q_A8P8Wsiz'};
const sb=supabase.createClient(CFG.url,CFG.key);
/* عميل مؤقت للتحقق من بيانات الطالب فقط — لا يحفظ أي جلسة */
const sbTmp=supabase.createClient(CFG.url,CFG.key,{auth:{persistSession:false,autoRefreshToken:false,detectSessionInUrl:false,storageKey:'edu-parent-verify'}});
let KIDS={},STATS={};
let mode='login',linkMode='cred',user=null,curView='kids';
const $=id=>document.getElementById(id);
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function msg(id,t,ok){$(id).textContent=t||'';$(id).className='msg'+(ok?' ok':'')}
function money(n){return new Intl.NumberFormat('ar-EG',{maximumFractionDigits:2}).format(Number(n)||0)+' ج.م'}
function num(n){return new Intl.NumberFormat('ar-EG',{maximumFractionDigits:1}).format(Number(n)||0)}
function col(p){return p>=80?'#0e9f7e':p>=65?'#1F63E0':p>=50?'#B08A2E':'#d6453d'}
function subjIcon(s){s=String(s||'');if(/رياض|حساب|math/i.test(s))return'➗';if(/علوم|فيزياء|كيمياء|أحياء|science/i.test(s))return'🔬';if(/عرب|لغة|إنجليز|انجليز|فرنس|language/i.test(s))return'📖';if(/جغراف|تاريخ|دراسات|geo/i.test(s))return'🌍';if(/دين|قرآن|قران|إسلام|اسلام/i.test(s))return'🕌';if(/حاسب|برمج/i.test(s))return'💻';return'📚'}

/* ---------- واجهة الدخول / إنشاء الحساب ---------- */
function setMode(m){mode=m;const s=m==='signup';
 $('tab-login').classList.toggle('on',!s);$('tab-signup').classList.toggle('on',s);
 $('name-wrap').classList.toggle('hidden',!s);$('confirm-wrap').classList.toggle('hidden',!s);
 $('auth-submit').textContent=s?'إنشاء حساب ولي الأمر':'دخول';
 $('auth-title').textContent=s?'إنشاء حساب ولي أمر':'أهلاً بك 👋';
 $('auth-sub').textContent=s?'ثلاث خطوات بسيطة: الاسم، البريد، كلمة المرور':'سجّل دخولك لمتابعة أبنائك';
 $('password').autocomplete=s?'new-password':'current-password';$('signup-note').classList.toggle('hidden',!s);msg('auth-msg','')}
$('tab-login').onclick=()=>setMode('login');$('tab-signup').onclick=()=>setMode('signup');
document.querySelectorAll('[data-eye]').forEach(b=>b.onclick=()=>{const i=$(b.dataset.eye);i.type=i.type==='password'?'text':'password'});

function friendly(e){const m=(e&&e.message)||'';
 if(/already registered|already been registered/i.test(m))return'هذا البريد مسجّل بالفعل (ربما كحساب طالب أو معلم). إن كان حساب ولي أمر فسجّل الدخول، وإلا فاستخدم بريداً آخر — حساب ولي الأمر منفصل عن حساب الطالب والمعلم.';
 if(/invalid login/i.test(m))return'البريد أو كلمة المرور غير صحيحة.';
 if(/email not confirmed/i.test(m))return'فعّل بريدك الإلكتروني أولاً من الرسالة التي وصلتك.';
 if(/database error/i.test(m))return'تعذر إنشاء الحساب بسبب خطأ في قاعدة البيانات (Trigger). نفّذ ملف fix-parent-signup.sql في Supabase ثم أعد المحاولة.';
 if(/rate limit|too many/i.test(m))return'محاولات كثيرة، انتظر قليلاً ثم حاول مرة أخرى.';
 return m||'تعذر إتمام العملية.'}

$('auth-form').onsubmit=async e=>{e.preventDefault();
 const email=$('email').value.trim().toLowerCase(),password=$('password').value;const b=$('auth-submit');
 try{
  if(!/^\S+@\S+\.\S+$/.test(email))throw Error('اكتب بريداً إلكترونياً صحيحاً.');
  if(password.length<8)throw Error('كلمة المرور يجب ألا تقل عن 8 أحرف.');
  let r;b.disabled=true;msg('auth-msg','جارٍ التنفيذ...');
  if(mode==='signup'){
   const name=$('name').value.trim();
   if(name.length<3)throw Error('اكتب اسمك (3 أحرف على الأقل).');
   if(password!==$('password2').value)throw Error('كلمتا المرور غير متطابقتين.');
   r=await sb.auth.signUp({email,password,options:{data:{role:'parent',full_name:name}}});
  }else r=await sb.auth.signInWithPassword({email,password});
  if(r.error)throw r.error;
  if(!r.data.session){try{localStorage.setItem('edu_role','parent')}catch(_){}msg('auth-msg','تم إنشاء الحساب. فعّل بريدك الإلكتروني من الرسالة التي وصلتك ثم سجّل الدخول.',true);setMode('login');return;}
  await init(r.data.session.user);
 }catch(x){msg('auth-msg',friendly(x))}finally{b.disabled=false}};

const VIEWS=['kids','notifs','certs','chat','love','link','wallet'];
function setView(v){VIEWS.forEach(function(k){$('v-'+k).classList.toggle('hidden',k!==v)});document.querySelectorAll('#bnav button').forEach(function(b){b.classList.toggle('on',b.dataset.v===v)});window.scrollTo({top:0});curView=v;
 if(v==='notifs')loadNotifs();
 if(v==='certs')loadCerts();
 if(v==='love'&&window.LoveLetters)LoveLetters.parent({sb,root:$('love-root'),kids:()=>KIDS,balance:()=>WAL.bal,onSpent:()=>load(),goWallet:()=>setView('wallet')});
 if(v==='chat'){CH.cur?renderThread():loadChat()}
 if(v!=='chat')stopThreadPoll()}
document.querySelectorAll('#bnav button').forEach(function(b){b.onclick=function(){setView(b.dataset.v)}});
async function init(u){user=u;
 if((u.user_metadata||{}).role!=='parent'){await sb.auth.signOut();user=null;throw Error('هذا الحساب ليس حساب ولي أمر. ادخل من البوابة المناسبة لحسابك.');}
 /* تحقق ثانٍ من الخادم: الدور المسجّل في edu_account_roles لا يمكن تعديله من المتصفح */
 try{const rr=await sb.rpc('edu_my_role');if(!rr.error&&rr.data&&rr.data!=='parent'){await sb.auth.signOut();user=null;throw Error('هذا الحساب ليس حساب ولي أمر. ادخل من البوابة المناسبة لحسابك.');}}catch(e){if(/ليس حساب ولي/.test(e.message||''))throw e}
 try{localStorage.setItem('edu_role','parent')}catch(_){}
 const nm=(u.user_metadata||{}).full_name||'ولي الأمر';
 $('auth').classList.add('hidden');$('app').classList.remove('hidden');$('user-chip').style.display='flex';
 $('user-avatar').textContent=nm.trim().charAt(0)||'و';$('user-name').textContent=nm;
 $('hello-title').textContent='أهلاً، '+(nm.split(' ')[0]||nm);
 await load();startCenter();}
$('logout').onclick=async()=>{stopCenter();await sb.auth.signOut();location.reload()};

/* ---------- ربط الطالب ---------- */
function setLinkMode(m){linkMode=m;$('m-cred').classList.toggle('on',m==='cred');$('m-code').classList.toggle('on',m==='code');$('cred-box').classList.toggle('hidden',m!=='cred');$('code-box').classList.toggle('hidden',m!=='code');msg('link-msg','')}
$('m-cred').onclick=()=>setLinkMode('cred');$('m-code').onclick=()=>setLinkMode('code');

async function codeFromCredentials(email,pass){
 const r=await sbTmp.auth.signInWithPassword({email,password:pass});
 if(r.error)throw Error(/email not confirmed/i.test(r.error.message)?'بريد الطالب غير مُفعّل بعد.':'بريد الطالب أو كلمة المرور غير صحيحة.');
 try{
  if(((r.data.user.user_metadata||{}).role)!=='student')throw Error('هذا البريد ليس حساب طالب.');
  const c=await sbTmp.rpc('edu_parent_create_link_code');
  if(c.error||!c.data)throw Error('تعذر التحقق من الطالب. تأكد من تطبيق ملف SQL الخاص بالربط.');
  return c.data;
 }finally{try{await sbTmp.auth.signOut({scope:'local'})}catch(_){}}
}
$('link-form').onsubmit=async e=>{e.preventDefault();const b=$('link-child');
 try{
  let code;b.disabled=true;
  if(linkMode==='cred'){
   const em=$('st-email').value.trim().toLowerCase(),pw=$('st-pass').value;
   if(!/^\S+@\S+\.\S+$/.test(em)||!pw)throw Error('اكتب بريد الطالب وكلمة مروره.');
   msg('link-msg','جارٍ التحقق من بيانات الطالب...');code=await codeFromCredentials(em,pw);
  }else{code=$('link-code').value.trim();if(code.length<6)throw Error('أدخل رمز الربط الصحيح.');}
  const r=await sb.rpc('edu_parent_link_student',{p_code:code});
  if(r.error)throw Error(/invalid_or_expired_code/i.test(r.error.message)?'الرمز غير صحيح أو انتهت صلاحيته.':'تعذر ربط الطالب: '+r.error.message);
  $('st-email').value='';$('st-pass').value='';$('link-code').value='';
  msg('link-msg','');EduDialog.toast('تم ربط '+((r.data&&r.data.student_name)||'الطالب')+' بنجاح','ok');await load();setView('kids');
 }catch(x){msg('link-msg',x.message||'تعذر ربط الطالب.')}finally{b.disabled=false}};

/* ---------- تحميل البيانات ---------- */
function bySubject(attempts,exams,progress){
 const map={};
 attempts.forEach(a=>{const ex=exams[a.exam_id]||{};const s=(ex.subject||'').trim()||'مادة غير محددة';
  const pct=Number(a.total_score)>0?100*Number(a.score)/Number(a.total_score):0;
  (map[s]??={subject:s,tests:[],prog:null}).tests.push({name:ex.exam_name||'اختبار',pct,date:a.finished_at})});
 progress.forEach(p=>{(map[p.subject]??={subject:p.subject,tests:[],prog:null}).prog=p});
 return Object.values(map).sort((a,b)=>b.tests.length-a.tests.length);
}
function subjectHtml(sec){
 const t=sec.tests,n=t.length,avg=n?t.reduce((s,x)=>s+x.pct,0)/n:(sec.prog?Number(sec.prog.best_percent):0),best=n?Math.max(...t.map(x=>x.pct)):0,passed=t.filter(x=>x.pct>=50).length;
 const p=sec.prog;
 return `<details class="subj"><summary>${EduSubj.img(sec.subject,40)}<span>${esc(sec.subject)}</span><span class="pct" style="background:${col(avg)}">${n?num(avg)+'%':'—'}</span></summary><div class="subj-body">
  <div class="mini" style="margin-top:12px"><div><b>${n}</b><span>اختبار مكتمل</span></div><div><b>${n?num(avg)+'%':'—'}</b><span>المتوسط</span></div><div><b>${n?num(best)+'%':'—'}</b><span>أفضل نتيجة</span></div><div><b>${passed}/${n}</b><span>ناجح</span></div></div>
  <div class="bar"><i style="width:${Math.min(100,avg)}%;background:${col(avg)}"></i></div>
  ${p?`<div class="lvl"><span><img src="assets/brand/icons/icon-level-shield.png" alt="">المستوى ${p.level}</span><span>${p.xp} XP</span><span><img src="assets/brand/icons/icon-star.png" alt="">${p.stars}</span></div>`:''}
  ${n?`<h4>آخر اختبارات المادة</h4>`+t.slice(0,5).map(x=>`<div class="line"><span>${esc(x.name)}${x.date?' · '+new Date(x.date).toLocaleDateString('ar-EG'):''}</span><b style="color:${col(x.pct)}">${num(x.pct)}%</b></div>`).join(''):'<p class="muted">لا توجد اختبارات مكتملة في هذه المادة بعد.</p>'}
 </div></details>`}

async function load(){
 const [w,l]=await Promise.all([sb.from('edu_wallets').select('balance').eq('user_id',user.id).maybeSingle(),sb.from('edu_parent_student_links').select('student_id,created_at').eq('parent_id',user.id)]);
 if(w.error)throw w.error;$('balance').textContent=money(w.data?.balance||0);{const gb=$('wg-bal');if(gb)gb.textContent=money(w.data?.balance||0);}WAL.bal=Number(w.data?.balance)||0;
 const links=l.data||[];$('child-count').textContent=links.length;const ids=links.map(x=>x.student_id);
 if(!ids.length){KIDS={};fillChildFilter();$('children').innerHTML='<div class="empty muted"><img src="assets/brand/icons/icon-lock.png" alt=""><p>لم يتم ربط أي طالب بعد. أضف طالباً من الأعلى لتظهر تقاريره هنا.</p></div>';}
 else{
  const [pr,wa,pg,at]=await Promise.all([
   sb.from('student_profiles').select('user_id,full_name,email,whatsapp').in('user_id',ids),
   sb.from('edu_wallets').select('user_id,balance').in('user_id',ids),
   sb.from('edu_student_subject_progress').select('*').in('student_id',ids),
   sb.from('exam_students').select('user_id,exam_id,score,total_score,finished_at').in('user_id',ids).not('finished_at','is',null).order('finished_at',{ascending:false}).limit(500)]);
  if(pr.error)throw pr.error;
  const profiles=pr.data||[];KIDS={};STATS={};profiles.forEach(p=>KIDS[p.user_id]=p.full_name||p.email||'طالب');fillChildFilter();const wallets=Object.fromEntries((wa.data||[]).map(x=>[x.user_id,x.balance])),progress=pg.data||[],attempts=at.data||[];
  const examIds=[...new Set(attempts.map(x=>x.exam_id))];const exams={};
  if(examIds.length){const er=await sb.from('exams').select('id,exam_name,subject').in('id',examIds);if(!er.error)(er.data||[]).forEach(x=>exams[x.id]=x)}
  profiles.forEach(p=>{
   const ps=progress.filter(x=>x.student_id===p.user_id),as=attempts.filter(x=>x.user_id===p.user_id);
   const pcts=as.map(x=>Number(x.total_score)>0?100*Number(x.score)/Number(x.total_score):0),avg=pcts.length?pcts.reduce((a,b)=>a+b,0)/pcts.length:0;
   STATS[p.user_id]=kidStats(as,pcts,avg,bySubject(as,exams,ps),ps)});
  if(window.ParentChild)ParentChild.render({sb,root:$('children'),profiles,attempts,exams,progress,wallets});
 }
 const [tx,d]=await Promise.all([
  sb.from('edu_wallet_transactions').select('kind,amount,title,created_at').eq('user_id',user.id).order('created_at',{ascending:false}).limit(40),
  sb.from('edu_parent_deposit_requests').select('id,amount,status,created_at').eq('parent_id',user.id).order('created_at',{ascending:false}).limit(20)]);
 let rows=[];
 if(!d.error)rows=rows.concat((d.data||[]).filter(x=>x.status!=='approved').map(x=>({title:'طلب إيداع',amount:x.amount,status:x.status,created_at:x.created_at,dep:true})));
 if(!tx.error)rows=rows.concat((tx.data||[]).map(x=>({title:x.title||x.kind,amount:x.amount,status:'done',created_at:x.created_at,signed:true})));
 rows.sort((a,b)=>new Date(b.created_at)-new Date(a.created_at));WAL.rows=rows;
 try{const cr=await sb.rpc('edu_my_wallet_code');if(!cr.error&&cr.data)WAL.code=String(cr.data)}catch(_){}
 renderWallet();
}
/* ===== محفظة ولي الأمر: نفس بطاقة المعلم والطالب ===== */
const WAL={bal:0,rows:[],code:''};
const WI={wallet:'<path d="M20 7H5a2 2 0 0 1 0-4h13v4"/><path d="M3 5v14a2 2 0 0 0 2 2h15V7"/><path d="M17 14h.01"/>',cap:'<path d="M22 10L12 5 2 10l10 5 10-5z"/><path d="M6 12v5c3 2 9 2 12 0v-5"/>',down:'<path d="M12 4v12"/><path d="M6 11l6 6 6-6"/><path d="M5 21h14"/>',up:'<path d="M12 20V8"/><path d="M6 13l6-6 6 6"/><path d="M5 3h14"/>',eye:'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',eyeoff:'<path d="M17.9 17.9A10.1 10.1 0 0 1 12 19c-6 0-10-7-10-7a18 18 0 0 1 4.1-4.9"/><path d="M9.9 5.2A9.7 9.7 0 0 1 12 5c6 0 10 7 10 7a18 18 0 0 1-2.2 3.1"/><path d="M3 3l18 18"/>',chev:'<path d="M15 18l-6-6 6-6"/>',info:'<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',wa:''};
const wi=k=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+WI[k]+'</svg>';
const NF2=new Intl.NumberFormat('en-US',{maximumFractionDigits:2});const mny=n=>NF2.format(Number(n)||0);
function walHidden(){try{return localStorage.getItem('edu_w_hide')==='1'}catch(e){return false}}
function walTx(x){
 const amt=Number(x.amount)||0,plus=x.dep?true:amt>=0,st=x.status||'done';
 const stl=st==='pending'?'قيد المراجعة':st==='rejected'?'مرفوض':'مكتمل';
 const cls=plus?'topup':'buy';
 const dt=new Date(x.created_at).toLocaleDateString('ar-EG-u-nu-latn',{day:'numeric',month:'short',year:'numeric'});
 return '<div class="w-tx '+cls+'"><i>'+wi(plus?'down':'up')+'</i><div class="t"><b>'+esc(x.title)+'</b><small>'+dt+'</small> <span class="w-st '+st+'">'+stl+'</span></div><div class="a">'+(plus?'+':'−')+mny(Math.abs(amt))+' ج.م</div></div>'}
function renderWallet(){
 const root=$('wallet-root');if(!root)return;
 const hide=walHidden(),name=(user&&((user.user_metadata||{}).full_name||(user.user_metadata||{}).name))||(user&&user.email)||'ولي الأمر';
 const tail=String(user?user.id:'0000').replace(/[^a-z0-9]/gi,'').slice(-4).toUpperCase()||'0000';
 const pend=WAL.rows.some(x=>x.dep&&x.status==='pending');
 root.innerHTML='<div class="ew-head"><i>'+wi('wallet')+'</i><div class="ew-grow"><h2>المحفظة</h2><p>اشحن رصيدك وحوّل لأبنائك وتابع معاملاتك</p></div></div>'+
  '<button type="button" class="wcard" id="wc-card" aria-label="إضافة رصيد">'+
   '<div class="wc-top"><div class="wc-brand"><em>'+wi('cap')+'</em>Edu Wallet</div><div class="wc-chip"></div></div>'+
   '<div class="wc-mid"><div class="wc-lbl">الرصيد الحالي <span class="wc-eye" id="wc-eye" role="button" tabindex="0" aria-label="إظهار/إخفاء الرصيد">'+wi(hide?'eyeoff':'eye')+'</span></div>'+
   '<div class="wc-bal"><span>EGP</span><b id="wc-bal">'+(hide?'••••':mny(WAL.bal))+'</b></div></div>'+
   '<div class="wc-bot"><div><div class="wc-name">'+esc(name)+'</div><div class="wc-id">•••• •••• •••• '+tail+'</div></div><span class="wc-tap">اضغط لإضافة رصيد '+wi('chev')+'</span></div></button>'+
  '<div class="w-acts two"><button type="button" class="w-act add" id="wc-dep"><i>'+wi('down')+'</i><span><b>إضافة رصيد</b><small>دفع آمن عبر كاشير</small></span></button><button type="button" class="w-act out" id="wc-tr"><i>'+wi('up')+'</i><span><b>تحويل</b><small>برمز المحفظة • رسوم 5%</small></span></button></div>'+
  (WAL.code?'<div class="w-code"><span>رمز محفظتك</span><b>'+esc(WAL.code)+'</b><button type="button" id="wc-copy">نسخ</button></div>':'')+
  (pend?'<div class="w-note">'+wi('info')+'<span>لديك طلب إيداع قيد المراجعة، وسيُضاف المبلغ إلى رصيدك بعد تأكيد التحويل.</span></div>':'')+
  '<div class="ew-card"><h3>سجل العمليات</h3>'+(WAL.rows.length?WAL.rows.map(walTx).join(''):'<div class="ew-empty">'+wi('wallet')+'لا توجد عمليات بعد</div>')+'</div>';
 $('wc-card').onclick=e=>{if(e.target.closest('#wc-eye'))return;deposit()};
 $('wc-eye').onclick=e=>{e.stopPropagation();try{localStorage.setItem('edu_w_hide',hide?'0':'1')}catch(_){}renderWallet()};
 $('wc-dep').onclick=deposit;
 $('wc-tr').onclick=walletTransfer;
 const cpb=$('wc-copy');if(cpb)cpb.onclick=()=>{try{navigator.clipboard.writeText(WAL.code);EduDialog.toast('تم نسخ رمز المحفظة','ok')}catch(_){EduDialog.toast(WAL.code,'ok')}};
}
const FEE_RATE=0.05,fee2=a=>Math.round(a*FEE_RATE*100)/100;
function trErr(m){m=String(m||'');return /insufficient_balance/i.test(m)?'رصيدك غير كافٍ لإتمام التحويل.':/wallet_not_found/i.test(m)?'رمز المحفظة غير صحيح.':/self_transfer/i.test(m)?'لا يمكن التحويل إلى محفظتك.':/reason_required/i.test(m)?'اكتب سبب التحويل.':/function|schema cache|does not exist/i.test(m)?'خدمة التحويل غير مفعّلة بعد في قاعدة البيانات.':m||'تعذر إتمام التحويل'}
async function walletTransfer(){
 const code=await EduDialog.prompt({title:'تحويل رصيد',text:'أدخل رمز المحفظة المراد التحويل إليها. يُخصم 5% من مبلغ التحويل كرسوم.',placeholder:'EWXXXXXXXX',type:'text',ok:'متابعة',cancel:'إلغاء',icon:'money'});
 if(code===null)return;const c=String(code).trim().toUpperCase();
 if(c.length<6)return EduDialog.toast('اكتب رمز المحفظة بشكل صحيح','err');
 const raw=await EduDialog.prompt({title:'مبلغ التحويل',text:'اكتب المبلغ بالجنيه المصري (يصل للمستلم بعد خصم 5%).',placeholder:'مثال: 100',type:'number',inputmode:'decimal',ok:'متابعة',cancel:'إلغاء',icon:'money'});
 if(raw===null)return;const v=Math.round((Number(raw)||0)*100)/100;
 if(!(v>=1))return EduDialog.toast('أقل مبلغ للتحويل 1 جنيه','err');
 const why=await EduDialog.prompt({title:'سبب التحويل',text:'اكتب سبب التحويل (مطلوب).',placeholder:'مثال: سداد مستحقات',type:'text',ok:'متابعة',cancel:'إلغاء',icon:'shield'});
 if(why===null)return;const reason=String(why).trim();
 if(reason.length<3)return EduDialog.toast('اكتب سبب التحويل','err');
 const f=fee2(v);
 const ok=await EduDialog.confirm({title:'تأكيد التحويل',text:'سيُخصم '+money(v)+' ج.م من محفظتك، منها رسوم '+money(f)+' ج.م (5%)، ويصل '+money(v-f)+' ج.م إلى المحفظة '+c+'.\nالسبب: '+reason,ok:'تأكيد التحويل',cancel:'إلغاء',icon:'money'});
 if(!ok)return;
 const r=await sb.rpc('edu_wallet_transfer',{p_code:c,p_amount:v,p_reason:reason});
 if(r.error)return EduDialog.alert({title:'تعذر التحويل',text:trErr(r.error.message),tone:'err'});
 EduDialog.toast('تم التحويل بنجاح','ok');await load();}
async function deposit(){
 const raw=await EduDialog.prompt({title:'إضافة رصيد',text:'اكتب المبلغ بالجنيه المصري (من 10 إلى 50000). تُخصم رسوم إيداع 2% + 2 ج.م رسوم بوابة الدفع، وسنعرض لك المبلغ الذي سيصل قبل الدفع.',placeholder:'مثال: 200',type:'number',inputmode:'decimal',ok:'متابعة',cancel:'إلغاء',icon:'money'});
 if(raw===null)return;const amount=Math.round(Number(raw)*100)/100;
 if(!(amount>=10&&amount<=50000))return EduDialog.toast('المبلغ يجب أن يكون بين 10 و50000 جنيه','err');
 const go=await EduDialog.confirm({title:'رسوم الإيداع',html:EduDialog.depositFeeHtml(amount,n=>new Intl.NumberFormat('en-US',{maximumFractionDigits:2}).format(n)),ok:'متابعة للدفع',cancel:'تعديل المبلغ',icon:'money'});
 if(!go)return deposit();
 EduDialog.toast('جارٍ تجهيز صفحة الدفع…','ok');
 try{
  const r=await sb.functions.invoke('kashier-checkout',{body:{action:'create',purpose:'parent_deposit',amount}});
  if(r.error||!r.data||!r.data.url){let d='';try{d=(await r.error.context.json()).error||''}catch(_){}
   return EduDialog.alert({title:'تعذر بدء الدفع',text:d==='gateway_unavailable'?'بوابة الدفع غير متاحة مؤقتاً. حاول بعد قليل.':'تأكد من الاتصال وحاول مرة أخرى.',tone:'err'})}
  window.location.href=r.data.url;
 }catch(e){EduDialog.alert({title:'تعذر بدء الدفع',text:'تأكد من الاتصال وحاول مرة أخرى.',tone:'err'})}
}

/* =====================================================================
   مركز الإشعارات
   ===================================================================== */
const NK={love:{ic:'💌',c:'gold',g:'love'},
 exam_start:{ic:'📝',g:'exams',c:''},exam_finish:{ic:'✅',g:'exams',c:'ok'},exam_leave:{ic:'⚠️',g:'exams',c:'warn'},exam_force_end:{ic:'⛔',g:'exams',c:'bad'},
 subscription_new:{ic:'🎓',g:'subs',c:'gold'},subscription_cancel:{ic:'🚪',g:'subs',c:'warn'},
 course_enroll:{ic:'🎬',g:'buys',c:'gold'},course_purchase:{ic:'🛒',g:'buys',c:'gold'},book_purchase:{ic:'📚',g:'buys',c:'gold'},
 wallet_spend:{ic:'💸',g:'wallet',c:'warn'},certificate:{ic:'🏅',g:'certs',c:'gold'},deposit_ok:{ic:'💰',g:'wallet',c:'ok'},deposit_rejected:{ic:'🚫',g:'wallet',c:'bad'}};
const N={rows:[],f:'all',child:'all',lim:30,ch:null,poll:null,loaded:false,err:false};
function ago(d){const t=new Date(d),s=Math.max(0,(Date.now()-t)/1000);
 if(s<60)return'الآن';if(s<3600)return'منذ '+num(Math.floor(s/60))+' د';if(s<86400)return'منذ '+num(Math.floor(s/3600))+' س';
 const day=Math.floor(s/86400);if(day===1)return'أمس';if(day<7)return'منذ '+num(day)+' أيام';return t.toLocaleDateString('ar-EG')}
function fillChildFilter(){const sel=$('n-child');if(!sel)return;const ids=Object.keys(KIDS);
 sel.innerHTML='<option value="all">كل الأبناء</option>'+ids.map(i=>`<option value="${esc(i)}">${esc(KIDS[i])}</option>`).join('');
 sel.classList.toggle('hidden',ids.length<2);if(N.child!=='all'&&!KIDS[N.child])N.child='all';sel.value=N.child}
function nMatch(r){
 if(N.child!=='all'&&r.student_id!==N.child)return false;
 if(N.f==='all')return true;if(N.f==='unread')return !r.read;
 return (NK[r.kind]||{}).g===N.f}
function nBadge(){const u=N.rows.filter(r=>!r.read).length,b=$('nb-notifs');b.textContent=u>9?'9+':u;b.classList.toggle('on',u>0)}
function renderNotifs(){
 nBadge();const box=$('n-list');
 if(N.err){box.innerHTML='<div class="empty muted"><img src="assets/brand/icons/icon-lock.png" alt=""><p>تعذر تحميل الإشعارات. نفّذ ملف <b>edu_parent_center.sql</b> في Supabase ثم أعد المحاولة.</p></div>';$('n-more').classList.add('hidden');return}
 const rows=N.rows.filter(nMatch),shown=rows.slice(0,N.lim);
 if(!shown.length){box.innerHTML='<div class="empty muted"><img src="assets/brand/icons/icon-medal.png" alt=""><p>'+(N.rows.length?'لا توجد إشعارات في هذا التصنيف.':'لا توجد إشعارات بعد. ستظهر هنا فور أن يدخل ابنك اختباراً أو يشتري كتاباً أو يشترك مع معلم.')+'</p></div>';$('n-more').classList.add('hidden');return}
 box.innerHTML=shown.map(r=>{const k=NK[r.kind]||{ic:'🔔',c:''};
  return `<article class="nitem${r.read?'':' un'}" data-id="${r.id}"><div class="nico ${k.c}">${k.ic}</div><div class="nmid"><b>${esc(r.title)}</b>${r.body?`<p>${esc(r.body)}</p>`:''}<div class="nmeta">${r.student_id&&KIDS[r.student_id]?`<span class="who">${esc(KIDS[r.student_id])}</span>`:''}<span title="${esc(new Date(r.created_at).toLocaleString('ar-EG'))}">${ago(r.created_at)}</span></div></div></article>`}).join('');
 $('n-more').classList.toggle('hidden',rows.length<=N.lim)}
async function loadNotifs(quiet){
 const r=await sb.from('edu_parent_notifications').select('id,student_id,kind,title,body,meta,read,created_at').eq('parent_id',user.id).order('created_at',{ascending:false}).limit(300);
 if(r.error){N.err=true;if(!quiet)renderNotifs();return}
 N.err=false;const old=new Set(N.rows.map(x=>x.id));const fresh=N.loaded?(r.data||[]).filter(x=>!old.has(x.id)&&!x.read):[];
 N.rows=r.data||[];N.loaded=true;
 if(curView==='notifs'||!quiet)renderNotifs();else nBadge();
 fresh.slice(0,3).forEach(announce);
 if(fresh.some(x=>x.kind==='certificate'))certBadge(true)}
function announce(r){
 try{if(window.EduDialog&&EduDialog.toast&&curView!=='notifs')EduDialog.toast(r.title,'ok')}catch(_){}
 try{if('Notification' in window&&Notification.permission==='granted'&&document.hidden){const n=new Notification(r.title,{body:r.body||'',icon:'assets/favicon.png',tag:'edu-p-'+r.id,dir:'rtl',lang:'ar'});n.onclick=()=>{window.focus();setView('notifs');n.close()}}}catch(_){}}
document.querySelectorAll('#n-chips .chip').forEach(b=>b.onclick=()=>{N.f=b.dataset.f;N.lim=30;document.querySelectorAll('#n-chips .chip').forEach(x=>x.classList.toggle('on',x===b));renderNotifs()});
$('n-child').onchange=e=>{N.child=e.target.value;N.lim=30;renderNotifs()};
$('n-more').onclick=()=>{N.lim+=30;renderNotifs()};
$('n-readall').onclick=async()=>{const b=$('n-readall');b.disabled=true;const r=await sb.rpc('edu_parent_mark_notifs_read');b.disabled=false;
 if(r.error)return EduDialog.toast('تعذر التحديث','err');N.rows.forEach(x=>x.read=true);renderNotifs()};
$('n-list').onclick=async e=>{const a=e.target.closest('.nitem.un');if(!a)return;const id=+a.dataset.id;a.classList.remove('un');
 const row=N.rows.find(x=>x.id===id);if(row)row.read=true;nBadge();await sb.rpc('edu_parent_mark_notifs_read',{p_ids:[id]})};
function permLabel(){const b=$('n-perm');if(!('Notification' in window)){b.classList.add('hidden');return}
 b.textContent=Notification.permission==='granted'?'🔔 التنبيهات مفعّلة':'🔔 تفعيل تنبيهات المتصفح';b.disabled=Notification.permission==='granted'}
$('n-perm').onclick=async()=>{try{const p=await Notification.requestPermission();permLabel();if(p==='denied')EduDialog.toast('تم حظر التنبيهات من إعدادات المتصفح','err')}catch(_){}};


/* =====================================================================
   الشهادات والتفوق
   ===================================================================== */
const CERTS={rows:[],err:null,loaded:false};
const SEEN_KEY='edu_p_certs_seen';
function certSeen(){try{return Number(localStorage.getItem(SEEN_KEY))||0}catch(_){return 0}}
function kidStats(as,pcts,avg,secs,ps){
 const best=pcts.length?Math.max(...pcts):0,perfect=pcts.filter(x=>x>=99.5).length,exc=pcts.filter(x=>x>=90).length;
 let top=null;secs.forEach(sc=>{if(!sc.tests.length)return;const a=sc.tests.reduce((t,x)=>t+x.pct,0)/sc.tests.length;if(!top||a>top.avg)top={subject:sc.subject,avg:a}});
 return{n:pcts.length,avg,best,perfect,exc,top,xp:ps.reduce((t,x)=>t+(Number(x.xp)||0),0),stars:ps.reduce((t,x)=>t+(Number(x.stars)||0),0),level:ps.reduce((t,x)=>Math.max(t,Number(x.level)||0),0)}}
function excellenceLine(st,nc){
 if(!st||!st.n)return nc?'🏅 حصل على '+num(nc)+' شهادة — بداية رائعة!':'ابدأ بتشجيعه على أول اختبار، وستظهر هنا نتائجه وشهاداته.';
 if(st.perfect)return '🌟 حقق الدرجة النهائية في '+num(st.perfect)+' اختبار'+(st.top?' — الأقوى في «'+st.top.subject+'»':'')+'.';
 if(st.exc)return '⭐ تفوّق بنتيجة 90% فأكثر في '+num(st.exc)+' اختبار'+(st.top?' — الأقوى في «'+st.top.subject+'»':'')+'.';
 if(st.avg>=75)return '👏 متوسطه '+num(st.avg)+'% — مستوى جيد جداً'+(st.top?'، وأفضل مادة «'+st.top.subject+'»':'')+'.';
 return '💪 متوسطه '+num(st.avg)+'% — شجّعه ليصل إلى 90% وينال شهادة تفوق.'}
async function fetchCerts(){
 const r=await sb.rpc('edu_parent_student_certificates');
 if(r.error){CERTS.err=r.error.message||'error';return false}
 CERTS.err=null;CERTS.rows=r.data||[];CERTS.loaded=true;return true}
function certBadge(refetch){
 const run=()=>{const seen=certSeen(),n=CERTS.rows.filter(c=>+new Date(c.created_at)>seen).length,b=$('nb-certs');if(!b)return;
  if(curView==='certs')return;b.textContent=n>9?'9+':n;b.classList.toggle('on',n>0)};
 if(refetch||!CERTS.loaded)return fetchCerts().then(run);run()}
function certDate(d){try{return new Date(d).toLocaleDateString('ar-EG-u-nu-latn',{day:'numeric',month:'long',year:'numeric'})}catch(_){return''}}
const AUTO={on:true,busy:false};
function paintAuto(){const b=$('auto-sw');if(!b)return;b.setAttribute('aria-checked',AUTO.on?'true':'false');
 $('auto-sub').textContent=AUTO.on?'مفعّلة: عند استلام ابنك شهادة تصله منك رسالة تحفيزية تلقائياً.':'متوقفة: لن تُرسل رسالة تلقائية لابنك عند استلام شهادة (ستظل تصلك إشعارات الشهادات).'}
async function loadAuto(){const r=await sb.rpc('edu_parent_get_auto_motivation');if(!r.error&&typeof r.data==='boolean')AUTO.on=r.data;paintAuto()}
if($('auto-sw'))$('auto-sw').onclick=async()=>{if(AUTO.busy)return;AUTO.busy=true;const b=$('auto-sw'),want=!AUTO.on;b.disabled=true;
 const r=await sb.rpc('edu_parent_set_auto_motivation',{p_on:want});b.disabled=false;AUTO.busy=false;
 if(r.error)return EduDialog.toast('تعذر الحفظ — نفّذ edu_parent_certificates.sql في Supabase','err');
 AUTO.on=want;paintAuto();EduDialog.toast(want?'تم تشغيل الرسالة التحفيزية التلقائية':'تم إيقاف الرسالة التحفيزية التلقائية','ok')};
async function loadCerts(){
 loadAuto();
 const root=$('certs-root');if(!CERTS.loaded)root.innerHTML='<div class="empty muted"><p>جارٍ التحميل…</p></div>';
 const ok=await fetchCerts();
 if(!ok){root.innerHTML='<div class="empty muted"><img src="assets/brand/icons/icon-lock.png" alt=""><p>تعذر تحميل الشهادات. نفّذ ملف <b>edu_parent_certificates.sql</b> في Supabase ثم أعد المحاولة.</p></div>';return}
 const seen=certSeen();renderCerts(seen);
 try{localStorage.setItem(SEEN_KEY,String(Date.now()))}catch(_){}
 const b=$('nb-certs');if(b){b.textContent='0';b.classList.remove('on')}}
function renderCerts(seen){
 const root=$('certs-root'),ids=Object.keys(KIDS);
 if(!ids.length){root.innerHTML='<div class="empty muted"><img src="assets/brand/icons/icon-lock.png" alt=""><p>اربط ابنك أولاً لتظهر شهاداته وتفوقه هنا.</p></div>';return}
 root.innerHTML=ids.map(id=>{
  const rows=CERTS.rows.filter(c=>c.student_id===id),st=STATS[id];
  const kpis=st?`<div class="mini"><div><b>${num(rows.length)}</b><span>شهادة</span></div><div><b>${st.n?num(st.avg)+'%':'—'}</b><span>المتوسط العام</span></div><div><b>${st.n?num(st.best)+'%':'—'}</b><span>أفضل نتيجة</span></div><div><b>${num(st.exc)}</b><span>اختبار +90%</span></div>${st.level?`<div><b>${st.level}</b><span>أعلى مستوى</span></div><div><b>${num(st.stars)}</b><span>نجوم ⭐</span></div>`:''}</div>`:`<div class="mini"><div><b>${num(rows.length)}</b><span>شهادة</span></div></div>`;
  return `<article class="pc-sum"><div class="hd"><img src="assets/brand/characters/student-boy.png" alt=""><div><h3>${esc(KIDS[id])}</h3><small>${rows.length?'آخر شهادة: '+esc(certDate(rows[0].created_at)):'لا توجد شهادات بعد'}</small></div></div>${kpis}<div class="pc-hl">${esc(excellenceLine(st,rows.length))}</div>
   <div class="cg-cards">${rows.length?rows.map((c,i)=>`<div class="cg-card${+new Date(c.created_at)>seen?' new':''}"><canvas class="cg-th" data-c="${esc(c.id)}"></canvas><div class="cg-ci"><b>${esc(c.cert_type||'شهادة')}</b><span>${esc(c.student_name||KIDS[id])}</span><small>${esc(certDate(c.issue_date||c.created_at))}${c.teacher_name?' · '+esc(c.teacher_name):''}</small>${c.reason?`<small>${esc(c.reason)}</small>`:''}</div><div class="cg-ca"><button class="p" data-view="${esc(c.id)}" type="button">عرض الشهادة</button><button data-pdf="${esc(c.id)}" type="button">تنزيل PDF</button></div></div>`).join(''):'<div class="cg-empty">لم يحصل '+esc(KIDS[id])+' على شهادات بعد. بمجرد أن يستلم شهادة من معلمه ستظهر هنا وتصله منك رسالة تحفيزية تلقائياً 🎉</div>'}</div></article>`}).join('');
 const by=id=>CERTS.rows.find(c=>String(c.id)===String(id));
 root.querySelectorAll('canvas[data-c]').forEach(cv=>{const c=by(cv.dataset.c);if(!c)return;try{EduCert.lazy(cv,c,700);cv.onclick=()=>EduCert.view(c)}catch(_){}});
 root.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>{const c=by(b.dataset.view);if(c)EduCert.view(c)});
 root.querySelectorAll('[data-pdf]').forEach(b=>b.onclick=()=>{const c=by(b.dataset.pdf);if(c)EduCert.downloadPdf(c)})}

/* =====================================================================
   المراسلة (ولي الأمر ⇄ الطالب / المعلم)
   ===================================================================== */
const CH={contacts:[],msgs:[],cur:null,poll:null,ch:null,err:null,busy:false,readIds:new Set(),mark:null};
const tkey=(s,p)=>s+'|'+p;
function clock(d){try{return new Date(d).toLocaleTimeString('ar-EG-u-nu-latn',{hour:'numeric',minute:'2-digit'})}catch(_){return''}}
function dayLbl(d){const a=new Date(d),n=new Date(),f=x=>new Date(x.getFullYear(),x.getMonth(),x.getDate()).getTime(),df=Math.round((f(n)-f(a))/864e5);return df===0?'اليوم':df===1?'أمس':a.toLocaleDateString('ar-EG',{weekday:'long',day:'numeric',month:'long'})}
function chatBadge(){const u=CH.msgs.filter(m=>m.sender_role!=='parent'&&!m.read&&!m.deleted_for_all).length,b=$('nb-chat');b.textContent=u>9?'9+':u;b.classList.toggle('on',u>0)}
async function fetchChat(){
 const [c,m]=await Promise.all([sb.rpc('edu_parent_contacts'),sb.from('edu_parent_messages').select('*').eq('parent_id',user.id).order('created_at',{ascending:true}).limit(1000)]);
 if(c.error||m.error){CH.err=(c.error||m.error).message||'error';return false}
 CH.err=null;CH.contacts=c.data||[];CH.msgs=(m.data||[]).filter(x=>!x.deleted_for_parent&&!x.deleted_for_all);
 CH.msgs.forEach(x=>{if(CH.readIds.has(x.id))x.read=true});
 /* جهات لها رسائل لكنها لم تعد ضمن القائمة (مثلاً أُلغي الاشتراك) */
 const have=new Set(CH.contacts.map(x=>tkey(x.student_id,x.peer_id)));
 CH.msgs.forEach(x=>{const k=tkey(x.student_id,x.peer_id);if(!have.has(k)){have.add(k);CH.contacts.push({student_id:x.student_id,student_name:KIDS[x.student_id]||'طالب',peer_id:x.peer_id,peer_role:x.peer_role,peer_name:x.peer_role==='teacher'?'معلم':(KIDS[x.peer_id]||'طالب'),old:true})}});
 chatBadge();return true}
function renderContacts(){
 const box=$('chat-contacts');
 if(CH.err){box.innerHTML='<div class="empty muted"><img src="assets/brand/icons/icon-lock.png" alt=""><p>تعذر تحميل المراسلة. نفّذ ملف <b>edu_parent_center.sql</b> في Supabase ثم أعد المحاولة.</p></div>';return}
 if(!CH.contacts.length){box.innerHTML='<div class="empty muted"><img src="assets/brand/icons/icon-lock.png" alt=""><p>اربط ابنك أولاً لتتمكن من مراسلته ومراسلة معلميه.</p></div>';return}
 const info=c=>{const th=CH.msgs.filter(m=>m.student_id===c.student_id&&m.peer_id===c.peer_id);return{last:th[th.length-1],un:th.filter(m=>m.sender_role!=='parent'&&!m.read&&!m.deleted_for_all).length}};
 const byKid={};CH.contacts.forEach(c=>(byKid[c.student_id]??=[]).push(Object.assign({},c,info(c))));
 const multi=Object.keys(byKid).length>1;
 box.innerHTML=Object.keys(byKid).map(sid=>{
  const list=byKid[sid].sort((a,b)=>(b.last?+new Date(b.last.created_at):0)-(a.last?+new Date(a.last.created_at):0)||(a.peer_role==='student'?-1:1));
  return (multi||true?`<div class="gtitle">${esc(KIDS[sid]||list[0].student_name)}</div>`:'')+list.map(c=>{const t=c.peer_role==='teacher';
   return `<button class="citem" type="button" data-s="${esc(c.student_id)}" data-p="${esc(c.peer_id)}"><div class="cav${t?' t':''}">${esc((c.peer_name||'؟').trim().charAt(0))}</div><div class="cmid"><b>${esc(c.peer_name)}<span class="role-tag${t?' t':''}">${t?'معلم':'الابن'}</span></b><small>${c.last?(c.last.deleted_for_all?'🚫 تم حذف هذه الرسالة':(c.last.sender_role==='parent'?'أنت: ':'')+esc(c.last.body)):(t?'ابدأ محادثة مع معلم '+esc(c.student_name):'ابدأ محادثة مع ابنك')}</small></div>${c.un?`<span class="cun">${c.un}</span>`:''}</button>`}).join('')}).join('')}
async function loadChat(){
 try{await CH.mark}catch(_){}
 if(!CH.contacts.length)$('chat-contacts').innerHTML='<div class="empty muted"><p>جارٍ التحميل...</p></div>';
 await fetchChat();CH.cur=null;$('chat-thread-box').classList.add('hidden');$('chat-list-box').classList.remove('hidden');renderContacts()}
$('chat-contacts').onclick=e=>{const b=e.target.closest('.citem');if(!b)return;
 const c=CH.contacts.find(x=>x.student_id===b.dataset.s&&x.peer_id===b.dataset.p);if(!c)return;CH.cur=c;renderThread();startThreadPoll()};
const tk=r=>'<svg class="tk'+(r?' r':'')+'" viewBox="0 0 18 18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M1.5 9.5l3.5 3.5L12 5.5"/>'+(r?'<path d="M7 12.6l.9.9L16.3 5.5"/>':'')+'</svg>';
function threadRows(){const c=CH.cur;return CH.msgs.filter(m=>m.student_id===c.student_id&&m.peer_id===c.peer_id)}
function renderThread(stick){
 const c=CH.cur;if(!c)return;const t=c.peer_role==='teacher';
 $('chat-list-box').classList.add('hidden');const box=$('chat-thread-box');box.classList.remove('hidden');
 if(!box.dataset.k||box.dataset.k!==tkey(c.student_id,c.peer_id)){
  box.dataset.k=tkey(c.student_id,c.peer_id);
  box.innerHTML=`<div class="chat"><div class="chat-h"><button class="back" id="ct-back" type="button" aria-label="رجوع">→</button><div class="cav${t?' t':''}" style="width:40px;height:40px;font-size:16px">${esc((c.peer_name||'؟').trim().charAt(0))}</div><div class="cmid"><b>${esc(c.peer_name)}<span class="role-tag${t?' t':''}">${t?'معلم':'الابن'}</span></b><small>${t?'بخصوص: '+esc(c.student_name):'محادثة مباشرة مع ابنك'}</small></div></div>
   <div class="thread" id="ct-thread"></div>
   <div class="sendrow"><textarea id="ct-in" rows="1" maxlength="1000" placeholder="اكتب رسالتك..."></textarea><button class="send" id="ct-go" type="button" aria-label="إرسال"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M22 2L11 13"/><path d="M22 2l-7 20-4-9-9-4 20-7z"/></svg></button></div></div>`;
  $('ct-back').onclick=()=>{stopThreadPoll();box.dataset.k='';loadChat()};
  const inp=$('ct-in'),fit=()=>{inp.style.height='auto';inp.style.height=Math.min(inp.scrollHeight,110)+'px'};
  inp.oninput=fit;inp.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey){e.preventDefault();sendMsg()}};$('ct-go').onclick=sendMsg;stick=true;
  EduChatMenu.attach($('ct-thread'),{find:id=>CH.msgs.find(m=>String(m.id)===String(id)),mine:m=>m.sender_role==='parent',toast:(t,k)=>EduDialog.toast(t,k||'ok'),
   del:async(id,mode)=>{const r=await sb.rpc('edu_parent_delete_message',{p_id:Number(id),p_mode:mode});if(r.error)return EduDialog.toast('تعذر الحذف — نفّذ edu_parent_chat_delete.sql في Supabase','err');EduDialog.toast(mode==='all'?'تم حذف الرسالة للجميع':'تم حذف الرسالة','ok');await fetchChat();if(CH.cur){CH.cur=CH.contacts.find(x=>x.student_id===CH.cur.student_id&&x.peer_id===CH.cur.peer_id)||CH.cur;renderThread()}}})}
 const th=$('ct-thread'),near=stick||th.scrollHeight-th.scrollTop-th.clientHeight<90,rows=threadRows();
 if(!rows.length)th.innerHTML='<div class="empty muted" style="margin:auto"><p>ابدأ المحادثة — اكتب أول رسالة.</p></div>';
 else{let h='',pd='';rows.forEach(m=>{const dk=new Date(m.created_at).toDateString();if(dk!==pd){h+=`<div class="mday">${esc(dayLbl(m.created_at))}</div>`;pd=dk}
  const me=m.sender_role==='parent';h+=`<div class="mb${me?' me':''}${m.deleted_for_all?' del':''}" data-id="${esc(m.id)}">${EduChatMenu.inner(m,clock(m.created_at),me?tk(m.read):'')}</div>`});th.innerHTML=h}
 if(near)th.scrollTop=th.scrollHeight;
 if(rows.some(m=>m.sender_role!=='parent'&&!m.read)){rows.forEach(m=>{if(m.sender_role!=='parent'){m.read=true;CH.readIds.add(m.id)}});chatBadge();
  CH.mark=Promise.resolve(sb.rpc('edu_parent_mark_thread_read',{p_parent:user.id,p_student:c.student_id,p_peer:c.peer_id})).then(r=>{if(r&&r.error&&window.console)console.warn('mark_read',r.error.message)}).catch(()=>{})}}
async function sendMsg(){
 if(CH.busy||!CH.cur)return;const inp=$('ct-in'),v=inp.value.trim();if(!v)return;CH.busy=true;$('ct-go').disabled=true;
 const c=CH.cur,r=await sb.rpc('edu_parent_send_message',{p_student:c.student_id,p_peer:c.peer_id,p_body:v});
 CH.busy=false;$('ct-go').disabled=false;
 if(r.error){const m=r.error.message||'';return EduDialog.toast(/rate_limited/.test(m)?'رسائل كثيرة، انتظر قليلاً':/peer_not_allowed/.test(m)?'لا يمكنك مراسلة هذا المعلم':/student_not_linked/.test(m)?'هذا الطالب غير مرتبط بحسابك':'تعذر الإرسال','err')}
 inp.value='';inp.style.height='auto';await fetchChat();if(CH.cur){CH.cur=CH.contacts.find(x=>x.student_id===c.student_id&&x.peer_id===c.peer_id)||c;renderThread(true)}}
function startThreadPoll(){stopThreadPoll();CH.poll=setInterval(async()=>{if(curView!=='chat'||!CH.cur||document.hidden)return;if(await fetchChat()){CH.cur=CH.contacts.find(x=>x.student_id===CH.cur.student_id&&x.peer_id===CH.cur.peer_id)||CH.cur;renderThread()}},10000)}
function stopThreadPoll(){clearInterval(CH.poll);CH.poll=null}

/* =====================================================================
   تشغيل المركز: بث فوري + استطلاع احتياطي للشارات
   ===================================================================== */
function startCenter(){
 if(N.ch)return;permLabel();loadNotifs(true);certBadge(true);fetchChat().then(()=>{if(curView==='chat'&&!CH.cur)renderContacts()});
 try{
  N.ch=sb.channel('edu-parent-'+user.id)
   .on('postgres_changes',{event:'INSERT',schema:'public',table:'edu_parent_notifications',filter:'parent_id=eq.'+user.id},()=>loadNotifs(true))
   .on('postgres_changes',{event:'*',schema:'public',table:'edu_parent_messages',filter:'parent_id=eq.'+user.id},async()=>{if(await fetchChat()){if(curView==='chat'){if(CH.cur){CH.cur=CH.contacts.find(x=>x.student_id===CH.cur.student_id&&x.peer_id===CH.cur.peer_id)||CH.cur;renderThread()}else renderContacts()}}})
   .subscribe();
 }catch(_){}
 N.poll=setInterval(()=>{if(document.hidden)return;loadNotifs(true);if(curView!=='certs')certBadge(true);if(curView!=='chat'||!CH.cur)fetchChat().then(()=>{if(curView==='chat'&&!CH.cur)renderContacts()})},30000);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden&&user){loadNotifs(true)}})}
function stopCenter(){try{if(N.ch)sb.removeChannel(N.ch)}catch(_){}N.ch=null;clearInterval(N.poll);stopThreadPoll()}

(async()=>{const r=await sb.auth.getSession();if(r.data.session){try{await init(r.data.session.user)}catch(e){msg('auth-msg',e.message)}}})();
{const g=document.getElementById('go-wallet');if(g)g.addEventListener('click',function(){setView('wallet')});}
})();
