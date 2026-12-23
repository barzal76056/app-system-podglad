/* karty-uslug: linia spod hero rozdziela się na dwie karty. Bez bibliotek, start dopiero przy sekcji. */
const section=document.querySelector('#uslugi');
const route=section.querySelector('.sv-route'),cards=[...section.querySelectorAll('.sv-card')];
const button=section.querySelector('.sv-motion'),still=matchMedia('(prefers-reduced-motion:reduce)');
const NS='http://www.w3.org/2000/svg',TAU=Math.PI*2;
const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,mix=(a,b,k)=>a+(b-a)*k,ease=k=>{k=clamp(k);return k*k*(3-2*k)};

/* Kropki trafiają do jednego bufora pikseli, który płótno dostaje raz na klatkę.
   Tysiące osobnych rysunków obciążały słabsze układy graficzne. 24 stopnie jasności od stali do bieli. */
const LEVELS=24,tones=[],sprites=[];
function makeTones(){
 for(let i=0;i<LEVELS;i++){
  const k=i/(LEVELS-1),a=[52,86,98],b=[87,214,188],w=[234,255,250];
  const rgb=(k<.7?a.map((v,n)=>mix(v,b[n],k/.7)):b.map((v,n)=>mix(v,w[n],(k-.7)/.3))).map(Math.round);
  tones.push([...rgb,mix(.42,1,Math.min(1,k*1.7))]);
 }
 for(const level of[.86,1]){ /* pojedyncze światła na masztach i impulsy */
  const c=document.createElement('canvas');c.width=c.height=24;
  const g=c.getContext('2d'),t=tones[Math.min(LEVELS-1,level*LEVELS|0)];
  g.fillStyle=`rgba(${t})`;g.beginPath();g.arc(12,12,10,0,TAU);g.fill();sprites.push(c);
 }
}
const spark=(g,x,y,size,light)=>g.drawImage(sprites[light<.95?0:1],x-size,y-size,size*2,size*2);
function dot(s,x,y,size,light){
 if(light<=.015)return;
 const [cr,cg,cb,ca]=tones[Math.min(LEVELS-1,light*LEVELS|0)],d=s.density,px=s.pixels,W=s.canvas.width,H=s.canvas.height;
 x=x*d-.5;y=y*d-.5;const r=size*d*10/12,out=r+.5,inner=r>.5?(r-.5)*(r-.5):0,area=r<.5?r*2:1;
 const x0=Math.max(0,Math.ceil(x-out)),x1=Math.min(W-1,Math.floor(x+out)),y0=Math.max(0,Math.ceil(y-out)),y1=Math.min(H-1,Math.floor(y+out));
 for(let j=y0;j<=y1;j++){const dy=(j-y)*(j-y);
  for(let i=x0,q=(j*W+x0)*4;i<=x1;i++,q+=4){
   const e=dy+(i-x)*(i-x);let a=ca;
   if(e>inner){const edge=out-Math.sqrt(e);if(edge<=0)continue;a*=Math.min(1,edge)*area}
   const below=px[q+3];
   if(!below){px[q]=cr;px[q+1]=cg;px[q+2]=cb;px[q+3]=a*255+.5;continue}
   const b=below/255*(1-a),o=a+b,k=a/o;
   px[q]+=(cr-px[q])*k;px[q+1]+=(cg-px[q+1])*k;px[q+2]+=(cb-px[q+2])*k;px[q+3]=o*255+.5;
  }
 }
}

/* Zapłon: kropki czekają przygaszone, a światło rozchodzi się po karcie od miejsca, w którym wchodzi linia. */
function reveal(s,x,y){
 if(s.lit>=1)return 1;
 const dx=x-s.entry[0],dy=y-s.entry[1],d=Math.sqrt(dx*dx+dy*dy)/s.reach,front=s.lit*1.25-d;
 return front<=0?.3:.3+.7*Math.min(1,front*7)+Math.max(0,.9-Math.abs(front-.05)*9);
}
const near=(s,x,y,r)=>s.mouse?Math.max(0,1-Math.hypot(x-s.mouse[0],y-s.mouse[1])/r):0;

/* Telemetria: maszty kolejno nadają, fala przechodzi po siatce, impuls leci do stacji głównej. */
const MASTS=[[0,.62,1.42],[-.74,.42,1],[.7,.34,1],[-.36,.13,.9],[.4,.9,.85]];
function network(s,g,t){
 const {w,h}=s,narrow=w<460,cols=narrow?47:81,rows=narrow?24:36;
 const project=(x,z,y=0)=>{const d=1+z*2.1,f=1/d;return[w/2+x*w*.82*f,h*.2+h*.72*f-y*h*f,f]};
 const step=2.3,turn=Math.floor(t/step);
 const waves=[];
 for(let n=turn;n>turn-3&&n>=0;n--){const m=MASTS[1+n%4];waves.push([m[0],m[1],t-n*step,.115])}
 for(const k of s.kicks)waves.push([k[0],k[1],t-k[2],k[3]]);
 const lift=(x,z)=>{let sum=0;for(const [a,b,age,p] of waves){
  if(age<0||age>4)continue;const dx=x-a,dz=(z-b)*1.5,r=Math.sqrt(dx*dx+dz*dz),q=(r-age*.5)/.1;
  if(q>-5&&q<2.4)sum+=p*(Math.exp(-q*q)+.42*Math.exp(-(q+2.9)*(q+2.9)))*Math.exp(-age*.5)}return sum};
 for(let j=rows-1;j>=0;j--){const z=j/(rows-1)*1.35-.12;
  for(let i=0;i<cols;i++){const x=(i/(cols-1)*2-1)*(1+z*.9),up=lift(x,z),[px,py,f]=project(x,z,up);
   if(px<-4||px>w+4)continue;
   const light=(.15+.24*f+up*8.5)*reveal(s,px,py)+near(s,px,py,w*.13)*.4;
   dot(s,px,py,(narrow?1.75:2.35)*Math.pow(f,.8)*(1+up*5),light)}}
 g.putImageData(s.image,0,0);
 const tips=MASTS.map(([x,z,k])=>{const a=project(x,z),b=project(x,z,.4*k);return{a,b,k,x,z}});
 const main=tips[0];
 g.lineCap='round';
 tips.slice(1).forEach((p,n)=>{
  const vis=Math.min(1,reveal(s,...p.b));if(!vis)return;
  const c=[(p.b[0]+main.b[0])/2,Math.min(p.b[1],main.b[1])-h*.13];
  g.globalAlpha=.55*vis;g.strokeStyle='#57d6bc';g.lineWidth=1;g.setLineDash([2,5]);
  g.beginPath();g.moveTo(p.b[0],p.b[1]);g.quadraticCurveTo(...c,main.b[0],main.b[1]);g.stroke();g.setLineDash([]);
  const age=t-(turn-((turn-n)%4+4)%4)*step;
  if(age>=0&&age<1.15){for(let q=0;q<9;q++){const k=ease(age/1.05)-q*.022;if(k<0||k>1)continue;
   const u=1-k,x=u*u*p.b[0]+2*u*k*c[0]+k*k*main.b[0],y=u*u*p.b[1]+2*u*k*c[1]+k*k*main.b[1];
   g.globalAlpha=vis*(1-q/9);spark(g,x,y,3.4-q*.24,1)}}
  g.globalAlpha=1;
 });
 tips.map((p,n)=>[p,n]).sort((a,b)=>b[0].z-a[0].z).forEach(([p,n])=>{
  const vis=Math.min(1,reveal(s,p.a[0],(p.a[1]+p.b[1])/2));if(!vis)return;
  const age=n?t-(turn-((turn-n+1)%4+4)%4)*step:(t%step)-1,hot=age>=0?Math.exp(-age*2.4):0;
  const f=p.a[2],base=h*.024*f*p.k;
  g.globalAlpha=vis;
  g.strokeStyle='#a9c6d0';g.lineWidth=Math.max(1.1,2*f);
  g.beginPath();g.moveTo(p.a[0]-base,p.a[1]);g.lineTo(p.b[0],p.b[1]);g.lineTo(p.a[0]+base,p.a[1]);g.stroke();
  g.lineWidth=Math.max(.7,f);g.globalAlpha=.65*vis;
  for(let q=1;q<5;q++){const k=q/5,y=mix(p.a[1],p.b[1],k),r=base*(1-k);g.beginPath();g.moveTo(p.a[0]-r,y);g.lineTo(p.a[0]+base*(1-k-.2),mix(p.a[1],p.b[1],k+.2));g.stroke()}
  g.globalAlpha=vis*(.35+.65*hot);
  const r=(n?26:44)*f*(1+hot*.8),glow=g.createRadialGradient(p.b[0],p.b[1],0,p.b[0],p.b[1],r);
  glow.addColorStop(0,'#57d6bccc');glow.addColorStop(1,'#57d6bc00');g.fillStyle=glow;g.fillRect(p.b[0]-r,p.b[1]-r,r*2,r*2);
  g.globalAlpha=vis;spark(g,p.b[0],p.b[1],(n?3.7:5)*Math.sqrt(f)+hot*1.3,.86+hot*.14);
  g.globalAlpha=1;
 });
}

/* Elektryka: kabel trójżyłowy. Żyły wychodzą z powłoki i rozchodzą się na L1, L2 i L3, prąd biegnie z przesunięciem 120°. */
function cable(s,g,t){
 const {w,h}=s,narrow=w<460,steps=narrow?74:118,ring=narrow?11:15;
 const cy=h*.53,R=h*.115,r=h*.084,gap=h*.255,end=.865,spin=t*.32,open=.3;
 const kick=s.kicks.reduce((v,k)=>Math.max(v,Math.exp(-(t-k[2])*1.1)),0);
 for(let j=0,gx=w/34,gy=gx;j*gy<h+gy;j++)for(let i=0;i<=34;i++){const x=i*gx,y=j*gy;dot(s,x,y,1,(.1)*Math.min(1,reveal(s,x,y))+near(s,x,y,w*.13)*.3)}
 const core=(u,k)=>{const a=u*TAU*1.55-spin+k*TAU/3,e=ease((u-.47)/.33);
  return[cy+mix(R*Math.sin(a),(k-1)*gap,e),mix(R*Math.cos(a),0,e)]};
 const wave=(u,k)=>{const v=Math.sin(TAU*(u*1.7-t*.42)+k*TAU/3);return v>0?v*v*v:0};
 for(let i=0;i<=steps;i++){
  const u=-.03+(end+.03)*i/steps,x=u*w,c=[0,1,2].map(k=>core(u,k));
  if(u>=open-.012)for(let k=0;k<3;k++){const[y0,z0]=c[k],glow=wave(u,k);
   for(let q=0;q<ring;q++){const a=(q+(i%2)*.5)/ring*Math.PI-Math.PI/2,y=y0+r*Math.sin(a),z=z0+r*Math.cos(a);
    let hidden=false;for(let m=0;m<3;m++)if(m!==k&&c[m][1]>z0){const d=y-c[m][0];if(Math.abs(d)<r&&c[m][1]+Math.sqrt(r*r-d*d)>z){hidden=true;break}}
    if(hidden)continue;
    const shade=clamp(.5*Math.cos(a+.75)+.5),depth=.62+.38*(z0/R+1)/2;
    const light=(.1+.3*shade*depth+glow*(.34+.42*shade)*(1+kick*.5))*reveal(s,x,y)+near(s,x,y,w*.12)*.25;
    dot(s,x,y,(narrow?1.35:1.75)*(1+glow*.35),light)}}
  if(u<open){const Q=R+r*1.32,n=narrow?17:25;
   for(let q=0;q<n;q++){const a=(q+(i%2)*.5)/n*Math.PI-Math.PI/2,y=cy+Q*Math.sin(a),shade=clamp(.5*Math.cos(a+.75)+.5);
    dot(s,x,y,narrow?1.3:1.65,(.07+.25*shade)*reveal(s,x,y)+near(s,x,y,w*.12)*.25)}}
 }
 g.putImageData(s.image,0,0);
 const Q=R+r*1.32,ex=open*w,v0=Math.min(1,reveal(s,ex,cy));
 g.strokeStyle='#57d6bc';g.lineWidth=1.4;g.globalAlpha=.75*v0;g.beginPath();g.ellipse(ex,cy,Q*.16,Q,0,-Math.PI/2,Math.PI/2);g.stroke();
 g.font=`600 ${narrow?13:Math.round(clamp(w*.026,14,21))}px "IBM Plex Sans",sans-serif`;g.textBaseline='middle';
 for(let k=0;k<3;k++){const y=cy+(k-1)*gap,x=end*w,v=Math.min(1,reveal(s,x,y)),glow=wave(end,k);if(!v)continue;
  g.globalAlpha=v;g.fillStyle='#0c1b27';g.strokeStyle='#57d6bc';g.lineWidth=1.5;
  g.beginPath();g.ellipse(x,y,r*.34,r*1.08,0,0,TAU);g.fill();g.stroke();
  g.globalAlpha=v*(.25+.75*glow);g.fillStyle='#cafff3';g.beginPath();g.ellipse(x,y,r*.15,r*.55,0,0,TAU);g.fill();
  g.globalAlpha=v;g.fillStyle=glow>.4?'#eafffa':'#a9bdc7';g.fillText('L'+(k+1),x+r*.34+(narrow?9:14),y)}
 g.globalAlpha=1;
}

const scenes=cards.map(card=>({card,canvas:card.querySelector('canvas'),draw:card.dataset.scene==='siec'?network:cable,lit:0,litAt:0,kicks:[],mouse:null,t:0}));
function sizeCanvas(s){
 const box=s.canvas.getBoundingClientRect(),d=Math.min(devicePixelRatio||1,box.width<460?2:1.6);
 s.w=box.width;s.h=box.height;s.canvas.width=Math.round(s.w*d);s.canvas.height=Math.round(s.h*d);
 s.g=s.canvas.getContext('2d');s.g.setTransform(d,0,0,d,0,0);s.density=d;
 s.image=s.g.createImageData(s.canvas.width,s.canvas.height);s.pixels=s.image.data;
 s.entry=stacked()?[24,0]:[s.w/2,0];s.reach=Math.hypot(Math.max(s.entry[0],s.w-s.entry[0]),s.h);
}
const paint=s=>{s.pixels.fill(0);s.draw(s,s.g,s.t)};

/* Trasa linii w układzie sekcji. Na telefonie biegnie po lewej, przez obie karty. */
const stacked=()=>innerWidth<=850;
let paths=[];
function layout(){
 const o=section.getBoundingClientRect(),b=cards.map(c=>{const q=c.getBoundingClientRect();return{l:q.left-o.left,t:q.top-o.top,r:q.right-o.left,b:q.bottom-o.top}});
 const R=10,parts=[];
 const loop=(q,x,dir)=>{const e=dir<0?q.l+.5:q.r-.5,m=(q.l+q.r)/2,y=q.t+.5,z=q.b-.5;
  return`M${x} ${y}H${e-dir*R}Q${e} ${y} ${e} ${y+R}V${z-R}Q${e} ${z} ${e-dir*R} ${z}H${m}`};
 if(stacked()){
  const x=b[0].l+24,x2=b[1].l+24;
  parts.push({d:`M${x} -40V${b[0].t}`,at:0,for:520,c:'base'});
  parts.push({d:loop(b[0],x,-1),at:500,for:900,c:'rim'},{d:loop(b[0],x,1),at:500,for:900,c:'rim'});
  parts.push({d:`M${x2} ${b[0].b}V${b[1].t}`,at:1150,for:200,c:'base'});
  parts.push({d:loop(b[1],x2,-1),at:1330,for:900,c:'rim'},{d:loop(b[1],x2,1),at:1330,for:900,c:'rim'});
  scenes[0].at=500;scenes[1].at=1330;
 }else{
  const m=(b[0].r+b[1].l)/2,y=b[0].t-clamp(innerWidth*.026,30,46),k=16;
  parts.push({d:`M${m} -40V${y-k}`,at:0,for:640,c:'base'});
  b.forEach((q,n)=>{const x=(q.l+q.r)/2,s=n?1:-1;
   parts.push({d:`M${m} ${y-k}Q${m} ${y} ${m+s*k} ${y}H${x-s*k}Q${x} ${y} ${x} ${y+k}V${q.t}`,at:620,for:560,c:'base'});
   parts.push({d:loop(q,x,-1),at:1160,for:950,c:'rim'},{d:loop(q,x,1),at:1160,for:950,c:'rim'})});
  scenes[0].at=scenes[1].at=1160;
  parts.node=[m,y-k];
 }
 const done=started||still.matches;
 route.setAttribute('viewBox',`0 0 ${o.width} ${o.height}`);route.replaceChildren();
 const defs=document.createElementNS(NS,'defs');
 defs.innerHTML=`<linearGradient id="sv-fade" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${-40}" y2="${30}"><stop stop-color="#57d6bc" stop-opacity="0"/><stop offset="1" stop-color="#57d6bc"/></linearGradient>`;
 route.append(defs);
 paths=parts.map((p,n)=>{const make=c=>{const e=document.createElementNS(NS,'path');e.setAttribute('d',p.d);e.setAttribute('pathLength','1');e.setAttribute('class',c);route.append(e);return e};
  const line=make(p.c),head=make('head'),glow=make('glow');
  if(n===0)line.style.stroke='url(#sv-fade)';
  line.style.strokeDasharray='1 1';line.style.strokeDashoffset=done?0:1;line.style.opacity=p.c==='rim'?.3:.7;
  for(const e of[head,glow])e.style.visibility='hidden';
  return{...p,line,head,glow}});
 if(parts.node){const c=document.createElementNS(NS,'circle');c.setAttribute('cx',parts.node[0]);c.setAttribute('cy',parts.node[1]);c.setAttribute('r',3.5);c.style.opacity=done?1:0;c.style.transition='opacity .3s .6s';route.append(c);paths.node=c}
}
function run(first){
 for(const p of paths){
  const o={delay:p.at,duration:p.for,easing:p.c==='rim'?'cubic-bezier(.3,.1,.3,1)':'linear',fill:'both'};
  if(first)p.line.animate([{strokeDashoffset:1},{strokeDashoffset:0}],o).finished.then(a=>{p.line.style.strokeDashoffset=0;a.cancel()},()=>{});
  const len=p.c==='rim'?.13:.34;
  for(const e of[p.head,p.glow]){e.style.strokeDasharray=`${len} 3`;
   const a=e.animate([{visibility:'visible',strokeDashoffset:len,opacity:p.c==='rim'&&!first?.75:1},{visibility:'visible',strokeDashoffset:-1,opacity:p.c==='rim'?0:1}],{...o,fill:'none'});
   running.add(a);a.finished.then(()=>running.delete(a),()=>running.delete(a))}
 }
 if(paths.node)paths.node.style.opacity=1;
}
const running=new Set();
let started=false,visible=false,paused=false,frame=0,last=0,clock=0,pulse=0,ready=false;
function tick(now){
 frame=0;if(now-last<30){wake();return} /* 30 klatek na sekundę, także na ekranach 120 i 144 Hz */
 const dt=Math.min(200,now-last);last=now;clock+=dt;
 for(const s of scenes){
  if(!s.litAt&&clock>=s.at)s.litAt=clock;
  if(s.litAt&&s.lit<1)s.lit=clamp((clock-s.litAt)/1500);
  s.t+=dt/1000;s.kicks=s.kicks.filter(k=>s.t-k[2]<4);
  if(s.kickAt&&clock>=s.kickAt){s.kickAt=0;s.kicks.push([0,1.05,s.t,.13])}
  if(s.on!==false)paint(s);
 }
 if(clock-pulse>7600){pulse=clock;run(false);for(const s of scenes)s.kickAt=clock+s.at}
 wake();
}
function wake(){if(!frame&&started&&visible&&!paused&&!still.matches&&!document.hidden){frame=requestAnimationFrame(tick)}}
function resume(){last=performance.now();wake()}
function prepare(){
 if(ready)return;ready=true;makeTones();
 scenes.forEach(s=>{sizeCanvas(s);s.card.classList.add('live')});layout();
 if(still.matches)settle();else{scenes.forEach(paint);button.hidden=false}
 let wide=section.offsetWidth;
 new ResizeObserver(()=>{if(section.offsetWidth===wide&&route.viewBox.baseVal.height===section.offsetHeight)return;wide=section.offsetWidth;
  scenes.forEach(sizeCanvas);layout();if(started||still.matches)scenes.forEach(paint)}).observe(section);
}
function settle(){for(const s of scenes){s.lit=1;s.litAt=1;s.t=3.05;paint(s)}for(const p of paths)p.line.style.strokeDashoffset=0;if(paths.node)paths.node.style.opacity=1}
function begin(){if(started||still.matches)return;started=true;run(true);resume()}
new IntersectionObserver((all,o)=>{if(all.at(-1).isIntersecting){o.disconnect();prepare()}},{rootMargin:'500px'}).observe(section);
/* Start, gdy widać górę kart, żeby rozdzielenie linii nie umknęło. */
new IntersectionObserver((all,o)=>{if(all.at(-1).isIntersecting){o.disconnect();prepare();begin()}},{rootMargin:'0px 0px -22% 0px'}).observe(section.querySelector('.sv-cards'));
new IntersectionObserver(all=>{visible=all.at(-1).isIntersecting;if(visible)resume()}).observe(section);
for(const s of scenes){
 new IntersectionObserver(all=>{s.on=all.at(-1).isIntersecting}).observe(s.card);
 s.card.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse'||paused||still.matches)return;
  const b=s.canvas.getBoundingClientRect(),y=e.clientY-b.top;s.mouse=y<b.height?[e.clientX-b.left,y]:null});
 s.card.addEventListener('pointerleave',()=>s.mouse=null);
 s.card.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse'&&s.lit>=1)s.kicks.push([0,.62,s.t,.1])});
}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)resume()});
button.onclick=()=>{paused=!paused;for(const a of running)paused?a.pause():a.play();
 button.setAttribute('aria-label',paused?'Wznów animację kart':'Wstrzymaj animację kart');
 button.lastChild.textContent=paused?'Wznów ruch':'Wstrzymaj ruch';
 button.querySelector('path').setAttribute('d',paused?'M7 4v16l13-8Z':'M8 5v14M16 5v14');resume()};
still.addEventListener('change',()=>{if(!ready)return;button.hidden=still.matches;if(still.matches){for(const a of running)a.cancel();started=true;settle()}else{started=true;resume()}});
