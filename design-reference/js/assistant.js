/* =====================================================================
   Silkora AI Assistant: a chat connected to a real language model through
   /api/chat (see server/chat.mjs). The model key stays on the server.
   If the service cannot be reached, the built-in rule-based planner still
   answers itinerary requests and says clearly that it is the offline mode.
   ===================================================================== */
const SK_AI_URL=(window.SILKORA_CONFIG||{}).aiUrl||'/api/chat';
let SKC={owner:null,list:[],busy:false,abort:null,offline:false};
const skChatKey=()=>'sk_chat_'+((state.user||{}).email||'guest');
function skChatLoad(){const k=skChatKey();if(SKC.owner===k)return;SKC.abort&&SKC.abort.abort();SKC={owner:k,list:store.get(k,[]),busy:false,abort:null,offline:false}}
const skChatSave=()=>store.set(SKC.owner,SKC.list.slice(-30));

/* ---------- safe markdown (everything is escaped first) ---------- */
function skInline(s){return s.replace(/&lt;br\s*\/?&gt;/gi,'<br>').replace(/`([^`]+)`/g,'<code>$1</code>').replace(/\*\*([^*]+)\*\*/g,'<b>$1</b>').replace(/(^|[^*\w])\*([^*\n]+)\*(?!\w)/g,'$1<i>$2</i>')
 .replace(/\[([^\]]+)\]\(silkora:([\w-]+)\)/g,'<button type="button" class="act" data-act="$2">$1 →</button>')
 .replace(/\[([^\]]+)\]\(map:([a-z]+)(?::([^)]*))?\)/g,(m,t,c,city)=>`<button type="button" class="act" data-map="${c}" data-city="${(city||'').trim()}">🗺 ${t}</button>`)
 .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,'<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>')}
function skMd(src){const L=esc(skLinkItems(src)).replace(/'/g,'&#39;').split('\n');let out='',list=null,i=0;
 const close=()=>{if(list){out+=`</${list}>`;list=null}};
 for(;i<L.length;i++){const l=L[i];let m;
  if(/^\s*\|.*\|\s*$/.test(l)){close();const rows=[];while(i<L.length&&/^\s*\|.*\|\s*$/.test(L[i]))rows.push(L[i++].trim().slice(1,-1).split('|').map(c=>c.trim()));i--;
   const body=rows.filter(r=>!r.every(c=>/^:?-+:?$/.test(c)));
   /* each cell keeps its column name, so narrow screens can show rows as cards */
   const names=(body[0]||[]).map(c=>c.replace(/\[([^\]]*)\]\([^)]*\)/g,'$1').replace(/&lt;br\s*\/?&gt;/gi,' ').replace(/[*`]/g,'').trim());
   out+='<div class="tbl"><table>'+body.map((r,k)=>'<tr>'+r.map((c,n)=>k?`<td data-l="${names[n]||''}">${skInline(c)}</td>`:`<th>${skInline(c)}</th>`).join('')+'</tr>').join('')+'</table></div>';continue}
  if((m=l.match(/^(#{1,4})\s+(.*)/))){close();const day=/^(\*\*)?(day|kun|день)\s*\d+|^\d+[- ]?kun/i.test(m[2]);out+=`<h${Math.min(4,m[1].length+2)}${day?' class="dayh"':''}>${skInline(m[2])}</h${Math.min(4,m[1].length+2)}>`;continue}
  if((m=l.match(/^\s*[-*•]\s+(.*)/))){if(list!=='ul'){close();out+='<ul>';list='ul'}out+=`<li>${skInline(m[1])}</li>`;continue}
  if((m=l.match(/^\s*(\d+)[.)]\s+(.*)/))){if(list!=='ol'){close();out+=`<ol start="${m[1]}">`;list='ol'}out+=`<li>${skInline(m[2])}</li>`;continue}
  if(/^\s*(---|\*\*\*)\s*$/.test(l)){close();out+='<hr>';continue}
  if(!l.trim()){close();continue}
  close();out+=`<p>${skInline(l)}</p>`}
 close();return out}

/* ---------- every Silkora item the assistant mentions becomes a named link ---------- */
/* database ids are long codes that models copy badly, so the model gets short ones (n1, n2 …) */
function skBookable(){return[...allT().slice(0,40),...EVS.slice(0,30),...allP().slice(0,30)]}
const skShortId=(x,i)=>String(x.id).length>8?'n'+(i+1):String(x.id);
function skLinkItems(src){
 const list=skBookable();if(!list.length)return src;
 const name=x=>String(x.t).replace(/&amp;/g,'&').replace(/[\[\]]/g,'');
 const byId=new Map();list.forEach((x,i)=>{byId.set(String(x.id).toLowerCase(),x);byId.set(skShortId(x,i).toLowerCase(),x)});
 const byName=new Map(list.map(x=>[name(x).toLowerCase(),x]));
 const kept=[],keep=s=>'\u0001'+(kept.push(s)-1)+'\u0001',link=(x,label)=>keep('['+(label||name(x))+'](silkora:'+x.id+')');
 const UUID='[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}',ID='(?:'+UUID+'|[tepn]\\d{1,3})';
 /* 1. links the model wrote: repair the id or the label */
 let out=String(src).replace(/\[([^\]\n]*)\]\(\s*silkora:\s*([\w-]+)\s*\)/gi,(m,label,id)=>{
  const plain=label.replace(/[*\x60]/g,'').trim(),x=byId.get(id.toLowerCase())||byName.get(plain.toLowerCase());
  if(!x)return label;
  const codeLabel=new RegExp('^(?:(?:catalog\\s*)?id\\s*[:#]?\\s*)?'+ID+'$','i').test(plain)||!plain;
  return link(x,codeLabel?'':plain)});
 out=out.replace(/\[([^\]\n]*)\]\((?:map:|https?:)[^)\n]*\)/g,keep);
 /* 2. codes written as text, such as "(catalog ID: …)" */
 const mention=new RegExp('[ \\t]*(?:[(\\[]\\s*)?(?:(?:silkora\\s*)?(?:catalog(?:ue)?[\\s_-]*)?\\bid\\b\\s*[:#=]?\\s*|silkora:\\s*)[\\u0060*]*('+ID+')[\\u0060*]*(?:\\s*[)\\]])?|[ \\t]*[(\\[]\\s*[\\u0060*]*('+ID+')[\\u0060*]*\\s*[)\\]]|[\\u0060]*\\b('+UUID+')\\b[\\u0060]*','gi');
 out=out.split('\n').map(line=>line.replace(mention,(m,a,b,c,at)=>{
  const x=byId.get(String(a||b||c).toLowerCase());
  if(!x)return /[0-9a-f]{8}-/i.test(m)?'':m;
  /* if the name is already on this line, step 3 links it; otherwise the code becomes the named link */
  return line.toLowerCase().includes(name(x).toLowerCase())?'':' '+link(x)})).join('\n');
 /* 3. item names written without a link */
 [...list].sort((a,b)=>name(b).length-name(a).length).forEach(x=>{const n=name(x);if(n.length<6)return;
  out=out.replace(new RegExp(n.replace(/[.*+?^$\x7b\x7d()|[\]\\]/g,'\\$&'),'gi'),m=>link(x,m))});
 const back=s=>s.replace(/\u0001(\d+)\u0001/g,(m,i)=>back(kept[+i]));
 return back(out).replace(/\(\s*\)/g,'').replace(/(\S)[ \t]{2,}(?=\S)/g,'$1 ')}

/* the real catalogue, so the model recommends things that can be booked */
function skCatalog(){const all=skBookable(),line=(x,extra)=>`${skShortId(x,all.indexOf(x))}|${String(x.t).replace(/&amp;/g,'&')}|$${x.p||x.est}|${extra}`;
 return ['TOURS (id|title|price per person|details)',...allT().slice(0,40).map(t=>line(t,`${t.c}, ${t.d} days`)),'EVENTS',...EVS.slice(0,30).map(e=>line(e,`${e.cat}, ${e.h} h`)),'MARKET',...allP().slice(0,30).map(p=>line(p,`${p.cat}, ${p.loc||'Uzbekistan'}`))].join('\n').slice(0,9000)}

/* ---------- offline fallback ---------- */
/* destination notes used by the built-in planner: [city, country, description] */
const DEST=[['Tashkent','Uzbekistan','Metro art, Chorsu Bazaar and the old city.'],['Samarkand','Uzbekistan','Registan, Shah-i-Zinda and Gur-e-Amir.'],['Bukhara','Uzbekistan','Kalon Minaret, trading domes and Lyabi-Hauz.'],['Khiva','Uzbekistan','The walled old town of Itchan Kala.'],['Fergana','Uzbekistan','Rishtan ceramics and Margilan silk workshops.'],['Nukus','Uzbekistan','Savitsky Museum and Karakalpak culture.'],['Shahrisabz','Uzbekistan','Ak-Saray palace ruins and weaving traditions.'],['Chimgan','Uzbekistan','Mountain trails and Charvak reservoir.']];
function skOffline(text){const wants=/\d+\s*(day|week|kun|дн)|itinerar|plan|trip|sayohat|reja|маршрут|поездк/i.test(text);
 const words=text.toLowerCase().split(/[^\p{L}]+/u).filter(w=>w.length>3);
 const hits=skItems().filter(x=>words.some(w=>String(x.t).toLowerCase().includes(w))).filter((x,i,a)=>a.findIndex(y=>y.id===x.id)===i).slice(0,5);
 const links=hits.length?'\n\n### Bookable on Silkora\n'+hits.map(x=>`- [${String(x.t).replace(/&amp;/g,'&').replace(/[\[\]]/g,'')}](silkora:${x.id}) — ${money(x.p||x.est)}`).join('\n'):'';
 if(!wants)return 'The AI service is not connected, so I can only build sample itineraries and search the Silkora catalogue right now.'+links;
 const p=plan(text,SKC.list.length),total=p.items.reduce((a,x)=>a+x.cost,0);state.trip=p;store.set('trip',p);
 return `## ${p.days}-day sample itinerary\nEstimated total: **$${total}**${p.bud?` of your $${p.bud} budget`:''} (sample estimate)\n\n`+p.items.map(x=>`### Day ${x.day} · ${x.d}\n- ${x.act}\n- Food: ${x.food}\n- Transport: ${x.tr}\n- Cost: about $${x.cost}\n- ${x.acc}`).join('\n\n')+links}

/* ---------- talking to the server ---------- */
async function skStream(history,onText,signal,onStatus){const headers={'content-type':'application/json'};
 if(window.sb){try{const{data}=await window.sb.auth.getSession();if(data.session)headers.authorization='Bearer '+data.session.access_token}catch(e){}}
 const res=await fetch(SK_AI_URL,{method:'POST',headers,signal,body:JSON.stringify({messages:history,catalog:skCatalog(),language:document.documentElement.lang||'en'})});
 if(!res.ok||!res.body){const e=new Error((await res.json().catch(()=>({}))).error||'');e.status=res.status;throw e}
 if(!/ndjson/.test(res.headers.get('content-type')||'')){const e=new Error('');e.status=404;throw e}
 const rd=res.body.getReader(),dec=new TextDecoder();let buf='',done=false;
 for(;;){const{value,done:end}=await rd.read();if(end)break;buf+=dec.decode(value,{stream:true});let i;
  while((i=buf.indexOf('\n'))>=0){const line=buf.slice(0,i);buf=buf.slice(i+1);if(!line)continue;const ev=JSON.parse(line);
   if(ev.type==='status')onStatus&&onStatus(ev.text);else if(ev.type==='text')onText(ev.text);else if(ev.type==='reset')onText(null);else if(ev.type==='done')done={cut:ev.truncated,sources:ev.sources||[]};else if(ev.type==='error'){const e=new Error(ev.error);e.server=true;e.retry=ev.retry;throw e}}}
 if(!done)throw new Error('The connection was interrupted.');return done}

const skPause=(ms,signal)=>new Promise((ok,no)=>{const t=setTimeout(ok,ms);signal.addEventListener('abort',()=>{clearTimeout(t);no(new DOMException('Stopped','AbortError'))},{once:true})});
/* ask the last question again, replacing the failed answer */
function skRetry(){if(SKC.busy)return;const l=SKC.list,i=l.map(m=>m.role).lastIndexOf('user');if(i<0)return;const text=l[i].content;l.splice(i);skSend(text)}
async function skSend(text){text=text.trim();if(!text||SKC.busy)return;if(text.length>4000)return toast('Please keep your message under 4000 characters.');
 const chat=SKC;chat.busy=true;chat.list.push({role:'user',content:text});const reply={role:'assistant',content:''};chat.list.push(reply);skDraw(true);
 chat.abort=new AbortController();let queued=0;
 const paint=()=>{if(queued)return;queued=requestAnimationFrame(()=>{queued=0;skPaintLast()})};
 try{const history=chat.list.slice(0,-1).filter(m=>m.content&&!m.err).slice(-16).map(m=>({role:m.role,content:m.content.slice(0,m.role==='user'?4000:12000)}));
  while(history.length&&history[0].role!=='user')history.shift();
  const ask=()=>skStream(history,t=>{reply.content=t===null?'':reply.content+t;paint()},chat.abort.signal,s=>{reply.status=s;paint()});
  let r;
  try{r=await ask()}
  catch(e){
   /* one automatic retry: wait out a short limit, or reconnect after a dropped connection */
   const wait=e.retry&&e.retry<=45?e.retry+1:!e.server&&!e.status&&e.name!=='AbortError'&&location.protocol!=='file:'?3:0;
   if(!wait)throw e;
   reply.content='';
   for(let s=wait;s>0;s--){reply.status=e.retry?`The assistant is busy. Trying again in ${s} s…`:'Reconnecting…';skPaintLast();await skPause(1000,chat.abort.signal)}
   delete reply.status;skPaintLast();r=await ask()}
  reply.content=skLinkItems(reply.content);   /* saved with the real ids */
  chat.offline=false;reply.note=[r.sources.length?'Checked live: '+r.sources.join(', ')+'.':'',r.cut?'The answer was cut short. Ask me to continue.':''].filter(Boolean).join(' ')||undefined}
 catch(e){if(e.name==='AbortError')reply.note='Stopped.';
  else if(!e.server&&!reply.content&&(location.protocol==='file:'||[404,405,501,503].includes(e.status))){chat.offline=true;reply.content=skOffline(text);reply.note='Offline planner: this copy of the app has no AI server. Open the web address of the app, or run npm start.'}
  else{reply.err=true;reply.note=e.server||e.status?e.message||'The assistant could not answer. Please try again.':'No connection to the assistant. Check your internet and try again.'}}
 delete reply.status;chat.busy=false;chat.abort=null;if(chat===SKC){skChatSave();skDraw(true)}}

/* ---------- interface ---------- */
/* preset questions are written in English, so ask for the app language */
const skLangNote=()=>{const c=document.documentElement.lang;return !c||c==='en'?'':` Reply in ${({uz:'Uzbek',ru:'Russian',kk:'Kazakh',ky:'Kyrgyz',tg:'Tajik',tk:'Turkmen',ar:'Arabic',zh:'Chinese',fr:'French',es:'Spanish'})[c]||'English'}.`};
const SK_IDEAS=[['samarkand-1','7 days in Uzbekistan','Plan a 7-day trip to Uzbekistan for $700. I love history, food and photography.'],['cuisine-1','What should I eat?','Which Uzbek dishes should I try, and where can I learn to cook them?'],['ikat-1','Craft shopping','What handmade souvenirs are worth bringing home from Uzbekistan, and what is a fair price?'],['bukhara-1','Practical questions','What should a first-time visitor know about money, transport and etiquette in Uzbekistan?']];
const skDots=m=>'<span class="dots"><i></i><i></i><i></i></span>'+(m.status?` <span class="mut">${esc(m.status)}</span>`:'');
function skPaintLast(){const log=q('#chatlog');if(!log)return;const b=log.lastElementChild;if(!b)return;const m=SKC.list[SKC.list.length-1];if(!m||m.role!=='assistant')return;
 const near=innerHeight+scrollY>=document.body.scrollHeight-160;b.querySelector('.md').innerHTML=m.content?skMd(m.content):skDots(m);if(near)scrollTo(0,document.body.scrollHeight)}
function skDraw(bottom){const log=q('#chatlog');if(!log)return;log.innerHTML='';
 q('#chatwelcome').hidden=!!SKC.list.length;q('#newchat').hidden=!SKC.list.length;
 SKC.list.forEach((m,i)=>{const last=i===SKC.list.length-1,b=$('div','msg '+(m.role==='user'?'me':'ai'));
  if(m.role==='user')b.textContent=m.content;else{b.innerHTML=`<span class="ava" aria-hidden="true">✦</span><div class="bubble"><div class="md">${m.content?skMd(m.content):SKC.busy&&last?skDots(m):''}</div>${m.note?`<p class="${m.err?'err':'mut'} note">${esc(m.note)}</p>`:''}</div>`;
   if(!(SKC.busy&&last)&&m.content){const c=$('button','mini','Copy');c.type='button';c.onclick=()=>navigator.clipboard?.writeText(m.content).then(()=>toast('Copied'),()=>toast('Copy blocked by browser'));b.querySelector('.bubble').append(c)}}
  if(last&&!SKC.busy&&(m.err||/^Offline planner/.test(m.note||''))){const t=$('button','btn alt','Try again');t.type='button';t.onclick=skRetry;b.querySelector('.bubble').append(t)}
  log.append(b)});
 const s=q('#send');if(s){s.textContent=SKC.busy?'■':'↑';s.setAttribute('aria-label',SKC.busy?'Stop':'Send')}
 if(bottom&&SKC.list.length)scrollTo(0,document.body.scrollHeight)}

trip=function(m){skChatLoad();const w=$('div','chat');m.append(w);
 const top=$('div','chat-top','<div><h1>AI Assistant</h1><p class="mut">Ask any question, plan a trip, or check weather, exchange rates and places. Verify ticket prices, schedules and visa rules before you travel.</p></div>');
 const nw=$('button','btn alt','New chat');nw.id='newchat';nw.onclick=()=>{SKC.abort&&SKC.abort.abort();SKC={owner:skChatKey(),list:[],busy:false,abort:null,offline:false};skChatSave();skDraw()};top.append(nw);w.append(top);
 const wel=$('div','welcome');wel.id='chatwelcome';const ig=$('div','ideas');SK_IDEAS.forEach(([p,t,pr])=>{const b=$('button','idea reveal',`<img src="img/g/${p}.jpg" alt="" loading="lazy"><span>${t}</span>`);b.type='button';b.onclick=()=>skSend(pr+skLangNote());ig.append(b)});wel.append(ig);
 const tb=$('div','panel builder',`<h3>Build an itinerary</h3><div class="bgrid"><div><label for="tb_d">Days</label><input id="tb_d" type="number" min="1" max="21" value="5"></div><div><label for="tb_b">Budget (USD)</label><input id="tb_b" type="number" min="50" step="50" value="500"></div><div><label for="tb_m">Month</label><select id="tb_m">${MN.map((x,i)=>`<option${i===3?' selected':''}>${x}</option>`).join('')}</select></div><div><label for="tb_w">Travellers</label><input id="tb_w" type="number" min="1" max="20" value="2"></div></div><label>Interests</label><div class="chips">${['History','Food','Crafts','Nature','Photography','Family','Wheelchair access'].map((x,i)=>`<button type="button" class="chip" aria-pressed="${i<2}">${x}</button>`).join('')}</div><button type="button" class="btn gold" id="tb_go">Generate itinerary</button>`);
 tb.querySelectorAll('.chip').forEach(c=>c.onclick=()=>c.setAttribute('aria-pressed',c.getAttribute('aria-pressed')!=='true'));
 tb.querySelector('#tb_go').onclick=()=>{const n=(i,d,max)=>Math.min(max,Math.max(1,parseInt(q('#'+i).value)||d)),int=[...tb.querySelectorAll('.chip[aria-pressed=true]')].map(c=>c.textContent.trim());
  skSend(`Create a ${n('tb_d',5,21)}-day itinerary in Uzbekistan in ${q('#tb_m').value} for ${n('tb_w',2,20)} traveller(s) with a total budget of $${n('tb_b',500,100000)}. Interests: ${int.join(', ')||'general sightseeing'}. Give each day a heading, with morning, afternoon, evening, transport and estimated cost, then a total.`+skLangNote())};
 const mp=$('div','chat-map','<button type="button" class="btn alt" data-m="hospital">🏥 Hospitals near me</button><button type="button" class="btn alt" data-m="sights">🗺 Sights near me</button>');mp.querySelectorAll('button').forEach(b=>b.onclick=()=>skMap(b.dataset.m));wel.append(mp);
 wel.append(tb);w.append(wel);
 const log=$('div','chatlog');log.id='chatlog';log.setAttribute('aria-live','polite');log.onclick=e=>{const p=e.target.closest('[data-map]');if(p)return skMap(p.dataset.map,p.dataset.city);const a=e.target.closest('[data-act]');if(a)skOpen(a.dataset.act)};w.append(log);
 const f=$('form','composer','<textarea id="prompt" rows="1" aria-label="Message" placeholder="Ask anything about your trip…"></textarea><button class="send" id="send" aria-label="Send">↑</button>');w.append(f);
 const ta=f.querySelector('textarea');const grow=()=>{ta.style.height='auto';ta.style.height=Math.min(160,ta.scrollHeight)+'px'};ta.oninput=grow;
 const submit=()=>{if(SKC.busy)return SKC.abort&&SKC.abort.abort();const t=ta.value;if(!t.trim())return;ta.value='';grow();skSend(t)};
 f.onsubmit=e=>{e.preventDefault();submit()};ta.onkeydown=e=>{if(e.key==='Enter'&&!e.shiftKey&&!e.isComposing){e.preventDefault();if(!SKC.busy)submit()}};
 skDraw()};
