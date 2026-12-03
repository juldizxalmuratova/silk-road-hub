/* =====================================================================
   Deposit bookings. Silkora connects travellers with partners, so tours and
   events are reserved with a 20% deposit, confirmed by the partner, and the
   balance is paid afterwards. Market products are still paid in full.
   In database mode this switches on after supabase/03_deposits.sql is run;
   until then the earlier full-payment flow is used. Payments are TEST only.
   ===================================================================== */
const SK_DEP_RATE=0.2,SK_FREE_DAYS=7;
const skCents=v=>Math.round(v*100)/100;
const skISO=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const skInDays=n=>{const d=new Date();d.setDate(d.getDate()+n);return skISO(d)};
const skDaysTo=iso=>iso?Math.round((new Date(iso+'T00:00:00')-new Date(skInDays(0)+'T00:00:00'))/864e5):null;
const skNice=iso=>iso?new Date(iso+'T00:00:00').toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'}):'';
const SK_STATUS={reserved:['Waiting for confirmation','warn'],confirmed:['Confirmed · balance due','info'],paid:['Paid in full','ok'],completed:['Completed','ok'],cancelled:['Cancelled · refunded','bad'],forfeited:['Cancelled · deposit kept','bad']};
const skPill=s=>`<span class="pill ${(SK_STATUS[s]||[])[1]||''}">${(SK_STATUS[s]||[s])[0]}</span>`;

/* is the database ready for deposits? asked once per visit, and again after a "no" */
let skDepOk=!window.sb;
async function skDepReady(){if(skDepOk)return true;try{const r=await window.sb.from('orders').select('booking_total_usd').limit(1);skDepOk=!r.error}catch(e){}return skDepOk}
if(window.sb)setTimeout(()=>{if(state.user)skDepReady()},2000);

/* ---------- checkout ---------- */
const skPrevCheckout=checkout,skPrevDraw=coDraw,skPrevOtp=otpGo;
checkout=async function(id){const it=findIt(id);if(!it)return;
 if(it.k==='product'||!(await skDepReady()))return skPrevCheckout(id);
 let date='';
 if(it.k==='event'){const c=(EST[id]||{}).claim;if(!c)return toast('This event is not scheduled yet.');date=c.date?skISO(new Date(c.date)):''}
 CO={it,q:1,step:'card',msg:'',tries:0,mode:'deposit',date};coDraw()};

function skCardFields(){return `<label for="cn">Card number</label><input id="cn" inputmode="numeric" maxlength="19" placeholder="4242 4242 4242 4242" oninput="this.value=this.value.replace(/\\D/g,'').replace(/(.{4})/g,'$1 ').trim()"><div class="two" style="gap:10px"><div><label for="ce">Expiry (MM/YY)</label><input id="ce" maxlength="5" placeholder="12/29"></div><div><label for="cv">CVV</label><input id="cv" type="password" inputmode="numeric" maxlength="3"></div></div>`}
function skPolicy(date){const n=skDaysTo(date);
 if(n!==null&&n<SK_FREE_DAYS)return `The start date is less than ${SK_FREE_DAYS} days away: once the partner confirms, the deposit is not returned if you cancel.`;
 return `Free cancellation until ${SK_FREE_DAYS} days before the start. After that the deposit is not returned. If the partner declines, you get it all back.`}

coDraw=function(){const c=CO;
 if(!c||!c.mode)return skPrevDraw();
 const it=c.it;
 if(c.step==='card'){
  const keep={};['cn','ce','cv'].forEach(k=>{const e=q('#'+k);if(e)keep[k]=e.value});
  if(c.mode==='balance'){const b=c.b;
   mdl(`<div class="row" style="justify-content:space-between"><h2>Pay the balance</h2><span class="tag">TEST MODE</span></div><p>${b.t}</p><div class="panel sk-sum"><div><span>Booking total</span><b>${money(b.full)}</b></div><div><span>Deposit already paid</span><b>${money(b.tot)}</b></div><div class="now"><span>Pay now</span><b>${money(it.p)}</b></div></div>${skCardFields()}<p class="err">${c.msg}</p><button class="btn" onclick="payGo()">Pay ${money(it.p)}</button>`)}
  else{const total=skCents(it.p*c.q),dep=skCents(total*SK_DEP_RATE),rest=skCents(total-dep);c.dep=dep;c.total=total;
   mdl(`<div class="row" style="justify-content:space-between"><h2>Reserve your place</h2><span class="tag">TEST MODE</span></div><p>${it.t}</p>
<ol class="sk-steps"><li class="on">Pay 20% deposit</li><li>Partner confirms</li><li>Pay the balance</li></ol>
<div class="row" style="justify-content:space-between;align-items:center"><span>Guests</span><span><button type="button" class="chip" onclick="CO.q=Math.max(1,CO.q-1);coDraw()">−</button> <b>${c.q}</b> <button type="button" class="chip" onclick="CO.q=Math.min(8,CO.q+1);coDraw()">+</button></span></div>
${it.k==='tour'?`<label for="cd">Preferred start date</label><input id="cd" type="date" min="${skInDays(1)}" max="${skInDays(720)}" value="${c.date}">`:c.date?`<p class="mut">Date: ${skNice(c.date)}</p>`:''}
<div class="panel sk-sum"><div><span>Booking total</span><b>${money(total)}</b></div><div class="now"><span>Deposit to pay now</span><b>${money(dep)}</b></div><div><span>Balance after confirmation</span><b>${money(rest)}</b></div></div>
<p class="mut" id="cpol">${skPolicy(c.date)}</p>${skCardFields()}<p class="err">${c.msg}</p><button type="button" class="btn" onclick="skPayDeposit()">Pay deposit ${money(dep)}</button>`);
   const d=q('#cd');if(d)d.onchange=()=>{c.date=d.value;q('#cpol').textContent=skPolicy(c.date)}}
  Object.entries(keep).forEach(([k,v])=>{const e=q('#'+k);if(e)e.value=v});return}
 if(c.step==='ok'){const ag=c.contact||['—','—'],waiting=c.result==='reserved',full=c.mode==='balance';
  mdl(`<h2 style="color:var(--grn)">✓ ${full?'Balance paid':waiting?'Deposit paid':'Booking confirmed'}</h2><p class="mut">Order ${c.bid} · ${money(c.paid)}</p>
<p><b>${full?'Your booking is paid in full.':waiting?'The partner will confirm your booking. If they decline, your deposit is returned.':'Your place is confirmed. Pay the balance any time before the start, from My bookings.'}</b></p>
<div class="panel"><b>${it.who||'Partner'}</b><br>📞 ${ag[0]}<br>✈️ Telegram: ${ag[1]}</div><button type="button" class="btn" onclick="mdl();CO=null;go('profile')">View my bookings</button>`);return}
 skPrevDraw()};

function skPayDeposit(){const c=CO;
 if(c.it.k==='tour'){c.date=(q('#cd')||{}).value||'';if(!c.date||skDaysTo(c.date)<1){const e=q('#mdl .err');e.textContent='Choose a start date in the future.';q('#cd').focus();return}}
 payGo()}

otpGo=async function(){const c=CO;
 if(!c||!c.mode||q('#ot').value!=='123456')return skPrevOtp();
 c.step='proc';coDraw();
 try{
  if(window.sb){
   if(c.mode==='balance'){const r=await window.sb.rpc('pay_balance',{p_order:c.b.oid,p_brand:c.brand||'Card',p_last4:c.last4});if(r.error)throw r.error;c.bid=c.b.id;c.paid=c.it.p;c.result='paid';c.contact=null}
   else{const r=await window.sb.rpc('book_deposit',{p_type:c.it.k,p_item:c.it.id,p_qty:c.q,p_date:c.date||null,p_brand:c.brand||'Card',p_last4:c.last4});if(r.error)throw r.error;const d=r.data;
    c.bid=d.order_no;c.paid=c.dep;c.result=d.status;c.it={...c.it,who:d.payee||c.it.who};c.contact=[d.phone||'—',d.telegram||'—']}
   await window.skReloadOrders().catch(console.warn);if(c.it.k==='event')window.skReloadEvents().catch(console.warn)}
  else skDemoPay(c);
  c.step='ok';coDraw()}
 catch(e){c.step='err';c.msg=e.message||'The payment could not be completed.';coDraw()}};

/* demo mode: the same rules, saved in this browser */
function skDemoPay(c){
 if(c.mode==='balance'){const b=BK.find(x=>x.id===c.b.id);Object.assign(b,{tot:b.full,fee:skCents(b.full*.1),pay:skCents(b.full*.9),status:'paid',card:c.last4});c.bid=b.id;c.paid=c.it.p;c.result='paid';c.contact=AG[b.who]}
 else{const mine=ULIST.some(x=>x.id===c.it.id),status=mine?'reserved':'confirmed',bid='SK-'+Math.floor(10000+Math.random()*89999);
  BK.unshift({by:state.user.email,buyer:state.user.name,ts:Date.now(),id:bid,t:c.it.t,k:c.it.k,cat:c.it.cat||'',who:c.it.who,qty:c.q,full:c.total,tot:c.dep,fee:skCents(c.dep*.1),pay:skCents(c.dep*.9),status,date:c.date,card:c.last4,d:new Date().toLocaleDateString(),done:false,rating:0});
  c.bid=bid;c.paid=c.dep;c.result=status;c.contact=AG[c.it.who]}
 store.set('bk',BK)}

/* ---------- my bookings ---------- */
const skStatusOf=b=>b.status||(b.done?'completed':'paid');
const skRerender=()=>{const y=scrollY;render();scrollTo(0,y)};
async function skComplete(b,i){if(window.sb){const r=await window.sb.rpc('complete_order',{p_order:b.oid});if(r.error)return toast(r.error.message)}b.done=true;b.status='completed';if(!window.sb)store.set('bk',BK);rate(i)}
function skAskCancel(b){const refund=b.status==='reserved'||skDaysTo(b.date)>=SK_FREE_DAYS;
 mdl(`<h2>Cancel this booking?</h2><p>${b.t}</p><p><b>${refund?`Your deposit of ${money(b.tot)} will be returned.`:`The start date is less than ${SK_FREE_DAYS} days away, so your deposit of ${money(b.tot)} will not be returned.`}</b></p><p class="err" id="cxe"></p><div class="row"><button type="button" class="btn" id="cxy">Yes, cancel</button><button type="button" class="btn alt" onclick="mdl()">Keep booking</button></div>`);
 q('#cxy').onclick=async()=>{q('#cxy').disabled=true;
  if(window.sb){const r=await window.sb.rpc('cancel_booking',{p_order:b.oid});if(r.error){q('#cxe').textContent=r.error.message;q('#cxy').disabled=false;return}await window.skReloadOrders().catch(console.warn)}
  else{b.status=refund?'cancelled':'forfeited';store.set('bk',BK)}
  mdl();toast(refund?'Booking cancelled. Deposit returned.':'Booking cancelled.');skRerender()}}

/* partner contacts, so travellers can ask questions at any point of the booking */
const SK_CT={};
async function skLoadContacts(list){
 if(!window.sb)return list.forEach(b=>{const a=AG[b.who];SK_CT[b.id]={name:b.who,phone:a&&a[0],telegram:a&&a[1]}});
 const need=list.filter(b=>!SK_CT[b.id]);if(!need.length)return;
 const ids=k=>[...new Set(need.map(b=>b[k]).filter(Boolean))];
 const get=async(table,cols,key,values)=>{if(!values.length)return[];const r=await window.sb.from(table).select(cols).in(key,values);if(r.error)throw r.error;return r.data};
 const[t,p,a]=await Promise.all([
  get('tours','id,agencies(name,phone,telegram)','id',ids('tourId')),
  get('products','id,sellers(shop_name,phone,telegram)','id',ids('productId')),
  /* events: the organising agency is the one that receives the payment */
  get('agencies','owner_id,name,phone,telegram','owner_id',[...new Set(need.filter(b=>!b.tourId&&!b.productId&&b.payee).map(b=>b.payee))])]);
 need.forEach(b=>{const x=b.tourId?(t.find(r=>r.id===b.tourId)||{}).agencies:b.productId?(p.find(r=>r.id===b.productId)||{}).sellers:a.find(r=>r.owner_id===b.payee);
  if(x)SK_CT[b.id]={name:x.name||x.shop_name,phone:x.phone,telegram:x.telegram}})}
function skContactHtml(c){
 if(!c)return '<span class="mut">Partner contact details are not available.</span>';
 const phone=String(c.phone||'').trim(),num=phone.replace(/[^\d+]/g,''),tg=String(c.telegram||'').trim().replace(/^(https?:\/\/)?t\.me\/|^@/i,'');
 const call=num.length>=3?`<a class="btn alt" href="tel:${num}">📞 ${esc(phone)}</a>`:'';
 const chat=/^\w{3,32}$/.test(tg)?`<a class="btn alt" href="https://t.me/${tg}" target="_blank" rel="noopener noreferrer">✈️ @${tg}</a>`:'';
 return `<span class="mut">Questions? Contact <b>${esc(String(c.name||'the partner').replace(/&amp;/g,'&'))}</b></span>${call||chat?`<div class="sk-ct-links">${call}${chat}</div>`:'<span class="mut">This partner has not added a phone or Telegram yet.</span>'}`}
function skFillContacts(cards){
 const show=()=>cards.forEach(([b,c])=>c.querySelector('.sk-contact').innerHTML=skContactHtml(SK_CT[b.id]));
 skLoadContacts(cards.map(x=>x[0])).then(show,e=>{console.warn(e);cards.forEach(([,c])=>c.querySelector('.sk-contact').innerHTML='<span class="mut">Could not load the partner contacts. Open Profile again to retry.</span>')})}

function skBookingCard(b,i){const s=skStatusOf(b),full=b.full??b.tot,rest=skCents(full-b.tot),open=s==='reserved'||s==='confirmed';
 const c=$('div','panel sk-bk',`<div class="sk-bk-top"><b>${b.t}</b>${skPill(s)}</div><span class="mut">${b.id}${b.date?' · starts '+skNice(b.date):' · '+b.d}</span>
<div class="sk-sum">${open?`<div><span>Total</span><b>${money(full)}</b></div><div><span>Deposit paid</span><b>${money(b.tot)}</b></div><div class="now"><span>Balance</span><b>${money(rest)}</b></div>`:s==='cancelled'?`<div><span>Returned to you</span><b>${money(b.refunded??b.tot)}</b></div>`:`<div><span>Paid</span><b>${money(b.tot)}</b></div>`}</div>
${b.rating?`<span class="tag">Your rating: ${'★'.repeat(b.rating)}</span>`:''}<div class="row"></div><div class="sk-contact"></div>`);
 const row=c.querySelector('.row'),add=(label,cls,fn)=>{const x=$('button',cls,label);x.type='button';x.onclick=fn;row.append(x)};
 if(s==='confirmed')add(`Pay balance ${money(rest)}`,'btn',()=>{CO={it:{id:b.oid||b.id,k:'tour',t:b.t,p:rest,who:b.who},b,q:1,step:'card',msg:'',tries:0,mode:'balance'};coDraw()});
 if(open)add('Cancel booking','btn alt',()=>skAskCancel(b));
 if(s==='paid')add('Demo: mark as finished','chip',()=>skComplete(b,i));
 if(s==='completed'&&!b.rating)add('Rate','chip',()=>rate(i));
 return c}

const skPrevStuff=myStuff;
myStuff=function(m){const old=document.createElement('div');skPrevStuff(old);
 /* keep stories and the photo room from the earlier screen, redraw only the bookings */
 const kids=[...old.childNodes],from=kids.findIndex(n=>n.tagName==='H2'&&/Stories/.test(n.textContent));
 m.append($('h2','','My bookings'));const mine=BK.map((b,i)=>[b,i]).filter(([b])=>b.k!=='stay'&&(window.sb||mineOnly(b)));   /* stay fees are shown under My stays */
 if(!mine.length)m.append($('p','mut','No bookings yet. Book a tour or event and it will appear here.'));
 const cards=mine.map(([b,i])=>[b,skBookingCard(b,i)]);cards.forEach(([,c])=>m.append(c));if(cards.length)skFillContacts(cards);
 m.append(...kids.slice(from<0?kids.length:from))};

/* ---------- partner: confirm or decline ---------- */
function skPartnerOrders(m){const demo=!window.sb,me=demo?esc(state.user.name):'';
 const list=demo?BK.filter(b=>b.who===me):PAY;
 m.append($('h2','','Orders'));if(!list.length)return m.append($('p','mut','No orders yet.'));
 list.forEach(b=>{const s=skStatusOf(b),full=b.full??b.tot;
  const c=$('div','panel sk-bk',`<div class="sk-bk-top"><b>${b.t}</b>${skPill(s)}</div><span class="mut">${b.id} · ${b.d}${b.qty?' · '+b.qty+'×':''}${b.date?' · starts '+skNice(b.date):''}</span><div class="sk-sum"><div><span>Order value</span><b>${money(full)}</b></div><div class="now"><span>${s==='cancelled'?'Your earnings':'Your earnings so far'}</span><b>${money(s==='cancelled'?0:b.pay)}</b></div></div><div class="row"></div>`);
  if(s==='reserved')[['Confirm booking','btn',true],['Decline and refund','btn alt',false]].forEach(([l,cls,yes])=>{const x=$('button',cls,l);x.type='button';x.onclick=async()=>{x.disabled=true;
    if(demo){b.status=yes?'confirmed':'cancelled';store.set('bk',BK)}
    else{const r=await window.sb.rpc('partner_answer',{p_order:b.oid,p_accept:yes});if(r.error){x.disabled=false;return toast(r.error.message)}await window.skReloadOrders().catch(console.warn)}
    toast(yes?'Booking confirmed':'Booking declined. The deposit is returned.');skRerender()};c.querySelector('.row').append(x)});
  m.append(c)})}
(window.SilkoraOnlineDash||SKD_DEMO).orders=skPartnerOrders;
