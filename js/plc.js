const unit=document.querySelector('.hmi');
const motion=unit.querySelector('.hmi-motion');
const tabs=Array.from(unit.querySelectorAll('[role=tab]'));
const charts=unit.querySelectorAll('[data-trend]');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let paused=reduced.matches,visible=false,timer=null,seconds=0;
const format=new Intl.NumberFormat('pl-PL',{minimumFractionDigits:1,maximumFractionDigits:1});
function readings(t){
 // Przykładowy przebieg. Powrót reaguje z opóźnieniem.
 const cycle=s=>1.35*Math.sin(s/8)+.38*Math.sin(s/3.3);
 const supply=Math.round((46.2+cycle(t))*10);
 const back=Math.round((40.2+.65*cycle(t-8))*10);
 return {supply,return:back,delta:supply-back};
}
function paint(){
 const now=readings(seconds);
 for(const label of unit.querySelectorAll('[data-temp]')){
  label.textContent=format.format(now[label.dataset.temp]/10)+' °C';
 }
 if(document.getElementById('plc-chart').hidden)return;
 for(const line of charts){
  const points=[];
  for(let i=0;i<=60;i++){
   const value=readings(seconds-60+i)[line.dataset.trend];
   points.push((54+490*i/60).toFixed(1)+' '+(515-value));
  }
  line.setAttribute('d','M'+points.join('L'));
 }
}
function sync(){
 const running=!paused&&visible&&!document.hidden;
 unit.classList.toggle('playing',running);
 if(running&&timer===null)timer=setInterval(()=>{seconds++;paint()},1000);
 if(!running){clearInterval(timer);timer=null}
 const label=paused?'Wznów symulację':'Wstrzymaj symulację';
 motion.setAttribute('aria-label',label);
 motion.title=label;
 motion.querySelector('path').setAttribute('d',paused?'M6 4v16l13-8Z':'M8 5v14M16 5v14');
}
function selectView(next){
 for(const [i,tab] of tabs.entries()){
  const active=i===next;
  tab.tabIndex=active?0:-1;
  tab.setAttribute('aria-selected',String(active));
  document.getElementById(tab.getAttribute('aria-controls')).hidden=!active;
 }
 paint();
}
for(const [i,tab] of tabs.entries()){
 tab.onclick=()=>selectView(i);
 tab.onkeydown=e=>{
  const next={Home:0,End:tabs.length-1,ArrowRight:(i+1)%tabs.length,ArrowLeft:(i+tabs.length-1)%tabs.length}[e.key];
  if(next===undefined)return;
  e.preventDefault();
  selectView(next);
  tabs[next].focus({preventScroll:true});
 };
}
motion.onclick=()=>{paused=!paused;sync()};
motion.hidden=false;
unit.querySelector('.hmi-tabs').hidden=false;
document.addEventListener('visibilitychange',sync);
reduced.addEventListener('change',()=>{paused=reduced.matches;sync()});
if('IntersectionObserver' in window){
 // Przy wejściu przez kotwicę pierwsza paczka może zawierać pozycje sprzed i po przewinięciu.
 new IntersectionObserver(entries=>{visible=entries.at(-1).isIntersecting;sync()}).observe(unit);
}else visible=true;
paint();
sync();
