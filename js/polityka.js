const mail=document.querySelector('[data-mail]');
mail.textContent=atob(mail.dataset.mail);
mail.href='mailto:'+mail.textContent;
mail.parentElement.classList.add('ready');
const printButton=document.querySelector('#pp-print');
printButton.hidden=false;
printButton.onclick=()=>window.print();

// Na telefonie spis jest zwinięty od początku, na komputerze zawsze rozwinięty.
const list=document.querySelector('#pp-list'),toggle=document.querySelector('#pp-toggle'),contents=document.querySelector('#pp-contents');
const links=[...list.querySelectorAll('a')],sections=links.map(a=>document.querySelector(a.hash));
const mobile=matchMedia('(max-width:850px)');
function reset(){contents.open=!mobile.matches}
if(!mobile.matches)reset();
mobile.onchange=reset;
contents.addEventListener('toggle',mark);
list.addEventListener('keydown',e=>{
 if(e.key==='Escape'&&mobile.matches){reset();toggle.focus()}
});
list.addEventListener('click',e=>{
 if(!e.target.closest('a')||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey)return;
 reset();
});
function mark(){
 const line=parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop)+80;
 const bottom=scrollY+innerHeight>=document.documentElement.scrollHeight-2;
 const current=bottom?links.length-1:Math.max(0,sections.findLastIndex(s=>s.getBoundingClientRect().top<=line));
 const item=links[current];
 if(!item.hasAttribute('aria-current')){
  list.querySelector('[aria-current]')?.removeAttribute('aria-current');
  item.setAttribute('aria-current','location');
 }
 list.style.setProperty('--point',item.offsetTop+item.offsetHeight/2+'px');
 list.style.setProperty('--ready',1);
}
new ResizeObserver(mark).observe(list);
window.addEventListener('scroll',mark,{passive:true});
window.addEventListener('resize',mark);
window.addEventListener('pageshow',mark);
mark();
