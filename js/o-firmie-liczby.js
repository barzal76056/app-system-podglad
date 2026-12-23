// Światło przechodzące po liczbach w sekcji „O firmie”.
const stats=document.querySelector('.company-data');
stats.classList.add('meter-ready');
stats.addEventListener('animationend',e=>{
 if(e.animationName==='read-data')stats.classList.remove('meter-ready');
});
new IntersectionObserver(([entry])=>{
 if(!entry.isIntersecting){
  stats.classList.remove('scanning');
  stats.classList.add('meter-ready');
 }
 else if(entry.intersectionRatio>=.38)stats.classList.add('scanning');
},{threshold:[0,.38]}).observe(stats);
