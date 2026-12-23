// Model rozdzielnicy budowany w przeglądarce.
import {loadModel,matchPace} from './model-3d.js?v=14efda6c';
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
// Płyta z turkusową krawędzią i gasnąca siatka podłogi, tak jak przy stacji na głównej. Metry w jednostkach modelu × 1000.
function podstawa(T){
 const g=new T.Group();g.scale.setScalar(1000);
 const bryla=(w,h,d,x,y,z,mat)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);m.receiveShadow=true;g.add(m)};
 const plyta=new T.MeshStandardMaterial({color:0x0f2f3d,metalness:.05,roughness:.95}),spod=new T.MeshStandardMaterial({color:0x0a1c28,metalness:0,roughness:1});
 const swiatlo=new T.MeshBasicMaterial({color:0x57d6bc});
 const W=2.72,D=2.0,X=.2,Z=.16,Y=-.42;
 bryla(W,.05,D,X,Y-.025,Z,plyta);bryla(W-.03,.05,D-.03,X,Y-.075,Z,spod);
 bryla(W-.14,.012,.006,X,Y-.066,Z+D/2-.012,swiatlo);bryla(.006,.012,D-.14,X+W/2-.012,Y-.066,Z,swiatlo);bryla(.006,.012,D-.14,X-W/2+.012,Y-.066,Z,swiatlo);
 const p=[],c=[],R=2.5,k=.42,kol=new T.Color(0x3aa89d),n=6;
 const punkt=(x,z)=>{const a=Math.max(0,1-Math.hypot(x,z)/R)**1.4;p.push(X+x,Y-.1,Z+z);c.push(kol.r,kol.g,kol.b,a*.95)};
 for(let i=-n;i<=n;i++)for(let j=-n;j<n;j++){punkt(i*k,j*k);punkt(i*k,(j+1)*k);punkt(j*k,i*k);punkt((j+1)*k,i*k)}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('color',new T.Float32BufferAttribute(c,4));
 g.add(new T.LineSegments(geo,new T.LineBasicMaterial({vertexColors:true,transparent:true,depthWrite:false})));
 return g;
}
// Model ilustracyjny. Wymiary robocze w milimetrach służą wyłącznie do kompozycji widoku.
function createSwitchgear(T,mergeGeometries){
 const root=new T.Group(),batches=new Map(),V=(...v)=>new T.Vector3(...v);
 const paint=(color,metalness=.16,roughness=.45,map=null)=>new T.MeshStandardMaterial({color,metalness,roughness,map});
 const shell=paint(0x0a6a68,.3,.42),panel=paint(0x0b7471,.3,.42),edge=paint(0x35b3a1,.2,.4),inside=paint(0x4d666f),
  seal=paint(0x24333c),dark=paint(0x172125,.16,.32),base=paint(0x1b3a45,.47),
  steel=paint(0x9caab4,.68,.42),zinc=paint(0xdce3e6,.74,.4),metal=paint(0x606e78,.74),
  copper=paint(0xd58962,.73,.29),bright=paint(0xffbe86,.63,.24),
  resin=paint(0x4d1f29,.09,.45),rib=paint(0x692633,.08,.48),red=paint(0x2c3f49,.05,.42),
  jacket=paint(0x24343d,.05,.5),green=paint(0x008963),yellow=paint(0xfac23b);
 const znak=new T.MeshBasicMaterial({color:0x8ff0dc});
 const cube=new T.BoxGeometry(),cylinders=new Map(),up=V(0,1,0);
 let local=new T.Matrix4();
 function put(mat,shape,point,size,rotation=new T.Quaternion()){
  const m=new T.Matrix4().compose(point,rotation,size).premultiply(local);
  if(!batches.has(mat))batches.set(mat,[]);
  batches.get(mat).push(shape.clone().applyMatrix4(m));
 }
 function box(mat,x,y,z,w,h,d){put(mat,cube,V(x,y,z),V(w,h,d))}
 function link(mat,a,b,r,n=16,width=0){
  const A=V(...a),B=V(...b),dir=B.clone().sub(A),len=dir.length();
  if(!cylinders.has(n))cylinders.set(n,new T.CylinderGeometry(1,1,1,n));
  put(mat,width?cube:cylinders.get(n),A.lerp(B,.5),V(width||r,len,r),new T.Quaternion().setFromUnitVectors(up,dir.normalize()));
 }
 const pin=(mat,x,y,z,r,len,n)=>link(mat,[x,y,z],[x,y,z+len],r,n);
 function bolt(x,y,z,r=10){
  pin(metal,x,y,z,r*1.52,3);pin(zinc,x,y,z+3,r*1.32,3);
  pin(steel,x,y,z+6,r,10,6);pin(zinc,x,y,z+16,r*.56,3,12);
 }
 function wire(mat,r,pts){
  const path=new T.CatmullRomCurve3(pts.map(p=>V(...p)));
  put(mat,new T.TubeGeometry(path,6*pts.length,r,12),V(),V(1,1,1));
 }
 function print(w,h,draw){
  const label=document.createElement('canvas');label.width=w;label.height=h;
  const c=label.getContext('2d');c.fillStyle='#f9fbf7';c.fillRect(0,0,w,h);c.fillStyle='#152630';
  c.textAlign='center';draw(c);
  const map=new T.CanvasTexture(label);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
  return paint(0xffffff,.01,.64,map);
 }
 // Miękkie cienie przy zagięciach blachy i w głębi obudowy.
 function sheet(color,depth,shine){
  const m=print(256,512,c=>{
   const g=c.createLinearGradient(0,0,196,512);
   g.addColorStop(0,'#efefed');g.addColorStop(.44,'#ffffff');g.addColorStop(1,'#abb8c0');
   c.fillStyle=g;c.fillRect(0,0,256,512);
   for(const [x,y,dx,dy] of [[0,0,depth,0],[256,0,-depth,0],[0,0,0,depth],[0,512,0,-depth]]){
    const gradient=c.createLinearGradient(x,y,x+dx,y+dy);
    gradient.addColorStop(0,'#1b2b38bb');gradient.addColorStop(.3,'#21324555');gradient.addColorStop(1,'#21324500');
    c.fillStyle=gradient;c.fillRect(0,0,256,512);
   }
  });
  m.color.setHex(color);m.metalness=shine;m.roughness=.38;return m;
 }
 const inset=sheet(0x4a646e,88,.25),fold=sheet(0x0d7a76,22,.3),enamel=sheet(0x0c7d79,3,.3);
 const rail=print(48,512,c=>{
  const g=c.createLinearGradient(0,0,0,512);
  for(const [y,color] of [[0,'#75361c'],[.12,'#b86b43'],[.23,'#f8b489'],[.27,'#ed996e'],[.6,'#a2522e'],[.85,'#d27a4d'],[1,'#924428']])g.addColorStop(y,color);
  c.fillStyle=g;c.fillRect(0,0,48,512);
 });
 rail.metalness=.69;rail.roughness=.34;
 const placard=(x,y,z,title)=>box(print(768,144,c=>{
  c.font='bold 80px Arial';c.fillText(title,384,100);
 }),x,y,z,276,52,2);
 const danger=print(512,512,c=>{
  c.fillStyle='#ffcb23';c.fillRect(0,0,512,512);c.fillStyle=c.strokeStyle='#151a1a';c.lineJoin='round';c.lineWidth=28;
  c.beginPath();c.moveTo(256,48);c.lineTo(476,444);c.lineTo(36,444);c.closePath();c.stroke();
  c.fill(new Path2D('M256 130L190 306L285 277L250 373L229 342L240 412L300 361L265 375L347 217L253 247L312 130Z'));
 });
 // Cokół, dno z przepustem i szkielet dwóch pól.
 // Tylna belka między bokami. Boki i belka kończą się na górnej krawędzi podstawy.
 box(base,277,-188.75,-348,934,363.5,152);
 box(inside,-510,-188.75,0,640,363.5,808);
 box(steel,787,-188.75,0,86,363.5,808);
 box(seal,0,-387,0,1660,33,816);
 box(base,0,-409,0,1680,20,844);
 box(base,0,11,0,1664,36,842);
 box(seal,318,31,-81,866,7,253);
 box(dark,0,2065,0,1662,60,832);
 box(shell,0,2094,0,1686,24,854);
 box(shell,0,2079,420,1652,8,22);
 box(inside,0,1054,-399,1660,2064,30);
 for(const x of [-809,-202,809]){
  box(enamel,x,1054,0,38,2070,822);
  box(inside,x,1053,-370,64,2048,42);
  box(panel,x,1053,414,58,2080,39);
  box(edge,x-27,1053,434,3,2078,2);
  for(const y of [62,2020])bolt(x,y,434,7);
 }
 for(const x of [-825,-192,815])for(const y of [75,1020,2025])pin(metal,x,y,398,5,16);
 for(const y of [45,2054]){
  box(shell,0,y,398,1660,45,68);
 }
 for(const y of [105,1984])for(const z of [-368,-200,0,200,366])
  link(steel,[-828,y,z],[-834,y,z],7,8);
 // Zamknięte pole szynowe i schemat synoptyczny.
 box(seal,-505,1053,424,546,1980,20);
 box(enamel,-505,1053,440,530,1962,23);
 box(edge,-769,1053,450,3,1958,5);
 placard(-505,1990,453,'POLE SZYNOWE');
 box(print(128,160,c=>{c.font='bold 145px Arial';c.fillText('1',64,130)}),-505,1915,453,58,72,2);
 box(znak,-563,1089,453,13,1370,2);box(znak,-398,1774,453,317,13,2);
 pin(znak,-563,1774,454,12,2);
 for(let i=0;i<10;i++)box(znak,-563,409-5*i,454,44-i*4,5,2);
 box(danger,-428,1565,454,142,142,3);
 for(const y of [244,1628]){
  pin(dark,-694,y,452,23,6);pin(zinc,-694,y,458,19,9);pin(metal,-694,y,467,11,3);
  box(dark,-694,y,471,4,16,2);
 }
 for(const y of [230,1020,1840])box(steel,-244,y,438,12,80,22);
 // Wnętrze pola kablowego, belki i izolatory wsporcze.
 box(inset,303.5,1059,-362,947,1950,26);
 box(shell,308,1954,394,940,155,40);
 box(panel,308,1954,420,940,155,12);
 placard(308,1954,427,'POLE KABLOWE');
 for(const x of [-126,742]){
  box(steel,x,1056,-337,38,1916,20);
  for(let i=0;i<24;i++)box(metal,x,135+78*i,-326,10,27,3);
  bolt(x,1954,426,8);
 }
 for(const y of [666,1350,1840,184]){
  box(steel,308,y,-295,902,93,55);
  for(const s of [-1,1])box(zinc,308,y+s*49,-289,902,5,79);
  for(const x of [-126,742])bolt(x,y,-265);
 }
 for(const [i,x] of [26,308,590].entries()){
  const band=[resin,green,yellow][i];
  for(const y of [666,1350]){
   pin(metal,x,y,-267,76,15);pin(resin,x,y,-252,54,324,32);
   for(let j=0;j<10;j++){
    const z=-236+j*30;
    pin(rib,x,y,z,70,10,28);pin(resin,x,y,z+10,62,7,28);
   }
   pin(steel,x,y,72,39,13);bolt(x,y,100,16);
  }
  box(resin,x,1835,-193,160,262,150);
  box(rib,x,1737,-107,142,48,35);
  box(steel,x,1834,-109,68,31,20);
  box(rail,x,1085,92,62,1050,16);box(bright,x-29,1085,101,2,1047,2);
  link(copper,[x,1605,92],[x,1742,-92],16,8,61);
  for(const y of [1554,825])box(band,x,y,92,64,24,24);
  box(zinc,x,586,106,52,92,12);bolt(x,592,112,14);
  link(steel,[x,557,100],[x,498,100],19);
  wire(jacket,25,[[x,526,100],[x,463,95],[x,310,-72],[x,222,-99],[x,134,-99]]);
  wire(red,22,[[x,202,-99],[x,34,-99],[x,-167,-72],[x-8,-259,51],[x-41,-297,217],[x-63,-301,409]]);
  for(const y of [470,482,494])link(jacket,[x,y,98],[x,y+6,98],28);
  link(band,[x,273,-88],[x,293,-80],28);
  link(dark,[x,34,-99],[x,43,-99],47,32);
  link(base,[x,43,-99],[x,57,-99],36,12);
  link(seal,[x,57,-99],[x,62,-99],29,24);
  box(dark,x,184,-179,119,60,179);
  box(seal,x,184,-66,119,60,37);
  for(const s of [-1,1])bolt(x+s*43,184,-48,8);
  wire(copper,5,[[x+19,286,-84],[x+65,261,-156],[x+91,193,-225],[x+90,184,-257]]);
  bolt(x+90,184,-266,8);
 }
 // Widoczne przecięcie kanału kablowego.
 box(metal,307,-301,390,926,107,30);
 for(const x of [-37,245,527]){
  pin(dark,x,-301,405,36,4);pin(red,x,-301,409,22,3);
  pin(seal,x,-301,412,17,2);pin(inside,x,-301,414,13,2);pin(copper,x,-301,416,9,2);
 }
 for(const x of [-130,737])bolt(x,-301,407,10);
 // Otwarte drzwi z zawiasami, zagiętym obrzeżem i połączeniem wyrównawczym.
 for(const y of [186,960,1755]){
  box(steel,814,y,449,56,86,30);
  link(zinc,[842,y-54,461],[842,y+54,461],12);
  for(const dy of [-24,24])bolt(804,y+dy,464,6);
 }
 local.makeRotationY(2.10).setPosition(842,0,461);
 box(shell,-474,972,0,948,1800,26);
 box(fold,-474,972,-14,934,1788,3);
 for(const x of [-934,-14])box(edge,x,972,-25,25,1798,24);
 for(const y of [86,1858])box(edge,-474,y,-26,895,26,21);
 for(const x of [-885,-64])box(inside,x,972,-20,15,1688,10);
 for(const y of [305,1560]){
  pin(metal,-815,y,-46,25,38);box(steel,-787,y,-49,110,24,12);
  pin(zinc,-815,y,-61,13,8,6);
 }
 pin(steel,-125,150,-32,19,18);pin(zinc,-125,150,-50,13,19,6);
 local.identity();
 bolt(811,112,434,10);
 const earth=[[811,112,449],[775,192,473],[805,246,510],[871,211,549],[878,150,584]];
 wire(yellow,7,earth);wire(green,4,earth.map(([x,y,z])=>[x-4,y,z+3]));
 for(const [mat,parts] of batches){
  const mesh=new T.Mesh(mergeGeometries(parts,false),mat);
  mesh.castShadow=mesh.receiveShadow=true;root.add(mesh);
 }
 root.scale.setScalar(.001);
 root.add(podstawa(T));
 return root;
}

function initPower(T,RoomEnvironment,mergeGeometries){
 const stage=document.querySelector('#power-stage');
  const $=q=>document.querySelector(q),img=stage.querySelector('img'),hint=$('.power-hint'),
   play=$('.power-play'),reset=$('.power-reset'),parts=[...document.querySelectorAll('.power-item')];
  const canvas=document.createElement('canvas'),context=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'});
  if(!context)return;
  const renderer=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true});
  const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,18);
  const mobile=matchMedia('(max-width:850px)');
  renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
  renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
  const gen=new T.PMREMGenerator(renderer),env=new RoomEnvironment(),lightMap=gen.fromScene(env,.04);
  scene.environment=lightMap.texture;scene.environmentIntensity=.34;
  gen.dispose();env.dispose();
  const light=(color,power,x,y,z)=>{
   const l=new T.DirectionalLight(color,power);
   l.position.set(x,y,z);l.target.position.set(.1,.8,.2);scene.add(l,l.target);
   return l;
  };
  const key=light(0xfffaf3,1.9,-2,4.2,5);
  key.castShadow=true;
  Object.assign(key.shadow.camera,{top:1.9,bottom:-1.9,left:-1.85,right:1.85,near:.2,far:12});
  key.shadow.mapSize.setScalar(mobile.matches?1024:2048);
  key.shadow.bias=-.00015;key.shadow.normalBias=.001;
  light(0x7dffe2,1.25,1,3,-4);light(0x9fc8ff,.6,4,1,1);
  const softbox=new T.PointLight(0xfff6ea,1.1,2.8);
  softbox.position.set(-.34,1.8,1.48);scene.add(softbox);
  scene.add(createSwitchgear(T,mergeGeometries));
  // Target, azimuth, elevation, height and minimum width for each view.
  const shots=[
   [.17,.70,.16,-24,19,3.55,3.75],
   [.30,.12,.02,-9,10,1.30,1.42],
   [.305,.795,.04,7,3,1.48,1.39],
   [.32,1.29,-.02,-15,11,.88,1.14]
  ];
  let selected=0,from=shots[0],view=from.slice(),target=from,started=0,az=0,phase=0,
   drag=null,visible=false,paused=reduced.matches,frame=0,last=0,hold=0,resumeAt=0;
  // Kamera zatacza mały łuk. W zbliżeniu ruch pozostaje blisko wybranego detalu.
  function glide(now){
   const delta=last?Math.max(0,Math.min(80,now-last)):0;
   const ramp=Math.max(0,Math.min(1,(now-resumeAt)/800));
   phase+=delta*ramp*2*Math.PI/(selected?18000:16000);
   const swing=Math.sin(phase),lift=Math.sin(phase*2),zoom=1-(selected ? .009 : .016)*(1-Math.cos(phase));
   view[3]=target[3]+(selected?2.6:9)*swing;
   view[4]=target[4]+(selected ? .95 : 1.6)*lift;
   view[5]=target[5]*zoom;view[6]=target[6]*zoom;
  }
  function rest(){
   clearTimeout(hold);
   hold=setTimeout(()=>{
    hold=0;last=0;resumeAt=performance.now();
    if(!paused&&!drag)schedule();
   },3000);
  }
  function paint(){
   const [x,y,z,angle,elevation,h,w]=view,aspect=stage.clientWidth/stage.clientHeight;
   const height=Math.max(h,w/aspect),width=height*aspect,alpha=(angle+az)*Math.PI/180,beta=elevation*Math.PI/180;
   Object.assign(camera,{top:height/2,bottom:-height/2,left:-width/2,right:width/2});
   camera.position.set(x+6*Math.sin(alpha)*Math.cos(beta),y+6*Math.sin(beta),z+6*Math.cos(alpha)*Math.cos(beta));
   camera.lookAt(x,y,z);camera.updateProjectionMatrix();renderer.render(scene,camera);
  }
  function schedule(){
   if(!frame&&visible&&!document.hidden)frame=requestAnimationFrame(draw);
  }
  function draw(now){
   frame=0;
   if(!visible||document.hidden)return;
   const moving=!paused&&!drag&&!hold;
   if(!started&&moving&&now-last<30){schedule();return}
   if(started){
    const t=Math.max(0,Math.min(1,(now-started)/950)),k=t*t*t*(t*(t*6-15)+10);
    view=from.map((v,i)=>i>=5?v*(target[i]/v)**k:v+(target[i]-v)*k);
    if(t===1){started=0;resumeAt=now}
   }else if(moving){if(last)pace.add(now-last);glide(now)}
   last=now;paint();
   if(started||moving)schedule();
  }
  let scale=1;
  const pace=matchPace(false,v=>{scale=v;resize()},()=>{if(!paused)pause(true)});
  function resize(){
   // Próbkowanie cienkich krawędzi także na monitorach 1×. Zachowaj limit bufora.
   const density=Math.max(window.devicePixelRatio,1.5);
   renderer.setPixelRatio(scale*Math.min(density,1.75,1350/stage.clientWidth));
   renderer.setSize(stage.clientWidth,stage.clientHeight,false);schedule();
  }
  function focusPart(i){
   clearTimeout(hold);hold=0;phase=0;
   selected=i;from=view.slice();from[3]+=az;az=0;target=shots[i];
   stage.classList.toggle('power-close',i>0);
   started=reduced.matches?0:performance.now();
   if(!started)view=target.slice();
   schedule();
  }
  function toggle(e){
   if(e.target.open)for(const part of parts)if(part!==e.target)part.open=false;
   const index=parts.findIndex(p=>p.open)+1;
   if(index!==selected){
    focusPart(index);
    if(index&&mobile.matches){
     const top=stage.getBoundingClientRect().top,bar=document.querySelector('header').offsetHeight;
     const bottom=parts[index-1].getBoundingClientRect().bottom;
     const shift=Math.min(top-bar-8,Math.max(0,bottom-innerHeight+18));
     if(shift&&bottom-top<innerHeight-bar)window.scrollBy({top:shift,behavior:reduced.matches?'instant':'smooth'});
    }
   }
  }
  function home(){
   for(const p of parts)p.open=false;
   focusPart(0);
  }
  function pause(value){
   clearTimeout(hold);hold=0;last=0;
   paused=value;
   play.setAttribute('aria-label',paused?'Włącz ruch kamery':'Wstrzymaj ruch kamery');
   play.querySelector('path').setAttribute('d',paused?'M7 4v16l12-8Z':'M8 5v14M16 5v14');
   schedule();
  }
  function motion(){pause(reduced.matches);focusPart(selected)}
  const clamp=v=>Math.max(-53,Math.min(64,v));
  canvas.tabIndex=0;
  canvas.setAttribute('aria-label','Obracaj rozdzielnicę strzałkami w lewo i w prawo. Home przywraca widok całości.');
  canvas.onpointerdown=e=>{
   if(!e.isPrimary||e.button!==0)return;
   canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,angle:view[3]+az};
  };
  canvas.onpointermove=e=>{
   if(!drag||!e.isPrimary)return;
   az=clamp(drag.angle+(drag.x-e.clientX)*120/stage.clientWidth)-view[3];schedule();
  };
  canvas.onlostpointercapture=()=>{
   if(drag&&drag.angle!==view[3]+az&&!paused)rest();
   drag=null;schedule();
  };
  // Po szybkim obrocie Chrome może pominąć click przy następnym dotknięciu.
  const section=stage.closest('section'),gestures=new AbortController(),signal=gestures.signal;
  let swiped=false,tap=null,suppress=false;
  section.addEventListener('pointerdown',e=>{
   suppress=false;
   tap=swiped&&e.pointerType==='touch'&&e.isPrimary?e:null;
   swiped=false;
  },{signal});
  section.addEventListener('pointercancel',()=>{tap=null},{signal});
  section.addEventListener('pointerup',e=>{
   if(e.target===canvas&&drag&&e.pointerType==='touch'&&Math.abs(drag.x-e.clientX)>36)swiped=true;
   if(!tap||tap.pointerId!==e.pointerId)return;
   const control=tap.target.closest('button,summary'),down=tap;
   tap=null;
   if(control?.contains(e.target)&&Math.hypot(down.clientX-e.clientX,down.clientY-e.clientY)<12&&e.timeStamp-down.timeStamp<600){
    suppress=true;control.focus({preventScroll:true});control.click();
   }
  },{signal});
  section.addEventListener('click',e=>{
   if(suppress&&e.detail){e.preventDefault();e.stopPropagation()}
  },{signal,capture:true});
  canvas.onkeydown=e=>{
   if(e.key==='Home'||e.key==='Escape'){e.preventDefault();home()}
   if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
    e.preventDefault();az=clamp(view[3]+az+(e.key==='ArrowLeft'?8:-8))-view[3];
    if(!paused)rest();
    schedule();
   }
  };
  const sizeObserver=new ResizeObserver(resize),observer=new IntersectionObserver(entries=>{
   visible=entries.at(-1).isIntersecting;schedule();
  });
  const visibility=()=>schedule();
  resize();focusPart(parts.findIndex(p=>p.open)+1);view=target.slice();started=0;paint();
  stage.append(canvas);img.hidden=true;
  hint.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7C-2 9 0 16 11 16s15-7 6-9M8 13l3 3-3 3M12 4v7"/></svg>Przeciągnij, aby obrócić';
  play.hidden=reset.hidden=false;pause(paused);
  play.onclick=()=>pause(!paused);reset.onclick=home;
  parts.forEach(p=>p.addEventListener('toggle',toggle));
  reduced.addEventListener('change',motion);document.addEventListener('visibilitychange',visibility);
  sizeObserver.observe(stage);observer.observe(stage);
  canvas.addEventListener('webglcontextlost',()=>{
   clearTimeout(hold);gestures.abort();observer.disconnect();sizeObserver.disconnect();visible=false;cancelAnimationFrame(frame);
   reduced.removeEventListener('change',motion);document.removeEventListener('visibilitychange',visibility);
   parts.forEach(p=>p.removeEventListener('toggle',toggle));
   play.onclick=reset.onclick=null;play.hidden=reset.hidden=true;hint.textContent='Model poglądowy';
   canvas.remove();img.hidden=false;stage.classList.remove('power-close');
   scene.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.map?.dispose();o.material.dispose()}});
   lightMap.dispose();renderer.dispose();
  });
}

async function start(){
 const {T,RoomEnvironment,mergeGeometries}=await loadModel(document.querySelector('#power-stage'));
 initPower(T,RoomEnvironment,mergeGeometries);
}
if(!navigator.connection?.saveData)start().catch(e=>console.warn('Widok zastępczy',e));
