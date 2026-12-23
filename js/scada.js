const demo=document.querySelector('.net-demo');
const el=selector=>demo.querySelector(selector);
const keys=[...demo.querySelectorAll('.net-pick')];
const examples=document.querySelector('#net-example');
const routes=[...demo.querySelectorAll('.net-route')];
const control=el('.net-pause'),rm=matchMedia('(prefers-reduced-motion: reduce)');
let selected=0,clock=0,visible=false,paused=rm.matches,task=null;
const number=new Intl.NumberFormat('pl-PL',{minimumFractionDigits:2,maximumFractionDigits:2});
const fmt=(v,n)=>n===2?number.format(v):v.toFixed(n).replace('.',',');
const wave=t=>.57*Math.sin(t*.16)+.27*Math.sin(t*.38)+.12*Math.cos(t*.8);
const level=t=>1.15+.95*(1-Math.abs(((t%80+80)%80)-40)/40);
const sites=[
 {kind:'Ciśnienie gazu',unit:'MPa',digits:3,min:.30,max:.34,read:t=>.32+.014*wave(t),
  detail:t=>['Przepływ gazu',Math.round(543+34*wave(t-4))+' m³/h']},
 {kind:'Poziom w zbiorniku',unit:'m',digits:2,min:1,max:2.25,read:level,
  detail:t=>['Pompa P1',((t%80+80)%80)<40?'Postój':'Praca']},
 {kind:'Pobór wody',unit:'m³/h',digits:1,min:6,max:15,read:t=>10.5+3.8*wave(t+7),
  detail:(_,samples)=>['Zużycie w ostatniej minucie',fmt(samples.slice(1).reduce((a,b)=>a+b,0)/3600,2)+' m³']}
];
function paint(){
 const s=sites[selected];
 const values=Array.from({length:61},(_,i)=>s.read(clock-60+i));
 const points=values.map((v,i)=>[(1+332*i/60).toFixed(2),(81-74*(v-s.min)/(s.max-s.min)).toFixed(2)]);
 const line='M'+points.map(pair=>pair.join(' ')).join('L');
 el('.net-plot').setAttribute('d',line);
 el('.net-area').setAttribute('d',line+'V81H1Z');
 el('.net-point').setAttribute('cy',points.at(-1)[1]);
 el('#net-amount').textContent=fmt(values.at(-1),s.digits);
 const [label,value]=s.detail(clock,values);
 el('.net-secondary span').textContent=label;
 el('.net-secondary b').textContent=value;
}
function choose(index){
 selected=index;
 examples.classList.add('interactive');
 for(const [i,example] of [...examples.children].entries())example.classList.toggle('active',i===index);
 keys.forEach((key,i)=>{
  key.setAttribute('aria-pressed',String(i===index));
  routes[i].classList.toggle('selected',i===index);
 });
 const title=keys[index].textContent.trim();
 el('#net-name').textContent=title;
 el('#net-kind').textContent=sites[index].kind;
 el('#net-unit').textContent=sites[index].unit;
 paint();
 el('.net-announce').textContent=[title,sites[index].kind,el('#net-amount').textContent,sites[index].unit,el('.net-secondary').textContent].join(' ');
}
for(const [i,key] of keys.entries()){
 key.disabled=false;
 key.onclick=()=>choose(i);
 key.onkeydown=e=>{
  const next={Home:0,End:keys.length-1,ArrowLeft:(i+keys.length-1)%keys.length,ArrowRight:(i+1)%keys.length}[e.key];
  if(next===undefined)return;
  e.preventDefault();keys[next].focus({preventScroll:true});choose(next);
 };
}
function sync(){
 const running=visible&&!paused&&!document.hidden;
 demo.classList.toggle('running',running);
 if(running&&task===null)task=setInterval(()=>{clock++;paint()},1000);
 if(!running){clearInterval(task);task=null}
 const label=paused?'Wznów symulację telemetrii':'Wstrzymaj symulację telemetrii';
 control.title=label;
 control.setAttribute('aria-label',label);
 el('.net-pause path').setAttribute('d',paused?'M6 4v16l13-8Z':'M8 5v14M16 5v14');
}
control.hidden=false;
el('#net-board').hidden=false;
control.onclick=()=>{paused=!paused;sync()};
rm.addEventListener('change',()=>{paused=rm.matches;sync()});
document.addEventListener('visibilitychange',sync);
if('IntersectionObserver' in window){
 new IntersectionObserver(entries=>{visible=entries.at(-1).isIntersecting;sync()}).observe(demo);
}else visible=true;
choose(0);sync();
