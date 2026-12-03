/* =====================================================================
   Silkora experience layer: motion, photo galleries, video reels and a
   friendlier Explore / Tours / Events / Market. It decorates the existing
   views; the data and flows underneath are unchanged.
   ===================================================================== */

/* ---------- phones and tablets ----------
   No video sits behind text here: the top sections show photos only. Clips in
   the video row play silently inside their own card, and a tap opens a player.
   Some phone browsers take over large videos, so keep them small and inline. */
const skTouch=()=>matchMedia('(pointer:coarse)').matches||matchMedia('(max-width:760px)').matches;
function skPlay(c){mdl('<div class="player"></div><h2></h2><div class="row"><button type="button" class="btn" data-p="open">See this experience</button><button type="button" class="btn alt" data-p="close">Close</button></div>');
 const sh=q('#mdl .sheet');sh.querySelector('h2').textContent=c.title;
 const v=$('video');v.src=c.src;v.poster=c.poster||'';v.controls=true;v.playsInline=true;v.setAttribute('playsinline','');sh.querySelector('.player').append(v);const p=v.play();p&&p.catch(()=>{});
 sh.querySelector('[data-p=close]').onclick=()=>mdl();
 const o=sh.querySelector('[data-p=open]');if(c.col&&skCol(c.col))o.onclick=()=>{mdl();skOpenCollection(c.col)};else o.remove()}

/* ---------- clips play only while on screen ---------- */
const skVidIO=new IntersectionObserver(es=>es.forEach(e=>{const v=e.target;if(e.isIntersecting&&!skReduced()){if(v.dataset.src){v.src=v.dataset.src;delete v.dataset.src}v.play().catch(()=>{})}else v.pause()}),{threshold:.25});
function skVideo(src,poster,cls){const v=$('video',cls||'');v.muted=true;v.loop=true;v.playsInline=true;v.setAttribute('playsinline','');['muted','webkit-playsinline','x5-playsinline','disablepictureinpicture','disableremoteplayback'].forEach(a=>v.setAttribute(a,''));v.preload='none';if(poster)v.poster=poster;v.dataset.src=src;skVidIO.observe(v);return v}

/* ---------- reveal on scroll ---------- */
const skRevIO=new IntersectionObserver(es=>{let n=0;es.forEach(e=>{if(!e.isIntersecting)return;e.target.style.setProperty('--d',Math.min(n++,8)*55+'ms');e.target.classList.add('in');skRevIO.unobserve(e.target)})},{rootMargin:'0px 0px -6% 0px'});
function skReveal(root){if(skReduced())return;root.querySelectorAll('.card,.col,.reel,.reveal,.kpi,.feat').forEach(e=>{if(e.classList.contains('rv'))return;e.classList.add('rv');skRevIO.observe(e)})}

/* zoomable layer behind card photos */
function skZoom(root){root.querySelectorAll('.card>.img').forEach(d=>{if(d.querySelector('.bgz'))return;const z=$('i','bgz');z.style.background=d.style.background;d.style.background='none';d.prepend(z)})}

/* photo stacks: cross-fade while visible / hovered */
function skSlides(el,photos){photos.forEach((s,i)=>{const im=$('img',i?'':'on');im.alt='';im.loading='lazy';im.decoding='async';im.src=s;el.append(im)})}
setInterval(()=>{if(skReduced()||document.hidden)return;document.querySelectorAll('.slides[data-auto]').forEach((el,k)=>{el._t=(el._t||k)+1;if(el._t%3)return;const r=el.getBoundingClientRect();if(r.bottom<0||r.top>innerHeight)return;const a=el.querySelectorAll('img');if(a.length<2)return;let i=[...a].findIndex(x=>x.classList.contains('on'));if(!a[(i+1)%a.length].complete){a[(i+1)%a.length].loading='eager';return}a[i]&&a[i].classList.remove('on');a[(i+1)%a.length].classList.add('on')})},1400);

function skCollections(){const g=$('div','cols');SK_COLLECTIONS.forEach((c,i)=>{const b=$('button','col col-'+i);b.type='button';b.setAttribute('aria-label',c.title);
 const s=$('div','slides');s.dataset.auto='1';skSlides(s,c.photos);b.append(s);
 b.append($('span','col-tx',`<em>${c.tag}</em><strong>${c.title}</strong><small>${c.photos.length} photos</small>`));
 b.onclick=()=>skOpenCollection(c.key);g.append(b)});return g}

function skReels(){const w=$('div','reels');SK_VIDEOS.forEach(v=>{const c=skCol(v.col),b=$('button','reel');b.type='button';b.setAttribute('aria-label',v.title);const clip=skVideo(v.src,v.poster);clip.onplaying=()=>b.classList.add('live');b.append(clip);b.append($('span','col-tx',`<em>${c?c.tag:'Video'}</em><strong>${v.title}</strong>`));if(skTouch()){b.classList.add('tap');b.onclick=()=>skPlay(v)}else b.onclick=()=>c?skOpenCollection(c.key):null;w.append(b)});return w}

const skHead=(t,sub,id)=>{const d=$('div','sec-h');const h=$('h2','',t);if(id)h.id=id;d.append(h);if(sub)d.append($('p','mut',sub));return d};

/* hero media: crisp photos behind, vertical clips in an arched frame */
function skStage(box,photos){const st=$('div','sk-stage'),s=$('div','slides');s.dataset.auto='1';skSlides(s,photos);st.append(s);box.prepend(st);
 const clips=SK_VIDEOS.filter(v=>v.hero);if(!clips.length||skTouch())return;
 const fr=$('button','sk-frame',`<img src="${clips[0].poster}" alt=""><span></span>`);fr.type='button';st.after(fr);const label=fr.querySelector('span');
 const vs=[0,1].map(()=>{const v=$('video');v.muted=true;v.playsInline=true;v.setAttribute('playsinline','');v.preload='auto';v.loop=true;fr.insertBefore(v,label);return v});
 let n=0,on=0,timer;const show=()=>{const c=clips[n%clips.length];label.textContent=c.title;fr.setAttribute('aria-label',c.title);fr.onclick=()=>skOpenCollection(c.col);
  if(skReduced())return;const v=vs[on];v.src=c.src;const p=v.play();p&&p.catch(()=>{});v.onplaying=()=>{v.classList.add('on');vs[1-on].classList.remove('on')};
  clearTimeout(timer);if(clips.length>1)timer=setTimeout(()=>{if(!fr.isConnected)return;n++;on=1-on;show()},9000)};
 setTimeout(show,0)}

/* page banner used on Tours / Events / Market */
function skBanner(m,key){const h=m.querySelector('h1');if(!h)return;const p=h.nextElementSibling,b=$('div','banner-hero');
 const bg=$('div','banner-bg');b.append(bg);const s=$('div','slides');s.dataset.auto='1';skSlides(s,skCol(key).photos);bg.append(s);
 const tx=$('div','banner-tx');m.insertBefore(b,h);tx.append(h);if(p&&p.tagName==='P')tx.append(p);b.append(tx)}

function skFoldFilters(panel,label){if(!panel||panel.dataset.fold)return;panel.dataset.fold='1';panel.classList.add('filters');
 const keep=panel.querySelector('input[type=search]');const first=keep&&keep.previousElementSibling&&keep.previousElementSibling.tagName==='LABEL'?keep.previousElementSibling:null;
 const body=$('div','filters-body');[...panel.children].forEach(c=>{if(c!==keep&&c!==first)body.append(c)});
 const t=$('button','filters-toggle');t.type='button';const open=!!skFoldFilters.open[label];t.setAttribute('aria-expanded',open);t.innerHTML=`<span>Filters</span><b aria-hidden="true">▾</b>`;panel.classList.toggle('open',open);
 t.onclick=()=>{const o=panel.classList.toggle('open');skFoldFilters.open[label]=o;t.setAttribute('aria-expanded',o)};panel.append(t,body)}
skFoldFilters.open={};

/* ---------- views ---------- */
const _skExplore=explore;
explore=function(m){_skExplore(m);
 const hero=m.querySelector('.heroanim');
 if(hero){hero.classList.add('hero-xl');const tx=hero.querySelector('.htx');
  hero.querySelectorAll('video').forEach(v=>{v.pause();v.removeAttribute('src');v.load()});
  hero.querySelectorAll('.hvid,.yt,.hbg').forEach(x=>x.remove());skStage(hero,['img/g/khiva-1.jpg','img/g/bukhara-2.jpg','img/g/samarkand-1.jpg']);
  const cta=$('div','hero-cta');[['✦ Plan my trip',()=>go('trip'),'btn gold'],['Browse tours',()=>go('tours'),'btn glass']].forEach(([t,f,c])=>{const b=$('button',c,t);b.onclick=f;cta.append(b)});tx.append(cta)}
 const gal=m.querySelector(':scope>.gal');
 if(gal){const h=skHead('Explore by experience','Tap a photo to open that tour, event or market item.');gal.replaceWith(h,skCollections());
  if(SK_VIDEOS.length){const after=h.nextElementSibling;after.after(skHead('Moments in motion','Short clips from the places and kitchens you can visit.'),skReels())}}
 const chips=m.querySelector(':scope>.chips');
 if(chips){const q2=$('div','quick');[['✦','AI Trip Planner','Ask anything, get a day-by-day plan',()=>go('trip')],['🤟','Sign Assist','Communicate without barriers',()=>go('sign')],['🏡','Local Hosts','Stay with a family',()=>q('#sec-hosts').scrollIntoView({behavior:'smooth'})],['🚆','Easy Travel','Tickets, taxi, maps, payments',()=>q('#sec-travel').scrollIntoView({behavior:'smooth'})]].forEach(([i,t,d,f])=>{const b=$('button','feat',`<i aria-hidden="true">${i}</i><span><strong>${t}</strong><small>${d}</small></span>`);b.onclick=f;q2.append(b)});chips.replaceWith(q2);
  const hs=m.querySelector('.hero-xl');if(hs)hs.after(q2)}
 m.querySelectorAll(':scope>h2').forEach(h=>{if(h.textContent.trim()==='Hosts')h.id='sec-hosts';if(h.textContent.trim()==='Easy Travel')h.id='sec-travel'});
 const hq=m.querySelector('#hq');if(hq)skFoldFilters(hq.closest('.panel'),'hosts')};

const _skTours=tours;tours=function(m){skApplyCovers();_skTours(m);skBanner(m,'bukhara');const t=m.querySelector('#tq');if(t)skFoldFilters(t.closest('.panel'),'tours');
 const out=m.lastElementChild;new MutationObserver(()=>{skZoom(out);skReveal(out)}).observe(out,{childList:true})};
const _skEvents=events;events=function(m){skApplyCovers();_skEvents(m);skBanner(m,'cuisine')};
const _skMarket=market;market=function(m){skApplyCovers();_skMarket(m);skBanner(m,'ceramics')};

/* ---------- activity sheet with gallery ---------- */
const _skDetail=detail;
detail=function(id){skApplyCovers();_skDetail(id);const sh=q('#mdl .sheet'),it=findIt(id),c=skColOf(it);if(!sh||!it)return;
 const old=sh.firstElementChild,media=skMediaOf(it);
 const photos=media?media.photos:it.up?[it.up]:[],clips=media?media.clips:[];
 if(!photos.length){old&&old.classList.add('sheet-hero');return}
 const g=$('div','gallery'),stage=$('div','stage'),th=$('div','thumbs');g.append(stage,th);
 const list=[...photos.map(s=>({s})),...clips.map(v=>({s:v.src,p:v.poster,v:1}))];let cur=0;
 const show=i=>{cur=(i+list.length)%list.length;const x=list[cur];stage.innerHTML='';
  if(x.v){const v=$('video');v.src=x.s;v.poster=x.p||'';v.controls=true;v.muted=true;v.loop=true;v.autoplay=!skReduced();v.playsInline=true;stage.append(v)}else{const im=$('img');im.src=x.s;im.alt=String(it.t).replace(/&amp;/g,'&');stage.append(im)}
  if(list.length>1){[['‹',-1,'Previous'],['›',1,'Next']].forEach(([t,d,l])=>{const b=$('button','nav '+(d<0?'prev':'next'),t);b.type='button';b.setAttribute('aria-label',l);b.onclick=()=>show(cur+d);stage.append(b)})}
  [...th.children].forEach((b,k)=>b.setAttribute('aria-current',k===cur))};
 list.forEach((x,i)=>{const b=$('button',x.v?'isv':'',`<img src="${x.v?x.p:x.s}" alt="" loading="lazy">`);b.type='button';b.setAttribute('aria-label',(x.v?'Video ':'Photo ')+(i+1));b.onclick=()=>show(i);th.append(b)});
 old.replaceWith(g);show(0);
 const rel=!c?[]:[c.main,...c.related].map(skFind).filter((x,i,a)=>x&&x.id!==it.id&&a.indexOf(x)===i).slice(0,4);
 if(rel.length&&!skIsBiz()){const r=$('div','related','<b>Related experiences</b>'),row=$('div','rel-row');rel.forEach(x=>{const b=$('button','rel',`<span style="${bgOf(x)}"></span><small>${x.t}</small><em>${money(x.p||x.est)}</em>`);b.type='button';b.onclick=()=>skOpen(x.id);row.append(b)});r.append(row);const acts=sh.querySelector(':scope>.row:last-child');sh.insertBefore(r,acts)}};
addEventListener('keydown',e=>{if(e.key==='Escape'&&q('#mdl')&&!(CO&&CO.step==='proc'))mdl()});

/* ---------- render wrapper ---------- */
let SK_LAST='';
const _skRender=render;
render=function(){skApplyCovers();const key=(state.user?state.user.role+':':'out:')+state.view,changed=key!==SK_LAST;
 _skRender();
 const b=document.body,m=q('#main');b.dataset.view=state.user?state.view:'landing';b.classList.toggle('signed-out',!state.user);b.classList.toggle('biz',skIsBiz());b.classList.toggle('admin',!!state.user&&state.user.role==='Admin');
 if(changed){SK_LAST=key;m.classList.remove('enter');void m.offsetWidth;m.classList.add('enter');skZoom(m);skReveal(m)}else skZoom(m);
 if(state.user)skPending()};
function skPending(){let t,c;try{t=sessionStorage.getItem('sk_pending');c=sessionStorage.getItem('sk_pending_col');sessionStorage.removeItem('sk_pending');sessionStorage.removeItem('sk_pending_col')}catch(e){return}
 if(skIsBiz()||(!t&&!c))return;setTimeout(()=>{if(c)return skOpenCollection(c);const it=skItems().find(x=>String(x.t)===t);if(it)skOpen(it.id)},350)}
addEventListener('scroll',()=>document.body.classList.toggle('scrolled',scrollY>24),{passive:true});
