/* استراحات وإنذارات وقفل الاختبار — للطالب (exam.html) وللمعلم (صفحة مباشر) */
(function(){
const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const R={rest:'راحة',wc:'دورة المياه',sick:'مرض مفاجئ',emergency:'طارئ',tech:'مساعدة تقنية'};
const opts=Object.entries(R).map(([k,v])=>`<option value="${k}">${v}</option>`).join('');
const T=()=>sbClient.from('edu_exam_actions');
const AL={attention:'انتبه من فضلك',rules:'استمع إلى تعليمات الاختبار',time:'تذكير: راقب الوقت المتبقي',contact:'من فضلك تواصل مع المشرف',general:'إعلان عام للجنة'};
let ac=null;const vol=()=>{try{return +(localStorage.getItem('edu_alert_vol')??0.7)}catch(e){return 0.7}};
document.addEventListener('pointerdown',()=>{try{ac=ac||new(window.AudioContext||window.webkitAudioContext)();ac.resume()}catch(e){}});
function ring(text){if(!ac||ac.state!=='running'||vol()===0)return false;
 [0,.25,.5].forEach(d=>{const o=ac.createOscillator(),g=ac.createGain();o.frequency.value=880;g.gain.value=vol()*.5;o.connect(g).connect(ac.destination);o.start(ac.currentTime+d);o.stop(ac.currentTime+d+.15)});
 if(window.speechSynthesis){const u=new SpeechSynthesisUtterance(text);u.lang='ar';u.volume=vol();setTimeout(()=>speechSynthesis.speak(u),800)}return true}
const css=document.createElement('style');css.textContent='#xc-ov{position:fixed;inset:0;z-index:99990;background:rgba(8,20,56,.93);color:#fff;display:grid;place-content:center;gap:12px;text-align:center;padding:24px}#xc-bar{position:fixed;inset-inline-start:10px;bottom:10px;z-index:9000;display:flex;gap:6px;background:#fff;padding:8px;border-radius:14px;box-shadow:0 6px 20px #0003}.xc-r{border-bottom:1px solid #dde5f7;padding:8px 0}';document.head.appendChild(css);
if($('lvx'))return teacher();
const seen=new Set();
function over(html){let o=$('xc-ov');if(!html){if(o)o.remove();return}if(!o){o=document.createElement('div');o.id='xc-ov';o.dir='rtl';document.body.appendChild(o)}if(o.dataset.h!==html){o.dataset.h=html;o.innerHTML=html}}
async function tick(){
 const on=typeof state!=='undefined'&&state.inExam&&!state.finished&&state.exam;let bar=$('xc-bar');
 if(!on){if(bar)bar.remove();over('');return}
 if(!bar){bar=document.createElement('div');bar.id='xc-bar';bar.dir='rtl';bar.innerHTML=`<select id="xc-why">${opts}</select><button type="button" id="xc-ask">طلب استراحة</button><label>🔊<input type="range" id="xc-vol" min="0" max="1" step="0.1" aria-label="مستوى صوت التنبيهات" style="width:70px"></label><small id="xc-st"></small>`;document.body.appendChild(bar);
  $('xc-vol').value=vol();$('xc-vol').oninput=e=>{try{localStorage.setItem('edu_alert_vol',e.target.value)}catch(_){}};
  $('xc-ask').onclick=async()=>{const r=await T().insert({exam_id:String(state.exam.id),student_id:state.user.id,student_name:state.user.user_metadata?.full_name||state.user.full_name||'',kind:'break',reason:$('xc-why').value});$('xc-st').textContent=r.error?'تعذر الإرسال':'أُرسل للمشرف'}}
 const r=await T().select('*').eq('exam_id',String(state.exam.id)).eq('student_id',state.user.id).gte('created_at',new Date(state.t0-60000).toISOString()).order('created_at');if(r.error)return;
 const now=state.srv?state.srvStart+state.srv.el+performance.now()-state.srv.at:Date.now();
 let paused=0,view='';
 for(const a of r.data){
  if(a.kind==='break'){const s=Date.parse(a.started_at),end=s+a.minutes*60000;
   if(a.pause&&s)paused+=Math.max(0,Math.min(a.ended_at?Date.parse(a.ended_at):now,end)-s);
   if(a.status==='approved'&&now<end)view=`<h2>☕ استراحة (${a.minutes} دقيقة)</h2><p>${a.pause?'مؤقتك متوقف خلال مدة الاستراحة.':'تنبيه: مؤقتك مستمر خلال الاستراحة.'}</p><button type="button" data-back="${a.id}">عدت للاختبار</button>`;
   if(a.status==='rejected'&&$('xc-st'))$('xc-st').textContent='لم تتم الموافقة على الطلب';
  }else if(a.kind==='lock'&&a.status==='active')view=`<h2>🔒 أوقف المشرف اختبارك مؤقتًا</h2><p>${esc(a.note)}</p><p>المؤقت مستمر. انتظر تعليمات المشرف.</p>`;
  else if(a.kind==='warning'&&!seen.has(a.id)&&!view)view=`<h2>⚠️ تنبيه من المشرف</h2><p>${esc(a.note)}</p><button type="button" data-ok="${a.id}">فهمت</button>`;
 }
 state.paused=paused;over(view);
 for(const a of r.data)if(a.kind==='alert'&&a.status==='active'&&!seen.has(a.id)){seen.add(a.id);const t=a.note||AL[a.reason];$('xc-st').textContent='🔔 '+t;if(ring(t))await sbClient.rpc('edu_alert_seen',{p:a.id});else seen.delete(a.id)}
}
document.addEventListener('click',async e=>{const b=(e.target.closest('[data-ok],[data-back]')||e.target).dataset;if(b.ok){seen.add(b.ok);over('')}if(b.back){await sbClient.rpc('edu_break_end',{p:b.back});tick()}});
let busy=false;setInterval(async()=>{if(busy)return;busy=true;try{await tick()}finally{busy=false}},5000);
function teacher(){
 const box=document.createElement('div');box.className='xc';box.innerHTML=`<h3 class="xc-h"><i>🛡️</i>طلبات وإجراءات الاختبار</h3>
<div class="xc-box"><h4>☕ الاستراحة</h4><label class="xc-l" for="xc-min">مدة الاستراحة</label><div class="xc-min"><input id="xc-min" type="number" min="1" max="30" value="5"><span>دقيقة</span></div><label class="xc-sw"><span>إيقاف المؤقت أثناء الاستراحة</span><input type="checkbox" id="xc-pause" checked></label></div>
<div class="xc-box"><h4>🔔 تنبيه الطلاب</h4><label class="xc-l" for="xc-kind">نوع التنبيه</label><select id="xc-kind">${Object.entries(AL).map(([k,v])=>`<option value="${k}">${v}</option>`).join('')}</select><label class="xc-l" for="xc-to">المستلمون</label><select id="xc-to"><option value="all">كل المختبرين الآن</option></select><label class="xc-l" for="xc-note">رسالة التنبيه أو سبب القفل</label><input id="xc-note" placeholder="اكتب الرسالة (اختياري)"><button type="button" class="xc-main" data-a="sound">🔔 إرسال تنبيه صوتي</button></div>
<div class="xc-box"><h4>📋 طلبات الطلاب وسجل الإجراءات</h4><div id="xc-list"><p class="xc-empty">اختر الاختبار لعرض الطلبات والأحداث.</p></div></div>`;$('lvg').after(box);
 let rows=[],people={},groups={},last=0;
 async function load(){const id=$('lvx').value;if(!id||!$('lvg').offsetParent)return;
  const [a,l]=await Promise.all([T().select('*').eq('exam_id',id).order('created_at',{ascending:false}).limit(200),sbClient.from('exam_live').select('user_id,full_name,status').eq('exam_id',id).gte('updated_at',new Date(Date.now()-36e5).toISOString())]);
  if(a.error){$('xc-list').textContent='هذه الخدمة غير متاحة حاليًا، تواصل مع الدعم.';return}rows=a.data;people={};(l.data||[]).forEach(p=>{if(p.status!=='done')people[p.user_id]=p.full_name||'طالب'});
  const s=await sbClient.from('edu_committee_seats').select('committee_id,student_id,edu_committees(name)').eq('exam_id',id),coms={};(s.data||[]).forEach(x=>(coms[x.committee_id]=coms[x.committee_id]||{n:x.edu_committees?.name,u:[]}).u.push(x.student_id));groups=coms;
  const to=$('xc-to'),old=to.value;to.innerHTML='<option value="all">كل المختبرين الآن</option>'+Object.entries(coms).map(([k,c])=>`<option value="c:${k}">لجنة ${esc(c.n)}</option>`).join('')+Object.entries(people).map(([u,n])=>`<option value="u:${u}">${esc(n)}</option>`).join('');if([...to.options].some(o=>o.value===old))to.value=old;
  $('xc-list').innerHTML=rows.filter(x=>x.status==='pending').map(x=>`<div class="xc-r">🙋 <b>${esc(x.student_name||people[x.student_id]||'طالب')}</b> — ${esc(R[x.reason]||x.reason)} <button type="button" data-a="approve" data-id="${x.id}">موافقة</button> <button type="button" data-a="reject" data-id="${x.id}">رفض</button></div>`).join('')
  +Object.entries(people).map(([u,n])=>{const lk=rows.find(x=>x.student_id===u&&x.kind==='lock'&&x.status==='active');return `<div class="xc-r"><b>${esc(n)}</b> <button type="button" data-a="call" data-u="${u}">📹 اتصال</button> <button type="button" data-a="warn" data-u="${u}">إنذار</button> <button type="button" data-a="${lk?'unlock':'lock'}" data-u="${u}" data-id="${lk?.id||''}">${lk?'فتح الاختبار':'قفل'}</button></div>`}).join('')
  +rows.slice(0,15).map(x=>`<div class="xc-log"><small>${new Date(x.created_at).toLocaleTimeString('ar-EG')} — ${esc(x.student_name||people[x.student_id]||'طالب')} — ${({break:'استراحة',warning:'إنذار',lock:'قفل',alert:'تنبيه صوتي'})[x.kind]} (${({pending:'معلّق',approved:'موافق',rejected:'مرفوض',active:'ساري',ended:x.kind==='alert'?'وصل':'انتهى'})[x.status]}) ${esc(x.note||R[x.reason]||'')}</small></div>`).join('')||'<p class="xc-empty">لا توجد أحداث بعد.</p>'}
 box.onclick=async e=>{const t=e.target.closest('[data-a]');if(!t)return;const {a,u,id}=t.dataset;
  if(a==='call')return EduCall.start($('lvx').value,u);
  if(a==='sound'){if(Date.now()-last<10000)return EduUI.toast('انتظر 10 ثوانٍ قبل إرسال تنبيه جديد','err');
   const v=$('xc-to').value,list=(v==='all'?Object.keys(people):v.startsWith('c:')?groups[v.slice(2)].u.filter(x=>people[x]):[v.slice(2)]);
   if(!list.length)return EduUI.toast('لا يوجد طلاب يختبرون الآن','err');
   if(!await EduUI.confirm(`إرسال التنبيه إلى ${list.length} طالب؟`,{title:'تأكيد الإرسال'}))return;last=Date.now();
   const x=await T().insert(list.map(s=>({exam_id:$('lvx').value,student_id:s,student_name:people[s],kind:'alert',reason:$('xc-kind').value,status:'active',note:$('xc-note').value.trim()||null})));
   EduUI.toast(x.error?'تعذر الإرسال. '+EduErr(x.error):'أُرسل التنبيه',x.error?'err':'ok');return load()}t.disabled=true;
  const me=(await sbClient.auth.getUser()).data.user.id,now=new Date().toISOString(),note=$('xc-note').value.trim();let r;
  if(a==='approve')r=await T().update({status:'approved',minutes:Math.min(30,Math.max(1,+$('xc-min').value||5)),pause:$('xc-pause').checked,started_at:now,decided_by:me}).eq('id',id);
  else if(a==='reject')r=await T().update({status:'rejected',decided_by:me}).eq('id',id);
  else if(a==='unlock')r=await T().update({status:'ended',ended_at:now}).eq('id',id);
  else r=await T().insert({exam_id:$('lvx').value,student_id:u,student_name:people[u],kind:a==='warn'?'warning':'lock',status:'active',note,decided_by:me});
  if(r.error)EduUI.toast('تعذر التنفيذ. '+EduErr(r.error),'err');load()};
 setInterval(load,5000);
}
})();
