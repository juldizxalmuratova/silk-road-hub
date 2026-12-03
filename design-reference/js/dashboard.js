/* =====================================================================
   Separate dashboard for Seller and Tour agency accounts (admin: js/admin.js).
   Business accounts never see Explore / Tours / Events / Market / Hosts.
   Overview shows statistics only; management tools live in their own tabs.
   Data: window.SilkoraOnlineDash (database) or the demo source below.
   ===================================================================== */
const SK_DEMOPANEL=panel;
const SKD_ICON={overview:I.p,listings:I.t,events:I.v,orders:I.m,account:I.u};
const SKD_TITLE={overview:'Overview',listings:'Listings',events:'Event demand',orders:'Orders',account:'Account'};
const skdSections=r=>r==='Seller'?['overview','listings','orders','account']:['overview','listings','events','orders','account'];

/* ---------- demo source (when no database is configured) ---------- */
const skdDays=(list,val)=>Array.from({length:30},(_,i)=>{const d=new Date();d.setDate(d.getDate()-29+i);const k=d.toLocaleDateString();return{label:d.toLocaleDateString(undefined,{day:'numeric',month:'short'}),value:list.filter(b=>b.d===k).reduce((a,b)=>a+val(b),0)}});
const skdGroup=(list,val)=>Object.entries(list.reduce((o,b)=>(o[b.t]=(o[b.t]||0)+val(b),o),{})).map(([label,value])=>({label:esc(label).replace(/&amp;/g,'&'),value}));
const skdDemand=()=>[...EVS].map(e=>({label:String(e.t),value:evCount(e)})).sort((a,b)=>b.value-a.value).slice(0,6);
const SKD_DEMO={
 logout:()=>logout(),
 approval:()=>(UDB.find(u=>u.id===state.user.id)||{}).approval||'',
 account(){return{name:state.user.name,status:this.approval()||'pending approval'}},
 banner(){const a=this.approval();return a==='approved'?'':`<div class="banner demo">${a==='rejected'?'An admin rejected this account, so new listings are switched off.':'Your account is waiting for admin approval.'}</div>`},
 ready:()=>true,
 async overview(){const r=state.user.role;
  const me=esc(state.user.name),mine=BK.filter(b=>b.who===me&&b.status!=='cancelled'),earn=mine.reduce((a,b)=>a+b.pay,0),listings=ULIST.filter(x=>x.who===me).length,rated=mine.filter(b=>b.rating);
  const out={note:'Demo mode: figures come from listings and orders saved in this browser.',
   kpis:[['Earnings (90%)',earn,'money'],['Orders',mine.length],['Platform fee (10%)',mine.reduce((a,b)=>a+b.fee,0),'money'],['Listings',listings],['Average rating',rated.length?+(rated.reduce((a,b)=>a+b.rating,0)/rated.length).toFixed(1):null,'rating']],
   trend:{title:'Earnings, last 30 days',points:skdDays(mine,b=>b.pay),fmt:'money'},
   rankings:[{title:r==='Seller'?'Best-selling products':'Top items',rows:skdGroup(mine,b=>b.pay),fmt:'money'}]};
  if(r==='Tour agency')out.rankings.push({title:'Most wanted events',rows:skdDemand()});
  return out},
 listings(m){if(this.approval()==='rejected')return;PF='tour';SK_DEMOPANEL(m);const fs=m.querySelector('#fs');if(!fs)return;const form=fs.closest('.panel');while(m.firstChild&&m.firstChild!==form)m.firstChild.remove();const list=form.nextElementSibling;while(list&&list.nextSibling)list.nextSibling.remove()},
 events(m){demandBoard(m)},
 orders(m){const me=esc(state.user.name),my=BK.filter(b=>b.who===me);m.append($('h2','','Orders'));if(!my.length)m.append($('p','mut','No orders yet.'));my.forEach(b=>m.append($('div','panel',`<b>${b.t}</b><br><span class="mut">${b.id} · ${b.d}</span> · ${money(b.pay)}`)))},
 contacts(){}
};
const skdSource=()=>window.SilkoraOnlineDash||SKD_DEMO;

/* ---------- drawing ---------- */
const skdFmt=(v,f)=>v==null||v===''?'–':f==='money'?'$'+(+v).toLocaleString('en-US',{maximumFractionDigits:2}):f==='rating'?(+v).toFixed(1)+' ★':(+v).toLocaleString('en-US');
function skdCount(el,v,f){if(skReduced()||v==null||!(+v)||skdCount.still)return;const t0=performance.now();const step=t=>{const k=Math.min(1,(t-t0)/900),x=+v*(1-Math.pow(1-k,3));el.textContent=skdFmt(k<1?(f==='rating'?x:Math.round(x)):v,f);if(k<1)requestAnimationFrame(step)};requestAnimationFrame(step)}
const skdNice=v=>{const p=10**Math.floor(Math.log10(v||1));return[1,2,4,5,10].map(k=>k*p).find(x=>x>=v)||10*p};
/* single-series column chart with tooltip and table view */
function skdTrend(t){const c=$('section','dcard wide reveal'),pts=t.points||[],mx=Math.max(0,...pts.map(p=>p.value)),total=pts.reduce((a,p)=>a+p.value,0);
 c.append($('div','dhd',`<h3>${t.title}</h3><b>${skdFmt(total,t.fmt)}</b>`));
 if(!mx){c.append($('p','empty','No sales in this period yet.'));return c}
 const top=skdNice(mx),plot=$('div','plot'),tip=$('div','tip');tip.hidden=true;
 plot.innerHTML=`<div class="yaxis"><span>${skdFmt(top,t.fmt)}</span><span>${skdFmt(top/2,t.fmt)}</span><span>${skdFmt(0,t.fmt)}</span></div><div class="area"><div class="grid3"><i></i><i></i><i></i></div><div class="cols30"></div></div>`;
 const bars=plot.querySelector('.cols30');pts.forEach((p,i)=>{const b=$('button','bar',`<i style="height:${(p.value/top*100).toFixed(2)}%;--d:${i*14}ms"></i>`);b.type='button';b.setAttribute('aria-label',`${p.label}: ${skdFmt(p.value,t.fmt)}`);
  const on=()=>{tip.hidden=false;tip.innerHTML=`<b>${skdFmt(p.value,t.fmt)}</b><span>${esc(p.label)}</span>`;tip.style.left=Math.max(8,Math.min(92,(i+.5)/pts.length*100))+'%'};b.onmouseenter=b.onfocus=on;b.onmouseleave=b.onblur=()=>tip.hidden=true;bars.append(b)});
 plot.querySelector('.area').append(tip);c.append(plot,$('div','xaxis',`<span>${esc(pts[0].label)}</span><span>${esc(pts[pts.length-1].label)}</span>`));
 c.append($('details','',`<summary>View as table</summary><table class="tgt"><tr><th>Day</th><th>Amount</th></tr>${pts.filter(p=>p.value).map(p=>`<tr><td>${esc(p.label)}</td><td>${skdFmt(p.value,t.fmt)}</td></tr>`).join('')}</table>`));return c}
function skdRank(r){const c=$('section','dcard reveal'),mx=Math.max(1,...r.rows.map(x=>x.value));c.append($('div','dhd',`<h3>${r.title}</h3>`));
 if(!r.rows.length){c.append($('p','empty','Nothing to show yet.'));return c}
 c.append($('ol','rank',r.rows.map((x,i)=>`<li><div><span>${esc(x.label)}${x.note?` <small>${esc(x.note)}</small>`:''}</span><b>${skdFmt(x.value,r.fmt)}</b></div><div class="meter"><i style="width:${(x.value/mx*100).toFixed(1)}%;--d:${i*70}ms"></i></div></li>`).join('')));return c}

async function skdOverview(box,src){box.innerHTML='<div class="kpis">'+'<div class="kpi skel"></div>'.repeat(4)+'</div><div class="dcard wide skel" style="height:260px"></div>';
 let d;try{d=await src.overview()}catch(e){box.innerHTML=`<p class="err">${esc(e.message||'Could not load statistics.')}</p>`;const b=$('button','btn alt','Try again');b.onclick=()=>render();box.append(b);return}
 if(!box.isConnected)return;box.innerHTML='';if(d.note)box.append($('p','dnote',d.note));
 const k=$('div','kpis'),n=d.kpis.length;k.style.setProperty('--n',n%3===0?3:n===5?5:4);d.kpis.forEach(([label,v,f,hint],i)=>{const t=$('div','kpi'+(i?'':' lead'),`<span>${label}</span><b>${skdFmt(v,f)}</b>${hint?`<small>${hint}</small>`:''}`);k.append(t);skdCount(t.querySelector('b'),v,f)});
 const g=$('div','dgrid');g.append(skdTrend(d.trend),...d.rankings.map(skdRank));box.append(k,g);skReveal(box)}

let SKD_PREV='';
panel=function(m){const u=state.user,src=skdSource(),secs=skdSections(u.role);if(!secs.includes(state.dash))state.dash='overview';
 const sec=state.dash,acc=src.account(),role=u.role==='Seller'?'Shop panel':'Agency panel';
 const w=$('div','dash'),nav=$('aside','dnav'),body=$('div','dbody');m.append(w);w.append(nav,body);
 nav.append($('div','dwho',`<span class="dava" aria-hidden="true">${esc((u.name||'?').trim().charAt(0).toUpperCase())}</span><div><b>${esc(acc.name||u.name)}</b><small>${role}</small></div>`));
 const list=$('nav','');list.setAttribute('aria-label','Dashboard');secs.forEach(s=>{const b=$('button','',`${SVG(SKD_ICON[s])}<span>${SKD_TITLE[s]}</span>`);b.type='button';if(s===sec)b.setAttribute('aria-current','page');b.onclick=()=>{state.dash=s;render();scrollTo(0,0)};list.append(b)});nav.append(list);
 body.append($('div','dhead',`<div><h1>${sec==='overview'?role:SKD_TITLE[sec]}</h1><p class="mut">${new Date().toLocaleDateString(undefined,{weekday:'long',day:'numeric',month:'long'})}</p></div>${acc.status?`<span class="status ${/^approved/.test(acc.status)?'ok':''}">${esc(acc.status)}</span>`:''}`));
 const ban=src.banner();if(ban)body.append($('div','',ban));
 const box=$('div','dsec');body.append(box);
 const key=u.email+sec;skdCount.still=SKD_PREV===key;SKD_PREV=key;if(!skdCount.still)box.classList.add('fresh');
 if(sec==='overview'){if(src.ready())skdOverview(box,src)}
 else if(sec==='account'){const c=$('div','panel',`<h2>${esc(u.name)}</h2><p class="mut">${esc(u.email)} · ${esc(u.country||'Country not set')} (visible only to you)</p><p><span class="tag">${u.role}</span></p><div class="row"><button type="button" class="btn alt" id="out">Log out</button></div>`);box.append(c);c.querySelector('#out').onclick=()=>{state.dash='overview';src.logout()};src.contacts(box)}
 else src[sec](box)};

/* business accounts only ever land on the dashboard */
const _skRender3=render;
render=function(){if(skIsBiz())state.view='panel';else state.dash='overview';_skRender3()};
