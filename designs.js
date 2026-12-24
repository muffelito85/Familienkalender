(()=>{
 const root=document.documentElement;
 const names=['Classic','Cinematic','Aura','Bento','Paper','Neon','Japandi','Aurora'];
 const controls=$('lookChoices'),info=$('lookInfo');
 const current=()=>window.store&&window.sessionUser?.id;
 const key='familienkalender_design';
 let version=0;
 window.posterDay=now=>{
   $('posterDate').replaceChildren(...['weekday','day','month'].map(part=>{
     const node=document.createElement('span');
     node.textContent=part==='day'?now.getDate()+'.':now.toLocaleDateString('de-DE',{[part]:'long'});
     return node;
   }));
 };
 const home=$('familyHome');
 const [todayHeading,laterHeading]=home.querySelectorAll('.homeSectionTitle');
 const blocks={
   H:[$('homeHero')],W:[$('weekStrip')],T:[todayHeading,$('homeAgenda')],
   A:[home.querySelector('.homeActions')],Q:[home.querySelector('.homeQuick')],
   L:[laterHeading,$('homeUpcoming')]
 };
 const layouts={Classic:'HWTAQL',Cinematic:'HTLAQW',Aura:'HWTQLA',
   Bento:'HQTWAL',Paper:'HTLQWA',Neon:'HTWLAQ',Japandi:'HTQLWA',Aurora:'HWTQLA'};
 function arrange(name){
   const end=home.querySelector('.homeAppearance');
   for(const letter of layouts[name])for(const block of blocks[letter])home.insertBefore(block,end);
   todayHeading.querySelector('h2').textContent=({Classic:'Euer Tag im Überblick',Paper:'Heute im Plan',Cinematic:'Heute',Neon:'Tagesplan'})[name]||'Heute';
 }
 function paint(name){
   if(!names.includes(name))name='Classic';
   const styled=name!=='Classic';
   if(styled)root.dataset.look=name.toLowerCase();else delete root.dataset.look;
   $('modernLayout').media=styled?'all':'not all';
   for(const button of controls.children)button.setAttribute('aria-pressed',String(button.dataset.name===name));
   arrange(name);
   if(window.familyPage==='home')homeRender();
 }
 function restore(){
   version++;
   const saved=current()&&sessionUser.user_metadata?.[key];
   paint(saved);
   info.textContent='Das Design gilt nur für dein Profil. Classic nutzt deine bisherigen Einstellungen.';
   for(const b of controls.children)b.disabled=false;
 }
 for(const name of names){
   const b=document.createElement('button');
   b.type='button';b.dataset.name=name;b.textContent=name;
   b.onclick=async()=>{
     const id=current(),token=++version;
     paint(name);
     if(!id){info.textContent='Vorschau · Zum Speichern bitte anmelden.';return}
     info.textContent='Speichere …';
     for(const c of controls.children)c.disabled=true;
     try{
       const result=await sb.auth.updateUser({data:{[key]:name}});
       if(token!==version||current()!==id)return;
       if(result.error||result.data.user?.id!==id)throw Error();
       sessionUser.user_metadata=result.data.user.user_metadata;
       info.textContent=name+' ist für dein Profil gespeichert.';
     }catch{
       if(token===version)info.textContent='Nur Vorschau. Speichern fehlgeschlagen. Tippe erneut auf das Design.';
     }finally{
       if(token===version)for(const c of controls.children)c.disabled=false;
     }
   };
   controls.append(b);
 }
 // Reuse the signed background already loaded by the personal media settings.
 const hero=$('homeHero');
 new MutationObserver(()=>{
   const image=hero.style.backgroundImage;
   root.style.setProperty('--family-photo',current()&&image.includes('url(')?image:'url(bergsee.jpg)');
 }).observe(hero,{attributes:true,attributeFilter:['style']});
 window.addEventListener('family-session-changed',()=>{
   root.style.removeProperty('--family-photo');
   restore();
 });
 restore();
})();

(()=>{
 const nav=$('familyNav');
 const sheet=document.createElement('dialog');
 sheet.id='actionSheet';
 sheet.setAttribute('aria-labelledby','actionTitle');
 document.body.append(sheet);
 function openSheet(title,items){
   sheet.replaceChildren();
   const heading=document.createElement('h2');
   heading.id='actionTitle';heading.textContent=title;sheet.append(heading);
   for(const [label,action] of items){
     const b=document.createElement('button');
     b.type='button';b.textContent=label;
     b.onclick=()=>{sheet.close();action()};
     sheet.append(b);
   }
   sheet.showModal();
 }
 const lists=document.createElement('button');
 lists.type='button';lists.id='chooseList';
 const setupLists=()=>lists.replaceChildren(nav.querySelector('[data-page=tasks] .navIcon').cloneNode(true),'Listen');
 setupLists();document.addEventListener("DOMContentLoaded",setupLists);
 lists.onclick=()=>openSheet('Listen',[
   ['Aufgaben',()=>familySwitch('tasks')],
   ['Einkaufsliste',()=>familySwitch('shopping')],
   ['Schließen',()=>{}]
 ]);
 const add=document.createElement('button');
 add.type='button';add.id='quickCreate';add.textContent='＋';add.setAttribute('aria-label','Neu erstellen');
 add.onclick=()=>openSheet('Neu erstellen',[
   ['Termin',()=>$('homeNewEvent').click()],
   ['Aufgabe',()=>$('homeNewTask').click()],
   ['Einkaufsartikel',()=>{familySwitch('shopping');$('shoppingTitle').focus()}],
   ...(['admin','adult'].includes(window.userRole)?[['Abwesenheit',()=>{familySwitch('vacation');$('vacationEntryEditor').open=true;$('vacationEntryEditor').scrollIntoView()}]]:[]),
   ['Geburtstag',()=>{familySwitch('more');$('anniversaryTitle').focus()}],
   ['Schließen',()=>{}]
 ]);
 nav.querySelector('[data-page=tasks]').before(add,lists);
})();
