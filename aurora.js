/* Bewegung für Menü, Start und Seitenwechsel. Greift auf keine Daten zu. */
(()=>{
 const calm=matchMedia('(prefers-reduced-motion:reduce)');
 const nav=document.getElementById('familyNav');

 // Menü
 const pill=document.createElement('span');
 pill.id='navPill';pill.setAttribute('aria-hidden','true');nav.prepend(pill);
 document.documentElement.classList.add('flow');
 let last=null;
 function flow(animate){
   const page=document.querySelector('.wrap').dataset.page;
   let to=nav.querySelector('button.active');
   // In den gestalteten Ansichten stecken Aufgaben und Einkauf unter „Listen“.
   if(!to?.offsetWidth&&['tasks','shopping'].includes(page))to=document.getElementById('chooseList');
   for(const b of nav.querySelectorAll('button'))b.classList.toggle('here',b===to);
   if(!to?.offsetWidth){pill.hidden=true;last=null;return}
   pill.hidden=false;
   const left=to.offsetLeft,right=nav.clientWidth-left-to.offsetWidth;
   const forward=last===null||left>last;
   // Die vordere Kante läuft voraus, die hintere zieht nach.
   pill.style.setProperty('--l',forward?'.52s':'.3s');
   pill.style.setProperty('--r',forward?'.3s':'.52s');
   pill.classList.toggle('go',animate&&last!==null&&left!==last);
   pill.style.left=left+'px';pill.style.right=right+'px';last=left;
 }

 // Seitenwechsel: Blöcke erscheinen nacheinander
 function enterPage(delay=0){
   if(calm.matches)return;
   const page=document.querySelector('.wrap').dataset.page;
   const box=document.getElementById(page==='home'?'familyHome':'family'+page[0].toUpperCase()+page.slice(1));
   let items=box?[...box.children]:[...document.querySelectorAll('.wrap>.top,.calendarPeople,#monthView,#dayPanel,#listPanel')];
   items=items.flatMap(e=>e.classList.contains('homeQuick')?[...e.children]:[e]).filter(e=>e.offsetHeight);
   items.slice(0,14).forEach((e,i)=>e.animate([{opacity:0,transform:'translateY(22px) scale(.97)'},{opacity:1,transform:'none'}],{duration:480,delay:delay+i*48,easing:'cubic-bezier(.2,.9,.3,1)',fill:'backwards'}));
 }
 const before=window.familySwitch;
 window.familySwitch=page=>{
   const changed=document.querySelector('.wrap').dataset.page!==page;
   before(page);flow(true);if(changed)enterPage();
 };
 new ResizeObserver(()=>flow(false)).observe(nav);
 new MutationObserver(()=>requestAnimationFrame(()=>flow(false))).observe(document.documentElement,{attributes:true,attributeFilter:['data-look']});

 // Start
 function playStart(){
   if(calm.matches)return;
   // Nur beim Öffnen der App, nicht bei jedem Neuladen.
   try{if(sessionStorage.getItem('famcal_started'))return;sessionStorage.setItem('famcal_started','1')}catch{}
   const s=document.createElement('div');s.id='splash';s.setAttribute('aria-hidden','true');
   s.innerHTML='<svg viewBox="0 0 24 24"><rect pathLength="1" x="3" y="5" width="18" height="16" rx="3.5"/><path pathLength="1" d="M7.5 3v4"/><path pathLength="1" d="M16.5 3v4"/><path pathLength="1" d="M3 10.5h18"/><g class="paw"><ellipse cx="12" cy="17.3" rx="2.1" ry="1.7"/><circle cx="9.3" cy="15.2" r=".85"/><circle cx="11.1" cy="13.8" r=".9"/><circle cx="12.9" cy="13.8" r=".9"/><circle cx="14.7" cy="15.2" r=".85"/></g></svg><b>Familienkalender</b>';
   s.onclick=()=>s.remove();
   s.onanimationend=e=>{if(e.animationName==='open')s.remove()};
   document.body.append(s);
   enterPage(1300);
 }
 flow(false);playStart();
})();
