import {bindPhotoZoom} from './lupka.js?v=92c9ccb4';
// Zdjęcia z archiwalnych galerii APP-System. Współrzędne punktu podano względem pełnego zdjęcia.
const projects=[
 {name:'Pogwizdów',scope:'Automatyka odwiertu gazowego',
  text:'Rozbudowaliśmy program sterownika. Dyspozytorzy w Krasnem widzą wyniki pomiarów i obraz z kamer przy odwiercie.',
  point:[.79,.67],label:'Pomiary w SCADA',photos:[
   ['pogwizdow-3-instalacja.webp','Instalacja przy odwiercie gazowym w Pogwizdowie','Zbiorniki, rurociągi i niebieskie trasy kablowe przy odwiercie gazowym w Pogwizdowie.'],
   ['pogwizdow-3-scada.webp','Podgląd pomiarów z odwiertu w systemie SIMATIC SCADA','Schemat odwiertu i oddzielacza z odczytami ciśnienia i temperatury na ekranie SIMATIC SCADA.'],
   ['pogwizdow-3-sterownik.webp','Moduły sterownika w szafie sterowniczej','Moduły sterownika, listwy zaciskowe i oznaczone przewody w otwartej szafie w Pogwizdowie.'],
   ['pogwizdow-3-rurociag.webp','Rurociąg i armatura przy odwiercie','Dwa manometry i niebieski zawór na żółtym rurociągu przy odwiercie w Pogwizdowie.'],
   ['pogwizdow-3-aparatura.webp','Orurowanie i aparatura na terenie obiektu','Aparatura pomiarowa na rurociągu obok zbiorników instalacji gazowej w Pogwizdowie.'],
   ['pogwizdow-3-monitoring.webp','Podgląd z kamer w dyspozytorni KGZ Krasne','Monitor w dyspozytorni KGZ Krasne z trzema widokami terenu odwiertu z kamer.']
  ]},
 {name:'Wodociągi Białystok',scope:'Sterowanie pompą ciepła',
  text:'Podłączyliśmy zasilanie i sterowanie pompy ciepła o mocy 150 kW. Wykonaliśmy też pomiary elektryczne.',
  point:[.65,.50],label:'Zobacz panel',photos:[
   ['bialystok-wodociagi-rozdzielnica.webp','Rozdzielnica i przycisk przeciwpożarowy w obiekcie wodociągów','Czerwony przycisk przeciwpożarowy obok rozdzielnicy w obiekcie Wodociągów Białystok.'],
   ['bialystok-wodociagi-pompa-ciepla.webp','Ekran sterowania pompą ciepła o mocy 150 kW','Schemat pompy ciepła o mocy 150 kW z temperaturami wody w obiegach grzewczych na panelu sterowania.']
  ]},
 {name:'Blenda',scope:'Przyłącze elektrowni wiatrowej',
  text:'Ułożyliśmy 340 m linii kablowej 20 kV do elektrowni wiatrowej i zmodernizowaliśmy rozdzielnię średniego napięcia.',
  point:[.226,.49],label:'Przyłącze 20 kV',align:0,photos:[
   ['blenda-elektrownia-wiatrowa.webp','Prace przy elektrowni wiatrowej w Blendzie','Wykop przy turbinie wiatrowej i dźwigi podczas montażu wieży w Blendzie.'],
   ['blenda-przylacze-kablowe.webp','Roboty ziemne na trasie przyłącza kablowego','Koparka przy fundamencie turbiny i wykop pod przyłącze kablowe w Blendzie.'],
   ['blenda-rozdzielnia.webp','Prace wewnątrz rozdzielni średniego napięcia','Monter przy otwartym polu rozdzielni średniego napięcia w elektrowni w Blendzie.']
  ]},
 {name:'Kłaj',scope:'Telemetria stacji gazowej',
  text:'Podłączyliśmy czujniki i przetworniki ciśnienia do nowej szafy sterowniczej. Uruchomiliśmy telemetrię stacji.',
  point:[.58,.61],label:'Zobacz szafę',photos:[
   ['klaj-stacja-gazowa.webp','Stacja redukcyjno-pomiarowa gazu w Kłaju','Dwa równoległe ciągi żółtych rurociągów z reduktorami ciśnienia na stacji gazowej w Kłaju.'],
   ['klaj-szafa-akp.webp','Wnętrze szafy z aparaturą kontrolno-pomiarową','Aparatura kontrolno-pomiarowa i niebieskie wiązki przewodów w szafie stacji w Kłaju.'],
   ['klaj-armatura.webp','Przewody i armatura wewnątrz stacji','Armatura i przewody pomiarowe na rurociągach wewnątrz stacji w Kłaju.'],
   ['klaj-zlacze-elektryczne.webp','Złącze elektryczne w ogrodzeniu stacji','Otwarta szafka złącza elektrycznego przy ogrodzeniu stacji gazowej w Kłaju.']
  ]}
];
const root=document.querySelector('#realizacje');
const el=s=>root.querySelector(s);
const photos=el('.work-photos'),open=el('.work-open'),spot=el('.work-spot'),list=el('.work-list');
const dialog=document.querySelector('#work-viewer'),frame=dialog.querySelector('.viewer-frame');
let current=0,slide=0,hoverTimer,visible=false;
const arrows=['M20 12H4m7-7-7 7 7 7','M4 12h16m-7-7 7 7-7 7'];
const svg=d=>'<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+d+'"/></svg>';
const number=n=>String(n).padStart(2,'0');
const src=name=>'zdjecia/realizacje/'+name;
// Pierwsze zdjęcie pozostaje w HTML. Pozostałe przygotuj przed dojściem do galerii.
const extraPhotos=photos.querySelector('template');
const images=[photos.querySelector('img'),...extraPhotos.content.querySelectorAll('img')];
function prepareCovers(){
 if(extraPhotos.isConnected)extraPhotos.replaceWith(extraPhotos.content);
}
const nearPhotos=new IntersectionObserver(entries=>{const entry=entries.at(-1);
 if(!entry.isIntersecting)return;
 nearPhotos.disconnect();
 prepareCovers();
},{rootMargin:'800px 0px'});
nearPhotos.observe(photos);
const covers=projects.map((p,i)=>{
 const img=images[i];
 img.style.objectPosition='50% '+((p.align??.5)*100)+'%';
 img.onload=()=>{if(i===current)positionPoint()};
 const row=document.createElement('button');
 row.type='button';
 row.setAttribute('aria-haspopup','dialog');
 row.innerHTML='<b aria-hidden="true">'+number(i+1)+'</b><span><strong>'+p.name+'</strong><small>'+p.scope+'</small></span>'+svg('M5 19 19 5M6 5h13v13');
 row.addEventListener('pointerenter',e=>{
  if(e.pointerType!=='mouse'||dialog.open)return;
  clearTimeout(hoverTimer);
  hoverTimer=setTimeout(()=>choose(i),130);
 });
 row.onpointerleave=()=>clearTimeout(hoverTimer);
 row.onfocus=()=>{if(row.matches(':focus-visible'))choose(i)};
 row.onclick=()=>{choose(i);show(0)};
 row.onkeydown=e=>{
  const dir={ArrowUp:-1,ArrowDown:1,ArrowLeft:-1,ArrowRight:1}[e.key];
  if(!dir)return;
  e.preventDefault();
  const next=(i+dir+projects.length)%projects.length;
  choose(next);list.children[next].focus();
 };
 list.append(row);
 return img;
});
// Utrzymaj punkt na aparaturze przy zmianie proporcji i przycięciu zdjęcia.
function positionPoint(){
 const img=covers[current],p=projects[current];
 if(!img.naturalWidth||!img.clientWidth){spot.hidden=true;return}
 const w=img.clientWidth,h=img.clientHeight;
 const scale=Math.max(w/img.naturalWidth,h/img.naturalHeight);
 const px=w*.5+(p.point[0]-.5)*scale*img.naturalWidth;
 const a=p.align??.5,py=h*a+(p.point[1]-a)*scale*img.naturalHeight;
 spot.hidden=false;
 spot.classList.toggle('left',px>w*.5);
 spot.style.left=px+'px';spot.style.top=py+'px';
 const label=spot.querySelector('span').getBoundingClientRect();
 const box=photos.getBoundingClientRect();
 if(label.left<box.left+3||label.right>box.right-3||label.top<box.top+3||px<14||px>w-14)spot.hidden=true;
}
function drawPoint(){
 root.classList.remove('work-scan');
 positionPoint();
 if(visible)root.classList.add('work-scan');
}
function choose(index,initial=false){
 clearTimeout(hoverTimer);
 const i=(index+projects.length)%projects.length;
 if(i===current&&!initial)return;
 current=i;
 const p=projects[i];
 if(!initial){prepareCovers();covers[i].loading='eager'}
 covers.forEach((img,j)=>{
  img.classList.toggle('current',j===i);
  img.setAttribute('aria-hidden',String(j!==i));
  list.children[j].setAttribute('aria-pressed',j===i);
 });
 el('.work-summary strong').textContent=p.name;
 el('.work-summary p').textContent=p.text;
 el('.work-gallery span').textContent='Otwórz galerię ('+p.photos.length+')';
 open.setAttribute('aria-label','Otwórz galerię ('+p.photos.length+'), '+p.name);
 el('.work-counter').textContent=number(i+1)+' / '+number(projects.length);
 spot.querySelector('span').textContent=p.label;
 spot.setAttribute('aria-label',p.label+', otwórz zdjęcie w galerii');
 drawPoint();
}
function renderSlide(n){
 const p=projects[current],count=p.photos.length;
 slide=(n+count)%count;
 const [name,caption,alt]=p.photos[slide];
 const img=frame.querySelector('img')||new Image();
 img.draggable=false;img.alt=alt;img.src=src(name);
 if(!img.isConnected)frame.append(img);
 dialog.querySelector('.viewer-bottom span').textContent=number(slide+1)+' / '+number(count);
 dialog.querySelector('.viewer-bottom p').textContent=caption;
}
function show(n){
 clearTimeout(hoverTimer);
 dialog.querySelector('h2').textContent=projects[current].name;
 renderSlide(n);
 dialog.showModal();
}
open.onclick=()=>show(0);
spot.onclick=()=>show(1);
bindPhotoZoom(dialog,frame,dialog.querySelector('.photo-zoom'));
dialog.querySelector('[autofocus]').onclick=()=>dialog.close();
dialog.onkeydown=e=>{
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){
  e.preventDefault();renderSlide(slide+(e.key==='ArrowRight'?1:-1));
 }
};
function navigation(area,change){
 area.querySelectorAll('button').forEach((b,i)=>{
  b.innerHTML=svg(arrows[i]);b.onclick=()=>change(i?1:-1);
 });
}
navigation(el('.work-touch'),d=>choose(current+d));
navigation(dialog.querySelector('.viewer-bottom'),d=>renderSlide(slide+d));
function swipe(area,change){
 let start,suppressClick=false;
 area.addEventListener('pointerdown',e=>{
  suppressClick=false;
  start=e.isPrimary&&e.pointerType!=='mouse'&&!dialog.classList.contains('enlarged')?[e.clientX,e.clientY,e.timeStamp]:null;
 });
 area.addEventListener('pointercancel',()=>start=null);
 area.addEventListener('pointerup',e=>{
  if(!start)return;
  const dx=e.clientX-start[0],dy=e.clientY-start[1];
  const duration=e.timeStamp-start[2];
  start=null;
  if(Math.abs(dx)>Math.max(40,1.4*Math.abs(dy))){
   suppressClick=true;change(dx<0?1:-1);
  }else if(area===el('.work-stage')){
   // Po szybkim przesunięciu przeglądarka może pominąć click przy następnym dotknięciu.
   suppressClick=true;
   const target=e.target.closest('button');
   if(target&&Math.hypot(dx,dy)<12&&duration<600){
    target.focus({preventScroll:true});
    target.click();
   }
  }
 });
 area.addEventListener('click',e=>{
  if(suppressClick&&e.detail){e.preventDefault();e.stopPropagation();suppressClick=false}
 },true);
}
swipe(el('.work-stage'),d=>choose(current+d));
swipe(frame,d=>renderSlide(slide+d));
choose(0,true);
new ResizeObserver(positionPoint).observe(photos);

new IntersectionObserver(entries=>{const entry=entries.at(-1);
 // Start po odsłonięciu zdjęcia. Dopiero pełne wyjście z kadru pozwala powtórzyć efekt.
 const inView=visible?entry.isIntersecting:entry.intersectionRatio>=.45;
 if(visible===inView)return;
 visible=inView;
 drawPoint();
},{threshold:[0,.45]}).observe(photos);
