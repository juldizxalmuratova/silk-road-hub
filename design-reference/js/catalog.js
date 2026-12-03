/* =====================================================================
   Silkora media catalog.
   Each collection = one set of photos/videos that leads to a real activity
   (tour, event or market item). Items are matched by TITLE, so the same
   links work in demo mode and with the Supabase database.
   To add a photo: put it in img/g/ and raise the count below.
   ===================================================================== */
const SK_SET=(key,n)=>Array.from({length:n},(_,i)=>`img/g/${key}-${i+1}.jpg`);

const SK_COLLECTIONS=[
 {key:'samarkand',title:'Registan, Samarkand',kind:'tour',tag:'Tour',
  main:/^samarkand classic/i,related:[/great silk road/i],
  photos:SK_SET('samarkand',3)},
 {key:'bukhara',title:'Bukhara & Khiva',kind:'tour',tag:'Tour',
  main:/^bukhara & khiva/i,related:[/great silk road/i],
  photos:[...SK_SET('bukhara',3),...SK_SET('khiva',1)]},
 {key:'cuisine',title:'Uzbek Cuisine',kind:'event',tag:'Event',
  main:/plov masterclass/i,related:[/bazaar food tour/i,/somsa under/i,/dairy-making/i],
  photos:[...SK_SET('cuisine',6),...SK_SET('feast',1)]},
 {key:'sumalak',title:'Sumalak cooking',kind:'event',tag:'Event',
  main:/nowruz|sumalak/i,related:[],
  photos:SK_SET('sumalak',6)},
 {key:'non',title:'Tandoor non bread',kind:'event',tag:'Event',
  main:/dough to non|tandoor non/i,related:[/bazaar food tour/i,/somsa under/i],
  photos:SK_SET('non',4)},
 {key:'ceramics',title:'Ceramics',kind:'product',tag:'Market',
  main:/ceramic plate set/i,related:[/hand-painted vase/i,/become a potter/i,/rishtan/i],
  photos:SK_SET('ceramics',4)},
 {key:'ikat',title:'Ikat textiles',kind:'product',tag:'Market',
  main:/^ikat scarf/i,related:[/ikat chapan/i,/silk-making/i,/national costume/i,/ikat silk fabric/i],
  photos:SK_SET('ikat',5)}
];

/* Photos and clips of each activity, chosen to match its title and description.
   [title, photos, clips]. The first photo is the cover. An empty photo list shows
   "Photo coming soon": better than a picture of something else.
   To add a photo, put the file in img/ and list it here. Partner uploads are kept. */
const SKG=n=>'img/g/'+n+'.jpg',SKI=n=>'img/'+n+'.jpg';
const SK_MEDIA=[
 /* tours */
 [/^samarkand classic/i,[SKG('samarkand-1'),SKG('samarkand-2'),SKG('samarkand-3')],['samarkand-1','samarkand-2']],
 [/^bukhara & khiva/i,[SKG('bukhara-1'),SKG('bukhara-2'),SKG('bukhara-3'),SKG('khiva-1'),SKI('old-khiva')],['bukhara-1','bukhara-2']],
 [/great silk road/i,[SKG('khiva-1'),SKG('samarkand-1'),SKG('bukhara-1'),SKI('old-shah')],['samarkand-1','bukhara-2']],
 [/^chimgan & charvak/i,[SKI('old-chim')]],
 [/^fergana valley crafts/i,[SKI('old-plates')]],
 [/^zaamin/i,[SKI('old-hike')]],
 [/aydarkul/i,[SKI('event-yurt')]],
 [/^aral sea/i,[SKI('tour-aral')]],
 [/karakalpakstan fortress/i,[SKI('tour-fortress')]],
 [/^vietnam/i,[SKI('tour-halong')]],
 /* events */
 [/dough to non|tandoor non/i,[SKG('non-1'),SKG('non-2'),SKG('non-3'),SKG('non-4'),SKI('old-non')],['non-1','non-2']],
 [/plov masterclass|plov making/i,[SKG('cuisine-1'),SKG('feast-1')],['cuisine-1','cuisine-2']],
 [/national costume/i,[SKI('market-chapan'),SKI('old-doppi'),SKI('market-scarf')]],
 [/suzani workshop/i,[SKI('market-suzani')]],
 [/become a potter/i,[SKI('old-vase'),SKG('ceramics-4')],['ceramics-1']],
 [/traditional music/i,[SKI('event-music')]],
 [/tea ceremony/i,[SKI('old-plov')]],
 [/day in a mahalla/i,[SKI('event-mahalla')]],
 [/grape harvest|vineyard life/i,[SKI('event-vineyard')]],
 [/bazaar food tour/i,[SKI('event-bazaar'),SKG('non-4'),SKG('cuisine-3'),SKG('cuisine-4')]],
 [/flowers? festival/i,[SKI('event-flowers')]],
 [/horseback/i,[SKI('event-horseback')]],
 [/silk-making/i,[SKG('ikat-4'),SKG('ikat-5'),SKG('ikat-3')]],
 [/somsa under/i,[SKI('event-somsa'),SKG('cuisine-2'),SKG('cuisine-5')]],
 [/lazgi/i,[SKI('event-lazgi')]],
 [/night in a traditional yurt/i,[SKI('event-yurt')]],
 [/nowruz|sumalak/i,[SKG('sumalak-1'),SKG('sumalak-2'),SKG('sumalak-3'),SKG('sumalak-4'),SKG('sumalak-5'),SKG('sumalak-6')],['sumalak-1']],
 [/woodcarving/i,[SKI('old-wood'),SKI('old-rahl')]],
 [/dairy-making/i,[SKI('event-dairy')]],
 [/camel caravan/i,[SKI('event-camel')]],
 [/zipline/i,[SKI('old-zip')]],
 /* market */
 [/ceramic plate set/i,[SKG('ceramics-1'),SKG('ceramics-2')],['ceramics-1']],
 [/hand-painted vase/i,[SKI('market-vase')]],
 [/^ikat scarf/i,[SKI('market-scarf'),SKG('ikat-1')]],
 [/block-printed tablecloth/i,[SKI('market-cloth'),SKI('old-block')]],
 [/suzani wall hanging/i,[SKI('market-suzani')]],
 [/kilim rug/i,[SKI('market-kilim')]],
 [/chapan robe/i,[SKI('market-chapan')]],
 [/jewelry antiques/i,[SKI('market-jewelry')]],
 [/traditional asal/i,[SKI('market-asal')]]
];
const SK_SOON='img/soon.svg';
/* demo host rooms whose wording did not match their photo */
const SK_HOST_ROOMS={'Jasur Allambergenov':{room:'Yurt-style guest room',type:'Y'},'Tigran Harutyunyan':{room:'Wooden guest room, garden'}};

/* Videos (files in media/). "col" links a clip to a collection. */
const SK_VIDEOS=window.SK_VIDEO_LIST||[];

const skCol=k=>SK_COLLECTIONS.find(c=>c.key===k);
const skItems=()=>[...allT(),...allE(),...allP(),...(typeof EVS!=='undefined'?EVS:[])];
const skFind=re=>skItems().find(x=>re.test(String(x.t)));
/* a partner's own upload is never replaced */
const skOwn=it=>!!(it.up&&!it.skCover&&!/^img\//.test(it.up));
const skMediaOf=it=>{if(!it||skOwn(it))return null;const t=String(it.t).replace(/&amp;/g,'&'),m=SK_MEDIA.find(([re])=>re.test(t));return m?{photos:m[1].length?m[1]:[SK_SOON],clips:SK_VIDEOS.filter(v=>(m[2]||[]).some(n=>v.src.endsWith('/'+n+'.mp4')))}:null};
/* collection an item belongs to, used for related suggestions */
const skColOf=it=>{if(!it)return null;const t=String(it.t).replace(/&amp;/g,'&');return SK_COLLECTIONS.find(k=>k.main.test(t))||SK_COLLECTIONS.find(k=>k.related.some(r=>r.test(t)))||null};

/* Give each activity its matching cover. */
function skApplyCovers(){skItems().forEach(it=>{const m=skMediaOf(it);if(m){it.up=m.photos[0];it.skCover=1}});
 allH().forEach(h=>{const fix=h.demo!==false&&!h.ownerId&&SK_HOST_ROOMS[h.name];if(fix)Object.assign(h,fix)})}

const SK_VIEW={tour:'tours',event:'events',product:'market'};
/* Open the activity on top of the current page, so closing it returns there. */
function skOpen(id){const it=findIt(id)||skItems().find(x=>String(x.id)===String(id));if(!it)return toast('This activity is not available right now');
 if(!state.user){try{sessionStorage.setItem('sk_pending',String(it.t))}catch(e){}skAuth('reg');return}
 detail(it.id)}
function skOpenCollection(key){const c=skCol(key),it=c&&(skFind(c.main)||c.related.map(skFind).find(Boolean));
 if(!state.user){try{sessionStorage.setItem('sk_pending_col',key)}catch(e){}skAuth('reg');return}
 if(it)return skOpen(it.id);
 go(SK_VIEW[c.kind]);toast('This activity is not available right now')}
const skIsBiz=()=>!!state.user&&['Seller','Tour agency','Admin'].includes(state.user.role);
const skReduced=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
