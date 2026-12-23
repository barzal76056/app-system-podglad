// Pełnoekranowe menu na telefonie.
const panel=document.querySelector('.mn-panel'),nav=panel.parentElement;
const trigger=document.querySelector('#menu'),small=matchMedia('(max-width:850px)');
const buttons=[...panel.querySelectorAll('.mn-head button')];
const expanded=el=>el.getAttribute('aria-expanded')==='true';
function collapseExcept(active){
 for(const button of buttons){
  button.setAttribute('aria-expanded',String(button===active));
  document.getElementById(button.getAttribute('aria-controls')).inert=button!==active;
 }
}
// W HTML listy są rozwinięte, żeby działały bez skryptu.
collapseExcept(null);
const blocked=[];
function syncMobile(){
 const open=expanded(trigger)&&small.matches;
 trigger.setAttribute('aria-label',open?'Zamknij menu':'Menu');
 if(open){
  nav.scrollTop=0;
  if(!blocked.length){
   // Na głównej nagłówek jest wewnątrz main, na podstronach obok.
   for(let node=nav.closest('header');node!==document.body;node=node.parentElement){
    for(const el of node.parentElement.children){
     if(el!==node&&!el.inert&&!el.matches('script,style,dialog')){
      blocked.push(el);el.inert=true;
     }
    }
   }
  }
  for(const a of panel.querySelectorAll('a[href]')){
   const current=location.pathname===a.pathname&&!a.matches('.mn-write')&&
    (!a.hash||a.hash==='#start'||location.hash===a.hash);
   if(current)a.setAttribute('aria-current',a.hash?'location':'page');else a.removeAttribute('aria-current');
  }
 }else{
  while(blocked.length)blocked.pop().inert=false;
  collapseExcept(null);
  for(const a of panel.querySelectorAll('a[aria-current]'))a.removeAttribute('aria-current');
 }
}
trigger.addEventListener('menu-change',syncMobile);
for(const button of buttons)button.addEventListener('click',event=>{
 event.stopPropagation();
 const selected=expanded(button)?null:button;
 collapseExcept(selected);
 if(selected){
  const first=document.getElementById(button.getAttribute('aria-controls')).querySelector('a');
  requestAnimationFrame(()=>first.scrollIntoView({block:'nearest'}));
 }
});
document.addEventListener('keydown',e=>{
 if(e.key!=='Escape'||!expanded(trigger))return;
 const active=buttons.find(expanded);
 if(active){e.stopImmediatePropagation();collapseExcept(null);active.focus()}
},true);
function compose(){
 document.querySelector('#kontakt').scrollIntoView({behavior:'instant'});
 document.querySelector('#write-office').click();
}
if(document.querySelector('#write-office')){
 panel.querySelector('.mn-write').addEventListener('click',e=>{
  if(e.ctrlKey||e.shiftKey||e.metaKey||e.altKey)return;
  e.preventDefault();requestAnimationFrame(compose);
 });
 if(location.hash==='#napisz'){
  history.replaceState(null,'','#kontakt');
  requestAnimationFrame(compose);
 }
}
if(location.search==='?menu'&&small.matches){
 history.replaceState(null,'',location.pathname);
 trigger.click();
}
