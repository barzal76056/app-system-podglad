// Jeden zegar dla wykresu, ekranu, anteny i transportu danych. W tle czas stoi.
const demo=document.querySelector('.repair');
const get=s=>demo.querySelector(s),all=s=>[...demo.querySelectorAll(s)];
const scene=get('.repair-scene'),camera=get('.rp-camera'),play=get('.repair-play'),track=get('.repair-stages');
const stages=all('.repair-stages button'),labels=all('.rp-message,.rp-reading');
const bars=all('.rp-bars rect'),waves=all('.rp-air path'),ring=get('.rp-ring');
const route=get('#rp-route'),packets=get('.rp-packets'),probe=get('.rp-probe');
const lost=get('.rp-break'),check=get('.rp-check'),scan=get('.rp-scan');
const graph=get('.rp-line'),area=get('.rp-fill'),tip=get('.rp-tip');
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const durations=[3700,4450,7100];
const clamp=x=>Math.max(0,Math.min(1,x));
const ease=x=>{x=clamp(x);return x*x*(3-2*x)};
const blend=(a,b,t)=>a+(b-a)*t;
// Zapisujemy tylko wartości, które się zmieniły. Przeglądarka nie przelicza wtedy reszty rysunku.
const written=new WeakMap();
function changed(node,key,value){
 let seen=written.get(node);if(!seen)written.set(node,seen={});
 if(seen[key]===value)return false;
 seen[key]=value;return true;
}
const put=(node,key,value)=>{if(changed(node,key,value))node.setAttribute(key,value)};
const css=(node,key,value)=>{if(changed(node,key,value))node.style.setProperty(key,value)};
const attr=(node,key,value)=>put(node,key,value.toFixed(2));
const opacity=(node,v)=>css(node,'opacity',clamp(v).toFixed(2));
let visible=false,paused=motion.matches,frame=0,last=null,scrolled=-1e4;
addEventListener('scroll',()=>scrolled=performance.now(),{passive:true});
let phase=2,elapsed=durations[2]-2700,clock=0,offset=0;
let transition=null,weights=[0,0,1],caption=[0,0,1];
let labelY=[9,9,0];

function drawGraph(width){
 // Każda próbka zachowuje położenie względem sąsiednich próbek również przy utracie transmisji.
 const sample=x=>{
  const t=(x+offset)/9.4;
  return 34+14*Math.sin(t*.43)+7*Math.cos(t*.71)+4*Math.sin(t*1.6);
 };
 let d='M0 '+sample(0).toFixed(2);
 for(let x=3;x<width;x+=3)d+='L'+x+' '+sample(x).toFixed(2);
 const value=sample(width);
 d+='L'+width.toFixed(2)+' '+value.toFixed(2);
 graph.setAttribute('d',d);
 area.setAttribute('d',d+'V67H0Z');
 attr(tip,'cx',width);attr(tip,'cy',value);
 const reading=(.32+(34-value)*.0005).toFixed(3).replace('.',',')+' MPa';
 if(labels[2].textContent!==reading)labels[2].textContent=reading;
}
function badge(node,amount){
 opacity(node,amount);
 put(node,'transform','translate(474 321) scale('+(.52+.48*amount).toFixed(3)+')');
}
function paint(){
 const [failure,test,online]=weights;
 const t=clock/1000;
 // Ten sam fragment wykresu przesuwa się w lewo, a nowe odczyty pojawiają się od prawej.
 drawGraph(97+165*online);
 opacity(graph,1-.42*failure-.24*test);
 opacity(area,.45+.55*online);
 opacity(tip,.5+.5*online);
 labels.forEach((node,i)=>{
  const a=caption[i];
  opacity(node,a);
  put(node,'transform','translate(0 '+labelY[i].toFixed(2)+')');
 });
 opacity(scan,test);
 if(test)put(scan,'transform','translate('+(132-128*Math.cos(t*1.88)).toFixed(2)+' 0)');
 // Zmiana kadru przy diagnostyce, bez przesuwania tekstu i sterowania.
 const zoom=.067*test+.022*failure;
 const dx=test*10-failure*5-400*zoom,dy=-9*test-273*zoom;
 put(camera,'transform','translate('+dx.toFixed(3)+' '+dy.toFixed(3)+') scale('+(1+zoom).toFixed(4)+')');
 css(scene,'color','color-mix(in srgb,var(--petrol) '+(100*online).toFixed(2)+'%,#ae5927)');
 css(scene,'--signal-on','color-mix(in srgb,#57d6bc '+(100*online).toFixed(2)+'%,#ffbe72)');
 bars.forEach((node,i)=>{
  const level=online+test*.5;
  opacity(node,.2+.8*ease(level*3.1-i*.7));
 });
 waves.forEach((node,i)=>opacity(node,(.18+.82*(1-failure))*(.32+.68*(.5+.5*Math.cos(t*3.65-i*1.25)))));
 const ripple=(t/1.72)%1;
 attr(ring,'r',8+ripple*45);
 opacity(ring,(online*.36+test*.62)*Math.sin(Math.PI*ripple));
 put(route,'stroke-dasharray',(7+8*online).toFixed(2)+' '+(8*(1-online)).toFixed(2));
 opacity(packets,online);
 attr(packets,'stroke-dashoffset',24-(t/1.52%1)*264);
 opacity(probe,test);
 attr(probe,'stroke-dashoffset',-204*(.5+.5*Math.cos(t*3.15)));
 badge(lost,ease((failure-.23)/.77));badge(check,ease((online-.25)/.75));
 css(track,'--cursor',((.5+test+2*online)*100/3).toFixed(3)+'%');
 stages.forEach((b,i)=>{
  css(b,'font-weight',String(Math.round(400+200*weights[i])));
  css(b,'color','color-mix(in srgb,var(--petrol) '+(100*weights[i]).toFixed(2)+'%,var(--steel))');
 });
}
function choose(n,manual){
 phase=n;elapsed=0;
 demo.dataset.phase=String(n);
 stages.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===n)));
 // Przy szybkim klikaniu zaczynamy z bieżącej klatki.
 transition={from:weights,text:caption,y:labelY,ms:manual?920:1450,manual};
 demo.classList.add('changing');
 if(motion.matches)finish();
}
function finish(){
 weights=caption=stages.map((_,i)=>Number(i===phase));
 labelY=caption.map(v=>v?0:9);
 transition=null;
 demo.classList.remove('changing');
}
function tick(now){
 frame=0;
 // Podczas przewijania spokojny ruch czeka.
 if(!transition&&performance.now()-scrolled<140){last=null;frame=requestAnimationFrame(tick);return}
 // Spokojny ruch ma 30 klatek na sekundę, przejście między etapami do 60.
 if(last!==null&&now-last<(transition?15:30)){frame=requestAnimationFrame(tick);return}
 const step=last===null?0:Math.min(64,now-last);
 last=now;elapsed+=step;clock+=step;
 if(!paused&&elapsed>=durations[phase])choose((phase+1)%3,false);
 const old=weights[2];
 if(transition){
  const p=elapsed/transition.ms;
  weights=transition.from.map((v,i)=>blend(v,Number(i===phase),ease(p)));
  caption=transition.text.map((v,i)=>i===phase?blend(v,1,ease((p-.4)/.42)):v*(1-ease(p/.42)));
  labelY=transition.y.map((y,i)=>i===phase?blend(y,0,ease((p-.4)/.42)):blend(y,-9,ease(p/.42)));
  if(p>=1)finish();
 }
 offset+=step*.036*weights[2]+165*Math.max(0,old-weights[2]);
 paint();
 if(!paused||transition)frame=requestAnimationFrame(tick);
 else last=null;
}
function sync(){
 cancelAnimationFrame(frame);last=null;
 const onscreen=visible&&!document.hidden;
 demo.classList.toggle('playing',onscreen&&!paused);
 const label=paused?'Wznów symulację':'Wstrzymaj symulację';
 play.setAttribute('aria-label',label);play.title=label;
 play.querySelector('path').setAttribute('d',paused?'M7 4 19 12 7 20Z':'M8 5v14M16 5v14');
 if(onscreen&&(!paused||transition?.manual))frame=requestAnimationFrame(tick);
}
stages.forEach((b,i)=>b.onclick=()=>{
 paused=true;
 if(i!==phase||transition)choose(i,true);
 paint();sync();
});
play.onclick=()=>{paused=!paused;if(transition)transition.manual=false;sync()};
motion.onchange=()=>{
 paused=motion.matches;
 if(paused){finish();paint()}
 sync();
};
document.addEventListener('visibilitychange',sync);
new IntersectionObserver(entries=>{
 visible=entries.at(-1).isIntersecting;sync();
}).observe(demo);
paint();sync();get('.repair-controls').hidden=false;
