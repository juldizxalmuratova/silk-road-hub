/* =====================================================================
   Silkora Admin console. Only accounts with the Admin role reach it.
   Admin cannot be chosen at registration:
     - database mode: update profiles set role = 'admin' where email = '...';
     - demo mode: run skCreateAdmin('you@example.com','a-strong-password')
       in the browser console (demo data only; it is not real security).
   Data comes from window.SilkoraOnlineDash.admin (database) or from this
   browser (demo). No figure on these screens is invented.
   ===================================================================== */
const SKA_I={overview:I.p,approvals:'<circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.7 2.7L16 9.5"/>',users:'<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c0-3.5 3-5.5 6.5-5.5s6.5 2 6.5 5.5"/><path d="M16 4.5a3.5 3.5 0 010 7M18 15c2.2.6 3.5 2.4 3.5 5"/>',listings:I.t,orders:I.m,events:I.v,hosts:I.h,account:I.u};
const SKA_NAV=[['Monitor',[['overview','Overview'],['approvals','Approvals']]],['Manage',[['users','Users'],['listings','Listings'],['orders','Orders']]],['Community',[['events','Events'],['hosts','Hosts & stays']]],['',[['account','Account']]]];
const SKA_DESC={overview:'What is happening on the platform and what needs you.',approvals:'Review new agencies and shops before they go live.',users:'Everyone with an account.',listings:'Tours and market products on the platform.',orders:'Every booking and purchase.',events:'Which experiences travellers want, and who is organising them.',hosts:'Host homes and the requests sent to them.',account:'Your administrator account.'};
let SKA={owner:null,data:null,q:'',tab:{},more:25,range:30,loading:false};

/* ---------- demo source: only what really exists in this browser ---------- */
const skaPlain=s=>String(s??'').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&amp;/g,'&');
const skaHidden=()=>store.get('sk_hidden',[]);
const SKA_DEMO={
 note:'Demo mode: these figures cover accounts and activity saved in this browser only. Connect the database to manage the live platform.',
 async data(){const hidden=skaHidden();
  const users=UDB.map(u=>({id:u.id,name:u.name,email:u.email,role:u.role==='Traveller'&&u.mode==='host'?'Host':u.role,country:u.country||'',joined:u.created||null}));
  const orders=BK.map(b=>({id:b.id,item:skaPlain(b.t),type:b.k,buyer:b.by||'',seller:skaPlain(b.who),total:b.status==='cancelled'?0:+b.tot,fee:b.status==='cancelled'?0:+b.fee,payout:b.status==='cancelled'?0:+b.pay,status:b.status||(b.done?'completed':'paid'),day:b.d,ts:b.ts||null,rating:b.rating||0}));
  const approvals=UDB.filter(u=>(u.role==='Seller'||u.role==='Tour agency')&&!u.approval).map(u=>({id:u.id,kind:u.role==='Seller'?'seller':'agency',name:u.name,email:u.email,date:u.created}));
  const row=(x,kind)=>({id:x.id,kind,title:skaPlain(x.t),owner:skaPlain(x.who||x.shop),price:+x.p,published:!hidden.includes(x.id),own:!!x.u});
  const listings=[...allT().map(x=>row(x,'tour')),...allP().map(x=>row(x,'product'))];
  const events=EVS.map(e=>{const c=(EST[e.id]||{}).claim;return{id:e.id,title:skaPlain(e.t),interest:evCount(e),claimedBy:c?skaPlain(c.name):''}});
  const hosts=[...HOSTU,...HOSTD].map(h=>({id:h.id,name:h.name,place:`${h.city}, ${h.country}`,price:h.priceNote,active:h.demo?true:h.active!==false,demo:!!h.demo}));
  const stays=RQ.map(r=>({host:r.hostName,guest:r.name,date:r.date,nights:r.nights,status:r.status}));
  return{users,orders,approvals,listings,events,hosts,stays,errors:{}}},
 async setStatus(a,status){const u=UDB.find(x=>x.id===a.id);if(!u)throw new Error('Account not found.');u.approval=status;saveUser()},
 async setPublished(l,on){const h=skaHidden().filter(i=>i!==l.id);if(!on)h.push(l.id);store.set('sk_hidden',h)}
};
const skaSrc=()=>(window.SilkoraOnlineDash&&window.SilkoraOnlineDash.admin)||SKA_DEMO;

/* ---------- helpers ---------- */
const skaDate=v=>{if(!v)return'–';const d=new Date(v);return isNaN(d)?esc(v):d.toLocaleDateString(undefined,{day:'numeric',month:'short',year:'numeric'})};
const skaPill=(t,tone)=>`<span class="pill ${tone||({approved:'ok',completed:'ok',accepted:'ok',paid:'info',pending:'warn',rejected:'bad',declined:'bad',cancelled:'bad',accepted:'info',ready:'info',reserved:'warn',confirmed:'info',forfeited:'bad'})[t]||''}">${esc(t)}</span>`;
const skaSum=(L,k)=>L.reduce((a,x)=>a+(+x[k]||0),0);
const skaDayKeys=(n,offset=0)=>Array.from({length:n},(_,i)=>{const d=new Date();d.setDate(d.getDate()-offset-n+1+i);return d});
function skaCsv(name,cols,rows){const cell=v=>{let s=String(v??'');if(/^[=+\-@\t\r]/.test(s))s="'"+s;return'"'+s.replace(/"/g,'""')+'"'};
 const csv=[cols.map(c=>cell(c[0])),...rows.map(r=>cols.map(c=>cell(c[1](r))))].map(r=>r.join(',')).join('\r\n');
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['﻿'+csv],{type:'text/csv;charset=utf-8'}));a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1000)}
async function skaAct(btn,fn,msg){btn.disabled=true;try{await fn();toast(msg);SKA.data=null;render()}catch(e){btn.disabled=false;toast(e.message||'That did not work.')}}

/* searchable, filterable table. cols: [title, value for search/export, cell html, class] */
function skaTable(box,{key,rows,cols,filter,filters,empty,file,actions}){
 const bar=$('div','abar'),wrap=$('div','dcard atable');
 const s=$('input','asearch');s.type='search';s.placeholder='Search…';s.setAttribute('aria-label','Search');s.value=SKA.q;bar.append(s);
 if(filters){const seg=$('div','seg');filters.forEach(([v,l])=>{const b=$('button','',`${l} <small>${v?rows.filter(r=>filter(r,v)).length:rows.length}</small>`);b.type='button';b.setAttribute('aria-pressed',(SKA.tab[key]||'')===v);b.onclick=()=>{SKA.tab[key]=v;SKA.more=25;render()};seg.append(b)});bar.append(seg)}
 const ex=$('button','btn alt','Export CSV');ex.type='button';bar.append(ex);box.append(bar,wrap);
 const list=()=>{const f=SKA.tab[key]||'',q2=SKA.q.trim().toLowerCase();return rows.filter(r=>(!f||filter(r,f))&&(!q2||cols.some(c=>String(c[1](r)??'').toLowerCase().includes(q2))))};
 const draw=()=>{const L=list();wrap.innerHTML='';ex.disabled=!L.length;
  if(!L.length){wrap.append($('p','empty',rows.length?'Nothing matches your search.':empty));return}
  const t=$('table','');t.innerHTML=`<thead><tr>${cols.map(c=>`<th class="${c[3]||''}">${c[0]}</th>`).join('')}${actions?'<th class="r">Action</th>':''}</tr></thead>`;const tb=$('tbody');
  L.slice(0,SKA.more).forEach(r=>{const tr=$('tr','',cols.map(c=>`<td class="${c[3]||''}" data-l="${c[0]}">${c[2]?c[2](r):esc(c[1](r)??'')}</td>`).join(''));if(actions){const td=$('td','r');actions(r).forEach(a=>td.append(a));tr.append(td)}tb.append(tr)});
  t.append(tb);wrap.append(t);const foot=$('div','afoot',`<span>${Math.min(SKA.more,L.length)} of ${L.length}</span>`);if(L.length>SKA.more){const m=$('button','btn alt','Show more');m.type='button';m.onclick=()=>{SKA.more+=25;draw()};foot.append(m)}wrap.append(foot)};
 s.oninput=()=>{SKA.q=s.value;SKA.more=25;draw()};ex.onclick=()=>skaCsv(file,cols.map(c=>[c[0],c[1]]),list());draw()}
const skaBtn=(label,cls,on)=>{const b=$('button','abtn '+cls,label);b.type='button';b.onclick=()=>on(b);return b};

/* ---------- screens ---------- */
const SKA_VIEWS={
 overview(box,d){const src=skaSrc(),n=SKA.range;
  const inDays=(o,keys)=>{const s=new Set(keys.map(k=>k.toLocaleDateString()));return o.filter(x=>s.has(x.day))};
  const now=inDays(d.orders,skaDayKeys(n)),before=inDays(d.orders,skaDayKeys(n,n)),o=d.overview;
  const delta=(a,b)=>!b?(a?'<small>no earlier data</small>':'<small>&nbsp;</small>'):`<small class="${a>=b?'up':'down'}">${a>=b?'▲':'▼'} ${Math.abs(Math.round((a-b)/b*100))}% vs previous ${n} days</small>`;
  const seg=$('div','seg arange');[7,30].forEach(v=>{const b=$('button','',`${v} days`);b.type='button';b.setAttribute('aria-pressed',n===v);b.onclick=()=>{SKA.range=v;render()};seg.append(b)});box.append(seg);
  const kp=[[`Revenue, ${n} days`,skdFmt(skaSum(now,'total'),'money'),delta(skaSum(now,'total'),skaSum(before,'total'))],[`Platform fee, ${n} days`,skdFmt(skaSum(now,'fee'),'money'),delta(skaSum(now,'fee'),skaSum(before,'fee'))],[`Orders, ${n} days`,skdFmt(now.length),delta(now.length,before.length)],
   ['All-time revenue',skdFmt(o?o.revenue:skaSum(d.orders,'total'),'money'),`<small>${skdFmt(o?o.orders:d.orders.length)} orders</small>`],['Users',skdFmt(o?o.users:d.users.length),`<small>${o?'+'+o.new_users_7d+' in 7 days':d.users.filter(u=>u.joined&&Date.now()-new Date(u.joined)<6048e5).length+' joined in 7 days'}</small>`],['Average rating',skdFmt(o?o.avg_rating:(r=>r.length?skaSum(r,'rating')/r.length:null)(d.orders.filter(x=>x.rating)),'rating'),'<small>from completed orders</small>']];
  const k=$('div','kpis');k.style.setProperty('--n',3);kp.forEach(([l,v,s],i)=>k.append($('div','kpi'+(i?'':' lead'),`<span>${l}</span><b>${v}</b>${s}`)));box.append(k);
  /* needs attention */
  const pend=d.stays.filter(s=>s.status==='pending').length,open=d.events.filter(e=>!e.claimedBy&&e.interest>=40).length,off=d.listings.filter(l=>!l.published).length;
  const todo=[[d.approvals.length,'partner accounts waiting for approval','approvals'],[pend,'stay requests without a reply','hosts'],[open,'high-demand events with no organiser','events'],[off,'listings not visible to travellers','listings']].filter(x=>x[0]);
  const at=$('section','dcard attention reveal','<div class="dhd"><h3>Needs attention</h3></div>');
  if(!todo.length)at.append($('p','empty','All clear. Nothing is waiting for you.'));
  todo.forEach(([c,t,go2])=>{const b=$('button','todo',`<b>${c}</b><span>${t}</span><i aria-hidden="true">→</i>`);b.type='button';b.onclick=()=>skaGo(go2);at.append(b)});
  const days=skaDayKeys(n),trend=skdTrend({title:`Revenue, last ${n} days`,fmt:'money',points:days.map(x=>({label:x.toLocaleDateString(undefined,{day:'numeric',month:'short'}),value:skaSum(d.orders.filter(z=>z.day===x.toLocaleDateString()),'total')}))});
  const row=$('div','asplit');row.append(trend,at);box.append(row);
  const group=(L,key,val)=>Object.entries(L.reduce((m,x)=>(m[x[key]]=(m[x[key]]||0)+(val?+x[val]:1),m),{})).map(([label,value])=>({label,value})).sort((a,b)=>b.value-a.value).slice(0,5);
  const g=$('div','dgrid');g.append(skdRank({title:'Top selling items',rows:group(d.orders,'item','total'),fmt:'money'}),skdRank({title:'Most wanted events',rows:[...d.events].sort((a,b)=>b.interest-a.interest).slice(0,5).map(e=>({label:e.title,value:e.interest}))}),skdRank({title:'Users by role',rows:o?Object.entries(o.users_by_role||{}).map(([label,value])=>({label,value})):group(d.users,'role')}));box.append(g);
  const rec=$('section','dcard atable reveal','<div class="dhd"><h3>Latest orders</h3></div>');
  if(!d.orders.length)rec.append($('p','empty','No orders yet.'));else{rec.append($('table','',`<thead><tr><th>Order</th><th>Item</th><th class="r">Total</th><th>Status</th></tr></thead><tbody>${d.orders.slice(0,6).map(x=>`<tr><td data-l="Order">${esc(x.id)}</td><td data-l="Item">${esc(x.item)}</td><td class="r" data-l="Total">${skdFmt(x.total,'money')}</td><td data-l="Status">${skaPill(x.status)}</td></tr>`).join('')}</tbody>`));const a=skaBtn('See all orders →','link',()=>skaGo('orders'));rec.append(a)}box.append(rec)},
 approvals(box,d){const src=skaSrc();if(!d.approvals.length){box.append($('div','dcard','<p class="empty">✓ No accounts are waiting for approval.</p>'));return}
  const g=$('div','queue');d.approvals.forEach(a=>{const c=$('article','dcard qitem reveal',`<span class="dava">${esc((a.name||'?').charAt(0).toUpperCase())}</span><div><h3>${esc(a.name)}</h3><p class="mut">${a.kind==='agency'?'Tour agency':'Seller'}${a.email?' · '+esc(a.email):''} · applied ${skaDate(a.date)}</p></div><div class="qact"></div>`);
   const set=(b,s,msg)=>skaAct(b,()=>src.setStatus(a,s),msg);
   c.querySelector('.qact').append(skaBtn('Approve','ok',b=>set(b,'approved',`${a.name} approved`)),skaBtn('Reject','bad',b=>{if(confirm(`Reject ${a.name}?`))set(b,'rejected',`${a.name} rejected`)}));g.append(c)});box.append(g)},
 users(box,d){skaTable(box,{key:'users',rows:d.users,file:'silkora-users.csv',empty:'No users yet.',filter:(r,v)=>r.role===v,filters:[['','All'],['Traveller','Travellers'],['Host','Hosts'],['Seller','Sellers'],['Tour agency','Agencies'],['Admin','Admins']],
  cols:[['Name',r=>r.name,r=>`<b>${esc(r.name)}</b>`],['Email',r=>r.email],['Role',r=>r.role,r=>skaPill(r.role,r.role==='Admin'?'info':'')],['Country',r=>r.country||'–'],['Joined',r=>r.joined?new Date(r.joined).toISOString().slice(0,10):'',r=>skaDate(r.joined)]]})},
 listings(box,d){const src=skaSrc();skaTable(box,{key:'listings',rows:d.listings,file:'silkora-listings.csv',empty:'No listings yet.',filter:(r,v)=>v==='hidden'?!r.published:r.kind===v,filters:[['','All'],['tour','Tours'],['product','Products'],['hidden','Hidden']],
  cols:[['Title',r=>r.title,r=>`<b>${esc(r.title)}</b>`],['Type',r=>r.kind,r=>skaPill(r.kind,'')],['Partner',r=>r.owner||'–'],['Price',r=>r.price,r=>skdFmt(r.price,'money'),'r'],['Status',r=>r.published?'visible':'hidden',r=>skaPill(r.published?'visible':'hidden',r.published?'ok':'warn')]],
  actions:r=>[skaBtn(r.published?'Hide':'Publish',r.published?'bad':'ok',b=>{if(r.published&&!confirm(`Hide "${r.title}" from travellers?`))return;skaAct(b,()=>src.setPublished(r,!r.published),r.published?'Listing hidden':'Listing published')})]})},
 orders(box,d){const t=$('div','kpis');t.style.setProperty('--n',3);[['Total paid by customers',skaSum(d.orders,'total')],['Platform fee',skaSum(d.orders,'fee')],['Owed to partners',skaSum(d.orders,'payout')]].forEach(([l,v])=>t.append($('div','kpi',`<span>${l}</span><b>${skdFmt(v,'money')}</b>`)));box.append(t);
  skaTable(box,{key:'orders',rows:d.orders,file:'silkora-orders.csv',empty:'No orders yet.',filter:(r,v)=>r.type===v,filters:[['','All'],['tour','Tours'],['event','Events'],['product','Products'],['stay','Stay fees']],
  cols:[['Order',r=>r.id],['Date',r=>r.day],['Item',r=>r.item,r=>`<b>${esc(r.item)}</b>`],['Partner',r=>r.seller||'–'],['Total',r=>r.total,r=>skdFmt(r.total,'money'),'r'],['Fee',r=>r.fee,r=>skdFmt(r.fee,'money'),'r'],['Status',r=>r.status,r=>skaPill(r.status)]]})},
 events(box,d){const mx=Math.max(1,...d.events.map(e=>e.interest));skaTable(box,{key:'events',rows:[...d.events].sort((a,b)=>b.interest-a.interest),file:'silkora-events.csv',empty:'No events yet.',filter:(r,v)=>v==='open'?!r.claimedBy:!!r.claimedBy,filters:[['','All'],['open','Needs organiser'],['claimed','Organised']],
  cols:[['Event',r=>r.title,r=>`<b>${esc(r.title)}</b>`],['Interested travellers',r=>r.interest,r=>`<div class="inl"><span>${r.interest}</span><div class="meter"><i style="width:${r.interest/mx*100}%"></i></div></div>`],['Demand',r=>lvl(r.interest),r=>skaPill(lvl(r.interest),r.interest>=40?'ok':r.interest>=25?'info':'')],['Organiser',r=>r.claimedBy||'Open',r=>r.claimedBy?esc(r.claimedBy):skaPill('open','warn')]]})},
 hosts(box,d){const seg=$('div','seg arange');[['homes',`Host homes (${d.hosts.length})`],['stays',`Stay requests (${d.stays.length})`]].forEach(([v,l])=>{const b=$('button','',l);b.type='button';b.setAttribute('aria-pressed',(SKA.tab.hv||'homes')===v);b.onclick=()=>{SKA.tab.hv=v;SKA.q='';SKA.more=25;render()};seg.append(b)});box.append(seg);
  if((SKA.tab.hv||'homes')==='homes')skaTable(box,{key:'hosts',rows:d.hosts,file:'silkora-hosts.csv',empty:'No hosts yet.',filter:(r,v)=>v==='demo'?r.demo:!r.demo,filters:[['','All'],['real','Registered'],['demo','Demo profiles']],cols:[['Host',r=>r.name,r=>`<b>${esc(r.name)}</b>`],['Location',r=>r.place],['Price',r=>r.price],['Source',r=>r.demo?'demo':'registered',r=>skaPill(r.demo?'demo':'registered',r.demo?'':'info')],['Status',r=>r.active?'visible':'hidden',r=>skaPill(r.active?'visible':'hidden',r.active?'ok':'warn')]]});
  else skaTable(box,{key:'stays',rows:d.stays,file:'silkora-stays.csv',empty:'No stay requests yet.',filter:(r,v)=>r.status===v,filters:[['','All'],['pending','Pending'],['accepted','Accepted'],['declined','Declined']],cols:[['Host',r=>r.host],['Guest',r=>r.guest],['Arrival',r=>r.date],['Nights',r=>r.nights,null,'r'],['Status',r=>r.status,r=>skaPill(r.status)]]})},
 account(box){const u=state.user;const c=$('div','panel',`<h2>${esc(u.name)}</h2><p class="mut">${esc(u.email)}</p><p>${skaPill('Administrator','info')}</p><p class="mut">Administrator access cannot be requested at registration. It is granted directly in the database.</p><div class="row"><button type="button" class="btn alt" id="out">Log out</button></div>`);box.append(c);c.querySelector('#out').onclick=()=>{state.dash='overview';SKA={owner:null,data:null,q:'',tab:{},more:25,range:30,loading:false};(window.SilkoraOnlineDash||SKD_DEMO).logout()}}
};
const SKA_ERR={overview:['overview','orders'],approvals:['approvals'],users:['users'],listings:['listings'],orders:['orders'],events:['events'],hosts:['hosts','stays'],account:[]};
function skaGo(s){state.dash=s;SKA.q='';SKA.more=25;SKA.data=null;render();scrollTo(0,0)}

async function skaLoad(){if(SKA.loading)return;SKA.loading=true;const owner=SKA.owner;
 try{const d=await skaSrc().data();if(owner===SKA.owner){SKA.data=d;SKA.error=''}}catch(e){SKA.error=e.message||'Could not load the platform data.'}
 SKA.loading=false;if(skIsAdmin())render()}
const skIsAdmin=()=>!!state.user&&state.user.role==='Admin';

const _skPartnerPanel=panel;
panel=function(m){if(!skIsAdmin())return _skPartnerPanel(m);const u=state.user;
 if(SKA.owner!==u.email){SKA={owner:u.email,data:null,q:'',tab:{},more:25,range:30,loading:false};state.dash='overview'}
 if(!SKA_VIEWS[state.dash])state.dash='overview';const sec=state.dash,d=SKA.data;
 const w=$('div','adm'),nav=$('aside','anav'),body=$('div','abody');w.append(nav,body);m.append(w);
 nav.append($('div','abrand',`<span class="dava">${esc((u.name||'A').charAt(0).toUpperCase())}</span><div><b>${esc(u.name)}</b><small>Administrator</small></div>`));
 const list=$('nav');list.setAttribute('aria-label','Admin');SKA_NAV.forEach(([g,items])=>{if(g)list.append($('small','agroup',g));items.forEach(([id,label])=>{const n=id==='approvals'&&d?d.approvals.length:0,b=$('button','',`${SVG(SKA_I[id])}<span>${label}</span>${n?`<em>${n}</em>`:''}`);b.type='button';if(id===sec)b.setAttribute('aria-current','page');b.onclick=()=>skaGo(id);list.append(b)})});nav.append(list);
 const title=SKA_NAV.flatMap(x=>x[1]).find(x=>x[0]===sec)[1],head=$('div','dhead',`<div><h1>${title}</h1><p class="mut">${SKA_DESC[sec]}</p></div>`);
 const rf=skaBtn('↻ Refresh','',()=>{SKA.data=null;render()});head.append(rf);body.append(head);
 const src=skaSrc();if(src.note&&sec==='overview')body.append($('p','dnote',src.note));
 const box=$('div','dsec'+(SKA.prev!==sec&&d?' fresh':''));body.append(box);
 if(sec==='account')return SKA_VIEWS.account(box);
 if(SKA.error&&!d){box.append($('p','err',esc(SKA.error)));box.append(skaBtn('Try again','',()=>{SKA.error='';render()}));return}
 if(!d){box.innerHTML='<div class="kpis" style="--n:3">'+'<div class="kpi skel"></div>'.repeat(3)+'</div><div class="dcard skel" style="height:300px"></div>';skaLoad();return}
 SKA_ERR[sec].filter(k=>d.errors[k]).forEach(k=>box.append($('p','banner nomodel',`Could not read ${k}: ${esc(d.errors[k])}`)));
 SKA.prev=sec;SKA_VIEWS[sec](box,d);skReveal(box)};

/* ---------- demo-mode support ---------- */
if(!window.sb){
 /* listings an admin hid do not appear to travellers */
 const hideFrom=fn=>function(m){const h=skaHidden();if(!h.length)return fn(m);const saved=[TR,PRODS,ULIST].map(a=>[a,a.slice()]);
  saved.forEach(([a,c])=>a.splice(0,a.length,...c.filter(x=>!h.includes(x.id))));try{fn(m)}finally{saved.forEach(([a,c])=>a.splice(0,a.length,...c))}};
 tours=hideFrom(tours);market=hideFrom(market);
 const _det2=detail;detail=function(id){if(!skIsBiz()&&skaHidden().includes(id))return toast('This activity is not available right now');_det2(id)};
 window.skCreateAdmin=async function(email,password,name='Administrator'){email=String(email||'').trim().toLowerCase();
  if(!/^\S+@\S+\.\S+$/.test(email)||String(password||'').length<8)return'Give a valid email and a password of at least 8 characters.';
  if(UDB.find(u=>u.email===email))return'That email already has an account.';
  const salt=Math.random().toString(36).slice(2)+Date.now();UDB.push({id:'u'+Date.now(),name,email,country:'',role:'Admin',mode:'traveller',salt,pw:await hpw(password,salt),created:Date.now(),acc:[],lang:'English'});saveUser();return'Admin account created. Log in with it.'};
}
render();
