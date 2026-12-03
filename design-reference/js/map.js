/* =====================================================================
   Nearby places map. Free services, no API key:
   map tiles  : OpenStreetMap      (https://www.openstreetmap.org/copyright)
   place search: Photon by Komoot  (OpenStreetMap data)
   map library : Leaflet, loaded only when a map is first opened
   The search position is sent to these services; the screen says so.
   ===================================================================== */
const SK_PLACES={
 hospital:{label:'Hospitals',icon:'🏥',tags:['amenity:hospital','amenity:clinic']},
 pharmacy:{label:'Pharmacies',icon:'💊',tags:['amenity:pharmacy']},
 police:{label:'Police',icon:'👮',tags:['amenity:police']},
 atm:{label:'ATMs & banks',icon:'🏧',tags:['amenity:atm','amenity:bank']},
 food:{label:'Food',icon:'🍽',tags:['amenity:restaurant','amenity:cafe']},
 sights:{label:'Sights',icon:'🕌',tags:['tourism:attraction','tourism:museum']},
 hotel:{label:'Hotels',icon:'🏨',tags:['tourism:hotel','tourism:guest_house','tourism:hostel']}};
const SK_CITIES={Tashkent:[41.3111,69.2797],Samarkand:[39.6542,66.9597],Bukhara:[39.7747,64.4286],Khiva:[41.3783,60.3639],Urgench:[41.5500,60.6333],Fergana:[40.3864,71.7864],Margilan:[40.4711,71.7247],Kokand:[40.5286,70.9425],Namangan:[40.9983,71.6726],Andijan:[40.7821,72.3442],Nukus:[42.4531,59.6103],Shahrisabz:[39.0578,66.8342],Qarshi:[38.8606,65.7891],Termez:[37.2242,67.2783],Jizzakh:[40.1158,67.8422],Navoi:[40.0844,65.3792],Chimgan:[41.5000,70.0167]};
let SKM={cat:'hospital',city:'',pos:null,map:null,layer:null,run:0};

let skLeafletP=null;
function skLeaflet(){if(window.L)return Promise.resolve();if(skLeafletP)return skLeafletP;
 const base='https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/';
 const css=document.createElement('link');css.rel='stylesheet';css.href=base+'leaflet.min.css';css.integrity='sha512-h9FcoyWjHcOcmEVkxOfTLnmZFWIH0iZhZT1H2TbOq55xssQGEJHEaIm+PgoUaZbRvQTNTluNOEfb1ZRy6D3BOw==';css.crossOrigin='anonymous';document.head.append(css);
 return skLeafletP=new Promise((ok,no)=>{const s=document.createElement('script');s.src=base+'leaflet.min.js';s.integrity='sha512-puJW3E/qXDqYp9IfhAI54BJEaWIfloJ7JWs7OeD5i6ruC9JZL1gERT1wjtwXFlh7CjE7ZJ+/vcRZRkIYIb6p4g==';s.crossOrigin='anonymous';s.onload=ok;s.onerror=()=>{skLeafletP=null;s.remove();no(new Error('map library'))};document.head.append(s)})}

const skKm=(a,b)=>{const r=Math.PI/180,x=Math.sin((b[0]-a[0])*r/2)**2+Math.cos(a[0]*r)*Math.cos(b[0]*r)*Math.sin((b[1]-a[1])*r/2)**2;return 12742*Math.asin(Math.sqrt(x))};
const skCityName=s=>Object.keys(SK_CITIES).find(c=>c.toLowerCase()===String(s||'').trim().toLowerCase().replace('samarqand','samarkand').replace('toshkent','tashkent').replace('buxoro','bukhara').replace('xiva','khiva'))||'';
const skLocate=()=>new Promise((ok,no)=>{if(!navigator.geolocation)return no(new Error('unavailable'));navigator.geolocation.getCurrentPosition(p=>ok([p.coords.latitude,p.coords.longitude]),no,{enableHighAccuracy:false,timeout:10000,maximumAge:120000})});

async function skFindPlaces(pos,cat){
 const u=new URL('https://photon.komoot.io/reverse');
 u.search=new URLSearchParams([['lat',pos[0].toFixed(4)],['lon',pos[1].toFixed(4)],['radius','25'],['limit','30'],...SK_PLACES[cat].tags.map(t=>['osm_tag',t])]);
 const stop=new AbortController(),timer=setTimeout(()=>stop.abort(),15000);
 try{const r=await fetch(u,{signal:stop.signal});if(!r.ok)throw new Error('search '+r.status);
  return (await r.json()).features.map(f=>{const p=f.properties,at=[f.geometry.coordinates[1],f.geometry.coordinates[0]];
   return {at,name:p.name||SK_PLACES[cat].label.replace(/s$/,''),addr:[[p.street,p.housenumber].filter(Boolean).join(' '),p.city||p.district||p.county].filter(Boolean).join(', '),km:skKm(pos,at)}}).sort((a,b)=>a.km-b.km)}
 finally{clearTimeout(timer)}}

/* open the map sheet. city: a known city name, or empty for the visitor's position */
function skMap(cat,city){
 const d=q('#sosD');if(d&&d.open)d.close();
 SKM.cat=SK_PLACES[cat]?cat:'hospital';SKM.city=skCityName(city);SKM.pos=null;
 mdl(`<h2>Nearby on the map</h2><div class="skm-sos" id="skmSos"><b>Emergency?</b> <a href="tel:103">Call 103 ambulance</a> <a href="tel:112">Call 112</a></div>
<div class="chips skm-cats" role="group" aria-label="Type of place">${Object.entries(SK_PLACES).map(([k,v])=>`<button type="button" class="chip" data-c="${k}">${v.icon} ${v.label}</button>`).join('')}</div>
<label for="skmWhere">Search around</label><select id="skmWhere"><option value="">My current location</option>${Object.keys(SK_CITIES).map(c=>`<option>${c}</option>`).join('')}</select>
<div class="skmap" id="skmap" role="region" aria-label="Map"></div><p class="mut" id="skmStatus" role="status"></p><ul class="skm-list" id="skmList"></ul>
<p class="mut note">Map and places: © OpenStreetMap contributors, search by Photon. The search position is sent to these services. Listings can be incomplete, so call before you go.</p>
<div class="row"><a class="btn" id="skmExt" target="_blank" rel="noopener">Open in phone maps</a><button type="button" class="btn alt" id="skmClose">Close</button></div>`);
 q('#skmWhere').value=SKM.city;
 q('#skmWhere').onchange=e=>{SKM.city=e.target.value;SKM.pos=null;skMapRun()};
 document.querySelectorAll('#mdl .skm-cats .chip').forEach(b=>b.onclick=()=>{SKM.cat=b.dataset.c;skMapRun()});
 q('#skmClose').onclick=()=>mdl();
 skMapRun()}

async function skMapRun(){
 const run=++SKM.run,box=q('#skmap');if(!box)return;
 const live=()=>run===SKM.run&&box.isConnected,say=t=>{const s=q('#skmStatus');if(s)s.textContent=t},cat=SKM.cat,info=SK_PLACES[cat];
 document.querySelectorAll('#mdl .skm-cats .chip').forEach(b=>b.setAttribute('aria-pressed',b.dataset.c===cat));
 q('#skmSos').hidden=!['hospital','police','pharmacy'].includes(cat);q('#skmList').innerHTML='';
 let note='';
 if(!SKM.pos){
  if(SKM.city)SKM.pos={at:SK_CITIES[SKM.city],me:false};
  else{say('Finding your location…');
   try{const at=await skLocate();if(!live())return;SKM.pos={at,me:true}}
   catch(e){if(!live())return;SKM.city='Tashkent';q('#skmWhere').value='Tashkent';SKM.pos={at:SK_CITIES.Tashkent,me:false};note='Your location is not available, so this shows central Tashkent. Allow location access or pick a city. '}}}
 const {at,me}=SKM.pos;
 q('#skmExt').href=`https://www.google.com/maps/search/${encodeURIComponent(info.label+(me?'':' in '+SKM.city))}/@${at[0]},${at[1]},14z`;
 say(note+'Searching…');
 try{await skLeaflet();if(!live())return;
  if(!SKM.map||SKM.map.getContainer()!==box){SKM.map&&SKM.map.remove();SKM.map=L.map(box,{scrollWheelZoom:false});
   L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>'}).addTo(SKM.map);
   SKM.layer=L.layerGroup().addTo(SKM.map);const m=SKM.map;setTimeout(()=>box.isConnected&&m.invalidateSize(),450)}
  SKM.layer.clearLayers();SKM.map.setView(at,13);
  L.circleMarker(at,{radius:9,color:'#fff',weight:3,fillColor:'#1d6fd8',fillOpacity:1}).bindTooltip(me?'You are here':SKM.city+' centre').addTo(SKM.layer)}
 catch(e){if(!live())return;box.classList.add('failed')}
 let list;
 try{list=await skFindPlaces(at,cat)}catch(e){if(live())say(note+'The place search did not answer. Try again, or use “Open in phone maps”.');return}
 if(!live())return;
 if(!list.length){say(note+`No ${info.label.toLowerCase()} are listed within 25 km. Try “Open in phone maps”.`);return}
 say(note+`${list.length} found, nearest first${me?'':' from '+SKM.city+' centre'}.`);
 const ul=q('#skmList'),pts=[at];
 list.slice(0,20).forEach((p,i)=>{
  const dir=`https://www.google.com/maps/dir/?api=1&destination=${p.at[0]},${p.at[1]}`,li=$('li','',`<button type="button"><b>${esc(p.name)}</b><small>${p.km<1?Math.round(p.km*1000)+' m':p.km.toFixed(1)+' km'}${p.addr?' · '+esc(p.addr):''}</small></button><a href="${dir}" target="_blank" rel="noopener">Directions</a>`);
  ul.append(li);
  if(SKM.map&&window.L&&!box.classList.contains('failed')){
   const mk=L.circleMarker(p.at,{radius:8,color:'#fff',weight:2,fillColor:cat==='hospital'?'#c0262d':'#1F6B4B',fillOpacity:1}).bindPopup(`<b>${esc(p.name)}</b><br><a href="${dir}" target="_blank" rel="noopener">Directions</a>`).addTo(SKM.layer);
   if(i<6)pts.push(p.at);
   li.querySelector('button').onclick=()=>{SKM.map.setView(p.at,16);mk.openPopup();box.scrollIntoView({behavior:'smooth',block:'nearest'})}}});
 if(pts.length>1&&SKM.map&&window.L)SKM.map.fitBounds(pts,{padding:[30,30],maxZoom:15})}
