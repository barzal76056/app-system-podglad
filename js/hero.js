// Pierwszy ekran: cztery etapy i model stacji.
import {loadModel,matchPace} from './model-3d.js?v=14efda6c';
const $=s=>document.querySelector(s), demo=$('#demo'),motion=$('#motion'),reset=$('#reset'),stage=$('#stage'),steps=$('#steps'),rm=matchMedia('(prefers-reduced-motion: reduce)');
let inView=true,index=0,paused=rm.matches,auto=false,elapsed=0,turn=0,tilt=0,dirty=true;
const pages=[
 ['Pomiary','Montujemy aparaturę pomiarową i wykonujemy instalacje elektryczne. Czujnik mierzy ciśnienie w rurociągu.'],
 ['Telemetria','Uruchamiamy transmisję danych. Operator może sprawdzić parametry instalacji z odległej dyspozytorni.'],
 ['Automatyka','Programujemy sterowniki PLC. Gdy ciśnienie przekroczy ustaloną wartość, sterownik może uruchomić alarm.'],
 ['SCADA','Operator śledzi ciśnienie, przepływ i temperaturę. Wykres pokazuje zmiany ciśnienia z ostatniej minuty.']
];
const icon=d=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>';
steps.innerHTML=pages.map(([title],i)=>'<button class="step" aria-controls="detail"><b>0'+(i+1)+'</b>'+title+'</button>').join('');
const buttons=[...steps.querySelectorAll('button')];
function status(){
 motion.innerHTML=icon(paused?'M7 4v16l13-8Z':'M8 5v14M16 5v14');
 motion.title=paused?'Wznów ruch':'Wstrzymaj ruch';motion.setAttribute('aria-label',motion.title);
 demo.innerHTML=icon(auto?'M5 5h14v14H5Z':'M6 4v16l13-8Z')+'<span><b>Od pomiaru do nadzoru</b><small>'+(auto?'Zatrzymaj pokaz':'Odtwórz pokaz')+'</small></span>';
 steps.style.removeProperty('--progress');dirty=true;
}
function select(i,keep=false){
 index=(i+4)%4;turn=tilt=elapsed=0;if(!keep)auto=false;
 buttons.forEach((b,j)=>b.setAttribute('aria-pressed',index===j));
 $('#detail').textContent=pages[index][1];
 status();
}
buttons.forEach((b,i)=>{b.onclick=()=>select(i);b.onkeydown=e=>{
 const shift={ArrowLeft:-1,ArrowRight:1,ArrowUp:-1,ArrowDown:1}[e.key];
 if(shift){e.preventDefault();select(i+shift);buttons[index].focus()}
}});
// Przycisk pokazu stoi na telefonie pod opisem etapu, na komputerze przed etapami. Klawisz Tab idzie w tej samej kolejności.
const narrow=matchMedia('(max-width:850px)');
const placeDemo=()=>$('.track')[narrow.matches?'after':'before'](demo);
narrow.addEventListener('change',placeDemo);
placeDemo();
document.addEventListener('page-top',()=>select(0));
select(location.hash==='#scada'?3:0);
window.addEventListener('hashchange',()=>{if(location.hash==='#scada')select(3)});
motion.onclick=()=>{paused=!paused;auto=false;status();if(paused)dirty=false};
demo.onclick=()=>{auto=!auto;paused=false;elapsed=0;status()};
reset.onclick=()=>select(index);
rm.onchange=e=>{paused=e.matches;auto=false;status()};
async function init(){
 const {T,GLTFLoader,RoomEnvironment,mergeGeometries,data}=await loadModel(stage,new URL('../modele/stacja.bin?v=193cb59a',import.meta.url));
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-3,3,3,-3,.01,60), V=(...a)=>new T.Vector3(...a);
 // Przygotowanie 3D dzielimy na krótkie zadania. Menu pozostaje dostępne w trakcie.
 const yieldToBrowser=()=>globalThis.scheduler?.yield?.()??new Promise(resolve=>setTimeout(resolve,0));
 await yieldToBrowser();
 const renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'});
 const canvas=renderer.domElement;
 let scale=1;
 // Limit bufora chroni zintegrowane układy graficzne na dużych i gęstych ekranach.
 const density=(w,h)=>scale*Math.min(window.devicePixelRatio,1.65,Math.sqrt(1800000/(w*h)));
 renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.78;
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
 renderer.shadowMap.autoUpdate=false;renderer.shadowMap.needsUpdate=true;
 const gen=new T.PMREMGenerator(renderer),env=new RoomEnvironment();
 scene.environment=gen.fromScene(env,.04).texture;gen.dispose();env.dispose();scene.environmentIntensity=.36;
 function light(color,strength,vec,shadow){
  let l=new T.DirectionalLight(color,strength);l.position.set(...vec);scene.add(l);
  if(shadow){l.castShadow=true;Object.assign(l.shadow.camera,{top:4,bottom:-4,left:-4,right:4,near:.1,far:22});l.shadow.mapSize.set(1024,1024);l.shadow.bias=-.0002;l.shadow.normalBias=.011}return l
 }
 light(0xe1f6ff,1.55,[-3,7,5],true);light(0x56ffe0,3.2,[0,3,-4]);light(0x95c6ff,.83,[4,3,1]);
 
 await yieldToBrowser();
 const root=(await new GLTFLoader().parseAsync(data,'')).scene;
 await yieldToBrowser();
 root.updateMatrixWorld(true);
 const batches=new Map(),parts=[],blocks=[],outlines=[],wires=[];
 const edgeMat=new T.LineBasicMaterial({color:0x65efda,transparent:true,opacity:0,depthWrite:false,depthTest:false,toneMapped:false});
 const meshes=[];
 root.traverse(o=>{
  if(o.isMesh&&o.material.name!=='Floor'&&!o.name.startsWith('HMI_plot'))meshes.push(o);
 });
 let sliceStart=performance.now();
 for(const o of meshes){
  if(performance.now()-sliceStart>10){
   await yieldToBrowser();
   sliceStart=performance.now();
  }
  let id=parseInt(o.parent.name,10)||0;
  if(id===7)id=o.name.startsWith('PLC_wire')?11:o.position.y>1.3?7:o.position.y>.8?9:10;
  let key=id+'_'+o.material.name;
  if(!batches.has(key))batches.set(key,{id,m:o.material,geos:[],edges:[]});
  let b=batches.get(key),g=o.geometry.clone().applyMatrix4(o.matrixWorld);
  b.geos.push(g);
  if(!/hex|Fixing|light|grid|wire|hinge|label|contact|vent|_key|ridge|plot|SIGNAL/.test(o.name))b.edges.push(new T.EdgesGeometry(g,23));
 }
 await yieldToBrowser();
 for(const {id,m,geos,edges} of batches.values()){
  if(!parts[id]){parts[id]=new T.Group();scene.add(parts[id])}
  let material=m.clone(),geo=mergeGeometries(geos),mesh=new T.Mesh(geo,material);
  if(['Steel','Titanium'].includes(m.name)){material.metalness=.84;material.roughness=.255}
  if(['Slate','Base','Graphite','Petrol'].includes(m.name)){material.color.multiplyScalar(.57);material.roughness=.37;material.metalness=.47}
  mesh.castShadow=mesh.receiveShadow=id!==8;
  if(['Pulse','Edge'].includes(m.name)){material.emissive.set(0x28ffcf);material.emissiveIntensity=m.name==='Pulse'?.95:.33}
  else blocks.push({m:material,color:m.color.clone(),id});
  parts[id].add(mesh);
  if(edges.length){let ls=new T.LineSegments(mergeGeometries(edges),edgeMat);parts[id].add(ls);outlines.push(ls)}
 }
 const gradient=document.createElement('canvas');gradient.width=gradient.height=128;
 const ctx=gradient.getContext('2d'),g=ctx.createRadialGradient(64,64,0,64,64,64);
 [1,.62,.27,.12,.06,.02,0].forEach((a,i)=>g.addColorStop(i/6,'rgba(255,255,255,'+a+')'));ctx.fillStyle=g;ctx.fillRect(0,0,128,128);
 const map=new T.CanvasTexture(gradient);
 const contact=new T.Mesh(new T.PlaneGeometry(8,7),new T.MeshBasicMaterial({map,color:0x000611,transparent:true,opacity:.94,depthWrite:false}));
 contact.rotation.x=-Math.PI/2;contact.position.y=-.34;scene.add(contact);
 const grid=new T.GridHelper(16,24,0x378280,0x378280);grid.position.y=-.36;
 grid.material=new T.ShaderMaterial({transparent:true,depthWrite:false,vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:'varying vec3 p;void main(){gl_FragColor=vec4(.28,.71,.67,.26*(1.-smoothstep(1.,4.7,length(p.xz))));}'});
 scene.add(grid);
 function halo(obj,size){
  const sprite=new T.Sprite(new T.SpriteMaterial({map,color:0x1afed0,blending:T.AdditiveBlending,transparent:true,depthWrite:false,toneMapped:false}));
  sprite.scale.setScalar(size);obj.add(sprite);return sprite
 }
 const beacon=halo(parts[5],.42);beacon.position.set(.24,2.63,-1.39);
 const led=halo(parts[3],.3);led.position.set(.5,1.05,1.17);
 const keypoint=new T.PointLight(0x31ffe1,.8,1.8);
 keypoint.position.set(.56,.72,.44);scene.add(keypoint);
 const trace=new T.MeshBasicMaterial({color:0xcdfff3,toneMapped:false});
 function packet(points){
  const curve=new T.CurvePath();
  points=points.map(a=>V(...a));points.slice(1).forEach((v,i)=>curve.add(new T.LineCurve3(points[i],v)));
  const dot=new T.Mesh(new T.SphereGeometry(.032,10,8),trace);halo(dot,.44);parts[8].add(dot);return [curve,dot]
 }
 const flow=[packet([[.68,1.05,1],[.725,1.05,1],[.775,1.05,.95],[.775,1.05,.55],[.775,.97,.47],[.775,.115,.47],[.71,.05,.47],[-.326,.05,.47],[-.456,.05,.34],[-.456,.05,-.2],[-.456,.17,-.32],[-.456,.34,-.32]]),
 packet([[-.09,.375,-.94],[.028,.375,-.94],[.086,.317,-.94],[.086,.09,-.94],[.15,.04,-1],[.24,.04,-1.2],[.962,.04,-1.2],[1.425,.04,-.84],[1.425,.04,-.78]])];
 // Demonstration signals use the same local clock as the rest of the model.
 const display=document.createElement('canvas');
 display.width=960;display.height=594;
 const lcd=display.getContext('2d',{alpha:false});
 const screenMap=new T.CanvasTexture(display);
 screenMap.colorSpace=T.SRGBColorSpace;
 screenMap.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
 const panel=new T.Mesh(new T.PlaneGeometry(.702,.434),new T.MeshBasicMaterial({map:screenMap,toneMapped:false,transparent:true}));
 panel.renderOrder=2;panel.position.set(1.425,1.29,-.546);parts[6].add(panel);
 const accent=getComputedStyle(document.documentElement).getPropertyValue('--accent').trim(),white='#ecfbff',muted='#abcbd1';
 const wash=lcd.createLinearGradient(0,0,960,594);
 wash.addColorStop(0,'#0c2933');wash.addColorStop(1,'#04171e');
 const fill=lcd.createLinearGradient(0,125,0,360);
 fill.addColorStop(0,'rgba(63,241,199,.40)');fill.addColorStop(1,'rgba(63,241,199,.015)');
 function label(text,x,y,size,color=white,align='left'){
  lcd.font='600 '+size+'px "IBM Plex Sans", sans-serif';lcd.textAlign=align;lcd.fillStyle=color;lcd.fillText(text,x,y)
 }
 function rule(x,y,u,v){
  lcd.beginPath();lcd.moveTo(x,y);lcd.lineTo(u,v);lcd.strokeStyle='#28505a';lcd.lineWidth=2;lcd.stroke()
 }
 function pressure(s){
  return 4.2+.034*Math.sin(.28*s+.4)+.011*Math.sin(.72*s-1.6)+.004*Math.sin(1.65*s)+.006*Math.cos(.12*s)
 }
 const decimal=(n,d)=>n.toFixed(d).replace('.',',');
 let drawn=-1,described=-1,plate=null;
 const glow=document.createElement('canvas');glow.width=glow.height=90;
 const spot=glow.getContext('2d');spot.fillStyle='#a5ffe9';spot.shadowColor=accent;spot.shadowBlur=20;
 spot.beginPath();spot.arc(45,45,11,0,Math.PI*2);spot.fill();
 // Tło, siatka i podpisy wykresu są stałe, więc rysujemy je raz.
 function drawPlate(){
  lcd.fillStyle=wash;lcd.fillRect(0,0,960,594);
  for(let i=0;i<5;i++){const x=140+770*i/4;rule(x,135,x,332)}
  for(let i=0;i<=2;i++){const y=135+197*i/2;rule(140,y,910,y);label(decimal(4.26-.06*i,2),120,y+12,36,muted,'right')}
  label('Ciśnienie',36,79,51);label('bar',821,85,54,accent);
  label('−60 s',140,382,35,muted);label('SYMULACJA',523,382,34,accent,'center');label('teraz',910,382,35,muted,'right');
  rule(36,408,924,408);rule(483,438,483,565);
  label('Przepływ',36,469,45,muted);label('m³/h',192,550,48,accent);label('Temperatura',531,469,45,muted);label('°C',716,550,48,accent);
  if(document.fonts.status!=='loaded')return;
  plate=document.createElement('canvas');plate.width=960;plate.height=594;plate.getContext('2d',{alpha:false}).drawImage(display,0,0)
 }
 // W szerokim kadrze ekran jest mały. Wystarczą dwa odświeżenia na sekundę, dzięki temu ruch impulsów pozostaje równy.
 function graphAt(t,near){
  const tick=near?Math.floor(t*12):Math.floor(t*2)*6;
  if(drawn===tick)return;
  drawn=tick;
  const now=tick/12;
  const p=pressure(now),q=Math.round(338+9*Math.sin(now*.26)+5*Math.cos(now*.78)-80*(p-4.2)),temp=12.4+.22*Math.sin(now*.21)+.04*Math.sin(now*.45);
  if(plate)lcd.drawImage(plate,0,0);else drawPlate();
  const x0=140,x1=910,top=135,bottom=332;
  const py=v=>top+(4.26-v)*(bottom-top)/.12;
  const path=new Path2D();
  for(let i=0;i<=240;i++){
   const x=x0+(x1-x0)*i/240,y=py(pressure(now-60+i*.25));
   if(i===0)path.moveTo(x,y);else path.lineTo(x,y)
  }
  const area=new Path2D(path);area.lineTo(x1,bottom);area.lineTo(x0,bottom);area.closePath();
  lcd.fillStyle=fill;lcd.fill(area);
  lcd.strokeStyle='#5cf0cc';lcd.lineJoin='round';lcd.lineWidth=7;lcd.stroke(path);
  lcd.drawImage(glow,x1-45,py(p)-45);
  label(decimal(p,3),798,87,83,'#6ff4d1','right');label(String(q),36,555,78);label(decimal(temp,1),531,555,78);
  // Opis dla czytnika zmienia się raz na sekundę.
  const second=Math.floor(now);
  if(described!==second){described=second;canvas.setAttribute('aria-label','Symulacja SCADA. Ciśnienie '+decimal(p,3)+' bar, przepływ '+q+' m³/h, temperatura '+decimal(temp,1)+' °C. Obróć strzałkami. Home przywraca widok.')}
  screenMap.needsUpdate=true
 }
 const trays=new T.Group();scene.add(trays);
 const glass=new T.MeshStandardMaterial({color:0x38bead,transparent:true,opacity:.18,roughness:.27,depthWrite:false});
 const rim=new T.LineBasicMaterial({color:0x65f9dc,transparent:true,opacity:.65});
 for(let i=0;i<3;i++){
  const tray=new T.Mesh(new T.BoxGeometry(1.36,.018,.49),glass);
  tray.add(new T.LineSegments(new T.EdgesGeometry(tray.geometry),rim));trays.add(tray)
 }
 const waves=[];
 for(let i=0;i<3;i++){
  const ring=new T.Mesh(new T.RingGeometry(.97,1,80),new T.MeshBasicMaterial({color:0x62ffd7,side:T.DoubleSide,transparent:true,depthWrite:false}));
  ring.rotation.x=Math.PI/2;ring.position.set(.24,2.58,-1.39);waves.push(ring);scene.add(ring)
 }
 const poses=[[.63,.589,0,.91,0,5.75],[.89,.63,0,.96,0,5.8],[.37,.38,-.29,1.42,.12,5.32],[.135,.112,1.425,1.265,-.56,.98]];
 const cam=poses[index].slice(),blue=new T.Color(0x06222f),base=new T.Color(0x001420);
 let blueprint=0,explode=0,t=0,last=0,aspect=1,drag=null;
 // Ease magnification on a logarithmic scale. Compensate the camera target
 // for the zoom so the panel follows a continuous path across the viewport.
 let current=index,source=cam.slice(),phase=1,duration=1,drift=0;
 function moveCamera(dt,k){
  if(current!==index){
   duration=current===3||index===3?1.65:1.05;
   source=cam.slice();current=index;phase=0
  }
  if(phase<1){
   phase=rm.matches||paused?1:Math.min(1,phase+dt/duration);
   const u=phase*phase*(3-2*phase),dest=poses[index];
   const scale=source[5]*Math.pow(dest[5]/source[5],u);
   const pan=dest[5]<source[5]?1-(1-u)*scale/source[5]:u*scale/dest[5];
   for(let i=0;i<5;i++){
    const target=dest[i]+(i===0?turn:i===1?tilt:0);
    cam[i]=T.MathUtils.lerp(source[i],target,i<2?u:pan)
   }
   cam[5]=scale
  }else{
   cam[0]=T.MathUtils.lerp(cam[0],poses[index][0]+turn,k);
   cam[1]=T.MathUtils.lerp(cam[1],poses[index][1]+tilt,k)
  }
  const wide=Math.log(cam[5]/.98)/Math.log(5.75/.98);
  drift=T.MathUtils.lerp(drift,rm.matches||drag||turn?0:.048*wide*Math.sin(t*.42),k);
  const closeHalf=.5*Math.max(.98/Math.max(1,aspect/1.34),1.09/aspect);
  const wideHalf=.5*Math.max(5.75,6/aspect);
  return closeHalf*Math.pow(wideHalf/closeHalf,wide)
 }
 let lastWidth=0,lastHeight=0;
 function resize(){
  const w=stage.clientWidth,h=stage.clientHeight;
  if(!w||!h||(w===lastWidth&&h===lastHeight))return;
  lastWidth=w;lastHeight=h;aspect=w/h;renderer.setPixelRatio(density(w,h));renderer.setSize(w,h,false);dirty=true
 }
 // Poza ekranem i przy ostatnim skrawku modelu pętla stoi, żeby nie obciążać przewijania i kart usług.
 let running=false,ready=false;
 const pace=matchPace(true,v=>{scale=v;lastWidth=0;resize()},()=>{paused=true;auto=false;status()});
 function runLoop(){
  const next=ready&&inView&&!document.hidden;
  if(next===running)return;
  running=next;last=0;dirty=true;renderer.setAnimationLoop(running?render:null)
 }
 new IntersectionObserver(entries=>{inView=entries.at(-1).intersectionRatio>.12;runLoop()},{threshold:[0,.12,.2]}).observe(stage);
 document.addEventListener('visibilitychange',runLoop);
 resize();new ResizeObserver(resize).observe(stage);
 function rotate(dx,dy){
  turn=T.MathUtils.clamp(turn+dx,-1.7,1.4);tilt=T.MathUtils.clamp(tilt+dy,-.38,.47);
  if(auto){auto=false;status()}dirty=true
 }
 canvas.onpointerdown=e=>{canvas.setPointerCapture(e.pointerId);drag=e};
 canvas.onpointermove=e=>{if(drag){rotate((drag.clientX-e.clientX)*.006,(e.clientY-drag.clientY)*.003);drag=e}};
 canvas.onlostpointercapture=()=>drag=null;
 canvas.tabIndex=0;canvas.setAttribute('aria-label','Model stacji. Obróć strzałkami. Klawisz Home przywraca widok.');
 canvas.onkeydown=e=>{
  let d={ArrowLeft:[-.15,0],ArrowRight:[.15,0],ArrowUp:[0,.09],ArrowDown:[0,-.09],Home:[-turn,-tilt]}[e.key];if(d){e.preventDefault();rotate(...d)}
 };
 function render(now){
  if(document.hidden||!inView)return;
  const dt=last?Math.min(.09,Math.max(0,(now-last)/1000)):0;
  if(!dirty&&(paused||dt<(phase<1?12:pace.gap())/1000)){if(paused)last=now;return;}
  if(last&&!paused&&phase>=1&&!drag)pace.add(now-last);
  last=now;dirty=false;
  if(!paused)t+=dt;
  if(auto){
   const duration=index===3?10:6.8;elapsed+=dt;if(elapsed>=duration)select(index+1,true);
   steps.style.setProperty('--progress',elapsed*100/duration+'%')
  }
  const k=paused||rm.matches?1:1-Math.exp(-dt*4.3);
  function ease(a,b){return Math.abs(b-a)<.0006?b:a+(b-a)*k}
  let old=explode;
  blueprint=ease(blueprint,+(index===1));explode=ease(explode,+(index===2));
  if(old!==explode){
   parts[7].position.set(0,1.12*explode,1.29*explode);
   parts[9].position.set(0,.965*explode,1.29*explode);
   parts[10].position.set(0,.82*explode,1.29*explode);
   parts[11].visible=parts[8].visible=explode<.06;
   renderer.shadowMap.needsUpdate=true;
  }
  trays.visible=explode>.03;
  trays.children.forEach((tray,i)=>tray.position.set(-.83,[1.34,.8,.29][i]+[1.12,.965,.82][i]*explode,-.42+1.29*explode));glass.opacity=.27*explode;rim.opacity=.74*explode;
  edgeMat.opacity=blueprint*.37;outlines.forEach(m=>m.visible=blueprint>.005);
  for(const {m,color,id} of blocks){m.color.copy(color).lerp(id===0?base:blue,blueprint*(id===1?.83:.94))}
  beacon.material.opacity=.6+.35*Math.sin(4*t);led.material.opacity=.62+.29*Math.sin(4*t);
  for(let i=0;i<3;i++){let p=(t*.58+i/3)%1;waves[i].visible=blueprint>.01;waves[i].scale.setScalar(.08+p*.78);waves[i].material.opacity=blueprint*(1-p)*.86}
  flow.forEach(([curve,dot],i)=>dot.position.copy(curve.getPoint((t*.38+i*.48)%1)));
  const half=moveCamera(dt,k);
  const [ang,h,x,y,z]=cam,az=ang+drift,el=T.MathUtils.clamp(h,.08,1.18);
  graphAt(t,index===3||half<2);
  camera.position.set(x+12*Math.sin(az)*Math.cos(el),y+12*Math.sin(el),z+12*Math.cos(az)*Math.cos(el));camera.lookAt(x,y,z);
  Object.assign(camera,{top:half,bottom:-half,left:-half*aspect,right:half*aspect});camera.updateProjectionMatrix();
  renderer.render(scene,camera);
  if(!canvas.isConnected){
   stage.append(canvas);
   $('#poster').hidden=true;
  }
 }
 await yieldToBrowser();
 render(performance.now());
 $('#hint').textContent='Przeciągnij, aby obrócić';
 for(const b of [demo,motion,reset])b.disabled=false;
 canvas.addEventListener('webglcontextlost',()=>{ready=false;runLoop();fallback()});
 ready=true;runLoop()
}
function fallback(){
 document.documentElement.classList.remove('start-scada');
 $('#poster').hidden=false;stage.querySelector('canvas')?.remove();$('#hint').textContent='Widok statyczny · 3D niedostępne';
 for(const b of [motion,reset])b.style.display='none';demo.innerHTML='<b>Od pomiaru do nadzoru</b>'
}
init().catch(e=>{console.error(e);fallback()});
