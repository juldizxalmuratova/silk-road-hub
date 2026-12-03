/* =====================================================================
   Public landing page. Replaces "register form first": visitors see photos
   and video, Log in / Register sit at the top and open a dialog that uses
   the existing registration / login form and logic.
   ===================================================================== */
const SK_AUTHFORM=authV;
let SK_AUTH=false;

function skAuth(tab){AUTHTAB=tab==='reg'?'reg':'login';SK_AUTH=true;if(q('.landing'))skAuthDraw();else render()}
function skAuthClose(){SK_AUTH=false;const d=q('#authdlg');d&&d.remove();document.body.classList.remove('locked')}
function skAuthDraw(preRole){const host=q('.landing');if(!host)return;let d=q('#authdlg');
 const keep={};if(d)d.querySelectorAll('input,select').forEach(i=>keep[i.id]=i.value);
 if(!d){d=$('div','authdlg');d.id='authdlg';d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');d.setAttribute('aria-label','Account');d.onmousedown=e=>{if(e.target===d)skAuthClose()};host.append(d)}
 d.innerHTML='<div class="authbox"><div class="auth-side"></div><div class="auth-main"><button type="button" class="x" aria-label="Close">×</button><div class="auth-form"></div></div></div>';
 d.querySelector('.x').onclick=skAuthClose;
 const side=d.querySelector('.auth-side'),s=$('div','slides');s.dataset.auto='1';skSlides(s,['img/g/samarkand-1.jpg','img/g/ikat-1.jpg','img/g/bukhara-1.jpg']);side.append(s,$('p','','Travel beyond destinations.'));
 const f=d.querySelector('.auth-form');SK_AUTHFORM(f);
 const hero=f.querySelector('.heroanim');const reg=!!f.querySelector('#au_n');
 hero&&hero.replaceWith($('div','auth-h',`<h2>${reg?'Create account':'Welcome to Silkora'}</h2><p class="mut">${reg?'Create your account once. Next time, simply log in.':'Welcome back. Log in with your email and password.'}</p>`));
 Object.entries(keep).forEach(([id,v])=>{const i=f.querySelector('#'+id);if(i&&v&&id!=='au_p')i.value=v});
 if(preRole){const r=f.querySelector('#au_r');if(r)r.value=preRole}
 f.querySelector('#tl').onclick=()=>{AUTHTAB='login';skAuthDraw()};f.querySelector('#tr').onclick=()=>{AUTHTAB='reg';skAuthDraw()};
 document.body.classList.add('locked');setTimeout(()=>{const i=f.querySelector('input');i&&i.focus({preventScroll:true})},60)}
addEventListener('keydown',e=>{if(e.key==='Escape'&&SK_AUTH)skAuthClose()});

authV=function(m){
 const L=$('div','landing');m.append(L);
 /* hero */
 const hero=$('section','l-hero');skStage(hero,['img/g/bukhara-2.jpg','img/g/samarkand-1.jpg','img/g/khiva-1.jpg','img/g/bukhara-1.jpg']);
 hero.append($('div','l-shade'));
 const tx=$('div','l-tx',`<h1>Travel beyond destinations.<br><span>Experience cultures.</span></h1><p>Plan your Silk Road journey with AI, stay with local hosts, cook, craft and shop with the people who keep these traditions alive.</p>`);
 const cta=$('div','hero-cta');const a=$('button','btn gold','Start your journey'),b=$('button','btn glass','See experiences');a.onclick=()=>skAuth('reg');b.onclick=()=>q('#l-exp').scrollIntoView({behavior:'smooth'});cta.append(a,b);tx.append(cta);
 /* counts come from the built-in catalogue; with a live database they are unknown before sign-in */
 const facts=(window.sb?[]:[[TR.length,'tour packages'],[EVS.length,'local experiences'],[HOSTD.length,'host homes']]).concat([[11,'languages']]);
 tx.append($('ul','l-facts',facts.map(([n,t])=>`<li><b data-count="${n}">${n}</b><span>${t}</span></li>`).join('')));
 hero.append(tx);L.append(hero);
 /* marquee of photos */
 const strip=$('div','marquee');const tr=$('div','track');const ps=['cuisine-1','ikat-3','non-1','ceramics-1','sumalak-1','bukhara-3','cuisine-2','ikat-1','samarkand-2','ceramics-2','non-3','cuisine-4'];
 [...ps,...ps].forEach(p=>{const key=p.split('-')[0],c=skCol(key);const x=$('button','',`<img src="img/g/${p}.jpg" alt="${c.title}" loading="lazy">`);x.type='button';x.onclick=()=>skOpenCollection(key);tr.append(x)});strip.append(tr);L.append(strip);
 /* experiences */
 const s1=$('section','l-sec');s1.id='l-exp';s1.append(skHead('Explore by experience','Tap a photo to open that tour, event or market item.'),skCollections());L.append(s1);
 if(SK_VIDEOS.length){const s2=$('section','l-sec dark');const in2=$('div','l-in');in2.append(skHead('Moments in motion','Short clips from the places and kitchens you can visit.'),skReels());s2.append(in2);L.append(s2)}
 /* how it works: a real sequence */
 const s3=$('section','l-sec');s3.append(skHead('Your journey in three steps'));const st=$('ol','steps');
 [['ceramics-3','Tell us what you love','Describe your days, budget and interests. The AI assistant drafts the route.'],['cuisine-3','Choose real experiences','Book tours, join cooking and craft events, or request a stay with a host.'],['bukhara-2','Travel with confidence','Use the transport guide, SOS numbers and Sign Assist on the way.']].forEach(([p,t,d],i)=>st.append($('li','reveal',`<div class="ph"><img src="img/g/${p}.jpg" alt="" loading="lazy"><b>${i+1}</b></div><h3>${t}</h3><p class="mut">${d}</p>`)));s3.append(st);L.append(s3);
 /* partners */
 const s4=$('section','l-sec');const pw=$('div','partners');
 [['Tour agency','For tour agencies','Publish packages, see traveller demand and track earnings in your own dashboard.','Register your agency','samarkand-1'],['Seller','For artisans and sellers','List ceramics, textiles and crafts, and follow every sale in your shop dashboard.','Open your shop','ikat-2']].forEach(([role,t,d,c,p])=>{const x=$('article','partner reveal',`<img src="img/g/${p}.jpg" alt="" loading="lazy"><div><h3>${t}</h3><p>${d}</p><button type="button" class="btn gold">${c}</button></div>`);x.querySelector('button').onclick=()=>{skAuth('reg');skAuthDraw(role)};pw.append(x)});s4.append(pw);L.append(s4);
 L.append($('footer','l-foot','<div class="ikat" aria-hidden="true"></div><strong>Silkora</strong><span>Travel beyond destinations.</span>'));
 if(SK_AUTH)skAuthDraw();
 skCount(tx)};

function skCount(root){if(skReduced())return;root.querySelectorAll('[data-count]').forEach(el=>{const n=+el.dataset.count,t0=performance.now();const f=t=>{const k=Math.min(1,(t-t0)/1300);el.textContent=Math.round(n*(1-Math.pow(1-k,3)));if(k<1)requestAnimationFrame(f)};el.textContent='0';requestAnimationFrame(f)})}

/* header buttons for visitors */
const _skHdr=hdr;
hdr=function(){_skHdr();const x=q('#hx');if(state.user){return}
 x.innerHTML='<button type="button" class="hbtn" data-a="login">Log in</button><button type="button" class="hbtn solid" data-a="reg">Register</button>';
 x.querySelectorAll('[data-a]').forEach(b=>b.onclick=()=>skAuth(b.dataset.a))};

/* after signing in the dialog must not linger */
const _skRender2=render;
render=function(){if(state.user)skAuthClose();else{document.body.classList.remove('locked');if(q('#authdlg'))SK_AUTH=true}
 _skRender2();
 if(!state.user){document.body.dataset.mode=innerWidth<760?'mobile':'web';mdl();if(SK_AUTH)document.body.classList.add('locked')}};
