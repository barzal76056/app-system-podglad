import {bindPhotoZoom} from './lupka.js?v=92c9ccb4';
function pose(t){
 // Czas, położenie sworznia łyżki, kąt łyżki. Cięcie, zwinięcie, podnoszenie, wysyp i powrót.
 const keys=[
  [0,682,290,-45],[.105,683,394,-51],[.16,664,407,-34],
  [.235,635,414,6],[.30,630,390,34],[.425,659,276,44],
  [.535,737,223,40],[.63,810,220,19],[.69,820,222,-24],
  [.772,810,222,-86],[.825,803,224,-82],[.922,728,242,-42],[1,682,290,-45]
 ];
 const k=keys.findIndex(row=>row[0]>t),i=k<0?keys.length-2:k-1;
 const a=keys[i],b=keys[i+1],prev=i?keys[i-1]:keys.at(-2),next=keys[i+2]||keys[1];
 const u=(t-a[0])/(b[0]-a[0]);
 function value(n){
  const m0=(b[n]-prev[n])*(b[0]-a[0])/(b[0]-prev[0]+(i?0:1));
  const m1=(next[n]-a[n])*(b[0]-a[0])/(next[0]-a[0]+(i+2<keys.length?0:1));
  return a[n]+u*(m0+u*(3*(b[n]-a[n])-2*m0-m1+u*(2*(a[n]-b[n])+m0+m1)));
 }
 const x=value(1),y=value(2),r=value(3)*Math.PI/180;
 const origin=[355,302],tip=[x,y],dx=x-origin[0],dy=y-origin[1],d=Math.hypot(dx,dy);
 const boom=Math.atan2(dy,dx)-Math.acos((d*d+308**2-222**2)/(616*d));
 const at=([u,v],angle,s,h=0)=>[u+s*Math.cos(angle)-h*Math.sin(angle),v+s*Math.sin(angle)+h*Math.cos(angle)];
 const elbow=at(origin,boom,308),stick=Math.atan2(y-elbow[1],x-elbow[0]);
 const mount=at(elbow,stick,179,-3),pin=at(tip,r,31,9);
 const vx=pin[0]-mount[0],vy=pin[1]-mount[1],span=Math.hypot(vx,vy);
 const pivot=at(mount,Math.atan2(vy,vx)-Math.acos(span/84),42);
 const deg=rad=>rad*180/Math.PI;
 const rotate=(p,angle)=>'translate('+p.join(' ')+') rotate('+deg(angle)+')';
 const link=(from,to)=>({transform:rotate(from,Math.atan2(to[1]-from[1],to[0]-from[0])),length:Math.hypot(to[0]-from[0],to[1]-from[1])});
 const clamp=v=>Math.max(0,Math.min(1,v));
 return {
  boom:rotate(origin,boom),stick:rotate(elbow,stick),bucket:rotate(tip,r),
  links:[link([385,321],at(origin,boom,132,-33)),link(at(origin,boom,102,-80),at(elbow,stick,-48,-2)),
   link(at(elbow,stick,29,-26),pivot),link(mount,pivot),link(pivot,pin)],
  fill:Math.min(clamp((t-.155)/.115),clamp((.769-t)/.074)),
  tip,angle:r
 };
}
const section=document.querySelector('#prace-ziemne');
const get=s=>section.querySelector(s);
const toggle=get('.dig-play'),slider=get('.dig-slider'),viewer=get('#dig-viewer'),photo=get('.dig-photo');
const motion=matchMedia('(prefers-reduced-motion: reduce)');
const moving=['boom','stick','bucket'].map(part=>get('#dig-'+part));
const joints=[...section.querySelectorAll('.dig-joint')].map(el=>[el,el.querySelector('rect'),el.querySelector('.dig-end')]);
const load=get('#dig-load'),fall=get('#dig-fall');
const duration=10400;
const grains=Array.from(fall.children,(el,i)=>{
 const release=.701+.068*i/21;
 const {tip,angle}=pose(release);
 const x=tip[0]-58*Math.cos(angle)-55*Math.sin(angle);
 const y=tip[1]-58*Math.sin(angle)+55*Math.cos(angle);
 const end=844+Math.sin(i*12)*26;
 return {el,release,x,y,end,drop:365+Math.abs(end-842)*.7-y};
});
function render(t){
 const p=pose(t);
 moving.forEach((g,i)=>g.setAttribute('transform',[p.boom,p.stick,p.bucket][i]));
 joints.forEach(([g,rod,end],i)=>{
  const link=p.links[i];
  g.setAttribute('transform',link.transform);
  if(i<3){
   rod.setAttribute('width',link.length);
   end.setAttribute('transform','translate('+link.length+' 0)');
  }
 });
 load.setAttribute('opacity',p.fill);
 const pouring=t>=.7&&t<.84;
 fall.setAttribute('opacity',pouring?1:0);
 if(pouring)grains.forEach(({el,release,x,y,end,drop},i)=>{
  const f=(t-release)/.058;
  el.setAttribute('opacity',f>=0&&f<=1?1:0);
  el.setAttribute('transform','translate('+(x+f*(end-x))+' '+(y+drop*f*f)+') rotate('+(i*19+270*f)+') scale('+(.56+i%4*.19)+')');
 });
 const pos=Math.round(t*1000);
 if(+slider.value!==pos)slider.value=pos;
 const stage=t<.30?'Nabieranie gruntu':t<.63?'Podnoszenie łyżki':t<.82?'Wysypywanie gruntu':'Powrót ramienia';
 if(stage!==slider.getAttribute('aria-valuetext'))slider.setAttribute('aria-valuetext',stage);
}
let visible=!('IntersectionObserver' in window),paused=motion.matches,time=0,frame=0,last;
function tick(now){
 if(last!==undefined&&now-last<30){frame=requestAnimationFrame(tick);return}
 if(last!==undefined)time=(time+Math.min(now-last,80))%duration;
 last=now;render(time/duration);
 frame=requestAnimationFrame(tick);
}
function sync(){
 cancelAnimationFrame(frame);last=undefined;
 toggle.classList.toggle('is-paused',paused);
 toggle.setAttribute('aria-label',paused?'Włącz ruch minikoparki':'Wstrzymaj ruch minikoparki');
 if(!paused&&visible&&!document.hidden&&!viewer.open)frame=requestAnimationFrame(tick);
}
toggle.addEventListener('click',()=>{paused=!paused;sync()});
slider.addEventListener('input',()=>{
 paused=true;sync();time=+slider.value*duration/1000;render(time/duration);
});
motion.addEventListener('change',()=>{paused=motion.matches;sync()});
document.addEventListener('visibilitychange',sync);
if('IntersectionObserver' in window){
 new IntersectionObserver(entries=>{const entry=entries.at(-1);visible=entry.isIntersecting;sync()}).observe(get('#dig-scene'));
}
if(typeof viewer.showModal==='function'){
 photo.setAttribute('aria-haspopup','dialog');
 photo.addEventListener('click',event=>{
  if(event.ctrlKey||event.metaKey||event.shiftKey||event.altKey)return;
  event.preventDefault();
  viewer.showModal();sync();
 });
 bindPhotoZoom(viewer,viewer.querySelector('.photo-frame'),viewer.querySelector('.photo-zoom'));
 viewer.querySelector('[autofocus]').onclick=()=>viewer.close();
 viewer.addEventListener('click',e=>{if(e.target===viewer)viewer.close()});
 viewer.addEventListener('close',sync);
}
get('.dig-tools').hidden=false;
render(0);sync();
