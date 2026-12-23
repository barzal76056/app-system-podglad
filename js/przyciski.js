// Impuls na obwodzie przycisków i podkreśleniu linków.
const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
// Obieg trwa do zjazdu myszy. Dotyk, klawiatura i podkreślenie mają jeden przebieg.
for(const link of document.querySelectorAll('.primary,.contact,.secondary')){
 const pulse=document.createElement('span');
 pulse.className='pulse';
 pulse.setAttribute('aria-hidden','true');
 const outlined=!link.classList.contains('secondary');
 if(outlined){
  pulse.innerHTML='<svg><rect pathLength="100"/><rect pathLength="100"/><rect pathLength="100"/><rect pathLength="100"/></svg>';
 }
 link.append(pulse);
 const play=()=>{if(!reducedMotion.matches)link.classList.add('signalling')};
 link.addEventListener('pointerenter',e=>{
  if(!outlined||e.pointerType!=='mouse'){play();return}
  link.classList.remove('signalling');
  link.classList.add('circulating');
 });
 link.addEventListener('pointerleave',e=>{
  if(e.pointerType==='mouse')link.classList.remove('circulating');
 });
 link.addEventListener('focus',()=>{if(link.matches(':focus-visible')&&!link.classList.contains('circulating'))play()});
 const clear=e=>{
  if(e.animationName==='transmit'||e.animationName==='trace-link')link.classList.remove('signalling');
 };
 link.addEventListener('animationend',clear);
 link.addEventListener('animationcancel',clear);
}
