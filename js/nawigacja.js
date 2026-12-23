// Nagłówek: rozwijane usługi, przypięty pasek, zaznaczenie bieżącej sekcji i przejścia po stronie.
const $=s=>document.querySelector(s),rm=matchMedia('(prefers-reduced-motion: reduce)');
const menu=$('#menu'),links=$('#links'),notice=$('#notice');
// Bez skryptu menu na telefonie otwiera przeglądarka (popover). Tutaj przejmuje je skrypt.
menu.removeAttribute('popovertarget');links.removeAttribute('popover');
const services=$('.services'),toggle=$('#services-toggle'),categories=$('#categories');
function showCategories(open){
 toggle.setAttribute('aria-expanded',String(open));
 categories.inert=!open;
}
const openMenu=open=>{
 const changed=menu.getAttribute('aria-expanded')!==String(open);
 menu.setAttribute('aria-expanded',String(open));
 links.inert=narrow.matches&&!open;
 if(!open)showCategories(false);
 // Odblokuj cel przed przeniesieniem fokusu do sekcji w tym samym zdarzeniu.
 if(changed)menu.dispatchEvent(new Event('menu-change'));
};
toggle.onclick=()=>showCategories(categories.inert);
toggle.onkeydown=e=>{
 if(e.key==='ArrowDown'){
  e.preventDefault();showCategories(true);categories.querySelector('a').focus({preventScroll:true});
 }
};
menu.onclick=()=>openMenu(menu.getAttribute('aria-expanded')!=='true');
document.addEventListener('keydown',e=>{
 if(e.key==='Escape'){
  if(!categories.inert){showCategories(false);toggle.focus();return}
  if(menu.getAttribute('aria-expanded')==='true'){openMenu(false);menu.focus()}
  notice.textContent='';
 }
});
document.addEventListener('focusin',e=>{
 if(!narrow.matches&&!services.contains(e.target))showCategories(false);
 if(!links.contains(e.target)&&e.target!==menu)openMenu(false);
});
// Kolejność przechodzenia klawiszem Tab odpowiada układowi na ekranie.
const narrow=matchMedia('(max-width:850px)');
function orderControls(){
 openMenu(false);
 if(narrow.matches){
  menu.before($('.contact'));
 }else{
  links.after($('.contact'));
 }
}
narrow.onchange=orderControls;
orderControls();
// Przypięty pasek i bieżąca sekcja także po przewinięciu ręcznym lub powrocie z historii.
const bar=document.querySelector('header');
const footer=document.querySelector('footer');
const destinations=[...document.querySelectorAll('main > section[id]')].map(section=>({
 section,link:bar.querySelector('a[href="#'+section.id+'"],a[data-section="'+section.id+'"]')
})).filter(item=>item.link);
let marked=null;
function markSection(active){
 const current=destinations.findIndex(item=>item.link===active);
 const previous=destinations.findIndex(item=>item.link===marked);
 const back=current<previous;
 if(active&&links.contains(active)){
  const adjacent=marked&&links.contains(marked)&&!narrow.matches;
  const origin=adjacent?marked.offsetLeft-active.offsetLeft+(back?0:marked.offsetWidth):null;
  active.style.setProperty('--arrival',origin===null?(back?'calc(100% + 18px)':'-18px'):origin+'px');
  active.style.setProperty('--draw-from',back?'100%':'0%');
  active.style.setProperty('--draw-to',back?'0%':'100%');
 }else if(active&&!narrow.matches&&!rm.matches&&!active.matches(':hover')){
  active.classList.add('signalling');
 }
 marked?.removeAttribute('aria-current');
 active?.setAttribute('aria-current','location');
 marked=active;
}
function syncBar(){
 if(footer&&notice.textContent){
  const visible=Math.max(0,innerHeight-footer.getBoundingClientRect().top);
  notice.style.setProperty('--visible-footer',Math.min(visible,innerHeight/2)+'px');
 }
 const line=bar.offsetHeight+Math.min(120,innerHeight*.16);
 let active=null;
 for(const {section,link} of destinations){
  if(section.getBoundingClientRect().top>line)break;
  active=link;
 }
 bar.classList.toggle('compact',scrollY>24);
 if(active!==marked)markSection(active);
}
bar.classList.add('pinned');
syncBar();
window.addEventListener('scroll',syncBar,{passive:true});
window.addEventListener('pageshow',syncBar);
window.addEventListener('resize',syncBar);
new ResizeObserver(syncBar).observe(document.querySelector('main'));
let timer;
document.addEventListener('click',e=>{
 if(menu.contains(e.target))return;
 // Dotknięcie w trakcie rozwijania menu trafia jeszcze w stronę pod spodem.
 if(narrow.matches&&e.target===document.body)return;
 if(toggle.contains(e.target)){notice.textContent='';return}
 if(categories.contains(e.target)&&!narrow.matches)toggle.focus();
 if(links.contains(e.target)&&menu.getAttribute('aria-expanded')==='true')menu.focus();
 openMenu(false);
 clearTimeout(timer);
 notice.textContent='';
 if(e.target.closest('#client-login')){
  notice.textContent='Logowanie do panelu klienta jest wyłączone w podglądzie.';
  syncBar();
  timer=setTimeout(()=>notice.textContent='',3600);
  return;
 }
 const link=e.target.closest('a');
 if(!link||link.hasAttribute('data-page')||link.closest('.ref-directory'))return;
 const dest=link.getAttribute('href');
 if(!dest||/^(tel:|mailto:|https:)/.test(dest))return;
 e.preventDefault();
 if(dest==='#uslugi'||dest==='#kontakt'||dest==='#o-firmie'||dest==='#realizacje'||dest==='#referencje'){
  const target=document.querySelector(dest);
  if(location.hash!==dest)history.pushState(null,'',dest);
  target.focus({preventScroll:true});
  target.scrollIntoView({behavior:rm.matches?'instant':'smooth'});
  return;
 }
 if(dest==='#start'){
  history.replaceState(null,'',location.pathname);
  $('.brand').focus({preventScroll:true});
  scrollTo({top:0,behavior:rm.matches?'instant':'smooth'});
  document.dispatchEvent(new Event('page-top'));
  return;
 }
 const name=link.classList.contains('secondary')?'Realizacje':link.textContent;
 notice.textContent='Ten link przewinie stronę do sekcji „'+name+'”.';
 syncBar();
 timer=setTimeout(()=>notice.textContent='',3200);
});
