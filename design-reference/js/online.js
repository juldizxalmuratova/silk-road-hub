/* =====================================================================
   Silkora online layer (Supabase).
   Loads after the main script. If config.js is not filled in, the app keeps
   running in local demo mode and this file does nothing.
   ===================================================================== */
(()=>{
const cfg=window.SILKORA_CONFIG||{};
if(!cfg.url||!cfg.key||/YOUR[-_ ]/i.test(cfg.url+cfg.key)||!window.supabase){console.info('Silkora: local demo mode (Supabase is not configured in config.js).');return}
const sb=supabase.createClient(cfg.url,cfg.key);window.sb=sb;
const ok=async p=>{const r=await p;if(r.error)throw r.error;return r.data};
const fail=e=>{console.error(e);toast(e&&e.message?e.message:'Something went wrong')};

/* ---------- lookup tables between the app and the database ---------- */
const UI_ROLE={traveller:'Traveller',seller:'Seller',agency:'Tour agency',admin:'Admin'};
const SEAS={winter:'wi',spring:'sp',summer:'su',autumn:'au'},SEAS_K={wi:'winter',sp:'spring',su:'summer',au:'autumn'};
const CLM={warm:'warm',moderate:'mod',cold:'cold'},CLM_K={warm:'warm',mod:'moderate',cold:'cold'},FAM={both:'b',family:'f',adults:'a'},FAM_K={b:'both',f:'family',a:'adults'};
const RT_C={private_room:'P',apartment:'A',traditional_house:'T',yurt:'Y',cabin:'C',family_guest_room:'F'},RT_K=Object.fromEntries(Object.entries(RT_C).map(([k,v])=>[v,k]));
const TG_C={walking_tour:'W',food_tea:'F',hiking:'H',workshop:'K',horse_riding:'R',culture:'C'},TG_K=Object.fromEntries(Object.entries(TG_C).map(([k,v])=>[v,k]));
const EAS={Food:'food',Craft:'craft',Culture:'dome',Festival:'flower',Adventure:'mount'};
const pub=(bucket,p)=>!p?'':/^(img\/|https?:|data:)/.test(p)?p:sb.storage.from(bucket).getPublicUrl(p).data.publicUrl;
const byCode=(a,b)=>(a.code?1:0)-(b.code?1:0)||((a.code?+a.code.replace(/\D/g,''):0)-(b.code?+b.code.replace(/\D/g,''):0));
const blobOf=async d=>(await fetch(d)).blob();
let ME={agency:null,seller:null},PAY=[],UD={},BOOT=true;
const UDK={trip:'trip',phr:'phrases',hist:'history'};

/* ---------- loading data ---------- */
async function loadMe(){const u=state.user;ME={agency:null,seller:null};
 if(u.role==='Tour agency'){ME.agency=await ok(sb.from('agencies').select('*').eq('owner_id',u.id).maybeSingle());if(ME.agency)AG[esc(u.name)]=[ME.agency.phone||'',ME.agency.telegram||'']}
 if(u.role==='Seller')ME.seller=await ok(sb.from('sellers').select('*').eq('owner_id',u.id).maybeSingle())}
async function loadTours(){const d=await ok(sb.from('tours').select('*,agencies(name,phone,telegram)'));
 TR.splice(0,TR.length,...d.sort(byCode).map((r,i)=>({id:r.id,k:'tour',t:esc(r.title),c:esc(r.country),who:esc((r.agencies||{}).name||''),d:r.days,p:+r.price_usd,se:(r.seasons||[]).map(s=>SEAS[s]).join(' '),cl:CLM[r.climate]||'mod',fa:FAM[r.family_policy]||'b',a:'dome',up:pub('tour-images',r.image_path),inc:(r.includes||[]).map(esc).join(', '),n:i,agencyId:r.agency_id,pub:r.is_published,demo:r.is_demo})))}
async function loadProducts(){const d=await ok(sb.from('products').select('*,sellers(shop_name,location)'));
 PRODS.splice(0,PRODS.length,...d.sort(byCode).map((r,i)=>{const s=r.sellers||{};return{id:r.id,k:'product',t:esc(r.title),p:+r.price_usd,desc:esc(r.description||''),shop:esc(s.shop_name||''),loc:esc(r.location||s.location||''),cat:esc(r.category||'Other'),up:pub('product-images',r.image_path),a:'craft',who:esc(s.shop_name||''),n:i,sellerId:r.seller_id,pub:r.is_published}}))}
async function loadEvents(){const[e,ov]=await Promise.all([ok(sb.from('events').select('*')),ok(sb.rpc('events_overview'))]);
 const om=Object.fromEntries(ov.map(o=>[o.id,o])),me=state.user.email;EST={};
 EVS.splice(0,EVS.length,...e.sort(byCode).map((r,i)=>{const o=om[r.id]||{};
  EST[r.id]={int:o.i_am_interested?[me]:[],claim:o.claimed?{by:o.claimed_by_me?me:'other',name:'the organizing agency',date:o.starts_at,price:+o.price_usd,cap:o.capacity,left:o.seats_left}:null};
  return{id:r.id,k:'event',t:esc(r.title),a:EAS[r.category]||'dome',p:+(o.price_usd??r.est_price_usd),est:+r.est_price_usd,h:+r.hours,cat:r.category,up:pub('',r.image_path),seed:(o.interest_count||0)-(o.i_am_interested?1:0),desc:esc(r.description||''),who:'',n:i}}));
 applyClaims()}
async function loadHosts(){const[h,ph]=await Promise.all([ok(sb.from('hosts').select('*')),ok(sb.from('host_photos').select('*').order('sort_order'))]);
 const by={};ph.forEach(x=>(by[x.host_id]=by[x.host_id]||[]).push(x));
 const hm=r=>{const ps=by[r.id]||[];return{id:r.id,demo:r.is_demo,ownerId:r.owner_id,name:r.name,country:r.country,city:r.city,room:r.room_label||RTY[RT_C[r.room_type]],offer:r.offer||'',price:+r.price_per_night,priceNote:r.price_note||(+r.price_per_night?'$'+r.price_per_night+'/night':'Free'),avail:r.availability_text||'',handle:r.contact_handle,type:RT_C[r.room_type],tags:(r.offer_tags||[]).map(x=>TG_C[x]).filter(Boolean),months:r.months||[],desc:r.description,cond:r.condition,fac:r.facilities||[],reqs:r.requirements||[],reqText:r.requirements_note,max:r.max_guests,langs:r.languages,active:r.is_active,photos:ps.map(x=>pub('host-photos',x.path)),photoPaths:ps.map(x=>x.path),up:ps[0]?pub('host-photos',ps[0].path):'',a:'craft',n:0,code:r.code}};
 const uid=state.user.id;HOSTD.splice(0,HOSTD.length,...h.filter(r=>r.owner_id!==uid).sort(byCode).map(hm));HOSTU=h.filter(r=>r.owner_id===uid).map(hm)}
async function loadRequests(){const d=await ok(sb.from('stay_requests').select('*').order('created_at',{ascending:false}));const nm={};[...HOSTD,...HOSTU].forEach(h=>nm[h.id]=h.name);
 RQ=d.map(r=>({id:r.id,hostId:r.host_id,hostName:nm[r.host_id]||'Host',from:r.traveller_id===state.user.id?state.user.email:'other',name:r.traveller_name||'Traveller',date:r.arrival_date,nights:r.nights,guests:r.guests,msg:r.message||'',status:r.status}))}
async function loadOrders(){const uid=state.user.id,d=await ok(sb.from('orders').select('*,payments(card_last4),reviews(rating)').order('created_at',{ascending:false}));
 const one=x=>Array.isArray(x)?x[0]:x;
 BK=d.filter(x=>x.buyer_id===uid).map(x=>({id:x.order_no,oid:x.id,tourId:x.tour_id,productId:x.product_id,payee:x.payee_id,t:esc(x.item_title),k:x.item_type,who:'',tot:+x.total_usd,fee:+x.platform_fee_usd,pay:+x.payee_amount_usd,card:(one(x.payments)||{}).card_last4||'----',d:new Date(x.created_at).toLocaleDateString(),done:x.status==='completed',status:x.status,full:+(x.booking_total_usd??x.total_usd),date:x.travel_date||'',refunded:+(x.refunded_usd||0),rating:(one(x.reviews)||{}).rating||0}));
 PAY=d.filter(x=>x.buyer_id!==uid).map(x=>({id:x.order_no,oid:x.id,status:x.status,full:+(x.booking_total_usd??x.total_usd),date:x.travel_date||'',t:esc(x.item_title),d:new Date(x.created_at).toLocaleDateString(),tot:+x.total_usd,pay:+x.payee_amount_usd,qty:x.quantity}))}
async function loadMedia(){const uid=state.user.id,[s,r]=await Promise.all([ok(sb.from('stories').select('*').eq('user_id',uid).gt('expires_at',new Date().toISOString()).order('created_at')),ok(sb.from('photo_room_items').select('*').eq('user_id',uid).order('created_at',{ascending:false}))]);
 const sign=async(b,rows)=>{const ps=rows.filter(x=>x.media_path).map(x=>x.media_path);if(!ps.length)return{};const{data}=await sb.storage.from(b).createSignedUrls(ps,3600);return Object.fromEntries((data||[]).map(x=>[x.path,x.signedUrl]))};
 const[su,ru]=await Promise.all([sign('stories',s),sign('photo-room',r)]);
 STO=s.map(x=>({id:x.id,src:su[x.media_path],v:x.media_type==='video',exp:new Date(x.expires_at).getTime()}));
 ROOM=r.map(x=>({id:x.id,src:x.media_path?ru[x.media_path]:null,v:x.media_type==='video',note:x.note,d:new Date(x.created_at).getTime()}))}
window.skReloadOrders=()=>loadOrders();window.skReloadEvents=()=>loadEvents();
async function loadUserData(){const d=await ok(sb.from('user_data').select('key,value'));UD={};d.forEach(r=>UD[r.key]=r.value)}
async function loadAll(){await loadMe();await Promise.all([loadTours(),loadProducts(),loadEvents(),loadHosts()]);await Promise.all([loadRequests(),loadOrders(),loadMedia(),loadUserData()])}

/* trip plan, sign phrases and history are saved in the database through the existing store */
const _sget=store.get,_sset=store.set;
store.get=(k,d)=>state.user&&UDK[k]?(UD[UDK[k]]??d):_sget(k,d);
store.set=(k,v)=>{if(state.user&&UDK[k]){UD[UDK[k]]=v;sb.from('user_data').upsert({user_id:state.user.id,key:UDK[k],value:v,updated_at:new Date().toISOString()}).then(r=>r.error&&console.warn(r.error));return}_sset(k,v)};

/* ---------- login, registration, session ---------- */
async function enter(au){const p=await ok(sb.from('profiles').select('*').eq('id',au.id).single());
 state.user={id:p.id,name:p.full_name,email:p.email||au.email,country:p.country||'',role:UI_ROLE[p.role],mode:p.host_mode?'host':'traveller',acc:[],lang:'English'};
 ULIST=[];await loadAll();
 state.view=state.user.role==='Traveller'?(state.user.mode==='host'?'host':'explore'):'panel'}
doAuth=async function(reg){const e=q('#au_e').value.trim().toLowerCase(),p=q('#au_p').value,er=q('#au_err'),btn=q('#au_go');
 if(!/^\S+@\S+\.\S+$/.test(e))return er.textContent='Enter a valid email address.';if(p.length<8)return er.textContent='Password must have at least 8 characters.';
 er.textContent='';btn.disabled=true;
 try{if(reg){const n=q('#au_n').value.trim();if(n.length<2){btn.disabled=false;return er.textContent='Enter your full name.'}
   const r=q('#au_r').value,role=r==='Seller'?'seller':r==='Tour agency'?'agency':'traveller';
   const{data,error}=await sb.auth.signUp({email:e,password:p,options:{data:{full_name:n,country:q('#au_c').value.trim(),role,host_mode:r==='Host'}}});if(error)throw error;
   if(!data.session){btn.disabled=false;er.textContent='Account created. Check your email to confirm it, then log in.';return}
   await enter(data.user);if(!store.get('sk_mode',null))MODE=innerWidth<760?'mobile':'web';render();
   if(r==='Host')hostForm();if(role!=='traveller')toast('Your account must be approved by an admin before you can publish.')}
  else{const{data,error}=await sb.auth.signInWithPassword({email:e,password:p});if(error)throw error;
   await enter(data.user);if(!store.get('sk_mode',null))MODE=innerWidth<760?'mobile':'web';render()}}
 catch(x){er.textContent=x.message||'Could not sign in.';const b=q('#au_go');if(b)b.disabled=false}};
const _authV=authV;authV=function(m){_authV(m);const s=q('#au_r');if(s)[...s.options].forEach(o=>{if(o.value==='Admin')o.remove()})};
const doLogout=async()=>{try{await sb.auth.signOut()}catch(e){}state.user=null;TR.length=0;EVS.length=0;PRODS.length=0;HOSTD.length=0;HOSTU=[];BK=[];RQ=[];STO=[];ROOM=[];AUTHTAB='login';render()};
const _profile=profile;profile=function(m){_profile(m);const o=m.querySelector('#out');if(o)o.onclick=doLogout};
setMode=async function(m){const u=state.user;if(m==='host'&&!myHost()){hostForm();return}
 try{await ok(sb.from('profiles').update({host_mode:m==='host'}).eq('id',u.id));u.mode=m;go(m==='host'?'host':'explore')}catch(e){fail(e)}};

/* ---------- events ---------- */
toggleInt=async function(id){try{await ok(sb.rpc('toggle_interest',{p_event:id}));await loadEvents();const y=scrollY;render();scrollTo(0,y)}catch(e){fail(e)}};
claimGo=async function(id){const g=i=>q('#'+i).value.trim(),p=parseFloat(g('c_p')),c=+g('c_c');
 if(!g('c_d')||!(p>0)||!(c>0)||!g('c_ph'))return q('#c_e').textContent='Fill in date, price, capacity and phone.';
 try{if(ME.agency&&!ME.agency.phone){const phone=g('c_ph'),telegram=g('c_tg')||'';const u=await sb.from('agencies').update({phone,telegram:ME.agency.telegram||telegram}).eq('id',ME.agency.id);if(!u.error)Object.assign(ME.agency,{phone,telegram:ME.agency.telegram||telegram})}
  const r=await ok(sb.rpc('claim_event',{p_event:id,p_starts:new Date(g('c_d')).toISOString(),p_price:p,p_cap:c,p_phone:g('c_ph'),p_tg:g('c_tg')||'—'}));
  mdl();await loadEvents();toast(r&&r.claimed?'You were first. This event is yours to organize.':'Another agency claimed this event first');render()}catch(e){q('#c_e').textContent=e.message}};

/* ---------- payment (simulated card form, real order in the database) ---------- */
const _payGo=payGo;payGo=function(){const n=((q('#cn')||{}).value||'').replace(/\s/g,'');if(CO)CO.brand=/^4/.test(n)?'Visa':/^5[1-5]/.test(n)?'Mastercard':/^8600/.test(n)?'UzCard':/^9860/.test(n)?'Humo':'Card';_payGo()};
otpGo=async function(){const c=CO;
 if(q('#ot').value==='123456'){c.step='proc';coDraw();
  try{const it=c.it,r=await ok(sb.rpc('place_order',{p_type:it.k,p_item:it.id,p_qty:c.q,p_brand:c.brand||'Card',p_last4:c.last4}));
   c.bid=r.order_no;c.it={...it,who:r.payee||it.who};AG[c.it.who]=[r.phone||'—',r.telegram||'—'];c.step='ok';coDraw();loadOrders().catch(console.warn);if(it.k==='event')loadEvents().catch(console.warn)}
  catch(e){c.step='err';c.msg=e.message;coDraw()}}
 else{c.tries++;if(c.tries>=3){c.step='err';c.msg='Wrong code entered 3 times. Payment cancelled.'}else c.msg='Wrong code. Attempts left: '+(3-c.tries);coDraw()}};
rtSave=async function(){if(!RT.v)return toast('Choose 1 to 5 stars');const b=BK[RT.i];
 try{await ok(sb.rpc('submit_review',{p_order:b.oid,p_rating:RT.v,p_comment:q('#rc').value}));b.rating=RT.v;mdl();toast('Thank you for rating');render()}catch(e){fail(e)}};

/* ---------- profile: bookings, stories, photo room ---------- */
async function uploadFile(bucket,f){const vid=f.type.startsWith('video');if(f.size>50*1024*1024)throw new Error('File is larger than 50 MB.');
 let body=f,type=f.type;if(!vid){body=await blobOf(await new Promise(r=>shrink(f,r)));type='image/jpeg'}
 const path=`${state.user.id}/${Date.now()}-${f.name.replace(/[^\w.-]/g,'_')}`;const up=await sb.storage.from(bucket).upload(path,body,{contentType:type});if(up.error)throw up.error;return{path,vid}}
addMedia=async function(f,w){if(!f)return;try{toast('Uploading…');const bucket=w==='story'?'stories':'photo-room',{path,vid}=await uploadFile(bucket,f);
 if(w==='story')await ok(sb.from('stories').insert({user_id:state.user.id,media_path:path,media_type:vid?'video':'image'}));
 else await ok(sb.from('photo_room_items').insert({user_id:state.user.id,media_path:path,media_type:vid?'video':'image'}));
 await loadMedia();render()}catch(e){fail(e)}};
myStuff=function(m){m.append($('h2','','My bookings'));if(!BK.length)m.append($('p','mut','No bookings yet. Book a tour or event and it will appear here.'));
 BK.forEach((b,i)=>{const c=$('div','panel',`<b>${b.t}</b><br><span class="mut">${b.id} · ${b.d} · ${money(b.tot)} · card ****${b.card}</span><br>${b.rating?`<span class="tag">Your rating: ${'★'.repeat(b.rating)}</span>`:b.done?'<button class="chip">Rate</button>':'<button class="chip">Demo: mark as finished</button>'}`);const bt=c.querySelector('button');
  if(bt)bt.onclick=async()=>{try{if(!b.done){await ok(sb.rpc('complete_order',{p_order:b.oid}));b.done=true}rate(i)}catch(e){fail(e)}};m.append(c)});
 STO=STO.filter(s=>s.exp>Date.now());m.append($('h2','','Stories <span class="mut">(disappear after 24 hours)</span>'));
 const sr=$('div','gal'),ad=$('label','tile','<span style="display:grid;place-items:center;height:100%;font-size:40px;color:var(--bur);border:2px dashed var(--ln);border-radius:18px">+</span><input type="file" accept="image/*,video/*" hidden>');ad.querySelector('input').onchange=e=>addMedia(e.target.files[0],'story');sr.append(ad);
 STO.forEach(s=>sr.append($('div','tile',s.v?`<video src="${s.src}" controls muted></video>`:`<img src="${s.src}" alt="Story">`)));m.append(sr);
 m.append($('h2','','Photo Room'),$('p','mut','Your own photos, videos and thoughts. Only you can see them.'));
 const pr=$('div','panel',`<label class="btn alt" style="display:block;text-align:center">+ Add photo or video<input type="file" accept="image/*,video/*" hidden></label><label for="nt">Write a thought</label><textarea id="nt" rows="2"></textarea><button class="btn" style="margin-top:8px">Save thought</button>`);
 pr.querySelector('input').onchange=e=>addMedia(e.target.files[0],'room');
 pr.querySelector('button').onclick=async()=>{const t=q('#nt').value.trim();if(!t)return;try{await ok(sb.from('photo_room_items').insert({user_id:state.user.id,note:t}));await loadMedia();render()}catch(e){fail(e)}};m.append(pr);
 const g=$('div','grid');ROOM.forEach(r=>g.append($('div','panel',r.src?(r.v?`<video src="${r.src}" controls style="width:100%"></video>`:`<img src="${r.src}" alt="Photo" style="width:100%;border-radius:12px">`):esc(r.note))));m.append(g)};

/* ---------- hosts ---------- */
hostSave=async function(){const u=state.user,g=i=>q('#'+i).value.trim(),ck=n=>[...document.querySelectorAll(`#mdl [name=${n}]:checked`)].map(x=>x.value),paid=document.querySelector('#mdl [name=fee]:checked').value==='paid',pr=parseFloat(g('hf_pr'))||0,er=q('#hf_er');let e='';
 if(!g('hf_ci'))e='Enter your city.';else if(!HP.length)e='Add at least one photo of the room.';else if(paid&&!(pr>0&&pr<=50))e='A small fee must be between $1 and $50 per night.';else if(!ck('mon').length)e='Choose at least one month of availability.';else if(!q('#hf_ok').checked)e='Please confirm that the information is accurate.';
 if(e)return er.textContent=e;er.textContent='Saving…';
 try{const old=myHost(),mon=ck('mon'),row={owner_id:u.id,name:u.name,country:g('hf_co'),city:g('hf_ci'),room_type:RT_K[g('hf_ty')],room_label:RTY[g('hf_ty')],condition:g('hf_cd'),description:g('hf_ds'),price_per_night:paid?pr:0,price_note:paid?'$'+pr+'/night':'Free',offer:g('hf_of')||ck('off').join(', ')||'Local hospitality',offer_tags:Object.entries(OFT).filter(([k,v])=>ck('off').includes(v)).map(x=>TG_K[x[0]]),months:mon.map(x=>MN.indexOf(x)),availability_text:mon.length===12?'All year':mon.join(', '),max_guests:+g('hf_mx')||2,facilities:ck('fac'),requirements:ck('req'),requirements_note:g('hf_rq'),languages:g('hf_ln'),is_active:old?old.active!==false:true,is_demo:false};
  let hid;if(old){await ok(sb.from('hosts').update(row).eq('id',old.id));hid=old.id}else hid=(await ok(sb.from('hosts').insert(row).select('id').single())).id;
  const paths=[];for(let i=0;i<HP.length;i++){const s=HP[i];if(s.startsWith('data:')){const path=`${u.id}/${Date.now()}-${i}.jpg`,up=await sb.storage.from('host-photos').upload(path,await blobOf(s),{contentType:'image/jpeg'});if(up.error)throw up.error;paths.push(path)}else paths.push(old.photoPaths[old.photos.indexOf(s)])}
  await ok(sb.from('host_photos').delete().eq('host_id',hid));await ok(sb.from('host_photos').insert(paths.map((p,i)=>({host_id:hid,path:p,sort_order:i}))));
  await ok(sb.from('profiles').update({host_mode:true}).eq('id',u.id));u.mode='host';await loadHosts();mdl();toast('Host profile saved');go('host')}
 catch(x){er.textContent=x.message}};
rqGo=async function(id){const d=q('#rq_d').value;if(!d)return q('#rq_e').textContent='Pick an arrival date.';
 try{await ok(sb.from('stay_requests').insert({host_id:id,traveller_id:state.user.id,arrival_date:d,nights:+q('#rq_n').value||1,guests:+q('#rq_g').value||1,message:q('#rq_m').value.trim()}));await loadRequests();mdl();toast('Request sent')}catch(e){q('#rq_e').textContent=e.message}};
const setReq=async(r,s)=>{try{await ok(sb.from('stay_requests').update({status:s}).eq('id',r.id));r.status=s;render()}catch(e){fail(e)}};
hostPanel=function(m){const u=state.user,h=myHost();m.append($('h1','','Hosting'));
 if(!h){const c=$('div','panel','<h2>Become a Host</h2><p>Share a room and a little of your local culture with travellers, for free or for a small fee.</p><button class="btn">Start the host questionnaire</button>');c.querySelector('button').onclick=hostForm;m.append(c);return}
 const my=RQ.filter(r=>r.hostId===h.id),g=$('div','grid');[['Requests',my.length],['Pending',my.filter(r=>r.status==='pending').length],['Accepted',my.filter(r=>r.status==='accepted').length]].forEach(([a,b])=>g.append($('div','panel',`<span class="mut">${a}</span><h2>${b}</h2>`)));m.append(g);
 const c=$('div','panel',`<div style="${bgOf(h)};height:160px;border-radius:14px;margin-bottom:8px"></div><b>${esc(h.room)} in ${esc(h.city)}, ${esc(h.country)}</b><br><span class="mut">${esc(h.priceNote)} · ${esc(h.avail)}</span><div class="row"><button class="btn alt" id="he">Edit profile</button><button class="chip" id="ha" aria-pressed="${h.active}">${h.active?'Visible in Explore':'Hidden from Explore'}</button></div>`);
 c.querySelector('#he').onclick=hostForm;c.querySelector('#ha').onclick=async()=>{try{await ok(sb.from('hosts').update({is_active:!h.active}).eq('id',h.id));h.active=!h.active;render()}catch(e){fail(e)}};m.append(c,$('h2','','Stay requests'));
 if(!my.length)m.append($('p','mut','No requests yet.'));
 my.forEach(r=>{const d=$('div','panel',`<b>${esc(r.name)}</b> · ${esc(r.date)} · ${r.nights} night(s) · ${r.guests} guest(s)<br><span class="mut">${esc(r.msg||'No message')}</span><br>${r.status==='pending'?'<div class="row"><button class="btn">Accept</button><button class="btn alt">Decline</button></div>':`<span class="tag">${r.status}</span>`}`);const b=d.querySelectorAll('button');if(b.length){b[0].onclick=()=>setReq(r,'accepted');b[1].onclick=()=>setReq(r,'declined')}m.append(d)})};

/* ---------- business dashboards (seller, agency, admin) ----------
   This file supplies the data and forms; js/dashboard.js draws them. */
const pairs=o=>Object.entries(o||{}).map(([k,v])=>({label:k,value:+v}));
const rows=(L,key)=>(L||[]).map(x=>({label:x.title,value:+x[key]}));
const daily=(d,key)=>(d||[]).map(x=>({label:x.day,value:+x[key]}));
const orderList=()=>`<h2>Orders</h2>`+(PAY.map(b=>`<div class="panel row" style="justify-content:space-between"><div><b>${b.t}</b><br><span class="mut">${b.id} · ${b.d} · ${b.qty}×</span></div><b>${money(b.pay)}</b></div>`).join('')||'<p class="mut">No orders yet.</p>');
const approvalBanner=r=>r&&r.status!=='approved'?`<div class="banner demo">Your account is <b>${r.status}</b>. You can prepare listings now; they become visible to travellers after an admin approves you.</div>`:'';

const photoField='<label>Photo</label><input type="file" accept="image/*" onchange="pickImg(this)"><img id="pv" alt="Preview" style="display:none;width:100%;height:140px;object-fit:cover;border-radius:12px;margin-top:8px">';
const contactForm=(table,row)=>{const c=$('div','panel',`<h3>Contacts shown to customers after payment</h3>${fld('k_ph','Phone','tel',row&&row.phone)}${fld('k_tg','Telegram','',row&&row.telegram)}<button class="btn alt">Save contacts</button>`);
 c.querySelector('button').onclick=async()=>{try{await ok(sb.from(table).update({phone:q('#k_ph').value.trim(),telegram:q('#k_tg').value.trim()}).eq('id',row.id));row.phone=q('#k_ph').value.trim();row.telegram=q('#k_tg').value.trim();if(table==='agencies')AG[esc(state.user.name)]=[row.phone,row.telegram];toast('Saved')}catch(e){fail(e)}};return c};
async function upImg(bucket){if(!PU)return null;const path=`${state.user.id}/${Date.now()}.jpg`,up=await sb.storage.from(bucket).upload(path,await blobOf(PU),{contentType:'image/jpeg'});if(up.error)throw up.error;return path}
const mineList=(L,kind,table,reload)=>{const w=$('div');w.append($('h2','','My listings'));if(!L.length)w.append($('p','mut','Nothing yet.'));
 L.forEach(x=>{const c=$('div','panel',`<b>${x.t}</b><br><span class="mut">${money(x.p)} · ${x.pub?'published':'not published (waiting for approval)'}</span> <button class="chip">Delete</button>`);
  c.querySelector('button').onclick=async()=>{try{await ok(sb.from(table).delete().eq('id',x.id));await reload();render()}catch(e){toast(e.code==='23503'?'This item already has orders. It cannot be deleted.':e.message)}};w.append(c)});return w};

function agencyForm(m){const ag=ME.agency;
 const f=$('div','panel',`<h2>New tour package</h2>${fld('f_t','Title')}${fld('f_c','Country')}<div class="two" style="gap:10px"><div>${fld('f_d','Days','number')}</div><div>${fld('f_p','Price per person (USD)','number')}</div></div><label>Best seasons</label><div class="chips">${['wi','sp','su','au'].map(s=>`<label style="display:inline-flex;gap:6px;align-items:center;margin:0"><input type="checkbox" id="s_${s}"> ${SN[s]}</label>`).join('')}</div><label for="f_cl">Climate</label><select id="f_cl"><option value="warm">Warm</option><option value="mod">Moderate</option><option value="cold">Cold</option></select><label for="f_fa">Suitable for</label><select id="f_fa"><option value="b">Families and adults</option><option value="f">Families</option><option value="a">Adults only</option></select><label for="f_in">What is included (comma separated)</label><textarea id="f_in" rows="2" placeholder="Flights, Hotel 4*, Breakfast, Guide"></textarea>${photoField}<p class="err" id="fe"></p><button class="btn" id="fs">Publish</button>`);m.append(f);
 q('#fs').onclick=async()=>{const g=i=>q('#'+i).value.trim(),p=parseFloat(g('f_p')),d=parseInt(g('f_d'));if(!g('f_t')||!g('f_c')||!(p>0)||!(d>0))return q('#fe').textContent='Enter title, country, days and a valid price.';
  try{const path=await upImg('tour-images');await ok(sb.from('tours').insert({agency_id:ag.id,title:g('f_t'),country:g('f_c'),days:d,price_usd:p,seasons:['wi','sp','su','au'].filter(s=>q('#s_'+s).checked).map(s=>SEAS_K[s]),climate:CLM_K[g('f_cl')],family_policy:FAM_K[g('f_fa')],includes:g('f_in').split(',').map(x=>x.trim()).filter(Boolean),image_path:path,is_published:ag.status==='approved',is_demo:false}));
   PU='';await loadTours();toast(ag.status==='approved'?'Tour published':'Saved. It becomes visible after admin approval.');render()}catch(e){q('#fe').textContent=e.message}};
 m.append(mineList(TR.filter(x=>x.agencyId===ag.id&&!x.demo),'tour','tours',loadTours))}

function sellerForm(m){const u=state.user,s=ME.seller;
 const f=$('div','panel',`<h2>New product</h2>${fld('f_t','Product name')}${fld('f_p','Price (USD)','number')}${fld('f_ct','Category','','','Textiles, Ceramics, Food…')}${fld('f_ds','Short description')}${photoField}<p class="err" id="fe"></p><button class="btn" id="fs">Publish</button>`);m.append(f);
 q('#fs').onclick=async()=>{const g=i=>q('#'+i).value.trim(),p=parseFloat(g('f_p'));if(!g('f_t')||!(p>0))return q('#fe').textContent='Enter a name and a valid price.';
  try{const path=await upImg('product-images');await ok(sb.from('products').insert({seller_id:s.id,title:g('f_t'),price_usd:p,category:g('f_ct')||'Other',description:g('f_ds'),location:s.location,image_path:path,is_published:s.status==='approved',is_demo:false}));
   PU='';await loadProducts();toast(s.status==='approved'?'Product published':'Saved. It becomes visible after admin approval.');render()}catch(e){q('#fe').textContent=e.message}};
 m.append(mineList(PRODS.filter(x=>x.sellerId===s.id),'product','products',loadProducts))}

/* admin console data. Each part loads on its own, so one blocked table does not hide the rest.
   Row Level Security decides what an admin may read or change. */
const ADMIN={
 async data(){const errors={},get=async(name,fn,fallback=[])=>{try{return await fn()}catch(e){errors[name]=e.message||String(e);return fallback}};
  const all=t=>ok(sb.from(t).select('*'));
  const[overview,users,orders,agencies,sellers,tours,products,events,seen,hosts,stays]=await Promise.all([
   get('overview',()=>ok(sb.rpc('admin_overview')),null),get('users',()=>all('profiles')),get('orders',()=>ok(sb.from('orders').select('*').order('created_at',{ascending:false}))),
   get('approvals',()=>all('agencies')),get('approvals',()=>all('sellers')),get('listings',()=>all('tours')),get('listings',()=>all('products')),
   get('events',()=>all('events')),get('events',()=>ok(sb.rpc('events_overview'))),get('hosts',()=>all('hosts')),get('stays',()=>all('stay_requests'))]);
  const by=L=>Object.fromEntries(L.map(x=>[x.id,x])),ag=by(agencies),se=by(sellers),ho=by(hosts),us=by(users),om=by(seen);
  const pend=(L,kind,key)=>L.filter(x=>x.status==='pending').map(x=>({id:x.id,kind,name:x[key]||'(no name)',email:(us[x.owner_id]||{}).email||'',date:x.created_at}));
  return{overview,errors,
   users:users.map(u=>({id:u.id,name:u.full_name||'',email:u.email||'',role:u.role==='traveller'&&u.host_mode?'Host':UI_ROLE[u.role]||u.role,country:u.country||'',joined:u.created_at||null})),
   orders:orders.map(o=>({id:o.order_no,item:o.item_title||'',type:o.item_type,seller:'',total:o.status==='cancelled'?0:+o.total_usd,fee:o.status==='cancelled'?0:+o.platform_fee_usd,payout:o.status==='cancelled'?0:+o.payee_amount_usd,status:o.status||'',day:new Date(o.created_at).toLocaleDateString(),rating:0})),
   approvals:[...pend(agencies,'agency','name'),...pend(sellers,'seller','shop_name')],
   listings:[...tours.map(x=>({id:x.id,kind:'tour',title:x.title,owner:(ag[x.agency_id]||{}).name||'',price:+x.price_usd,published:!!x.is_published})),...products.map(x=>({id:x.id,kind:'product',title:x.title,owner:(se[x.seller_id]||{}).shop_name||'',price:+x.price_usd,published:!!x.is_published}))],
   events:events.map(e=>{const o=om[e.id]||{};return{id:e.id,title:e.title,interest:+o.interest_count||0,claimedBy:o.claimed?'Claimed':''}}),
   hosts:hosts.map(h=>({id:h.id,name:h.name,place:`${h.city}, ${h.country}`,price:h.price_note||(+h.price_per_night?'$'+h.price_per_night+'/night':'Free'),active:!!h.is_active,demo:!!h.is_demo})),
   stays:stays.map(r=>({host:(ho[r.host_id]||{}).name||'Host',guest:r.traveller_name||'Traveller',date:r.arrival_date,nights:r.nights,status:r.status}))}},
 async setStatus(a,status){await ok(sb.rpc('admin_set_status',{p_kind:a.kind,p_id:a.id,p_status:status}))},
 async setPublished(l,on){const d=await ok(sb.from(l.kind==='tour'?'tours':'products').update({is_published:on}).eq('id',l.id).select('id'));
  if(!d||!d.length)throw new Error('The database did not allow this change. Check the admin policy for this table.');await(l.kind==='tour'?loadTours():loadProducts())}
};

const rec=()=>state.user.role==='Tour agency'?ME.agency:ME.seller;
window.SilkoraOnlineDash={
 logout:()=>doLogout(),
 account(){const x=rec();return{name:x?(x.name||x.shop_name):state.user.name,status:x?x.status:'missing'}},
 banner(){const x=rec();return x?approvalBanner(x):'<p class="err">No business record was found for this account. Ask an admin to check your account.</p>'},
 ready:()=>!!rec(),
 async overview(){const role=state.user.role;
  const agency=role==='Tour agency',r=await ok(sb.rpc(agency?'agency_stats':'seller_stats'));
  const out={kpis:[['Earnings (90%)',r.earnings,'money'],['Orders',r.orders],[agency?'Guests':'Items sold',agency?r.guests:r.units],['Platform fee',r.platform_fee,'money'],['Average rating',r.avg_rating,'rating'],[agency?'Published tours':'Published products',agency?r.tours_published:r.products_published]],
   trend:{title:'Earnings, last 30 days',points:daily(r.daily,'earnings'),fmt:'money'},
   rankings:[{title:agency?'Top items':'Best-selling products',rows:rows(r.by_item,'earnings'),fmt:'money'}]};
  if(agency)out.rankings.push({title:'Events you organize',rows:(r.event_demand||[]).filter(x=>x.mine).map(x=>({label:x.title,value:+x.interest,note:`${x.booked} booked · ${x.interest?Math.round(x.booked/x.interest*100):0}%`}))});
  return out},
 listings(m){if(!this.ready())return;(state.user.role==='Tour agency'?agencyForm:sellerForm)(m)},
 events(m){demandBoard(m)},
 orders(m){m.append($('div','',orderList()))},
 admin:ADMIN,
 contacts(m){const x=rec();if(x)m.append(contactForm(state.user.role==='Tour agency'?'agencies':'sellers',x))}
};

/* ---------- keep data fresh when the user switches tabs ---------- */
const SIG={explore:()=>allH().map(h=>h.id+h.active+h.priceNote).join(),host:()=>RQ.map(r=>r.id+r.status).join(),profile:()=>RQ.map(r=>r.id+r.status).join()+BK.length,events:()=>EVS.map(e=>evCount(e)+':'+!!(EST[e.id]||{}).claim).join(),tours:()=>TR.map(t=>t.id).join(),market:()=>PRODS.map(p=>p.id).join()};
const LOADERS={explore:()=>loadHosts(),host:()=>loadRequests(),profile:()=>Promise.all([loadRequests(),loadOrders()]),events:()=>loadEvents(),tours:()=>loadTours(),market:()=>loadProducts()};
const _go=go;go=function(v){_go(v);const f=LOADERS[v];if(!f||!state.user)return;const before=SIG[v]();f().then(()=>{if(state.view===v&&!q('#mdl')&&SIG[v]()!==before)render()}).catch(console.warn)};

/* ---------- start ---------- */
state.user=null;ULIST=[];
const _render=render;render=function(){if(BOOT){hdr();q('#main').innerHTML='<p class="mut">Loading…</p>';return}_render()};
render();
(async()=>{try{const{data}=await sb.auth.getSession();if(data.session)await enter(data.session.user)}catch(e){console.error(e);state.user=null;toast('Could not load your data. Please log in again.')}BOOT=false;render()})();
sb.auth.onAuthStateChange(ev=>{if(ev==='SIGNED_OUT'&&state.user){state.user=null;render()}});
})();
