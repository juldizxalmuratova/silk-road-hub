/* =====================================================================
   Back navigation. Closing a pop-up returns to the screen underneath, the
   phone's back button or swipe closes it, and back moves between screens
   instead of leaving the site. Also adds a close button to every sheet.
   ===================================================================== */
(()=>{
const sheetOpen=()=>q('#mdl')||q('#authdlg');
const paying=()=>typeof CO!=='undefined'&&CO&&CO.step==='proc';
const onSheet=()=>history.state&&history.state.sk==='sheet';
const entry=(sk,y)=>({sk,v:state.view,y:y||0});
let leaving=false;   /* true while we step back over a pop-up closed on screen */

history.scrollRestoration='manual';
history.replaceState(entry('view'),'');

function closeButton(){
 const sh=q('#mdl>.sheet');if(!sh||sh.querySelector(':scope>.sk-x'))return;
 const w=$('div','sk-x','<button type="button" aria-label="Close">×</button>');
 w.firstChild.onclick=()=>{if(!paying())mdl()};sh.prepend(w)}

function sync(){
 closeButton();
 if(leaving)return;
 if(sheetOpen()){if(!onSheet())history.pushState(entry('sheet'),'')}
 else if(onSheet()){leaving=true;history.back()}}
new MutationObserver(sync).observe(document.body,{childList:true,subtree:true});

const prevGo=go;
go=function(v){
 const from=state.view,y=scrollY;
 prevGo(v);
 if(state.view===from)return;
 const to=state.view;
 if(onSheet())history.replaceState(entry('view'),'');   /* the pop-up led to a new screen */
 else{history.replaceState({sk:'view',v:from,y},'');history.pushState({sk:'view',v:to,y:0},'')}};

addEventListener('popstate',e=>{
 if(leaving){leaving=false;sync();return}
 if(sheetOpen()){
  if(paying()){history.pushState(entry('sheet'),'');return}
  if(q('#authdlg'))skAuthClose();
  mdl();return}
 const s=e.state;if(!s)return;
 if(s.sk==='sheet'){history.back();return}              /* an already closed pop-up */
 if(state.user&&s.v!==state.view){state.view=s.v;render();scrollTo(0,s.y||0)}});
})();
