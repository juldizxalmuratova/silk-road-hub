/* =====================================================================
   Ratings and comments on tours, events and market items.
   Real reviews come from finished bookings (database: supabase/04_reviews.sql).
   Until a listing has a real one, it shows SAMPLE reviews, always labelled as
   such, so the design can be judged without misleading customers.
   BEFORE LAUNCH set SK_SAMPLE_REVIEWS to false.
   ===================================================================== */
const SK_SAMPLE_REVIEWS=true;

/* [stars, comment] */
const SK_SAMPLES={
 tour:[
  [5,'The guide explained every stop clearly and the daily plan was well paced.'],
  [5,'Hotel and transfers were arranged as described. The agency answered questions quickly.'],
  [4,'Good value overall. One transfer started late, but the agency kept us informed.'],
  [4,'Beautiful route. I would have liked more free time on the second day.'],
  [3,'Sights were worth it, but the hotel was simpler than I expected.'],
  [5,'Smooth booking and a friendly guide who adjusted the walk to our pace.']],
 event:[
  [5,'Well organised and hands-on. The host was patient with beginners.'],
  [5,'Small group, clear instructions and a warm welcome.'],
  [4,'Enjoyable experience. It began a little later than scheduled.'],
  [4,'Good organisation. Directions to the meeting point could be clearer.'],
  [3,'Interesting, but the group was larger than I hoped.'],
  [5,'Worth the time. The organiser explained the local customs along the way.']],
 product:[
  [5,'Neat workmanship and it looks like the photo.'],
  [5,'Carefully wrapped and the seller replied quickly.'],
  [4,'Nice quality. The colour is slightly different from the picture.'],
  [4,'Good piece for the price. Preparing the order took a few days.'],
  [3,'Pretty, but smaller than I imagined. Ask the seller for measurements.'],
  [5,'Clearly handmade, with fine details.']]};

let SK_REAL=null,skRealAt=0;
async function skLoadReviews(){
 if(!window.sb||!state.user||Date.now()-skRealAt<60000)return false;skRealAt=Date.now();
 try{const r=await window.sb.rpc('listing_reviews');if(r.error)return false;SK_REAL=r.data;return true}catch(e){return false}}

const skSeed=s=>[...String(s)].reduce((a,c)=>(a*31+c.charCodeAt(0))>>>0,7);
function skReviewsOf(it){
 const real=window.sb
  ?(SK_REAL||[]).filter(r=>r.item_id===it.id).map(r=>({rating:r.rating,text:r.comment,author:r.author,date:r.created_at}))
  :BK.filter(b=>b.rating&&b.t===it.t).map(b=>({rating:b.rating,text:b.comment||'',author:String(b.buyer||'Customer').split(' ')[0],date:b.ts}));
 if(real.length)return{sample:false,list:real};
 if(!SK_SAMPLE_REVIEWS)return{sample:false,list:[]};
 const pool=SK_SAMPLES[it.k]||SK_SAMPLES.event,seed=skSeed(it.t),n=3+seed%3;
 return{sample:true,list:Array.from({length:n},(_,i)=>{const[rating,text]=pool[(seed+i)%pool.length];return{rating,text}})}}
const skAverage=l=>l.reduce((a,r)=>a+r.rating,0)/l.length;
const skStars=v=>`<span class="sk-stars" role="img" aria-label="${v.toFixed(1)} out of 5">${'★'.repeat(Math.round(v))}<i>${'★'.repeat(5-Math.round(v))}</i></span>`;
const skSampleTag='<span class="sk-sample">Sample</span>';

/* partner rating: all real reviews, or all samples, across the partner's listings; never a mix */
function skPartnerRating(it){if(!it.who)return null;
 const sets=skItems().filter((x,i,a)=>x.who===it.who&&a.findIndex(y=>y.id===x.id)===i).map(skReviewsOf);
 const real=sets.filter(s=>!s.sample).flatMap(s=>s.list),list=real.length?real:sets.flatMap(s=>s.list);
 return list.length?{sample:!real.length,avg:skAverage(list),n:list.length}:null}

/* ---------- rating line on every card ---------- */
function skRateCards(){const m=q('#main');if(!m)return;let items;
 m.querySelectorAll('.card').forEach(c=>{const img=c.querySelector('.img'),b=c.querySelector('.b');if(!img||!b||b.querySelector('.sk-rate'))return;
  items=items||skItems();const title=img.textContent.trim(),it=items.find(x=>String(x.t).replace(/&amp;/g,'&')===title);if(!it)return;
  const r=skReviewsOf(it),line=$('div','sk-rate',r.list.length?`${skStars(skAverage(r.list))} <b>${skAverage(r.list).toFixed(1)}</b> <span class="mut">(${r.list.length})</span> ${r.sample?skSampleTag:''}`:'<span class="mut">No reviews yet</span>');
  b.prepend(line)})}
let skQueued=0;
new MutationObserver(()=>{if(!skQueued)skQueued=requestAnimationFrame(()=>{skQueued=0;skRateCards()})}).observe(q('#main'),{childList:true,subtree:true});

/* ---------- reviews inside the detail sheet ---------- */
function skReviewBlock(it){
 const r=skReviewsOf(it),p=skPartnerRating(it),label=it.k==='product'?'Product quality':it.k==='event'?'Event experience':'Tour service';
 const box=$('section','sk-reviews');box.append($('h3','',`Customer reviews · ${label}`));
 if(r.sample)box.append($('p','sk-note','These are <b>sample reviews</b> to show how ratings will look. They were not written by customers. Real reviews replace them.'));
 if(!r.list.length){box.append($('p','mut','No reviews yet. Be the first after your booking is finished.'));return box}
 const avg=skAverage(r.list),sum=$('div','sk-score',`<div><b>${avg.toFixed(1)}</b>${skStars(avg)}<small class="mut">${r.list.length} review${r.list.length>1?'s':''}</small></div><ul>${[5,4,3,2,1].map(n=>{const k=r.list.filter(x=>x.rating===n).length;return`<li><span>${n}★</span><i><em style="width:${(k/r.list.length*100).toFixed(0)}%"></em></i><span>${k}</span></li>`}).join('')}</ul>`);box.append(sum);
 if(p)box.append($('p','mut',`${esc(String(it.who).replace(/&amp;/g,'&'))}: <b>${p.avg.toFixed(1)} ★</b> from ${p.n} review${p.n>1?'s':''} of their listings ${p.sample?skSampleTag:''}`));
 const ul=$('ul','sk-list');
 r.list.forEach((x,i)=>{const li=$('li',i>2?'more':'');li.innerHTML=`<div>${skStars(x.rating)} ${r.sample?skSampleTag:`<b>${esc(x.author||'Customer')}</b> <small class="mut">${x.date?new Date(x.date).toLocaleDateString():''}</small>`}</div>`;if(x.text){const t=$('p');t.textContent=x.text;li.append(t)}ul.append(li)});
 box.append(ul);
 if(r.list.length>3){const b=$('button','chip',`Show all ${r.list.length} reviews`);b.type='button';b.onclick=()=>{ul.classList.add('all');b.remove()};box.append(b)}
 return box}
function skAddReviews(id){const sh=q('#mdl>.sheet'),it=findIt(id);if(!sh||!it)return;sh.querySelector('.sk-reviews')?.remove();
 const actions=sh.querySelector(':scope>.row:last-child'),box=skReviewBlock(it);box.dataset.id=id;actions?sh.insertBefore(box,actions):sh.append(box)}

const skPrevDetail=detail;
detail=function(id){skPrevDetail(id);skAddReviews(id);
 skLoadReviews().then(fresh=>{const box=q('#mdl .sk-reviews');if(fresh&&box&&box.dataset.id===String(id))skAddReviews(id)})};

const skPrevRender=render;
render=function(){skPrevRender();skLoadReviews().then(fresh=>{if(fresh&&SK_REAL.length){document.querySelectorAll('#main .sk-rate').forEach(e=>e.remove());skRateCards()}})};

/* tell the reviewer what becomes visible to others */
const skPrevRtDraw=rtDraw;
rtDraw=function(){const typed=(q('#rc')||{}).value;skPrevRtDraw();const t=q('#rc');if(!t)return;if(typed)t.value=typed;
 t.insertAdjacentHTML('afterend','<p class="mut note">Your rating, comment and first name are shown to other users. Do not include phone numbers or private details.</p>')};
