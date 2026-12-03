/* =====================================================================
   Market orders: shop pickup or hotel delivery.
   Delivery step -> review -> test payment, then
   placed -> accepted -> ready -> received (4-digit handover code).
   Demo mode keeps everything in this browser. In database mode this
   switches on after supabase/06_market.sql is run.
   Fee: $1.50 up to 3 km by road, then $0.25 per km, up to 25 km.
   ===================================================================== */
const SK_MAXKM=25;
const skDelFee=km=>km<=3?1.5:Math.round((1.5+(km-3)*0.25)*10+1e-9)/10;
const skRoadKm=(a,b)=>Math.round(skKm(a,b)*1.3*10)/10;
let skMarketOk=!window.sb;
async function skMarketReady(){if(skMarketOk)return true;try{const r=await window.sb.from('order_delivery').select('order_id').limit(1);skMarketOk=!r.error}catch(e){}return skMarketOk}
const skToday=()=>skInDays(0);
const skWhen=v=>new Date(v).toLocaleString(undefined,{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
const skCheck=(ok,msg)=>{if(!ok)throw new Error(msg)};
const skClean=s=>String(s??'').replace(/&amp;/g,'&');

/* ---------- shop details ---------- */
let SK_SHOPS=store.get('shops',{}),SK_STOCK=store.get('stock',{});
const skMine=id=>ULIST.some(x=>x.id===id);
async function skShop(p){
 if(window.sb){const r=await window.sb.from('products').select('stock,sellers(owner_id,shop_name,location,pickup_address,lat,lng,hours,delivers,prep_days,phone,telegram)').eq('id',p.id).single();
  if(r.error)throw new Error(r.error.message);const s=r.data.sellers||{};
  return{name:s.shop_name||skClean(p.shop),city:s.location||'',address:s.pickup_address||s.location||'',at:s.lat!=null?[s.lat,s.lng]:null,hours:s.hours||'',delivers:s.delivers!==false,prep:s.prep_days??1,stock:r.data.stock,demo:!s.owner_id,phone:s.phone,telegram:s.telegram}}
 const name=skClean(p.shop||p.who),mine=skMine(p.id),city=skCityName(String(p.loc||'').split(',')[0])||skCityName((String(p.loc||'').match(/Tashkent|Samarkand|Bukhara|Khiva|Fergana|Shahrisabz/i)||[])[0])||'Tashkent',set=SK_SHOPS[name]||{},a=AG[p.who]||[];
 return{name,city,address:set.address||`${city} city centre${mine?'':' (demo shop, address not real)'}`,at:set.at||SK_CITIES[city],hours:set.hours||'10:00-18:00',delivers:set.delivers!==false,prep:set.prep??1,stock:SK_STOCK[p.id],demo:!mine,phone:a[0],telegram:a[1]}}
const skNeedsPapers=p=>/antique|jewel|carpet|kilim|rug/i.test(`${p.t} ${p.cat}`);

/* ---------- product page ---------- */
const skPrevProduct=detail;
detail=function(id){skPrevProduct(id);const p=findIt(id),sh=q('#mdl>.sheet');if(!p||p.k!=='product'||!sh)return;
 const box=$('section','panel sk-ship','<h3>Delivery and pickup</h3><p class="mut">Loading shop details…</p>');
 skMarketReady().then(async ok=>{if(!ok||!sh.isConnected)return;
  const before=sh.querySelector(':scope>.sk-reviews')||sh.querySelector(':scope>.row:last-child');before?sh.insertBefore(box,before):sh.append(box);
  try{const s=await skShop(p);if(!box.isConnected)return;
   box.innerHTML=`<h3>Delivery and pickup</h3><ul class="sk-facts"><li><b>🏪 Pick up free</b><span>${esc(s.address)}${s.hours?' · '+esc(s.hours):''}</span></li><li><b>🏨 Hotel delivery</b><span>${s.delivers&&s.at?`From $1.50, by distance, up to ${SK_MAXKM} km from the shop`:'Not offered by this shop'}</span></li><li><b>⏱ Ready</b><span>${s.prep?`In ${s.prep} day${s.prep>1?'s':''} or later`:'From today'}</span></li>${s.stock!=null?`<li><b>📦 Stock</b><span>${s.stock>0?s.stock+' left':'Sold out'}</span></li>`:''}</ul>${skNeedsPapers(p)?'<p class="sk-note">Taking it abroad: old or antique items, and some carpets, may need export papers. Ask the shop for the item’s age and a receipt, and check customs rules.</p>':''}`;
   if(s.stock===0){const b=sh.querySelector(':scope>.row:last-child .btn');if(b){b.disabled=true;b.textContent='Sold out'}}}
  catch(e){box.innerHTML=`<p class="err">${esc(e.message)}</p>`}})};

/* ---------- checkout: delivery, review, pay ---------- */
const skPrevBuy=checkout,skPrevShopDraw=coDraw,skPrevShopOtp=otpGo;
checkout=async function(id){const p=findIt(id);if(!p||p.k!=='product'||!(await skMarketReady()))return skPrevBuy(id);
 let s;try{s=await skShop(p)}catch(e){return toast(e.message)}
 if(s.stock===0)return toast('This item is sold out.');
 const first=skInDays(s.prep);
 CO={it:p,q:1,mode:'goods',step:'delivery',shop:s,method:'pickup',date:first,min:first,hotel:'',address:'',at:null,checkout:'',name:state.user.name||'',phone:store.get('sk_phone',''),note:'',query:'',found:null,msg:'',tries:0};coDraw()};
const skGoods=c=>skCents(c.it.p*c.q);
const skKmOf=c=>c.at&&c.shop.at?skRoadKm(c.shop.at,c.at):null;
const skShipFee=c=>c.method==='hotel'&&c.at?skDelFee(skKmOf(c)):0;
const skSteps=n=>`<ol class="sk-steps">${['Delivery','Review','Pay'].map((x,i)=>`<li class="${i<=n?'on':''}">${x}</li>`).join('')}</ol>`;

async function skFindHotel(){const c=CO,text=c.query.trim(),el=q('#sh_res');if(text.length<3)return el.innerHTML='<p class="err">Type at least 3 letters of the hotel name.</p>';
 el.innerHTML='<p class="mut">Searching the map…</p>';
 try{const u=new URL('https://photon.komoot.io/api/');u.search=new URLSearchParams({q:text,lat:c.shop.at[0],lon:c.shop.at[1],limit:'8'});
  const r=await fetch(u,{signal:AbortSignal.timeout(15000)});if(!r.ok)throw 0;
  c.found=(await r.json()).features.map(f=>{const p=f.properties,at=[f.geometry.coordinates[1],f.geometry.coordinates[0]];return{name:p.name||p.street||text,address:[[p.street,p.housenumber].filter(Boolean).join(' '),p.city||p.district].filter(Boolean).join(', '),at,km:skRoadKm(c.shop.at,at)}}).sort((a,b)=>a.km-b.km).filter((x,i)=>i<6)}
 catch(e){c.found=null;if(el.isConnected)el.innerHTML='<p class="err">The map search did not answer. Try again, or use your current location at the hotel.</p>';return}
 if(CO===c&&el.isConnected)skShowHotels()}
function skShowHotels(){const c=CO,el=q('#sh_res');if(!el||!c.found)return;el.innerHTML='';if(!c.found.length)return el.innerHTML='<p class="mut">Nothing found. Try another spelling.</p>';
 c.found.forEach(h=>{const far=h.km>SK_MAXKM,b=$('button','sk-pick',`<b>${esc(h.name)}</b><small>${h.km} km${h.address?' · '+esc(h.address):''}</small><em>${far?'Too far':money(skDelFee(h.km))}</em>`);b.type='button';b.disabled=far;
  b.onclick=()=>{c.hotel=h.name;c.address=h.address;c.at=h.at;c.found=null;c.msg='';coDraw()};el.append(b)})}

coDraw=function(){const c=CO;if(!c||c.mode!=='goods')return skPrevShopDraw();
 const s=c.shop,km=skKmOf(c),fee=skShipFee(c),total=skCents(skGoods(c)+fee),top=(h,n)=>`<div class="row" style="justify-content:space-between"><h2>${h}</h2><span class="tag">TEST MODE</span></div>${skSteps(n)}`;
 if(c.step==='delivery'){const y=(q('#mdl>.sheet')||{}).scrollTop||0,can=s.delivers&&s.at;
  mdl(`${top('How to get it',0)}<p><b>${c.it.t}</b></p>
<div class="row" style="justify-content:space-between;align-items:center"><span>Quantity</span><span><button type="button" class="chip" id="sh_less">−</button> <b>${c.q}</b> <button type="button" class="chip" id="sh_more">+</button></span></div>
<div class="sk-methods" role="radiogroup" aria-label="Delivery method"><button type="button" role="radio" data-m="pickup" aria-checked="${c.method==='pickup'}"><b>🏪 Shop pickup</b><small>Free</small></button><button type="button" role="radio" data-m="hotel" aria-checked="${c.method==='hotel'}" ${can?'':'disabled'}><b>🏨 Hotel delivery</b><small>${can?'From $1.50':'Not offered'}</small></button></div>
${c.method==='pickup'?`<div class="panel"><b>${esc(s.name)}</b><br>${esc(s.address)}${s.hours?`<br><span class="mut">Open ${esc(s.hours)}</span>`:''}</div>`:`<label for="sh_q">Find your hotel near ${esc(s.city||'the shop')}</label><div class="sk-find"><input id="sh_q" type="search" placeholder="Hotel name or street" value="${esc(c.query)}"><button type="button" class="btn" id="sh_go">Find</button></div><button type="button" class="chip" id="sh_here">📍 I am at the hotel now</button><div id="sh_res"></div>
${c.at?`<div class="panel sk-chosen"><b>✓ ${esc(c.hotel||'Selected location')}</b><br><span class="${km>SK_MAXKM?'err':'mut'}">${km} km from the shop · ${km>SK_MAXKM?'too far to deliver':'delivery '+money(fee)}</span></div><label for="sh_h">Hotel name</label><input id="sh_h" data-f="hotel" maxlength="120" value="${esc(c.hotel)}"><label for="sh_a">Address, room or reception note</label><input id="sh_a" data-f="address" maxlength="300" value="${esc(c.address)}"><label for="sh_o">Your check-out date</label><input id="sh_o" data-f="checkout" type="date" min="${c.date}" value="${c.checkout}">`:''}`}
<label for="sh_d">${c.method==='pickup'?'Pickup date':'Delivery date'}</label><input id="sh_d" data-f="date" type="date" min="${c.min}" max="${skInDays(30)}" value="${c.date}">
<label for="sh_n">Name of the person receiving it</label><input id="sh_n" data-f="name" autocomplete="name" maxlength="80" value="${esc(c.name)}">
<label for="sh_p">Phone</label><input id="sh_p" data-f="phone" type="tel" autocomplete="tel" maxlength="40" placeholder="+998 90 123 45 67" value="${esc(c.phone)}">
<label for="sh_t">Note for the shop (optional)</label><textarea id="sh_t" data-f="note" rows="2" maxlength="500">${esc(c.note)}</textarea>
<div class="panel sk-sum"><div><span>Items</span><b>${money(skGoods(c))}</b></div><div><span>Delivery</span><b>${c.method==='pickup'?'Free':c.at?money(fee):'Choose a hotel'}</b></div><div class="now"><span>Total</span><b>${money(total)}</b></div></div>
<p class="err" role="alert">${c.msg}</p><div class="row"><button type="button" class="btn" id="sh_next">Review order</button><button type="button" class="btn alt" onclick="mdl()">Cancel</button></div>`);
  const sh=q('#mdl>.sheet');sh.scrollTop=y;
  sh.querySelectorAll('[data-f]').forEach(i=>i.oninput=i.onchange=()=>c[i.dataset.f]=i.value);
  sh.querySelectorAll('[data-m]').forEach(b=>b.onclick=()=>{c.method=b.dataset.m;c.msg='';coDraw()});
  q('#sh_less').onclick=()=>{c.q=Math.max(1,c.q-1);coDraw()};q('#sh_more').onclick=()=>{c.q=Math.min(s.stock??8,8,c.q+1);coDraw()};
  const qi=q('#sh_q');if(qi){qi.oninput=()=>c.query=qi.value;qi.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();skFindHotel()}};q('#sh_go').onclick=skFindHotel;
   q('#sh_here').onclick=async()=>{const el=q('#sh_res');el.innerHTML='<p class="mut">Finding your location…</p>';try{const at=await skLocate();if(CO!==c)return;c.at=at;c.found=null;c.hotel=c.hotel||'';c.msg='';coDraw()}catch(e){if(el.isConnected)el.innerHTML='<p class="err">Location is not available. Search for the hotel instead.</p>'}};skShowHotels()}
  q('#sh_next').onclick=()=>{let bad='';
   if(!c.date||c.date<c.min||c.date>skInDays(30))bad=`Choose a date from ${skNice(c.min)}, within 30 days.`;
   else if(c.method==='hotel'&&!c.at)bad='Find your hotel on the map.';else if(c.method==='hotel'&&skKmOf(c)>SK_MAXKM)bad=`This shop delivers up to ${SK_MAXKM} km.`;
   else if(c.method==='hotel'&&c.hotel.trim().length<2)bad='Enter the hotel name.';else if(c.method==='hotel'&&c.address.trim().length<5)bad='Enter the hotel address or room details.';
   else if(c.method==='hotel'&&(!c.checkout||c.checkout<c.date))bad='Delivery must be on or before your check-out date.';
   else if(c.name.trim().length<2)bad='Enter the name of the person receiving it.';else if(c.phone.trim().length<5)bad='Enter a phone number.';
   c.msg=bad;if(!bad){c.step='review';store.set('sk_phone',c.phone)}coDraw();if(bad){const e=q('#mdl .err[role=alert]');e&&e.scrollIntoView({block:'nearest'})}};return}
 if(c.step==='review'){mdl(`${top('Check your order',1)}<div class="panel sk-sum"><div><span>${c.it.t} × ${c.q}</span><b>${money(skGoods(c))}</b></div><div><span>${c.method==='pickup'?'Shop pickup':`Hotel delivery, ${km} km`}</span><b>${fee?money(fee):'Free'}</b></div><div class="now"><span>Total</span><b>${money(total)}</b></div></div>
<div class="panel"><b>${c.method==='pickup'?'Pick up at':'Deliver to'}</b><br>${c.method==='pickup'?`${esc(s.name)}, ${esc(s.address)}`:`${esc(c.hotel)}, ${esc(c.address)}`}<br><span class="mut">${skNice(c.date)} · ${esc(c.name)} · ${esc(c.phone)}</span>${c.note?`<br><span class="mut">Note: ${esc(c.note)}</span>`:''}</div>
<ul class="mut sk-rules"><li>The shop has up to 24 hours to accept (less if your date is close). If it does not, you get all your money back.</li><li>You can cancel free until it accepts, or if your date passes without delivery.</li><li>Give your 4-digit code only after you have the item.</li></ul>
<div class="row"><button type="button" class="btn" id="sh_pay">Continue to payment</button><button type="button" class="btn alt" id="sh_back">Back</button></div>`);
  q('#sh_pay').onclick=()=>{c.step='card';c.msg='';coDraw()};q('#sh_back').onclick=()=>{c.step='delivery';coDraw()};return}
 if(c.step==='card'){mdl(`${top('Payment',2)}<div class="panel sk-sum"><div class="now"><span>Total</span><b>${money(total)}</b></div></div>${skCardFields()}<p class="err">${c.msg}</p><button type="button" class="btn" onclick="payGo()">Pay ${money(total)}</button>`);return}
 if(c.step==='ok'){mdl(`<h2 style="color:var(--grn)">✓ Order placed</h2><p class="mut">Order ${c.bid} · ${money(c.paid)}</p><p><b>${c.result==='accepted'?'The shop has accepted your order.':`Waiting for the shop to accept, until ${skWhen(c.due)}.`}</b></p><div class="sk-code"><span>Your handover code</span><b>${c.code}</b><small>Give it to the seller or courier only after you receive the item. It stays under My orders.</small></div><button type="button" class="btn" onclick="mdl();CO=null;go('profile')">View my orders</button>`);return}
 skPrevShopDraw()};

otpGo=async function(){const c=CO;if(!c||c.mode!=='goods'||q('#ot').value!=='123456')return skPrevShopOtp();
 c.step='proc';coDraw();
 try{const r=await skShopApi().place(c);Object.assign(c,{bid:r.order_no,paid:r.total,result:r.status,due:r.accept_by,code:r.code,step:'ok'});coDraw()}
 catch(e){c.step='err';c.msg=e.message||'The order could not be placed.';coDraw()}};

/* ---------- data: browser (demo) ---------- */
const skSaveBK=()=>store.set('bk',BK);
function skRefund(b,reason){b.status='cancelled';b.delivery.reason=reason;if(SK_STOCK[b.itemId]!=null){SK_STOCK[b.itemId]+=b.qty;store.set('stock',SK_STOCK)}}
const SHOP_LOCAL={
 async place(c){const s=await skShop(c.it);skCheck(s.stock==null||s.stock>=c.q,`Only ${s.stock} left in stock.`);
  const fee=skShipFee(c),goods=skGoods(c),total=skCents(goods+fee),status=s.demo?'accepted':'paid';
  const due=Math.max(Date.now()+72e5,Math.min(Date.now()+864e5,new Date(c.date+'T12:00:00').getTime()));
  const code=String(Math.floor(Math.random()*10000)).padStart(4,'0'),id='SK-'+Math.floor(10000+Math.random()*89999);
  BK.unshift({by:state.user.email,buyer:state.user.name,ts:Date.now(),id,itemId:c.it.id,t:c.it.t,k:'product',cat:c.it.cat||'',who:c.it.who,qty:c.q,full:total,tot:total,fee:skCents(goods*.1),pay:skCents(total-goods*.1),status,date:c.date,card:c.last4,d:new Date().toLocaleDateString(),done:false,rating:0,code,
   delivery:{method:c.method,wanted:c.date,area:c.method==='hotel'?c.hotel:'',km:c.method==='hotel'?skKmOf(c):0,fee,acceptBy:due,checkout:c.checkout,courier:'',reason:'',problem:'',tries:0},
   address:{name:c.name,phone:c.phone,address:c.method==='hotel'?c.address:'',note:c.note,at:c.method==='hotel'?c.at:null},contact:{phone:s.phone,telegram:s.telegram,address:s.address,hours:s.hours,name:s.name}});
  if(s.stock!=null){SK_STOCK[c.it.id]=s.stock-c.q;store.set('stock',SK_STOCK)}skSaveBK();return{order_no:id,total,status,accept_by:due,code}},
 async list(){let changed=false;BK.forEach(b=>{if(b.delivery&&b.status==='paid'&&b.delivery.acceptBy<Date.now()){skRefund(b,'The seller did not accept in time.');changed=true}});if(changed)skSaveBK();
  const me=state.user.email,shop=esc(state.user.name);
  return BK.filter(b=>b.delivery&&(b.by===me||b.who===shop)).map(b=>{const selling=state.user.role==='Seller'&&b.who===shop,mine=b.by===me;
   return{ref:b,id:b.id,mine,selling,title:b.t,qty:b.qty,status:b.status,total:b.tot,earn:b.pay,d:b.delivery,address:mine||['accepted','ready','completed'].includes(b.status)?b.address:null,code:mine?b.code:null,contact:b.contact,demoShop:!skMine(b.itemId),rating:b.rating}})},
 async answer(o,yes,reason){const b=o.ref;skCheck(b.status==='paid','Order already answered.');if(yes)b.status='accepted';else{skCheck(reason.length>=5,'Tell the buyer why you cannot fill the order.');skRefund(b,reason)}skSaveBK()},
 async ready(o,note){o.ref.status='ready';o.ref.delivery.courier=note;skSaveBK()},
 async handover(o,code){const b=o.ref;skCheck(b.delivery.tries<5,'Too many wrong codes. Ask the buyer to confirm receipt in their app.');if(code!==b.code){b.delivery.tries++;skSaveBK();return false}Object.assign(b,{status:'completed',done:true});b.delivery.received=Date.now();skSaveBK();return true},
 async received(o){Object.assign(o.ref,{status:'completed',done:true});o.ref.delivery.received=Date.now();skSaveBK()},
 async cancel(o,reason){skCheck(o.mine||reason.length>=5,'Tell the buyer why you are cancelling.');skRefund(o.ref,reason||'Cancelled by the buyer.');skSaveBK()},
 async problem(o,text){skCheck(text.length>=10,'Describe the problem in at least 10 characters.');o.ref.delivery.problem=text;skSaveBK()}};

/* ---------- data: database ---------- */
const SHOP_REMOTE={
 async place(c){const r=await skRpc('place_product_order',{p_item:c.it.id,p_qty:c.q,p_method:c.method,p_date:c.date,p_hotel:c.hotel,p_address:c.address,p_lat:c.at?c.at[0]:null,p_lng:c.at?c.at[1]:null,p_name:c.name,p_phone:c.phone,p_checkout:c.checkout||null,p_note:c.note,p_brand:c.brand||'Card',p_last4:c.last4});
  window.skReloadOrders().catch(console.warn);return r},
 async list(){await skRpc('expire_orders').catch(console.warn);const uid=await skUid(),sb=window.sb;
  const[d,a,k]=await Promise.all([skDb(sb.from('order_delivery').select('*,orders(*,reviews(rating))')),skDb(sb.from('order_address').select('*')),skDb(sb.from('order_codes').select('*'))]);
  const by=l=>Object.fromEntries(l.map(x=>[x.order_id,x])),ad=by(a),codes=by(k),rows=d.filter(x=>x.orders&&(x.orders.buyer_id===uid||x.orders.payee_id===uid));
  const ids=[...new Set(rows.map(x=>x.orders.product_id))],shops=ids.length?await skDb(sb.from('products').select('id,sellers(owner_id,shop_name,location,pickup_address,hours,phone,telegram)').in('id',ids)):[];
  return rows.map(x=>{const o=x.orders,p=ad[o.id],s=(shops.find(z=>z.id===o.product_id)||{}).sellers||{},rv=Array.isArray(o.reviews)?o.reviews[0]:o.reviews;
   return{oid:o.id,id:o.order_no,at:o.created_at,mine:o.buyer_id===uid,selling:o.payee_id===uid,title:esc(o.item_title),qty:o.quantity,status:o.status,total:+o.total_usd,earn:+o.payee_amount_usd,
    d:{method:x.method,wanted:x.wanted,area:x.area,km:+x.distance_km,fee:+x.fee_usd,acceptBy:x.accept_by,checkout:x.checkout,courier:x.courier_note,reason:x.closed_reason,problem:x.problem,received:x.received_at},
    address:p?{name:p.guest_name,phone:p.phone,address:p.address,note:p.note,at:p.lat!=null?[p.lat,p.lng]:null}:null,code:(codes[o.id]||{}).code||null,
    contact:{name:s.shop_name,phone:s.phone,telegram:s.telegram,address:s.pickup_address||s.location,hours:s.hours},demoShop:!o.payee_id,rating:(rv||{}).rating||0}}).sort((a,b)=>a.at<b.at?1:-1)},
 async answer(o,yes,reason){const r=await skRpc('answer_order',{p_order:o.oid,p_accept:yes,p_reason:reason});skCheck(r!=='expired','The time to accept has passed. The buyer was refunded.')},
 async ready(o,note){await skRpc('ready_order',{p_order:o.oid,p_note:note})},
 async handover(o,code){return skRpc('handover_order',{p_order:o.oid,p_code:code})},
 async received(o){await skRpc('confirm_received',{p_order:o.oid})},
 async cancel(o,reason){await skRpc('cancel_order',{p_order:o.oid,p_reason:reason})},
 async problem(o,text){await skRpc('report_problem',{p_order:o.oid,p_text:text})}};
const skShopApi=()=>window.sb?SHOP_REMOTE:SHOP_LOCAL;

/* ---------- one order ---------- */
const skOrderLabel=o=>({paid:['Waiting for the shop','warn'],accepted:['Being prepared','info'],ready:[o.d.method==='hotel'?'On the way':'Ready for pickup','info'],completed:['Received','ok'],cancelled:['Cancelled · refunded','bad']})[o.status]||[o.status,''];
const skOrderPill=o=>`<span class="pill ${skOrderLabel(o)[1]}">${skOrderLabel(o)[0]}</span>`;
async function skOrderRefresh(id){const y=scrollY;render();scrollTo(0,y);const o=(await skShopApi().list()).find(x=>x.id===id);if(o)skOrderOpen(o)}
function skOrderOpen(o){const d=o.d,hotel=d.method==='hotel',seller=o.selling&&!o.mine,step={paid:0,accepted:1,ready:2,completed:3}[o.status],c=o.contact||{};
 mdl(`<div class="sk-bk-top"><h2>${seller?'Order':'Your order'} ${o.id}</h2>${skOrderPill(o)}</div>
${step!=null?`<ol class="sk-steps">${['Placed','Accepted',hotel?'On the way':'Ready','Received'].map((x,i)=>`<li class="${i<=step?'on':''}">${x}</li>`).join('')}</ol>`:''}
<div class="panel sk-sum"><div><span>${o.title} × ${o.qty}</span><b>${money(skCents(o.total-d.fee))}</b></div><div><span>${hotel?`Hotel delivery, ${d.km} km`:'Shop pickup'}</span><b>${d.fee?money(d.fee):'Free'}</b></div><div class="now"><span>${seller?'You receive':'Paid'}</span><b>${money(seller?o.earn:o.total)}</b></div>${seller?`<div><span>${o.status==='completed'?'Released to you':o.status==='cancelled'?'Refunded to the buyer':'Released after handover'}</span></div>`:''}</div><div id="ox"></div>`);
 const box=q('#ox'),add=(tag,cls,html)=>{const e=$(tag,cls,html);box.append(e);return e},btn=(row,label,cls)=>{const b=$('button',cls||'btn',label);b.type='button';row.append(b);return b};
 const err=add('p','err');err.id='ox_e';
 const act=(b,fn,msg)=>b.onclick=async()=>{b.disabled=true;try{const r=await fn();if(msg&&r!==false)toast(msg);if(r===false){err.textContent='That code is not correct.';b.disabled=false;return}await skOrderRefresh(o.id)}catch(e){err.textContent=e.message;err.scrollIntoView({block:'nearest'});b.disabled=false}};
 const a=o.address,maps=a&&a.at?`https://www.google.com/maps/dir/?api=1&destination=${a.at[0]},${a.at[1]}`:'';
 add('div','panel',`<b>${hotel?'Delivery to':'Pickup at'}</b> · ${skNice(d.wanted)}<br>${hotel?`${esc(d.area)}${a&&a.address?', '+esc(a.address):''}${d.checkout?`<br><span class="mut">Check-out ${skNice(d.checkout)}</span>`:''}`:`${esc(c.name||'Shop')}, ${esc(c.address||'')}${c.hours?`<br><span class="mut">Open ${esc(c.hours)}</span>`:''}`}${seller&&a?`<br>${esc(a.name)}${a.note?`<br><span class="mut">Note: ${esc(a.note)}</span>`:''}`:''}${seller&&!a?'<br><span class="mut">Name, phone and address appear when you accept.</span>':''}`);
 if(o.status==='paid')add('p','sk-note',seller?`Accept before <b>${skWhen(d.acceptBy)}</b>, or the buyer is refunded.`:`The shop has until <b>${skWhen(d.acceptBy)}</b> to accept. After that you are refunded automatically.`);
 if(d.courier&&o.status!=='cancelled')add('p','sk-note',`From the shop: ${esc(d.courier)}`);
 if(o.status==='cancelled'&&d.reason)add('p','mut',`Reason: ${esc(d.reason)}`);
 if(d.problem)add('p','sk-note',`<b>Problem reported:</b> ${esc(d.problem)}`);
 /* contacts */
 const num=v=>String(v||'').replace(/[^\d+]/g,''),tg=String(c.telegram||'').replace(/^@/,'');
 if(seller&&a&&o.status!=='cancelled')add('div','sk-ct-links',`<a class="btn alt" href="tel:${num(a.phone)}">📞 ${esc(a.phone)}</a>${maps?`<a class="btn alt" href="${maps}" target="_blank" rel="noopener">🗺 Directions</a>`:''}`);
 if(!seller&&(num(c.phone).length>2||/^\w{3,32}$/.test(tg)))add('div','sk-contact',`<span class="mut">Questions? Contact <b>${esc(c.name||'the shop')}</b></span><div class="sk-ct-links">${num(c.phone).length>2?`<a class="btn alt" href="tel:${num(c.phone)}">📞 ${esc(c.phone)}</a>`:''}${/^\w{3,32}$/.test(tg)?`<a class="btn alt" href="https://t.me/${tg}" target="_blank" rel="noopener noreferrer">✈️ @${tg}</a>`:''}</div>`);
 const reasonBox=(title,label,fn,msg)=>{const x=add('details','sk-cancel',`<summary>${title}</summary><textarea rows="2" maxlength="500" aria-label="Reason" placeholder="Reason${seller?'':' (optional)'}"></textarea><div class="row"></div>`);act(btn(x.querySelector('.row'),label,'btn alt'),()=>fn(x.querySelector('textarea').value.trim()),msg)};
 if(seller){
  if(o.status==='paid'){const row=add('div','row');act(btn(row,'Accept order'),()=>skShopApi().answer(o,true,''),'Order accepted');reasonBox('Decline and refund','Decline order',r=>skShopApi().answer(o,false,r),'Order declined')}
  if(o.status==='accepted'){const x=add('div','panel',`<label for="ox_n">${hotel?'Courier and expected time (optional)':'Message for the buyer (optional)'}</label><input id="ox_n" maxlength="300" placeholder="${hotel?'Courier Ali, between 16:00 and 18:00':'Ask for Dilnoza at the counter'}"><div class="row"></div>`);act(btn(x.querySelector('.row'),hotel?'Send for delivery':'Mark ready for pickup'),()=>skShopApi().ready(o,x.querySelector('input').value.trim()),'Buyer can see the update')}
  if(o.status==='ready'){const x=add('div','panel','<label for="ox_c">Buyer’s 4-digit code</label><input id="ox_c" inputmode="numeric" maxlength="4" placeholder="0000" style="font-size:24px;text-align:center;letter-spacing:8px"><div class="row"></div>');act(btn(x.querySelector('.row'),'Confirm handover'),()=>{const v=x.querySelector('input').value.trim();skCheck(/^\d{4}$/.test(v),'Enter the 4 digits.');return skShopApi().handover(o,v)},'Handover confirmed')}
  if(o.status==='accepted'||o.status==='ready')reasonBox('Cancel and refund','Cancel order',r=>skShopApi().cancel(o,r),'Order cancelled')}
 else{
  if(o.code&&!['completed','cancelled'].includes(o.status))add('div','sk-code',`<span>Your handover code</span><b>${o.code}</b><small>Give it only after you receive the item.</small>`);
  if(o.status==='ready'||(o.status==='accepted'&&o.demoShop))act(btn(add('div','row'),o.demoShop&&o.status==='accepted'?'Demo: mark as received':'I received it'),()=>skShopApi().received(o),'Thank you');
  if(o.status==='completed'&&!o.rating){const b=btn(add('div','row'),'Rate the product');b.onclick=async()=>{if(window.sb)await window.skReloadOrders().catch(console.warn);const i=BK.findIndex(x=>x.id===o.id);if(i>=0)rate(i)}}
  if(o.rating)add('p','',`<span class="tag">Your rating: ${'★'.repeat(o.rating)}</span>`);
  if(!d.problem&&(o.status==='ready'||(o.status==='completed'&&Date.now()-new Date(d.received||0)<2592e5))){const x=add('details','sk-cancel','<summary>Report a problem</summary><textarea rows="3" maxlength="1000" aria-label="Problem" placeholder="What is wrong? Damaged, missing, not as described…"></textarea><div class="row"></div>');act(btn(x.querySelector('.row'),'Send report','btn alt'),()=>skShopApi().problem(o,x.querySelector('textarea').value.trim()),'Report sent')}
  const late=['accepted','ready'].includes(o.status)&&d.wanted<skToday();
  if(o.status==='paid'||late)reasonBox(late?'Not delivered? Cancel and get a refund':'Cancel order',late?'Cancel and refund':'Cancel order',r=>skShopApi().cancel(o,r),'Order cancelled and refunded')}}

function skOrderCard(o){const d=o.d,c=$('button','panel sk-stay',`<div class="sk-bk-top"><b>${o.title} × ${o.qty}</b>${skOrderPill(o)}</div><span class="mut">${o.id} · ${d.method==='hotel'?'🏨 '+esc(d.area):'🏪 Pickup'} · ${skNice(d.wanted)} · ${money(o.selling&&!o.mine?o.earn:o.total)}</span><span class="sk-open">${o.selling&&!o.mine?(o.status==='paid'?'Review and accept':'Open order'):'Track order'} →</span>`);c.type='button';c.onclick=()=>skOrderOpen(o);return c}

/* ---------- buyer: My orders on the profile ---------- */
const skPrevOrdersProfile=profile;
profile=function(m){skPrevOrdersProfile(m);if(!skMarketOk){skMarketReady().then(ok=>{if(ok&&state.view==='profile'&&!q('#mdl'))render()});return}
 const stop=[...m.querySelectorAll(':scope>h2')].find(h=>/Stories/.test(h.textContent)),head=$('h2','','My orders'),box=$('div','','<p class="mut">Loading…</p>');
 stop?(m.insertBefore(head,stop),m.insertBefore(box,stop)):m.append(head,box);
 skShopApi().list().then(l=>{if(!box.isConnected)return;const mine=l.filter(o=>o.mine);box.innerHTML='';
  /* orders with delivery details are listed here, not under bookings */
  m.querySelectorAll('.sk-bk').forEach(c=>{if(mine.some(o=>c.textContent.includes(o.id)))c.remove()});
  const bh=[...m.querySelectorAll(':scope>h2')].find(h=>h.textContent==='My bookings');if(bh&&!m.querySelector('.sk-bk')&&bh.nextElementSibling===head)bh.after($('p','mut','No tour or event bookings yet.'));
  if(!mine.length)box.append($('p','mut','No market orders yet.'));mine.forEach(o=>box.append(skOrderCard(o)))},e=>box.innerHTML=`<p class="err">${esc(e.message)}</p>`)};

/* ---------- seller: orders and delivery settings ---------- */
let SK_OTAB='new';
function skSellerOrders(m){
 const top=$('div'),list=$('div');m.append(top,list,skShopSettings());list.innerHTML='<p class="mut">Loading…</p>';
 skShopApi().list().then(l=>{if(!list.isConnected)return;const mine=l.filter(o=>o.selling),sum=f=>mine.filter(f).reduce((a,o)=>a+o.earn,0);
  const groups={new:['New',mine.filter(o=>o.status==='paid')],todo:['To hand over',mine.filter(o=>['accepted','ready'].includes(o.status))],done:['Done',mine.filter(o=>['completed','cancelled'].includes(o.status))]};
  top.innerHTML=`<div class="kpis" style="--n:2"><div class="kpi"><span>Waiting for handover</span><b>${money(skCents(sum(o=>['paid','accepted','ready'].includes(o.status))))}</b></div><div class="kpi lead"><span>Released to you</span><b>${money(skCents(sum(o=>o.status==='completed')))}</b></div></div>`;
  const seg=$('div','chips'),rows=$('div');top.append(seg);list.innerHTML='';list.append(rows);
  const show=()=>{rows.innerHTML='';seg.querySelectorAll('button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.k===SK_OTAB));const g=groups[SK_OTAB][1];if(!g.length)rows.append($('p','mut','Nothing here.'));g.forEach(o=>rows.append(skOrderCard(o)))};
  Object.entries(groups).forEach(([k,[label,g]])=>{const b=$('button','chip',`${label} (${g.length})`);b.type='button';b.dataset.k=k;b.onclick=()=>{SK_OTAB=k;show()};seg.append(b)});show()},e=>list.innerHTML=`<p class="err">${esc(e.message)}</p>`)}
function skShopSettings(){
 const box=$('div','panel','<h3>Pickup, delivery and stock</h3><p class="mut">Loading…</p>');
 (async()=>{const name=state.user.name;let s,products;
  if(window.sb){const uid=await skUid();s=await skDb(window.sb.from('sellers').select('*').eq('owner_id',uid).single());products=await skDb(window.sb.from('products').select('id,title,stock').eq('seller_id',s.id))}
  else{const x=SK_SHOPS[name]||{};s={pickup_address:x.address||'',lat:x.at?x.at[0]:null,lng:x.at?x.at[1]:null,hours:x.hours||'',delivers:x.delivers!==false,prep_days:x.prep??1};products=ULIST.filter(p=>p.k==='product'&&p.who===esc(name)).map(p=>({id:p.id,title:skClean(p.t),stock:SK_STOCK[p.id]??null}))}
  let at=s.lat!=null?[s.lat,s.lng]:null;
  box.innerHTML=`<h3>Pickup, delivery and stock</h3><label for="ss_a">Pickup address</label><input id="ss_a" maxlength="200" value="${esc(s.pickup_address)}" placeholder="Street, number, landmark"><button type="button" class="chip" id="ss_here">📍 Use my current location for the shop</button><p class="mut" id="ss_at">${at?'Shop location saved. Delivery distance is measured from it.':'Set the shop location to offer hotel delivery.'}</p><label for="ss_h">Opening hours</label><input id="ss_h" maxlength="60" value="${esc(s.hours)}" placeholder="10:00-18:00"><label for="ss_p">Days needed to prepare an order</label><input id="ss_p" type="number" min="0" max="14" value="${s.prep_days}"><label class="sk-check"><input type="checkbox" id="ss_d" ${s.delivers?'checked':''}> I deliver to hotels up to ${SK_MAXKM} km</label>${products.length?'<h4>Stock (empty means unlimited)</h4>'+products.map(p=>`<label class="sk-block"><span>${esc(p.title)}</span><input type="number" min="0" max="9999" data-p="${p.id}" value="${p.stock??''}"></label>`).join(''):''}<p class="err" id="ss_e"></p><button type="button" class="btn" id="ss_save">Save settings</button>`;
  box.querySelector('#ss_here').onclick=async()=>{try{at=await skLocate();box.querySelector('#ss_at').textContent='Location found. Tap Save settings.'}catch(e){box.querySelector('#ss_at').textContent='Location is not available. Allow location access and try again.'}};
  box.querySelector('#ss_save').onclick=async()=>{const g=i=>box.querySelector(i).value.trim(),er=box.querySelector('#ss_e'),prep=Math.max(0,Math.min(14,parseInt(g('#ss_p'))||0)),delivers=box.querySelector('#ss_d').checked,stocks=[...box.querySelectorAll('[data-p]')].map(i=>[i.dataset.p,i.value===''?null:Math.max(0,parseInt(i.value)||0)]);
   if(g('#ss_a').length<5)return er.textContent='Enter your pickup address.';if(delivers&&!at)return er.textContent='Set the shop location, or turn hotel delivery off.';er.textContent='';
   try{if(window.sb){await skDb(window.sb.from('sellers').update({pickup_address:g('#ss_a'),hours:g('#ss_h'),prep_days:prep,delivers,lat:at?at[0]:null,lng:at?at[1]:null}).eq('id',s.id));for(const[id,n]of stocks)await skRpc('set_stock',{p_product:id,p_stock:n})}
    else{SK_SHOPS[name]={address:g('#ss_a'),hours:g('#ss_h'),prep,delivers,at};store.set('shops',SK_SHOPS);stocks.forEach(([id,n])=>n==null?delete SK_STOCK[id]:SK_STOCK[id]=n);store.set('stock',SK_STOCK)}toast('Settings saved')}catch(e){er.textContent=e.message}}})().catch(e=>box.innerHTML=`<p class="err">${esc(e.message)}</p>`);
 return box}
const skDash=window.SilkoraOnlineDash||SKD_DEMO,skPrevDashOrders=skDash.orders;
skDash.orders=function(m){if(state.user.role!=='Seller')return skPrevDashOrders(m);
 if(skMarketOk)return skSellerOrders(m);skPrevDashOrders(m);skMarketReady().then(ok=>{if(ok&&state.view==='panel'&&!q('#mdl'))render()})};
/* admin: mark orders that have a reported problem */
if(window.SilkoraOnlineDash){const a=window.SilkoraOnlineDash.admin,data=a.data.bind(a);
 a.data=async function(){const d=await data();try{if(await skMarketReady()){await skRpc('expire_orders').catch(()=>{});const r=await skDb(window.sb.from('order_delivery').select('problem,orders(order_no)').neq('problem',''));r.forEach(x=>{const o=d.orders.find(z=>x.orders&&z.id===x.orders.order_no);if(o)o.item='⚠ '+o.item+' — problem: '+x.problem})}}catch(e){console.warn(e)}return d}}
if(window.sb)setTimeout(()=>{if(state.user)skMarketReady()},2000);
