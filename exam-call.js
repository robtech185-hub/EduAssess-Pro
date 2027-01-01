/* اتصال مرئي وصوتي (WebRTC) بين المشرف والطالب. لا يُفتح ميكروفون الطالب إلا بموافقته. */
(function(){
// لشبكات الهاتف أضف خادم TURN: window.EDU_ICE=[{urls:'turn:...',username:'..',credential:'..'}]
const ICE=window.EDU_ICE||[{urls:'stun:stun.l.google.com:19302'}];
let pc=null,ch=null,mine=[],box=null,wait=0;
const $=i=>document.getElementById(i),status=t=>{if($('ec-st'))$('ec-st').textContent=t};
const send=(c,event,payload)=>c.send({type:'broadcast',event,payload:payload||{}});
const join=(exam,uid,on)=>new Promise((res,rej)=>{const c=sbClient.channel(`call:${exam}:${uid}`,{config:{private:true}});Object.entries(on).forEach(([event,f])=>c.on('broadcast',{event},m=>f(m.payload)));c.subscribe(s=>{if(s==='SUBSCRIBED')res(c);else if(s==='CHANNEL_ERROR')rej(new Error('channel'))})});
function ui(html){if(!box){box=document.createElement('div');box.dir='rtl';box.style.cssText='position:fixed;inset:0;z-index:99995;background:#08142f;color:#fff;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;padding:16px;text-align:center';document.body.appendChild(box)}box.innerHTML=html}
const screen=()=>ui('<p id="ec-st">جارٍ الاتصال…</p><video id="ec-r" autoplay playsinline style="width:100%;max-width:640px;max-height:55vh;background:#000;border-radius:16px"></video><video id="ec-l" autoplay playsinline muted style="width:130px;background:#000;border-radius:12px"></video><button type="button" id="ec-x">إنهاء الاتصال</button>');
function close(tell){clearTimeout(wait);if(tell&&ch)send(ch,'bye');if(pc)pc.close();pc=null;mine.forEach(t=>t.stop());mine=[];if(box)box.remove();box=null}
async function media(){ // الميكروفون أولًا، والكاميرا إن أمكن (نعيد استخدام كاميرا المراقبة)
 const out=[];
 try{const a=await navigator.mediaDevices.getUserMedia({audio:true});out.push(...a.getTracks());mine.push(...a.getTracks())}catch(e){status('الميكروفون غير مسموح')}
 const cam=window.EduCam&&window.EduCam.getVideoTracks().find(t=>t.readyState==='live');
 if(cam)out.push(cam);else try{const v=await navigator.mediaDevices.getUserMedia({video:true});out.push(...v.getTracks());mine.push(...v.getTracks())}catch(e){status('الكاميرا غير متاحة أو غير مسموحة')}
 return out}
function peer(){pc=new RTCPeerConnection({iceServers:ICE});
 pc.ontrack=e=>{const v=$('ec-r');if(!v)return;v.srcObject=v.srcObject||new MediaStream();v.srcObject.addTrack(e.track);v.play().catch(()=>{});
  if(e.track.kind==='video'){e.track.onmute=()=>status('كاميرا الطرف الآخر متوقفة');e.track.onunmute=()=>status('متصل')}};
 pc.onconnectionstatechange=()=>status({connected:'متصل',disconnected:'انقطع الاتصال… محاولة العودة',failed:'تعذر الاتصال (قد تحتاج الشبكة إلى خادم TURN)'}[pc.connectionState]||'جارٍ الاتصال…')}
const gathered=()=>new Promise(r=>{if(pc.iceGatheringState==='complete')return r();const t=setTimeout(r,3000);pc.addEventListener('icegatheringstatechange',()=>{if(pc.iceGatheringState==='complete'){clearTimeout(t);r()}})});
function wire(tracks){$('ec-l').srcObject=new MediaStream(tracks.filter(t=>t.kind==='video'));$('ec-x').onclick=()=>close(true)}
/* المشرف */
async function start(exam,uid){
 if(pc||box)return;screen();
 try{const tracks=await media();peer();wire(tracks);
  ['audio','video'].forEach(k=>{const t=tracks.find(x=>x.kind===k);pc.addTransceiver(t||k,{direction:'sendrecv'})});
  await pc.setLocalDescription(await pc.createOffer());await gathered();
  if(ch)await sbClient.removeChannel(ch);
  ch=await join(exam,uid,{answer:async d=>{clearTimeout(wait);if(pc)await pc.setRemoteDescription(d)},decline:()=>{status('رفض الطالب المكالمة');setTimeout(()=>close(),2500)},bye:()=>close()});
  send(ch,'offer',pc.localDescription.toJSON());status('بانتظار موافقة الطالب…');
  wait=setTimeout(()=>status('لا يوجد رد من الطالب'),30000);
 }catch(e){status('تعذر بدء الاتصال: '+e.message)}}
/* الطالب */
let key='';
async function listen(){
 const on=typeof state!=='undefined'&&state.inExam&&!state.finished&&state.exam;
 const k=on?`${state.exam.id}:${state.user.id}`:'';if(k===key)return;key=k;
 close(true);if(ch){await sbClient.removeChannel(ch);ch=null}if(!k)return;
 try{ch=await join(state.exam.id,state.user.id,{bye:()=>close(),offer:d=>{if(pc||box)return;
  ui('<h2>📹 المشرف يطلب التحدث معك</h2><button type="button" id="ec-y">موافق</button><button type="button" id="ec-n">رفض</button>');
  $('ec-n').onclick=()=>{send(ch,'decline');close()};
  $('ec-y').onclick=async()=>{screen();try{peer();await pc.setRemoteDescription(d);const tracks=await media();wire(tracks);
    pc.getTransceivers().forEach(x=>{const t=tracks.find(m=>m.kind===x.receiver.track.kind);if(t){x.sender.replaceTrack(t);x.direction='sendrecv'}});
    await pc.setLocalDescription(await pc.createAnswer());await gathered();send(ch,'answer',pc.localDescription.toJSON())}catch(e){status('تعذر الاتصال: '+e.message)}}}})}catch(e){key=''}}
if(!$('lvx'))setInterval(listen,3000);
window.EduCall={start};
})();
