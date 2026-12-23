const site=document.querySelector('#site-view');
const toggle=document.querySelector('.site-play');
const motion=matchMedia('(prefers-reduced-motion: reduce)');
let visible=!('IntersectionObserver' in window),paused=motion.matches;
// Początek odcinka i chwila, w której impuls dociera do odbiornika.
for(const el of site.querySelectorAll('[data-start]'))el.style.setProperty('--start',el.dataset.start+'px');
for(const el of site.querySelectorAll('[data-beat]'))el.style.setProperty('--beat',el.dataset.beat+'s');
function update(){
 toggle.hidden=motion.matches;
 if(visible&&!motion.matches)site.classList.add('site-armed');
 site.classList.toggle('site-playing',visible&&!document.hidden&&!paused);
 toggle.classList.toggle('is-paused',paused);
 toggle.setAttribute('aria-label',paused?'Włącz animację schematu':'Wstrzymaj animację schematu');
}
toggle.addEventListener('click',()=>{paused=!paused;update()});
motion.addEventListener('change',()=>{paused=motion.matches;update()});
document.addEventListener('visibilitychange',update);
if('IntersectionObserver' in window){
 const observer=new IntersectionObserver(entries=>{const entry=entries.at(-1);
  visible=entry.isIntersecting&&entry.intersectionRatio>=.1;
  update();
 },{threshold:.1});
 observer.observe(site);
}
update();
