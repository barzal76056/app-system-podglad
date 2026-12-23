// Model szafy AKPiA ze zbliżeniami.
import {loadModel,matchPace} from './model-3d.js?v=14efda6c';
const stage=document.querySelector('#stage'),poster=document.querySelector('#poster'),hint=document.querySelector('.hint'),reset=document.querySelector('#reset');
const rows=Array.from(document.querySelectorAll('.part button'));
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let selected=-1,go=()=>{};
function choose(index){
 selected=index;
 rows.forEach((b,i)=>{
  b.setAttribute('aria-expanded',String(i===index));
  b.nextElementSibling.hidden=i!==index;
 });
 go(index);
}
rows.forEach((button,i)=>button.onclick=()=>choose(i===selected?-1:i));
reset.onclick=()=>choose(-1);
choose(location.hash==='#przelicznik'?0:-1);

// Płyta z turkusową krawędzią i gasnąca siatka podłogi, ta sama co przy stacji na głównej i rozdzielnicy. Metry.
function podstawa(T){
 const g=new T.Group();
 const bryla=(w,h,d,x,y,z,mat)=>{const m=new T.Mesh(new T.BoxGeometry(w,h,d),mat);m.position.set(x,y,z);m.receiveShadow=true;g.add(m)};
 const plyta=new T.MeshStandardMaterial({color:0x0f2f3d,metalness:.05,roughness:.95,envMapIntensity:.5}),spod=new T.MeshStandardMaterial({color:0x0a1c28,metalness:0,roughness:1});
 const swiatlo=new T.MeshBasicMaterial({color:0x57d6bc});
 const W=1.14,D=1,X=-.14,Z=.26,Y=-.002;
 bryla(W,.026,D,X,Y-.013,Z,plyta);bryla(W-.016,.026,D-.016,X,Y-.039,Z,spod);
 bryla(W-.07,.006,.004,X,Y-.034,Z+D/2-.006,swiatlo);bryla(.004,.006,D-.07,X+W/2-.006,Y-.034,Z,swiatlo);bryla(.004,.006,D-.07,X-W/2+.006,Y-.034,Z,swiatlo);
 const p=[],c=[],R=1.3,k=.22,kol=new T.Color(0x3aa89d),n=6;
 const punkt=(x,z)=>{const a=Math.max(0,1-Math.hypot(x,z)/R)**1.4;p.push(X+x,Y-.052,Z+z);c.push(kol.r,kol.g,kol.b,a*.95)};
 for(let i=-n;i<=n;i++)for(let j=-n;j<n;j++){punkt(i*k,j*k);punkt(i*k,(j+1)*k);punkt(j*k,i*k);punkt((j+1)*k,i*k)}
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(p,3));geo.setAttribute('color',new T.Float32BufferAttribute(c,4));
 g.add(new T.LineSegments(geo,new T.LineBasicMaterial({vertexColors:true,transparent:true,depthWrite:false})));
 return g;
}
// Podczas przewijania model czeka, żeby strona szła płynnie.
let scrolled=-1e4;
addEventListener('scroll',()=>scrolled=performance.now(),{passive:true});
async function start(){
 const canvas=document.createElement('canvas');
 const context=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'});
 if(!context)return;
 const {T,GLTFLoader,RoomEnvironment,mergeGeometries,data}=await loadModel(stage,new URL('../modele/szafa.bin?v=e4043b2f',import.meta.url));

 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.02,20);
 const renderer=new T.WebGLRenderer({canvas,context,alpha:true,antialias:true});
 const mobile=matchMedia('(max-width: 850px)');
 renderer.toneMapping=T.ACESFilmicToneMapping;
 renderer.toneMappingExposure=.82;
 renderer.shadowMap.enabled=true;
 renderer.shadowMap.type=T.PCFSoftShadowMap;
 renderer.shadowMap.autoUpdate=false;
 renderer.shadowMap.needsUpdate=true;
 const gen=new T.PMREMGenerator(renderer),env=new RoomEnvironment();
 const reflections=gen.fromScene(env,.04);
 scene.environment=reflections.texture;
 gen.dispose();env.dispose();
 scene.environmentIntensity=.4;
 const light=(color,power,x,y,z)=>{
  const l=new T.DirectionalLight(color,power);
  l.position.set(x,y,z);l.target.position.set(0,.52,0);scene.add(l,l.target);
  return l;
 };
 const sun=light(0xfffaf3,1.9,-1.25,2.8,4);
 sun.castShadow=true;
 Object.assign(sun.shadow.camera,{top:1,bottom:-1,left:-1.15,right:1.15,near:.1,far:8});
 sun.shadow.mapSize.setScalar(mobile.matches?1024:2048);
 sun.shadow.bias=-.00015;sun.shadow.normalBias=.001;
 light(0x88ffec,2.5,1,2,-3);
 light(0xaccdff,.9,3,1,1);
 const softbox=new T.PointLight(0xd2f2ff,.46,1.8);
 softbox.position.set(-.26,1.14,.55);scene.add(softbox);
 // Oddaj sterowanie przeglądarce między przygotowaniem światła, modelu i ekranu.
 await globalThis.scheduler?.yield?.();
 const root=(await new GLTFLoader().parseAsync(data,'')).scene;
 await globalThis.scheduler?.yield?.();
 root.updateMatrixWorld(true);
 const simulation=document.querySelector('#simulation');
 const lcd=root.getObjectByName('LCD');
 const glyphs=lcd.userData.glyphs;
 const display=document.createElement('canvas');
 display.width=512;display.height=168;
 const ctx=display.getContext('2d',{alpha:false});
 const texture=new T.CanvasTexture(display);
 texture.flipY=false;texture.colorSpace=T.SRGBColorSpace;
 texture.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
 for(const panel of [lcd,root.getObjectByName('KeyLegends')]){
  const isLCD=panel===lcd;
  const mat=new T.MeshBasicMaterial({map:isLCD?texture:panel.material.map,transparent:!isLCD,toneMapped:false});
  const mesh=new T.Mesh(panel.geometry.clone().applyMatrix4(panel.matrixWorld),mat);
  scene.add(mesh);
  if(isLCD)panel.material.map.dispose();
  panel.material.dispose();
 }
 // 20 by 4 characters. Integrate both volume counters from one simulated flow.
 let seconds=0,volume=114.55,flow=46.8,timer=0,paused=reduced.matches;
 const correction=645.4/46.8;
 function updateScreen(){
  const counter=n=>n.toFixed(2).padStart(14,'0')+' m³';
  const rate=n=>n.toFixed(1).padStart(12,' ')+' m³/h';
  const lines=['Vb='+counter(1583.74+(volume-114.55)*correction),'Vm='+counter(volume),
               'Qb='+rate(flow*correction),'Qm='+rate(flow)];
  const bg=ctx.createLinearGradient(0,0,0,168);
  bg.addColorStop(0,'#83ba93');bg.addColorStop(.24,'#b2d8ab');bg.addColorStop(1,'#9bcca4');
  ctx.fillStyle=bg;ctx.fillRect(0,0,512,168);
  ctx.fillStyle='#102e23';
  lines.forEach((line,j)=>[...line].forEach((letter,i)=>{
   if(letter===' ')return;
   const pattern=glyphs[letter];
   for(let y=0;y<7;y++){
    const bits=parseInt(pattern.slice(2*y,2*y+2),16);
    for(let x=0;x<5;x++)if(bits & (16>>x))ctx.fillRect(8+i*25+x*4,7+j*40+y*4,4,4);
   }
  }));
  texture.needsUpdate=true;
  canvas.setAttribute('aria-description','Symulacja. '+lines.map(l=>l.replace(/ +/g,' ')).join(', '));
 }
 updateScreen();
 const batches=new Map();
 root.traverse(o=>{
  if(!o.isMesh||o.name==='LCD'||o.name==='KeyLegends')return;
  const m=o.material;
  if(!batches.has(m))batches.set(m,[]);
  const g=o.geometry.clone().applyMatrix4(o.matrixWorld);
  for(const name of Object.keys(g.attributes))if(!['position','normal'].includes(name))g.deleteAttribute(name);
  if(!g.attributes.normal){g.computeVertexNormals();m.flatShading=true}
  batches.get(m).push(g);
 });
 for(const [m,geos] of batches){
  const merged=mergeGeometries(geos);
  const object=new T.Mesh(merged,m);
  object.castShadow=true;object.receiveShadow=true;scene.add(object);
  for(const g of geos)g.dispose();
 }
 batches.clear();
 scene.add(podstawa(T));
 root.traverse(o=>o.geometry?.dispose());
 root.clear();
 // Keep the normal green state steady. Only the viewpoint moves.
 const glow=document.createElement('canvas');
 glow.width=glow.height=64;
 const brush=glow.getContext('2d'),falloff=brush.createRadialGradient(32,32,0,32,32,32);
 for(const [offset,color] of [[0,'#edfff8'],[.12,'#8effc4'],[.23,'#35ffa959'],[.52,'#35ffa917'],[1,'#35ffa900']])
  falloff.addColorStop(offset,color);
 brush.fillStyle=falloff;brush.fillRect(0,0,64,64);
 const lens=new T.SpriteMaterial({map:new T.CanvasTexture(glow),opacity:.58,blending:T.AdditiveBlending,depthWrite:false,toneMapped:false});
 function indicator(x,y,z,size){
  const led=new T.Sprite(lens);led.position.set(x,y,z);led.scale.setScalar(size);scene.add(led);
 }
 indicator(-.103,.821,.0177,.044);
 for(const x of [-.164,-.124,-.084,-.044])indicator(x,.523,.0053,.027);
 for(const x of [.173,.198])indicator(x,.863,-.0173,.028);
 // Centre, width, minimum height, azimuth and elevation, in metres and degrees.
 const shots=[
  [-.13,.5,.24,1.44,1.46,16,16],
  [-.016,.845,.016,.346,.215,4,3],
  [-.04,.51,0,.49,.32,-6,4],
  [0,.255,0,.52,.32,6,8]
 ];
 let current=shots[0].slice(),motion=null,frame=0,visible=true,lastPaint=-Infinity;
 let phase=0,previous=0,manual=false;
 const active=()=>visible&&!document.hidden;
 const cruising=()=>!paused&&!manual;
 function glide(delta){
  phase+=delta*2*Math.PI/(selected===-1?18000:15000);
  const wide=selected===-1,base=shots[selected+1];
  const swing=Math.sin(phase),lift=Math.sin(phase*2);
  current[5]=base[5]+(wide?10:selected===0?2.2:3.7)*swing;
  current[6]=base[6]+(wide?3.2:1.3)*lift;
  const scale=1-(wide ? .018 : .025)*(1-Math.cos(phase));
  if(wide){
   current[0]=base[0]-.009*(1-Math.cos(phase));
   current[1]=base[1]+.016*(1-Math.cos(phase));
  }
  current[3]=base[3]*scale;
  current[4]=base[4]*scale;
 }
 const ease=t=>t*t*t*(t*(t*6-15)+10);
 function draw(now){
  frame=0;
  if(!active())return;
  if(motion){
   const t=Math.max(0,Math.min(1,(now-motion.start)/1000));
   if(!reduced.matches&&t<1&&now-lastPaint<15){schedule();return}
   const u=reduced.matches?1:ease(t);
   current=motion.a.map((v,i)=>i===3||i===4?v*(motion.b[i]/v)**u:v+(motion.b[i]-v)*u);
   if(u===1){motion=null;previous=now}
  }else if(cruising()){
   if(performance.now()-scrolled<140){previous=0;schedule();return}
   if(now-lastPaint<30){schedule();return}
   if(previous)pace.add(now-previous);
   glide(previous?Math.max(0,Math.min(now-previous,80)):0);
   previous=now;
  }
  const [x,y,z,w,h,az,el]=current,aspect=stage.clientWidth/stage.clientHeight;
  const half=Math.max(h,w/aspect)*.5;
  camera.position.setFromSphericalCoords(4,(90-el)*Math.PI/180,az*Math.PI/180).add(new T.Vector3(x,y,z));
  camera.lookAt(x,y,z);
  Object.assign(camera,{top:half,bottom:-half,left:-half*aspect,right:half*aspect});
  camera.updateProjectionMatrix();renderer.render(scene,camera);lastPaint=now;
  if(motion||cruising())schedule();
 }
 function schedule(){if(!frame&&active())frame=requestAnimationFrame(draw)}
 function syncSimulation(){
  clearInterval(timer);
  previous=0;
  const running=active()&&!paused;
  simulation.hidden=false;
  simulation.querySelector('span').hidden=selected!==0;
  simulation.title=paused?'Wznów animację':'Wstrzymaj animację';
  simulation.setAttribute('aria-label',simulation.title);
  simulation.querySelector('path').setAttribute('d',paused?'M6 4v16l13-8Z':'M8 5v14M16 5v14');
  if(!active()||(!motion&&!cruising())){
   cancelAnimationFrame(frame);frame=0;
  }else schedule();
  if(!running||selected>0)return;
  timer=setInterval(()=>{
   seconds++;
   const next=46.8+1.6*Math.sin(seconds/11)+.4*Math.sin(seconds/3);
   volume+=(flow+next)/7200;
   flow=next;updateScreen();schedule();
  },1000);
 }
 simulation.onclick=()=>{
  paused=!paused;
  if(paused&&motion){motion=null;manual=true}
  if(!paused&&manual){go(selected);return}
  syncSimulation();
 };
 function motionChanged(){
  paused=reduced.matches;
  if(!paused&&manual){go(selected);return}
  syncSimulation();
 }
 reduced.addEventListener('change',motionChanged);
 document.addEventListener('visibilitychange',syncSimulation);
 let scale=1;
 const pace=matchPace(false,v=>{scale=v;resize()},()=>{if(!paused)simulation.click()});
 function resize(){
  const w=stage.clientWidth,h=stage.clientHeight;
  if(!w||!h)return;
  renderer.setPixelRatio(scale*Math.min(devicePixelRatio,2,Math.sqrt(1800000/(w*h))));
  renderer.setSize(w,h,false);schedule();
 }
 go=i=>{
  manual=false;phase=0;
  motion={a:current.slice(),b:shots[i+1],start:performance.now()};
  syncSimulation();
  schedule();
 };
 const limit=(v,min,max)=>Math.max(min,Math.min(max,v));
 function orbit(dx,dy){
  motion=null;manual=true;
  current[5]=limit(current[5]+dx,-28,65);
  current[6]=limit(current[6]+dy,-10,36);schedule();
 }
 let drag=null;
 canvas.onpointerdown=e=>{
  if(!e.isPrimary||e.button!==0)return;
  manual=true;motion=null;
  canvas.setPointerCapture(e.pointerId);drag=e;
 };
 canvas.onpointermove=e=>{
  if(drag?.pointerId!==e.pointerId)return;
  orbit((drag.clientX-e.clientX)*.27,(e.clientY-drag.clientY)*.18);
  drag=e;
 };
 canvas.onlostpointercapture=()=>drag=null;
 canvas.onkeydown=e=>{
  const dir={ArrowLeft:[-6,0],ArrowRight:[6,0],ArrowUp:[0,5],ArrowDown:[0,-5]}[e.key];
  if(dir){e.preventDefault();orbit(...dir)}
  if(e.key==='Home'||e.key==='Escape'){e.preventDefault();choose(-1)}
 };
 canvas.tabIndex=0;
 canvas.setAttribute('aria-label','Model poglądowy szafy AKPiA. Obróć strzałkami. Home przywraca widok całej szafy.');
 resize();if(frame)cancelAnimationFrame(frame);
 current=shots[selected+1].slice();draw(performance.now());
 stage.append(canvas);poster.hidden=true;reset.hidden=false;
 const sizeObserver=new ResizeObserver(resize);
 sizeObserver.observe(stage);
 const viewObserver=new IntersectionObserver(entries=>{const entry=entries.at(-1);visible=entry.isIntersecting;syncSimulation();if(visible)schedule()});
 viewObserver.observe(stage);
 syncSimulation();
 hint.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7C-2 9 0 16 11 16s15-7 6-9M8 13l3 3-3 3M12 4v7"/></svg>Przeciągnij, aby obrócić';
 canvas.addEventListener('webglcontextlost',()=>{
  sizeObserver.disconnect();viewObserver.disconnect();visible=false;go=()=>{};
  clearInterval(timer);simulation.hidden=true;texture.dispose();lens.map.dispose();lens.dispose();
  reduced.removeEventListener('change',motionChanged);
  document.removeEventListener('visibilitychange',syncSimulation);
  canvas.remove();poster.hidden=false;reset.hidden=true;hint.textContent='Model poglądowy';
  renderer.dispose();reflections.dispose();
 });
}
if(!navigator.connection?.saveData)start().catch(e=>console.warn('Widok zastępczy',e));
