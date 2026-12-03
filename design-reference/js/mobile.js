/* =====================================================================
   Phone layer. Marks phones and narrow windows so css/mobile.css applies,
   and keeps a real phone in the mobile layout in both orientations.
   Loaded after the other screens; it only wraps render().
   ===================================================================== */
(()=>{
const root=document.documentElement;
const narrow=matchMedia('(max-width:760px)');
/* a touch screen whose short side is phone sized */
const isPhone=()=>matchMedia('(pointer:coarse)').matches&&Math.min(screen.width,screen.height)<600;

function mark(){
 const phone=isPhone();
 root.classList.toggle('sk-phone',phone);
 root.classList.toggle('sk-m',phone||narrow.matches);
 root.classList.toggle('sk-tab',!phone&&!narrow.matches&&matchMedia('(pointer:coarse)').matches&&innerWidth<=1100);
 return phone}

function apply(){
 const phone=mark();
 /* a "web view" choice saved earlier must not give a phone the desktop layout */
 if(phone)document.body.dataset.mode='mobile';
 document.body.dataset.view=state.user?state.view:''}

const prev=render;
render=function(){if(mark())MODE='mobile';prev();apply()};
narrow.addEventListener('change',apply);
addEventListener('orientationchange',()=>setTimeout(apply,200));

/* hide the tab bar while the on-screen keyboard is open */
const typing=e=>e&&e.matches&&e.matches('textarea,input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=file]):not([type=button])');
addEventListener('focusin',e=>root.classList.toggle('sk-typing',!!typing(e.target)));
addEventListener('focusout',()=>setTimeout(()=>root.classList.toggle('sk-typing',!!typing(document.activeElement)),50));

apply();
})();
