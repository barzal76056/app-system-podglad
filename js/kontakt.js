const section=document.querySelector('#kontakt');
const find=s=>section.querySelector(s);
for(const a of section.querySelectorAll('[data-mail]')){
 const address=atob(a.dataset.mail);
 a.textContent=address;
 a.href='mailto:'+address;
 a.hidden=false;
 a.removeAttribute('data-mail');
}

const tablist=find('.team-tabs'),tabs=[...tablist.children];
const panels=tabs.map(tab=>document.getElementById(tab.getAttribute('aria-controls')));
function showTeam(i){
 tabs.forEach((tab,k)=>{
  tab.setAttribute('aria-selected',String(k===i));
  tab.tabIndex=k===i?0:-1;
  panels[k].hidden=k!==i;
 });
}
tabs.forEach((tab,i)=>{
 tab.setAttribute('role','tab');
 panels[i].setAttribute('role','tabpanel');
 panels[i].setAttribute('aria-labelledby',tab.id);
 panels[i].querySelector('h3').hidden=true;
 tab.onclick=()=>showTeam(i);
 tab.onkeydown=e=>{
  const to={ArrowLeft:(i+tabs.length-1)%tabs.length,ArrowRight:(i+1)%tabs.length,Home:0,End:tabs.length-1}[e.key];
  if(to===undefined)return;
  e.preventDefault();
  showTeam(to);tabs[to].focus();
 };
});
showTeam(0);
tablist.hidden=false;

const scene=find('.ct-scene'),scale=find('.ct-scale');
const levels=[1,1.3,1.7,2.2], [minus,plus]=scale.children;
let level=0;
function magnify(index){
 level=Math.max(0,Math.min(index,levels.length-1));
 scene.style.setProperty('--magnify',levels[level]);
 scene.style.setProperty('--type-scale',1+.68*(levels[level]-1));
 scene.dataset.level=level;
 minus.disabled=level===0;
 plus.disabled=level===levels.length-1;
}
minus.onclick=()=>magnify(level-1);
plus.onclick=()=>magnify(level+1);
magnify(0);scale.hidden=false;
new IntersectionObserver(entries=>scene.classList.toggle('in-view',entries.at(-1).isIntersecting)).observe(scene);
