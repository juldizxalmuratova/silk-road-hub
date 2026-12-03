/* =====================================================================
   Host stays: request with date checks, host answer, messages, contacts
   after acceptance, cancellation, blocked dates and two-way reviews.
   Demo mode keeps everything in this browser. In database mode this
   switches on after supabase/05_stays.sql is run; until then the earlier
   simple request flow is used. Paid stays: a 10% booking fee is paid online
   after the host accepts (TEST payment), the rest to the host in person.
   ===================================================================== */
let skStayOk=!window.sb;
async function skStayReady(){if(skStayOk)return true;try{const r=await window.sb.from('stay_messages').select('id').limit(1);skStayOk=!r.error}catch(e){}return skStayOk}

const SK_FEE=0.10,SK_HOLD=48*36e5;
const skFee=(price,nights)=>skCents((price||0)*nights*SK_FEE);
const skUnlocked=r=>r.status==='accepted'&&(!r.fee||!!r.paidAt);
const skHeld=r=>r.status==='accepted'&&(skUnlocked(r)||Date.now()-new Date(r.acceptedAt).getTime()<SK_HOLD);
const skDeadline=r=>new Date(new Date(r.acceptedAt).getTime()+SK_HOLD).toLocaleString(undefined,{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
const skHide=t=>String(t||'').replace(/[\p{L}\d._%+-]+@[\p{L}\d.-]+\.\p{L}{2,}|(https?:\/\/)?(t\.me|wa\.me)\/\S+|@\w{4,}/gu,'[contact hidden until booked]').replace(/\+?\d([ ().-]?\d){8,}/g,'[contact hidden until booked]');
const skPlain=s=>String(s??'').replace(/&amp;/g,'&');
const skPlus=(iso,n)=>{const d=new Date(iso+'T00:00:00');d.setDate(d.getDate()+n);return skISO(d)};
const skOverlap=(a,b,c,d)=>a<d&&c<b;
const skHostById=id=>allH().find(h=>h.id===id)||HOSTU.find(h=>h.id===id);
/* what the person sees: a pending request whose date passed has expired; an accepted one that ended is completed */
function skState(r){const today=skInDays(0);
 if(r.status==='pending'&&r.date<today)return'expired';
 if(r.status==='accepted'){if(!skUnlocked(r))return skHeld(r)&&r.date>=today?'unpaid':'lapsed';if(skPlus(r.date,r.nights)<=today)return'completed'}return r.status}
const SK_STAY={pending:['Waiting for the host','warn'],accepted:['Confirmed','ok'],unpaid:['Accepted · fee due','info'],lapsed:['Fee not paid in time','bad'],declined:['Declined','bad'],cancelled:['Cancelled','bad'],expired:['Expired','bad'],completed:['Completed','info']};
const skStayPill=s=>`<span class="pill ${(SK_STAY[s]||[])[1]||''}">${(SK_STAY[s]||[s])[0]}</span>`;
const skCost=(price,nights)=>price?money(skCents(price*nights)):'Free stay';

/* ---------- data: browser (demo) ---------- */
const skSaveRQ=()=>store.set('rq',RQ);
const skNeed=(ok,msg)=>{if(!ok)throw new Error(msg)};
function skBusyLocal(h,skip){return[...RQ.filter(r=>r.hostId===h.id&&skHeld(r)&&r.id!==skip).map(r=>({from:r.date,to:skPlus(r.date,r.nights)})),...(h.blocks||[])].filter(b=>b.to>skInDays(0)).sort((a,b)=>a.from<b.from?-1:1)}
const SK_LOCAL={
 async list(){const h=myHost(),me=state.user.email;return RQ.map(r=>Object.assign(r,{mine:r.from===me,hosting:!!h&&r.hostId===h.id})).filter(r=>r.mine||r.hosting)},
 async busy(h){return skBusyLocal(h)},
 async request(h,d){skNeed(!(myHost()&&myHost().id===h.id),'You cannot request your own home.');
  skNeed(!skBusyLocal(h).some(b=>skOverlap(d.date,skPlus(d.date,d.nights),b.from,b.to)),'Those dates are already taken.');
  skNeed(!RQ.some(r=>r.hostId===h.id&&r.from===state.user.email&&(r.status==='pending'||skHeld(r))&&skOverlap(d.date,skPlus(d.date,d.nights),r.date,skPlus(r.date,r.nights))),'You already have a request for these dates.');
  RQ.unshift({id:'R'+Date.now(),hostId:h.id,hostName:h.name,from:state.user.email,name:state.user.name,country:state.user.country,date:d.date,nights:d.nights,guests:d.guests,msg:skHide(d.message),time:d.time,price:h.price||0,fee:skFee(h.price,d.nights),status:'pending',phones:{guest:d.phone},messages:[],reviews:{}});skSaveRQ()},
 async detail(r){return{messages:(r.messages||[]).map(m=>({mine:m.by===state.user.email,body:m.body,at:m.at})),other:skUnlocked(r)?(r.phones||{})[r.mine?'host':'guest']:'',reviews:r.reviews||{},guest:r.hosting?{country:r.country}:null}},
 async answer(r,yes,reply,phone){skNeed(r.status==='pending','This request was already answered.');const h=myHost();
  if(yes){skNeed(phone.length>=5,'Enter a phone number your guest can reach.');const end=skPlus(r.date,r.nights);skNeed(!skBusyLocal(h,r.id).some(b=>skOverlap(r.date,end,b.from,b.to)),'Those dates are already taken.');
   r.phones={...r.phones,host:phone};if(!r.fee)skCloseOverlaps(r)}
  Object.assign(r,{status:yes?'accepted':'declined',acceptedAt:yes?Date.now():null,reply:yes&&!r.fee?reply:skHide(reply),closedBy:yes?'':'host'});skSaveRQ()},
 async pay(r,brand,last4){skNeed(r.mine&&r.fee&&!r.paidAt&&skHeld(r)&&r.date>=skInDays(0),'This fee can no longer be paid. Send a new request.');
  r.paidAt=Date.now();skCloseOverlaps(r);skSaveRQ();
  BK.unshift({by:state.user.email,buyer:state.user.name,ts:Date.now(),id:'SK-'+Math.floor(10000+Math.random()*89999),stayId:r.id,t:'Stay booking fee: '+skPlain(r.hostName),k:'stay',who:'Silkora',tot:r.fee,fee:r.fee,pay:0,full:skCents(r.price*r.nights),status:'paid',card:last4,d:new Date().toLocaleDateString(),date:r.date,rating:0});store.set('bk',BK)},
 async cancel(r,reason){skNeed(r.mine||reason.length>=5,'Tell your guest why you are cancelling.');const back=!r.mine||skDaysTo(r.date)>=7;Object.assign(r,{status:'cancelled',closedBy:r.mine?'guest':'host',reason:skHide(reason),feeBack:!!r.paidAt&&back});skSaveRQ();
  const o=BK.find(b=>b.stayId===r.id&&b.status==='paid');if(o){o.status=back?'cancelled':'forfeited';store.set('bk',BK)}},
 async message(r,body){(r.messages=r.messages||[]).push({by:state.user.email,body:skUnlocked(r)?body:skHide(body),at:Date.now()});skSaveRQ()},
 async review(r,rating,comment){r.reviews={...r.reviews,[r.mine?'guest':'host']:{rating,comment,author:String(state.user.name).split(' ')[0]}};skSaveRQ()},
 async blocks(h){return(h.blocks||[]).filter(b=>b.to>skInDays(0))},
 async block(h,from,to){h.blocks=[...(h.blocks||[]),{id:'B'+Date.now(),from,to}];persistH()},
 async unblock(h,b){h.blocks=(h.blocks||[]).filter(x=>x.id!==b.id);persistH()},
 async hostReviews(h){return RQ.filter(r=>r.hostId===h.id&&r.reviews&&r.reviews.guest).map(r=>r.reviews.guest)}};

function skCloseOverlaps(r){const end=skPlus(r.date,r.nights);RQ.forEach(o=>{if(o!==r&&o.hostId===r.hostId&&o.status==='pending'&&skOverlap(r.date,end,o.date,skPlus(o.date,o.nights)))Object.assign(o,{status:'declined',closedBy:'system',reason:'Those dates were booked by another guest.'})})}

/* ---------- data: database ---------- */
const skDb=async p=>{const r=await p;if(r.error)throw new Error(r.error.message);return r.data};
const skRpc=(f,a)=>skDb(window.sb.rpc(f,a));
const skUid=async()=>(await window.sb.auth.getSession()).data.session.user.id;
const SK_REMOTE={
 async list(){const uid=await skUid(),d=await skDb(window.sb.from('stay_requests').select('*').order('created_at',{ascending:false}));
  const own=HOSTU.map(h=>h.id),names=Object.fromEntries([...HOSTD,...HOSTU].map(h=>[h.id,h.name]));
  return d.map(r=>({id:r.id,hostId:r.host_id,hostName:names[r.host_id]||'Host',mine:r.traveller_id===uid,hosting:own.includes(r.host_id),name:r.traveller_name||'Traveller',date:r.arrival_date,nights:r.nights,guests:r.guests,msg:r.message||'',time:r.arrival_time,price:+(r.price_per_night||0),fee:+(r.fee_usd||0),acceptedAt:r.accepted_at,paidAt:r.fee_paid_at,status:r.status,reply:r.host_reply,closedBy:r.closed_by,reason:r.close_reason})).filter(r=>r.mine||r.hosting)},
 async busy(h){return(await skRpc('host_busy',{p_host:h.id})).map(b=>({from:b.date_from,to:b.date_to}))},
 async request(h,d){await skRpc('request_stay',{p_host:h.id,p_arrival:d.date,p_nights:d.nights,p_guests:d.guests,p_message:d.message,p_phone:d.phone,p_time:d.time})},
 async detail(r){const uid=await skUid(),t=n=>skDb(window.sb.from(n).select('*').eq('request_id',r.id));
  const[m,c,v,guest]=await Promise.all([t('stay_messages'),t('stay_contacts'),t('stay_reviews'),r.hosting?skRpc('stay_guest',{p_id:r.id}):null]);
  return{messages:m.sort((a,b)=>a.created_at<b.created_at?-1:1).map(x=>({mine:x.sender_id===uid,body:x.body,at:x.created_at})),other:(c.find(x=>x.user_id!==uid)||{}).phone||'',reviews:Object.fromEntries(v.map(x=>[x.author_role,x])),guest}},
 async answer(r,yes,reply,phone){await skRpc('answer_stay',{p_id:r.id,p_accept:yes,p_reply:reply,p_phone:phone})},
 async pay(r,brand,last4){await skRpc('pay_stay_fee',{p_id:r.id,p_brand:brand,p_last4:last4});await window.skReloadOrders().catch(console.warn)},
 async cancel(r,reason){await skRpc('cancel_stay',{p_id:r.id,p_reason:reason});await window.skReloadOrders().catch(console.warn)},
 async message(r,body){await skRpc('send_stay_message',{p_id:r.id,p_body:body})},
 async review(r,rating,comment){await skRpc('review_stay',{p_id:r.id,p_rating:rating,p_comment:comment})},
 async blocks(h){return(await skDb(window.sb.from('host_blocks').select('*').eq('host_id',h.id).gt('date_to',skInDays(0)).order('date_from'))).map(b=>({id:b.id,from:b.date_from,to:b.date_to}))},
 async block(h,from,to){await skDb(window.sb.from('host_blocks').insert({host_id:h.id,date_from:from,date_to:to}))},
 async unblock(h,b){await skDb(window.sb.from('host_blocks').delete().eq('id',b.id))},
 async hostReviews(h){return skRpc('host_review_list',{p_host:h.id})}};
const skStays=()=>window.sb?SK_REMOTE:SK_LOCAL;

/* ---------- request form ---------- */
const skPrevReq=reqStay;
reqStay=async function(id){if(!(await skStayReady()))return skPrevReq(id);
 const h=skHostById(id);if(!h)return;const max=h.max||2,reqs=[...(h.reqs||[]),h.reqText].filter(Boolean),demo=!h.ownerId;
 mdl(`<h2>Request a stay with ${esc(h.name)}</h2><p class="mut">${esc(h.city)}, ${esc(h.country)} · ${esc(h.priceNote)}</p>
<ol class="sk-steps"><li class="on">Send request</li><li>Host accepts</li>${h.price?'<li>Pay 10% fee</li>':''}<li>Stay and review</li></ol>
${demo?'<p class="sk-note">This is a <b>demo profile</b>. Your request is saved, but no real person will answer it.</p>':''}
<div class="two sk-dates"><div><label for="st_in">Check-in</label><input id="st_in" type="date" min="${skInDays(0)}" max="${skInDays(365)}"></div><div><label for="st_out">Check-out</label><input id="st_out" type="date" min="${skInDays(1)}" max="${skInDays(395)}"></div></div>
<p class="mut" id="st_busy">Checking available dates…</p>${h.avail?`<p class="mut">Host availability: ${esc(h.avail)}</p>`:''}
<label for="st_g">Guests</label><select id="st_g">${Array.from({length:max},(_,i)=>`<option>${i+1}</option>`).join('')}</select>
<label for="st_t">Expected arrival time</label><select id="st_t"><option>Morning</option><option selected>Afternoon</option><option>Evening</option><option>Late night</option></select>
<label for="st_m">Introduce yourself</label><textarea id="st_m" rows="4" maxlength="2000" placeholder="Who you are, why you are visiting and who is coming with you"></textarea><small class="mut" id="st_cnt">At least 20 characters</small>
<label for="st_p">Your phone</label><input id="st_p" type="tel" autocomplete="tel" maxlength="40" placeholder="+998 90 123 45 67"><small class="mut">Shared with the host only once the stay is confirmed.</small>
${reqs.length?`<div class="panel"><b>The host asks guests to</b><ul>${reqs.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></div>`:''}
<label class="sk-check"><input type="checkbox" id="st_ok"> I will respect the home and the host’s requirements</label>
<div class="panel sk-sum" id="st_sum"></div><p class="err" id="st_e" role="alert"></p><div class="row"><button type="button" class="btn" id="st_go">Send request</button><button type="button" class="btn alt" onclick="mdl()">Cancel</button></div>`);
 let busy=[];const val=i=>q('#'+i).value.trim();
 const nights=()=>{const a=val('st_in'),b=val('st_out');return a&&b?Math.round((new Date(b+'T00:00')-new Date(a+'T00:00'))/864e5):0};
 const sum=()=>{const n=nights();const total=skCents((h.price||0)*n),fee=skFee(h.price,n);q('#st_sum').innerHTML=n<=0?'<div><span>Choose your dates to see the total.</span></div>':`<div><span>${n} night${n>1?'s':''}${h.price?` × $${h.price}`:''}</span><b>${h.price?money(total):'Free'}</b></div>`+(h.price?`<div class="now"><span>Booking fee 10%, online after acceptance</span><b>${money(fee)}</b></div><div><span>Paid to the host on arrival</span><b>${money(skCents(total-fee))}</b></div><div><span>Nothing to pay now. The fee is returned if the host cancels, or if you cancel 7 days or more before arrival.</span></div>`:'<div><span>Free stay, no booking fee. A small gift or help is a kind gesture.</span></div>')};
 q('#st_in').onchange=()=>{const a=val('st_in');if(a){q('#st_out').min=skPlus(a,1);if(!val('st_out')||val('st_out')<=a)q('#st_out').value=skPlus(a,1)}sum()};q('#st_out').onchange=sum;sum();
 q('#st_m').oninput=()=>{const n=val('st_m').length;q('#st_cnt').textContent=n<20?`${20-n} more characters needed`:`${n} characters`};
 q('#st_go').onclick=async()=>{const e=q('#st_e'),a=val('st_in'),n=nights(),end=a&&n>0?skPlus(a,n):'';
  const months=h.months||[];let bad='';
  if(!a||a<skInDays(0))bad='Choose a check-in date.';else if(n<1||n>30)bad='Check-out must be 1 to 30 nights after check-in.';
  else if(months.length&&Array.from({length:n},(_,i)=>+skPlus(a,i).slice(5,7)-1).some(m=>!months.includes(m)))bad='The host is not available in those months.';
  else if(busy.some(b=>skOverlap(a,end,b.from,b.to)))bad='Those dates are already taken.';
  else if(val('st_m').length<20)bad='Introduce yourself in at least 20 characters.';else if(val('st_p').length<5)bad='Enter a phone number.';else if(!q('#st_ok').checked)bad='Please confirm that you will respect the requirements.';
  if(bad)return e.textContent=bad;
  const go1=q('#st_go');go1.disabled=true;e.textContent='';
  try{await skStays().request(h,{date:a,nights:n,guests:+val('st_g'),message:val('st_m'),phone:val('st_p'),time:val('st_t')});mdl();toast('Request sent to '+h.name);go('profile')}
  catch(x){e.textContent=x.message;go1.disabled=false}};
 try{busy=await skStays().busy(h);const el=q('#st_busy');if(el)el.textContent=busy.length?'Already taken: '+busy.map(b=>`${skNice(b.from)} to ${skNice(b.to)}`).join('; '):'No dates are taken yet.'}catch(x){const el=q('#st_busy');if(el)el.textContent=''}};

/* ---------- one request: timeline, messages, contacts, actions ---------- */
async function skStayOpen(r){
 mdl('<h2>Stay</h2><p class="mut">Loading…</p>');const token=q('#mdl .sheet');
 let d;try{d=await skStays().detail(r)}catch(e){if(token.isConnected)mdl(`<h2>Stay</h2><p class="err">${esc(e.message)}</p>`);return}
 if(!token.isConnected)return;
 const s=skState(r),who=r.mine?skPlain(r.hostName):r.name,steps=r.fee?['Requested','Accepted','Confirmed','Completed']:['Requested','Confirmed','Completed'];
 const done=(r.fee?{pending:1,unpaid:2,accepted:3,completed:4}:{pending:1,accepted:2,completed:3})[s]||0,rest=skCents(r.price*r.nights-(r.fee||0));
 mdl(`<div class="sk-bk-top"><h2>${r.mine?'Stay with':'Request from'} ${esc(who)}</h2>${skStayPill(s)}</div>
${done?`<ol class="sk-steps">${steps.map((x,i)=>`<li class="${i<done?'on':''}">${x}</li>`).join('')}</ol>`:''}
<div class="panel sk-sum"><div><span>Check-in</span><b>${skNice(r.date)}${r.time?' · '+esc(r.time):''}</b></div><div><span>Check-out</span><b>${skNice(skPlus(r.date,r.nights))}</b></div><div><span>Nights · guests</span><b>${r.nights} · ${r.guests}</b></div><div class="now"><span>Total</span><b>${skCost(r.price,r.nights)}</b></div>${r.fee?`<div><span>Booking fee 10% (online)${r.paidAt?' · paid':''}</span><b>${money(r.fee)}</b></div><div><span>To the host on arrival</span><b>${money(rest)}</b></div>`:''}</div>
<div id="sx"></div>`);
 const box=q('#sx'),add=(tag,cls,html)=>{const e=$(tag,cls,html);box.append(e);return e},para=(label,text)=>{if(!text)return;const p=add('div','sk-quote',`<small class="mut">${label}</small>`),t=$('p');t.textContent=text;p.append(t)};
 const err=()=>box.querySelector('#sx_e')||add('p','err');
 const act=(btn,fn,msg)=>btn.onclick=async()=>{btn.disabled=true;try{await fn();if(msg)toast(msg);await skStayRefresh(r.id)}catch(e){const p=q('#sx_e');p.textContent=e.message;p.scrollIntoView({block:'nearest'});btn.disabled=false}};
 const button=(row,label,cls)=>{const b=$('button',cls,label);b.type='button';row.append(b);return b};
 if(r.hosting&&d.guest){const g=d.guest;add('p','mut',`Guest: <b>${esc(r.name)}</b>${g.country?' from '+esc(g.country):''}${g.since?' · member since '+new Date(g.since).toLocaleDateString(undefined,{month:'short',year:'numeric'}):''}${+g.reviews?` · ${g.rating} ★ from ${g.reviews} host review${+g.reviews>1?'s':''}`:' · no host reviews yet'}`)}
 para(r.mine?'Your introduction':'Introduction',r.msg);para('Host’s reply',r.reply);para(r.closedBy==='system'?'Why it was closed':`Reason given by the ${r.closedBy==='guest'?'guest':'host'}`,r.status==='cancelled'||r.closedBy==='system'?r.reason:'');
 add('p','err').id='sx_e';
 if(s==='unpaid'){
  if(r.mine){const c=add('div','sk-due',`<p><b>The host accepted.</b> Pay the ${money(r.fee)} booking fee before <b>${skDeadline(r)}</b> to confirm your stay and see the phone number.</p><div class="row"></div>`);
   const b=button(c.querySelector('.row'),`Pay booking fee ${money(r.fee)}`,'btn');b.onclick=()=>{CO={it:{id:r.id,k:'stay',t:'Stay with '+esc(who),p:r.fee,who:'Silkora'},r,q:1,step:'card',msg:'',tries:0,mode:'stayfee'};coDraw()}}
  else add('p','sk-note',`Waiting for the guest to pay the booking fee by ${skDeadline(r)}. Phone numbers appear after that.`)}
 if(s==='lapsed')add('p','sk-note','The booking fee was not paid in time, so the dates are free again.');
 if(r.status==='cancelled'&&r.paidAt&&r.mine)add('p','mut',r.closedBy==='host'||r.feeBack?'Your booking fee was returned.':'See your booking fee policy: it is returned if you cancel 7 days or more before arrival.');
 if(s==='pending'||s==='unpaid')add('p','mut note','Phone numbers, e-mails and handles are hidden in messages until the stay is confirmed.');
 if(s==='accepted'){const num=String(d.other||'').replace(/[^\d+]/g,'');add('div','sk-contact',num?`<span class="mut">Contact ${esc(who)}</span><div class="sk-ct-links"><a class="btn alt" href="tel:${num}">📞 ${esc(d.other)}</a></div><small class="mut">Meet safely: confirm the address and tell someone you trust where you are staying.</small>`:'<span class="mut">No phone number was shared. Use messages below.</span>')}
 if(r.hosting&&s==='pending'){const c=add('div','panel',`<h3>Your answer</h3><label for="sx_r">Message to the guest</label><textarea id="sx_r" rows="2" maxlength="1000" placeholder="Welcome! Or explain why you cannot host."></textarea><label for="sx_p">Your phone (shared once the stay is confirmed)</label><input id="sx_p" type="tel" autocomplete="tel" maxlength="40"><div class="row"></div>`),row=c.querySelector('.row'),v=i=>c.querySelector(i).value.trim();
  act(button(row,'Accept request','btn'),()=>skStays().answer(r,true,v('#sx_r'),v('#sx_p')),'Request accepted');
  act(button(row,'Decline','btn alt'),()=>skStays().answer(r,false,v('#sx_r'),''),'Request declined')}
 const talking=['accepted','pending','unpaid'].includes(s);
 if(talking||d.messages.length){add('h3','','Messages');const log=add('div','sk-msgs');
  if(!d.messages.length)log.append($('p','mut','No messages yet. Ask about the room, directions or house rules.'));
  d.messages.forEach(m=>{const b=$('div','sk-msg'+(m.mine?' me':'')),t=$('p'),w=$('small','',new Date(m.at).toLocaleString(undefined,{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}));t.textContent=m.body;b.append(t,w);log.append(b)});
  if(talking){const f=add('div','sk-send','<textarea id="sx_m" rows="1" maxlength="1000" aria-label="Message" placeholder="Write a message"></textarea>');act(button(f,'Send','btn'),async()=>{const t=q('#sx_m').value.trim();skNeed(t,'Write a message first.');await skStays().message(r,t)})}}
 if(s==='completed'){const mineRole=r.mine?'guest':'host',mine=d.reviews[mineRole],theirs=d.reviews[r.mine?'host':'guest'];
  if(theirs){add('h3','',`${esc(who)}’s review`);add('div','',skStars(+theirs.rating));para('',theirs.comment)}
  add('h3','','Your review');let stars=mine?+mine.rating:0;const sr=add('div','row'),draw=()=>sr.querySelectorAll('button').forEach((b,i)=>b.classList.toggle('on',i<stars));
  [1,2,3,4,5].forEach(n=>{const b=button(sr,'★','star');b.setAttribute('aria-label',n+' stars');b.onclick=()=>{stars=n;draw()}});draw();
  const t=add('textarea','');t.rows=3;t.maxLength=1000;t.placeholder=r.mine?'How was the home and the welcome?':'How was your guest?';t.value=mine?mine.comment:'';
  add('p','mut note',r.mine?'Your stars, comment and first name are shown to other users.':'Your review is shared with this guest, and its stars count towards what future hosts see.');
  act(button(add('div','row'),mine?'Update review':'Publish review','btn'),()=>{skNeed(stars,'Choose 1 to 5 stars.');return skStays().review(r,stars,t.value.trim())},'Review saved')}
 if((s==='pending'&&r.mine)||s==='accepted'||s==='unpaid'){const note=r.paidAt?(r.mine?(skDaysTo(r.date)>=7?`Your ${money(r.fee)} fee will be returned.`:`Arrival is less than 7 days away, so the ${money(r.fee)} fee is not returned.`):'The guest gets the booking fee back.'):'';
  const c=add('details','sk-cancel',`<summary>${s==='pending'?'Withdraw this request':'Cancel this stay'}</summary>${note?`<p><b>${note}</b></p>`:''}<label for="sx_c">Reason${r.mine?' (optional)':''}</label><textarea id="sx_c" rows="2" maxlength="500"></textarea><div class="row"></div>`);
  if(r.date>=skInDays(0))act(button(c.querySelector('.row'),s==='pending'?'Withdraw request':'Yes, cancel the stay','btn alt'),()=>skStays().cancel(r,c.querySelector('#sx_c').value.trim()),'Cancelled');else c.remove()}
}
let SK_STAYS=[];
async function skStayRefresh(openId){SK_STAYS=await skStays().list();const y=scrollY;render();scrollTo(0,y);const r=SK_STAYS.find(x=>x.id===openId);if(r)await skStayOpen(r)}

function skStayCard(r){const s=skState(r),c=$('button','panel sk-stay',`<div class="sk-bk-top"><b>${esc(r.mine?skPlain(r.hostName):r.name)}</b>${skStayPill(s)}</div><span class="mut">${skNice(r.date)} → ${skNice(skPlus(r.date,r.nights))} · ${r.nights} night${r.nights>1?'s':''} · ${r.guests} guest${r.guests>1?'s':''}</span><span class="sk-open">${r.hosting&&s==='pending'?'Review and answer':r.mine&&s==='unpaid'?'Pay the fee to confirm':s==='completed'?'Leave or see reviews':'Details and messages'} →</span>`);c.type='button';c.onclick=()=>skStayOpen(r);return c}
/* fills a holder with the list once it has loaded */
function skFillStays(holder,pick,draw){holder.innerHTML='<p class="mut">Loading…</p>';
 skStays().list().then(l=>{SK_STAYS=l;if(holder.isConnected){holder.innerHTML='';draw(holder,l.filter(pick))}},e=>{holder.innerHTML='';holder.append($('p','err',esc(e.message)))})}

/* ---------- traveller: My stays (on the profile screen) ---------- */
const skPrevProfile=profile;
profile=function(m){skPrevProfile(m);if(!skStayOk){skStayReady().then(ok=>{if(ok&&state.view==='profile'&&!q('#mdl'))render()});return}
 const head=[...m.querySelectorAll(':scope>h2')].find(h=>/stay requests/i.test(h.textContent));if(!head)return;
 while(head.nextElementSibling&&head.nextElementSibling.tagName!=='H2')head.nextElementSibling.remove();
 head.textContent='My stays';const box=$('div');head.after(box);
 skFillStays(box,r=>r.mine,(el,l)=>l.length?l.forEach(r=>el.append(skStayCard(r))):el.append($('p','mut','No stays yet. Find a host in Explore.')))};

/* ---------- host: inbox and calendar ---------- */
const skPrevHost=hostPanel;let SK_HTAB='new';
hostPanel=function(m){const holder=document.createElement('div');skPrevHost(holder);const h=myHost();
 if(!skStayOk||!h){m.append(...holder.childNodes);if(!skStayOk)skStayReady().then(ok=>{if(ok&&state.view==='host'&&!q('#mdl'))render()});return}
 /* keep the title and the home card from the earlier screen */
 const kids=[...holder.children],card=kids.find(k=>k.querySelector&&k.querySelector('#he'));m.append(kids[0]);if(card)m.append(card);
 const inbox=$('div'),cal=$('div','panel');m.append($('h2','','Stay requests'),inbox);
 skFillStays(inbox,r=>r.hosting,(el,l)=>{const groups={new:['Needs answer',l.filter(r=>skState(r)==='pending')],next:['Upcoming',l.filter(r=>['accepted','unpaid'].includes(skState(r)))],past:['Past and closed',l.filter(r=>!['pending','accepted','unpaid'].includes(skState(r)))]};
  const seg=$('div','chips'),list=$('div');el.append(seg,list);
  const show=()=>{list.innerHTML='';seg.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k===SK_HTAB));const g=groups[SK_HTAB][1];if(!g.length)list.append($('p','mut','Nothing here.'));[...g].sort((a,b)=>a.date<b.date?-1:1).forEach(r=>list.append(skStayCard(r)))};
  Object.entries(groups).forEach(([k,[label,g]])=>{const b=$('button','chip',`${label} (${g.length})`);b.type='button';b.dataset.k=k;b.onclick=()=>{SK_HTAB=k;show()};seg.append(b)});show()});
 cal.innerHTML=`<h3>Block dates</h3><p class="mut">Mark days when you cannot host. Travellers cannot request them.</p><div class="two sk-dates"><div><label for="bl_a">From</label><input id="bl_a" type="date" min="${skInDays(0)}"></div><div><label for="bl_b">Free again on</label><input id="bl_b" type="date" min="${skInDays(1)}"></div></div><p class="err" id="bl_e"></p><button type="button" class="btn alt" id="bl_go">Block these dates</button><div id="bl_l"></div>`;
 m.append(cal);
 const draw=()=>skStays().blocks(h).then(l=>{const el=cal.querySelector('#bl_l');el.innerHTML='';l.forEach(b=>{const row=$('div','sk-block',`<span>${skNice(b.from)} → ${skNice(b.to)}</span>`),x=$('button','chip','Remove');x.type='button';x.onclick=async()=>{try{await skStays().unblock(h,b);draw()}catch(e){toast(e.message)}};row.append(x);el.append(row)})}).catch(e=>cal.querySelector('#bl_e').textContent=e.message);
 cal.querySelector('#bl_go').onclick=async()=>{const a=cal.querySelector('#bl_a').value,b=cal.querySelector('#bl_b').value,e=cal.querySelector('#bl_e');
  if(!a||!b||a<skInDays(0)||b<=a)return e.textContent='Choose a start date and a later end date.';e.textContent='';
  try{await skStays().block(h,a,b);toast('Dates blocked');draw()}catch(x){e.textContent=x.message}};
 draw()};

/* ---------- booking fee payment (same test card steps as other bookings) ---------- */
const skStayDraw=coDraw,skStayOtp=otpGo;
coDraw=function(){const c=CO;if(!c||c.mode!=='stayfee')return skStayDraw();
 if(c.step==='card'){mdl(`<div class="row" style="justify-content:space-between"><h2>Booking fee</h2><span class="tag">TEST MODE</span></div><p>${c.it.t}</p><div class="panel sk-sum"><div class="now"><span>Pay now (10%)</span><b>${money(c.it.p)}</b></div><div><span>The rest is paid to the host on arrival.</span></div></div>${skCardFields()}<p class="err">${c.msg}</p><button type="button" class="btn" onclick="payGo()">Pay ${money(c.it.p)}</button>`);return}
 if(c.step==='ok'){mdl(`<h2 style="color:var(--grn)">✓ Stay confirmed</h2><p class="mut">Booking fee ${money(c.it.p)}</p><p><b>You can now see each other’s phone numbers.</b></p><button type="button" class="btn" id="sf_go">View my stay</button>`);const r=c.r;q('#sf_go').onclick=()=>{CO=null;skStayRefresh(r.id)};return}
 skStayDraw()};
otpGo=async function(){const c=CO;if(!c||c.mode!=='stayfee'||q('#ot').value!=='123456')return skStayOtp();
 c.step='proc';coDraw();
 try{await skStays().pay(c.r,c.brand||'Card',c.last4);c.step='ok';coDraw()}catch(e){c.step='err';c.msg=e.message;coDraw()}};

/* ---------- reviews on the host's page ---------- */
const skPrevHostDetail=hostDetail;
hostDetail=function(id){skPrevHostDetail(id);const h=skHostById(id),sh=q('#mdl>.sheet');if(!h||!sh)return;
 skStayReady().then(async ok=>{if(!ok||!sh.isConnected)return;let l=[];try{l=await skStays().hostReviews(h)}catch(e){return}if(!sh.isConnected||sh.querySelector('.sk-reviews'))return;
  const box=$('section','sk-reviews','<h3>Guest reviews</h3>');
  if(!l.length)box.append($('p','mut','No reviews yet. Guests can review after their stay.'));
  else{box.append($('p','',`${skStars(skAverage(l))} <b>${skAverage(l).toFixed(1)}</b> from ${l.length} guest${l.length>1?'s':''}`));const ul=$('ul','sk-list all');l.slice(0,10).forEach(r=>{const li=$('li','',`<div>${skStars(+r.rating)} <b>${esc(r.author||'Guest')}</b></div>`),t=$('p');t.textContent=r.comment||'';li.append(t);ul.append(li)});box.append(ul)}
  const row=sh.querySelector(':scope>.row:last-child');row?sh.insertBefore(box,row):sh.append(box)})};
if(window.sb)setTimeout(()=>{if(state.user)skStayReady()},2000);
