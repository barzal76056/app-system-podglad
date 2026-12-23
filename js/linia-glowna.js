import {$,$$,still,clamp,ease,telefon,svgEl} from './linia-narzedzia.js?v=96c776c7';
/* linia: jedna linia prowadzi spod kart usług przez kolejne sekcje do biura. Bez bibliotek.
   Wybór na liście łączy się linią z obrazem. Ciężkie dane powstają dopiero w pobliżu sekcji. */
const icon=d=>`<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
/* Jedna pętla dla wszystkich efektów: 30 klatek i całkowity postój, gdy nic się nie dzieje. */
const zadania=new Map();let raf=0,ostatnia=0;
function petla(now){raf=0;if(now-ostatnia>=30){const dt=Math.min(80,now-ostatnia);ostatnia=now;for(const [id,f] of zadania)if(f(dt)===false)zadania.delete(id)}if(zadania.size)raf=requestAnimationFrame(petla)}
function ruch(id,f){zadania.set(id,f);if(!raf){ostatnia=performance.now()-33;raf=requestAnimationFrame(petla)}}

/* Pole kropek w jednym buforze pikseli */
class Pole{
 constructor(canvas){this.c=canvas;this.g=canvas.getContext('2d')}
 rozmiar(skala=1.6){const b=this.c.getBoundingClientRect();if(!b.width)return false;this.d=Math.min(devicePixelRatio||1,b.width<460?2:skala);
  this.w=b.width;this.h=b.height;this.c.width=Math.round(b.width*this.d);this.c.height=Math.round(b.height*this.d);
  this.im=this.g.createImageData(this.c.width,this.c.height);this.px=this.im.data;return true}
 czysc(){this.px.fill(0)}
 kropka(x,y,r,R,G,B,A){const d=this.d,W=this.c.width,H=this.c.height,px=this.px;x=x*d-.5;y=y*d-.5;r*=d;const o=r+.5,inn=r>.5?(r-.5)*(r-.5):0,ar=r<.5?r*2:1;
  const x0=Math.max(0,Math.ceil(x-o)),x1=Math.min(W-1,Math.floor(x+o)),y0=Math.max(0,Math.ceil(y-o)),y1=Math.min(H-1,Math.floor(y+o));
  for(let j=y0;j<=y1;j++){const dy=(j-y)*(j-y);for(let i=x0,q=(j*W+x0)*4;i<=x1;i++,q+=4){const e=dy+(i-x)*(i-x);let a=A;if(e>inn){const k=o-Math.sqrt(e);if(k<=0)continue;a*=Math.min(1,k)*ar}
   a*=255;if(a>px[q+3]){px[q]=R;px[q+1]=G;px[q+2]=B;px[q+3]=a}}}}
 pokaz(){this.g.putImageData(this.im,0,0)}
}
/* Kolor na jasnym tle: sila = od bladego do petrolu, zar = od petrolu do turkusu */
const BL=[150,186,186],PE=[0,95,96],TU=[24,184,158];
const ton=(s,z)=>{s=clamp(s);z=clamp(z);return[0,1,2].map(i=>{const v=BL[i]+(PE[i]-BL[i])*s;return v+(TU[i]-v)*z})};

/* ───────── 1. Mapa, która rośnie razem z listą prac ───────── */
const mapa=(()=>{
 // t = telemetria i automatyka, e = instalacje elektryczne. Podział wyprowadzony z opisów, do potwierdzenia.
 const stale=[
  ["Białystok",494.9,154.7,"Zasilanie i sterowanie pompą ciepła o mocy 150 kW w wodociągach.","te"],
  ["Warszawa",394.4,225.8,"Okresowe przeglądy elektryczne dla spółdzielni mieszkaniowej.","e"],
  ["Zągoty",333.1,191.1,"Automatyka, instalacje elektryczne i pomiary na stacji gazowej.","te"],
  ["Lidzbark Warmiński",370.5,75.7,"Rozbudowa stacji gazowej, w tym rozdzielnie i telemetria.","te"],
  ["Srokowo",413.8,69.4,"Montaż szaf aparatury kontrolno-pomiarowej na stacji gazowej.","t"],
  ["Ełk",454,100.2,"Nadzór nad ogrzewaniem budynku prokuratury w systemie SCADA.","t"],
  ["Suwałki",479.4,78.1,"Zasilanie pompy ciepła o mocy 193,4 kW w szpitalu wojewódzkim.","e"],
  ["Mielnik",492.7,217.9,"Przebudowa układów pomiarowych i telemetrii na stacji gazowej.","t"],
  ["Jarosław",483.7,400.4,"Instalacja elektryczna i odgromowa oraz sterownik z panelem operatora.","te"],
  ["Sędziszów Małopolski",433.8,396.5,"Dwie drogi transmisji danych i zasilanie stacji pomiarowej.","te"],
  ["Łętowice",390.9,403.6,"Instalacje elektryczne, oświetlenie i aparatura pomiarowa przy odwiertach.","te"],
  ["Kłaj",363,403.6,"Detekcja gazu i zdalny nadzór nad stacją w systemie TelWIN SCADA.","t"]
 ];
 let kraj;const wKraju=(x,y)=>{let r=false;for(let i=0,j=kraj.length-1;i<kraj.length;j=i++){const[a,b]=kraj[i],[c,d]=kraj[j];if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)r=!r}return r};
 const S=6.25,N=96,M=80,siatka=[];let idx,ILE=0,cel,moc,trasa,celT,zapal;
 const fig=$('.mapa');
 const ruchB=document.createElement('button');ruchB.type='button';ruchB.className='mapa-ruch';$('.mapa-filtry',fig).append(ruchB);
 const pole=new Pole($('canvas',fig)),area=$('.mapa-pole',fig),et=$('.mapa-etykieta',fig),podpis=$('.mapa-podpis p',fig);
 const sites=stale;let filtr='',akt=1,pins=[],drogi=[],fale=[],puls=null,start=-1,zegarek=0,auto=true,widac=false,pauza=false,zegar=0,reczne=0;
 const pokazany=s=>!filtr||s[4].includes(filtr);
 const kom=(x,y)=>[clamp(Math.round(x/S-.5),0,N-1),clamp(Math.round(y/S-.5),0,M-1)];
 // Droga po kropkach: najpierw skos, potem prosta. Omija nierówności granicy.
 function droga(a,b){let[i,j]=kom(a[1],a[2]);const[k,l]=kom(b[1],b[2]),out=[];for(let n=0;n<200;n++){if(idx[j*N+i]>=0)out.push(idx[j*N+i]);if(i===k&&j===l)break;const dx=k-i,dy=l-j;
   if(Math.abs(dx)>Math.abs(dy)){i+=Math.sign(dx)}else if(Math.abs(dy)>Math.abs(dx)){j+=Math.sign(dy)}else{i+=Math.sign(dx);j+=Math.sign(dy)}}return out}
 // Sieć: każda miejscowość dołącza do najbliższej już połączonej, jak kolejne stacje w telemetrii.
 function siec(){const w=[0],r=sites.map((_,i)=>i).slice(1);drogi=sites.map(()=>[]);const cala=sites.map(()=>[]);cala[0]=droga(sites[0],sites[0]);
  while(r.length){let naj=1e9,A=0,B=0;for(const a of w)for(const b of r){const d=Math.hypot(sites[a][1]-sites[b][1],sites[a][2]-sites[b][2])+cala[a].length*1.1;if(d<naj){naj=d;A=a;B=b}}
   drogi[B]=droga(sites[A],sites[B]);cala[B]=cala[A].concat(drogi[B]);w.push(B);r.splice(r.indexOf(B),1)}
  drogi.pelne=cala}
 function cele(){cel.fill(0);celT.fill(0);
  sites.forEach((s,n)=>{if(!pokazany(s))return;for(let i=0;i<ILE;i++){const dx=siatka[i][0]-s[1],dy=siatka[i][1]-s[2],q=dx*dx+dy*dy;if(q<9000)cel[i]=Math.max(cel[i],Math.exp(-q/(n?1500:3000))*(n?.85:1))}
   if(n)for(const i of drogi.pelne[n])celT[i]=1})}
 function budujPiny(){pins.forEach(p=>p.remove());pins=sites.map((s,i)=>{const b=document.createElement('button');b.type='button';b.className='pin'+(i?'':' baza-firmy');b.style.left=s[1]/6+'%';b.style.top=s[2]/5+'%';
   b.setAttribute('aria-label',s[0]+(i?'':', siedziba firmy')+'. '+s[3]);if(!i)b.innerHTML='<span>Białystok</span>';
   b.onpointerenter=e=>{if(e.pointerType==='mouse'&&i!==akt)recznie(i)};b.onclick=()=>{recznie(i);pokazOpis()};
   b.onkeydown=e=>{const d={ArrowLeft:-1,ArrowUp:-1,ArrowRight:1,ArrowDown:1}[e.key];if(d){e.preventDefault();krok(d);pins[akt].focus({preventScroll:true})}};
   area.append(b);return b})}
 function opis(){const s=sites[akt];$('strong',podpis).textContent=s[0];$('span',podpis).textContent=s[3];
  pins.forEach((p,i)=>{p.setAttribute('aria-pressed',i===akt);p.tabIndex=i===akt?0:-1;p.classList.toggle('zgaszony',i>0&&!pokazany(sites[i]))});
  $$('[data-f]',fig).forEach(b=>b.setAttribute('aria-pressed',b.dataset.f===filtr))}
 // Na małym ekranie opis bywa pod krawędzią. Po dotknięciu punktu dosuwamy go do widoku.
 function pokazOpis(){const d=podpis.getBoundingClientRect().bottom+20-innerHeight;if(d>0)scrollBy({top:d,behavior:still.matches?'instant':'smooth'})}
 function etykieta(){const s=sites[akt];et.classList.remove('jest');if(!akt)return;et.textContent=s[0];const w=area.clientWidth||600,szer=et.offsetWidth/2+4;et.style.left=clamp(s[1]/600*w,szer,w-szer)+'px';et.style.top=s[2]/5+'%';
  // Podpis schodzi pod punkt, gdy nad nim zasłoniłby nazwę Białegostoku.
  const q=$('span',pins[0]).getBoundingClientRect(),o=area.getBoundingClientRect(),ex=parseFloat(et.style.left)+o.left,ey=s[2]/500*o.height+o.top-18;
  et.classList.toggle('pod',ex+szer>q.left-4&&ex-szer<q.right+4&&ey>q.top-4&&ey-et.offsetHeight<q.bottom+4)}
 function wybierz(i){gotuj();akt=i;opis();etykieta();zegar=0;
  if(still.matches||start<0||pauza&&!reczne){et.classList.add('jest');fale=[];puls=null;if(start>=0||still.matches)rysuj();return}
  fale=fale.filter(f=>f.r>200);if(akt)puls={d:drogi.pelne[akt],p:0};else fale.push({x:sites[0][1],y:sites[0][2],t:0,r:170});
  fala()}
 const krok=d=>{let i=akt;do i=(i+d+sites.length)%sites.length;while(!pokazany(sites[i]));recznie(i)};
 function recznie(i){reczne=1;auto=false;podpis.setAttribute('aria-live','polite');stanRuchu();wybierz(i)}
 function rysuj(){if(!pole.px)return;pole.czysc();const k=pole.w/600,na=still.matches;
  const hot=new Map();if(puls){const n=puls.d.length;for(let q=0;q<14;q++){const c=Math.floor(puls.p*n)-q;if(c>=0&&c<n)hot.set(puls.d[c],1-q/14)}}
  const aktyw=akt?new Set(drogi.pelne[akt].slice(0,puls?Math.floor(puls.p*drogi.pelne[akt].length):undefined)):null;
  for(let i=0;i<ILE;i++){const[x,y]=siatka[i];let z=0,f=0;
   for(const w of fale){const d=Math.hypot(x-w.x,y-w.y),q=(d-w.t*w.v)/w.s;if(q>-2.6&&q<2.6)f+=Math.exp(-q*q)*(1-clamp(d/w.r))*w.m}
   const jest=na?1:clamp(zapal[i]);let s=moc[i]*jest,r=.95+s*1.15+f*1.25,sila=.16+s*.62;
   const t=trasa[i]*jest;if(t>.02){r=Math.max(r,.95+t*1.05);sila=Math.max(sila,.5*t+.16)}
   if(aktyw&&aktyw.has(i)){r=Math.max(r,2.35);sila=1}
   z=f*.95;const h=hot.get(i);if(h){r=Math.max(r,2.4+h*1.1);z=Math.max(z,h);sila=1}
   const c=ton(sila+f*.5,z);pole.kropka(x*k,y*k,Math.min(r,3.25)*k*.98,c[0],c[1],c[2],.5+.5*Math.min(1,sila+f))}
  pole.pokaz()}
 function fala(){ruch('mapa',dt=>{if(!widac)return false;const s=dt/1000;let zyje=false;
   if(start>=0&&start<2.6){start+=s;zyje=true;for(let i=0;i<ILE;i++)if(zapal[i]<1){const d=Math.hypot(siatka[i][0]-sites[0][1],siatka[i][1]-sites[0][2]);zapal[i]=clamp((start*250-d)/60)}}
   for(let i=0;i<ILE;i++){const a=cel[i]-moc[i],b=celT[i]-trasa[i];if(a>.004||a<-.004){moc[i]+=a*.16;zyje=true}else moc[i]=cel[i];if(b>.004||b<-.004){trasa[i]+=b*.16;zyje=true}else trasa[i]=celT[i]}
   for(const f of fale){f.t+=s;f.v??=170;f.s??=17;f.m??=.9}
   fale=fale.filter(f=>f.t*f.v<f.r+45);
   if(puls){puls.p+=s/(.55+puls.d.length*.0135);if(puls.p>=1){const q=sites[akt];puls=null;fale.push({x:q[1],y:q[2],t:0,r:105,v:105,s:12,m:1});et.classList.add('jest')}}
   rysuj();return zyje||puls||fale.length>0})}
 // Kolejna miejscowość co kilka sekund, tylko gdy mapa jest na ekranie i nikt jej nie używa.
 function kolejna(){if(!auto||pauza||still.matches||document.hidden||start<2||puls||++zegar<5)return;let i=akt;do i=(i+5)%sites.length;while(!pokazany(sites[i])||i===0||i===akt);wybierz(i)}
 function stanRuchu(){ruchB.innerHTML=(pauza||!auto?icon('M7 4v16l13-8Z')+'<span>Wznów ruch</span>':icon('M8 5v14M16 5v14')+'<span>Wstrzymaj ruch</span>');ruchB.hidden=still.matches}
 ruchB.onclick=()=>{const stoi=pauza||!auto;pauza=!stoi;auto=stoi;reczne=0;zegar=4;podpis.setAttribute('aria-live','off');stanRuchu()};
 $$('[data-f]',fig).forEach(b=>b.onclick=()=>{gotuj();filtr=b.dataset.f;cele();if(!pokazany(sites[akt])||!akt)akt=sites.findIndex((s,i)=>i&&pokazany(s));opis();if(still.matches){moc.set(cel);trasa.set(celT);etykieta();et.classList.add('jest');rysuj();return}
  etykieta();puls=null;fale=[{x:sites[0][1],y:sites[0][2],t:0,r:620,v:430,s:26,m:.85}];puls={d:drogi.pelne[akt],p:0};fala()});
 const[p1,p2]=$$('.mapa-podpis button',fig);p1.onclick=()=>krok(-1);p2.onclick=()=>krok(1);
 function przygotuj(){if(!pole.rozmiar())return;rysuj();etykieta();if(start>=2||still.matches)et.classList.add('jest')}
 function zapalMape(){if(start>=0||still.matches)return;gotuj();start=0;fale=[{x:sites[0][1],y:sites[0][2],t:0,r:640,v:250,s:24,m:1}];zapal.fill(0);setTimeout(()=>{if(auto)wybierz(1)},1500);fala()}
 // Siatka kropek i sieć tras. Liczone raz, dopiero w pobliżu mapy.
 function gotuj(){if(ILE)return;kraj=$('.obrys',fig).getAttribute('points').trim().split(/\s+/).map(p=>p.split(',').map(Number));idx=new Int32Array(N*M).fill(-1);
  for(let j=0;j<M;j++)for(let i=0;i<N;i++){const x=(i+.5)*S,y=(j+.5)*S;if(wKraju(x,y)){idx[j*N+i]=siatka.length;siatka.push([x,y])}}
  ILE=siatka.length;[cel,moc,trasa,celT,zapal]=Array.from({length:5},()=>new Float32Array(ILE));zapal.fill(-1);
  siec();cele();moc.set(cel);trasa.set(celT);fig.classList.add('gotowa');new ResizeObserver(przygotuj).observe(area)}
 budujPiny();opis();stanRuchu();
 new IntersectionObserver((a,o)=>{if(a.at(-1).isIntersecting){o.disconnect();gotuj()}},{rootMargin:'700px'}).observe(area);
 new IntersectionObserver(a=>{widac=a.at(-1).isIntersecting;clearInterval(zegarek);if(widac){if(start>=0)fala();zegarek=setInterval(kolejna,600)}},{threshold:.15}).observe(area);
 still.addEventListener('change',()=>{stanRuchu();if(!ILE)return;if(still.matches){puls=null;fale=[];moc.set(cel);trasa.set(celT);et.classList.add('jest')}else{start=3;zapal.fill(1)}rysuj()});
 // Zapas, gdy ktoś wejdzie prosto do sekcji i linia nie zdąży dojść.
 new IntersectionObserver((a,o)=>{if(a.at(-1).isIntersecting){o.disconnect();setTimeout(zapalMape,1900)}},{threshold:.35}).observe(area);
 return{fig,area,zapal:zapalMape,stoi:()=>pauza,wezel:()=>pins[0].getBoundingClientRect()};
})();

/* ───────── 2. Realizacje ───────── */
/* Podkreślenie wybranego wiersza i odejście do obrazu to jedna ścieżka: ta sama grubość, kolor i ruch.
   Przy zmianie wyboru linia płynnie przesuwa się do nowego wiersza, zamiast rysować się od nowa. */
function polaczenie(wrap,list,obraz){
 const s=svgEl('svg',{class:'szyna','aria-hidden':'true'}),p=svgEl('path',{class:'tor'}),i=svgEl('path',{class:'iskra',pathLength:1}),k=svgEl('circle',{r:4});s.append(p,i,k);wrap.append(s);
 const px=v=>Math.round(v);let jest=null,widac=false,zPrawej=false;
 function cel(){const o=wrap.getBoundingClientRect(),r=$('[aria-pressed=true]',list),l=list.getBoundingClientRect(),q=obraz.getBoundingClientRect();if(!r||!l.width)return null;
  const y1=px(r.getBoundingClientRect().top-o.top)+1,srodek=px(q.top+q.height/2-o.top)+1;zPrawej=l.left>q.left;
  // Jedno stałe gniazdo w połowie obrazu. Gdy wiersz leży prawie na tej wysokości, linia biegnie prosto.
  return{x0:(zPrawej?l.right:l.left)-o.left,x1:(zPrawej?l.left:l.right)-o.left,x2:(zPrawej?q.right:q.left)-o.left,y1,y2:Math.abs(srodek-y1)<24?y1:srodek}}
 function rysuj(c){const m=px((c.x1+c.x2)/2),z=c.x2>c.x0?1:-1,dy=c.y2-c.y1,v=Math.sign(dy),r=Math.min(12,Math.abs(dy)/2);
  const d=`M${c.x0} ${c.y1}`+(Math.abs(dy)<.6?`H${c.x2}`:`H${m-z*r}Q${m} ${c.y1} ${m} ${c.y1+v*r}V${c.y2-v*r}Q${m} ${c.y2} ${m+z*r} ${c.y2}H${c.x2}`);
  p.setAttribute('d',d);i.setAttribute('d',d);k.setAttribute('cx',c.x2);k.setAttribute('cy',c.y2);jest=c}
 function ustaw(){if(telefon())return;const c=cel();if(c)rysuj(c)}
 function pokaz(){if(widac)return;widac=true;s.classList.add('jest');ustaw();if(still.matches||telefon())return;
  p.setAttribute('pathLength',1);p.style.strokeDasharray='1 1';p.animate([{strokeDashoffset:1},{strokeDashoffset:0}],{duration:900,easing:'cubic-bezier(.4,.1,.3,1)'}).finished.then(()=>{p.style.strokeDasharray='';p.removeAttribute('pathLength')},()=>{});
  k.animate([{opacity:0},{opacity:0,offset:.8},{opacity:1}],{duration:1000})}
 function przesun(){if(telefon())return;if(still.matches||!jest||!widac){ustaw();return}
  const od=jest;let t0=0;const krok=now=>{if(krok!==biezacy)return;t0||=now;const ms=now-t0,q=clamp(ms/680),e=ease((ms-130)/330),c=cel();if(!c)return;
   // Kreska chowa się z wiersza, zjeżdża w odstępie obok listy i wysuwa się w nowym wierszu. Nie przecina tekstu.
   const wysun=ms<330?1-ease(ms/200):ease((ms-380)/300),bok=c.x1+(c.x2-c.x1)*.12;
   // Cel odczytujemy w każdej klatce, bo wiersze w referencjach zmieniają wysokość.
   rysuj({...c,x0:bok+(c.x0-bok)*wysun,y1:od.y1+(c.y1-od.y1)*e,y2:od.y2+(c.y2-od.y2)*e});if(q<1)requestAnimationFrame(krok);else{rysuj(c);
    i.style.strokeDasharray='.16 2';i.animate([{visibility:'visible',strokeDashoffset:.16,opacity:0},{opacity:.9,offset:.25},{opacity:.9,offset:.75},{visibility:'visible',strokeDashoffset:-1,opacity:0}],{duration:900,easing:'ease-in-out'})}};
  biezacy=krok;requestAnimationFrame(krok)}
 let biezacy=null;
 new MutationObserver(przesun).observe(list,{subtree:true,attributes:true,attributeFilter:['aria-pressed']});
 new ResizeObserver(()=>{if(!biezacy||jest===null)ustaw();else setTimeout(ustaw,720)}).observe(wrap);
 new IntersectionObserver((a,o)=>{if(a.at(-1).intersectionRatio>=.35){o.disconnect();pokaz()}},{threshold:[0,.35]}).observe(obraz);
 return{gniazdo:()=>jest?jest.y2+wrap.getBoundingClientRect().top-obraz.getBoundingClientRect().top:0}
}
/* Zmiana zdjęcia to spokojne przenikanie w CSS, bez kropek i bez ruchu kadru. */
polaczenie($('.showcase'),$('.work-list'),$('.work-stage'));

/* ───────── 3. Referencje: list kładzie się na polu kropek ───────── */
{
 const desk=$('.ref-desk'),wrap=$('.refs'),list=$('.ref-list'),c=document.createElement('canvas');c.className='rt';c.setAttribute('aria-hidden','true');desk.prepend(c);
 const pole=new Pole(c),lacze=polaczenie(wrap,list,desk);let fale=[],ukl=0;
 function rysuj(){if(!pole.px)return;pole.czysc();const P=7;for(let y=P/2;y<pole.h;y+=P)for(let x=P/2;x<pole.w;x+=P){let f=0;for(const w of fale){const d=Math.hypot(x-w.x,y-w.y),q=(d-w.t*w.v)/w.s;if(q>-2.6&&q<2.6)f+=Math.exp(-q*q)*(1-clamp(d/w.r))}
   const k=ton(.12+f*.7,f*.85);pole.kropka(x,y,1.2+f*1.75,k[0],k[1],k[2],.55+.45*Math.min(1,f))}pole.pokaz()}
 function fala(x,y,v=430,s=30){if(still.matches||!pole.px)return;fale.push({x,y,t:0,v,s,r:pole.w*1.15});ruch('biurko',dt=>{fale.forEach(f=>f.t+=dt/1000);fale=fale.filter(f=>f.t*f.v<f.r+60);rysuj();return fale.length>0})}
 function polacz(){clearTimeout(ukl);ukl=setTimeout(()=>telefon()?fala(pole.w/2,pole.h/2):fala(0,lacze.gniazdo()),still.matches?0:820)}
 new MutationObserver(polacz).observe(list,{subtree:true,attributes:true,attributeFilter:['aria-pressed']});
 $$('.ref-nav button').forEach(b=>b.addEventListener('click',()=>setTimeout(()=>fala(pole.w/2,pole.h/2,380,24),230)));
 new IntersectionObserver((a,o)=>{if(!a.at(-1).isIntersecting)return;o.disconnect();new ResizeObserver(()=>{if(pole.rozmiar(1.5)){rysuj();desk.classList.add('kropki')}}).observe(desk)},{rootMargin:'700px'}).observe(desk);
 new IntersectionObserver((a,o)=>{if(a.at(-1).intersectionRatio>=.4){o.disconnect();polacz()}},{threshold:[0,.4]}).observe(desk);
}

/* ───────── 4. Kontakt: linia dochodzi do biura, wokół zapalają się ulice ───────── */
const plan=$('.ct-plan'),ulica=$('.plan-korczaka');let biuroStoi=false;
if(!still.matches){plan.style.clipPath='circle(0% at 50% 50%)';$('.ct-marker').style.opacity=.25}
function biuro(){if(biuroStoi)return;biuroStoi=true;plan.style.clipPath='';const m=$('.ct-marker');m.style.opacity='';if(still.matches)return;m.animate([{opacity:.25},{opacity:1}],300);
 plan.animate([{clipPath:'circle(0% at 50% 50%)'},{clipPath:'circle(78% at 50% 50%)'}],{duration:1500,easing:'cubic-bezier(.25,.6,.3,1)'});
 const n=ulica.getTotalLength();ulica.animate([{strokeDasharray:`0 ${n}`},{strokeDasharray:`${n} 0`}],{duration:1300,delay:250,fill:'backwards',easing:'cubic-bezier(.36,.1,.56,.94)'})}

/* ───────── Linia między sekcjami ───────── */
const linie=document.createElement('div');linie.className='linie';linie.setAttribute('aria-hidden','true');document.body.append(linie);
const JASNA='#57d6bc',CIEMNA='#005f60';let trasy=[];const gotowe=new Set();
function ulozLinie(){
 linie.replaceChildren();trasy.forEach(t=>t.io?.disconnect());trasy=[];
 const poz=e=>{const b=e.getBoundingClientRect();return{l:b.left+scrollX,r:b.right+scrollX,t:b.top+scrollY,b:b.bottom+scrollY,w:b.width,h:b.height,x:b.left+scrollX+b.width/2,y:b.top+scrollY+b.height/2}};
 const sek=s=>poz($(s)),lewo=sel=>poz($(sel)).l+.75,karty=$$('.sv-card').map(poz),R=14;
 const doNadtytulu=(sel,x=lewo(sel))=>{const y=Math.round(poz($(sel)).y);return[`V${y-R}Q${x} ${y} ${x+R} ${y}h1`,y,x]};
 const spis=[];
 if(telefon()){const[k,y,l]=doNadtytulu('#o-firmie .company-name'),wprost=l-karty[1].l>12,x=wprost?l:karty[1].l+24,a=sek('#o-firmie').t+22,r=Math.min(10,(x-l)/2);
  spis.push({id:'firma',d:[`M${x} ${karty[1].b}`+(wprost?'':`V${a-r}Q${x} ${a} ${x-r} ${a}H${l+r}Q${l} ${a} ${l} ${a+r}`)+k],gr:sek('#o-firmie').t,od:JASNA,do:CIEMNA,y})}
 else{const[a,b]=karty,m=(a.r+b.l)/2,j=a.b+30,k=16,q=mapa.wezel(),bx=q.left+scrollX+q.width/2,by=q.top+scrollY+q.height/2-q.height*.42,ty=sek('#o-firmie').t+Math.min(54,(poz(mapa.area).t-sek('#o-firmie').t)*.55);
  const wsp=`Q${m} ${j} ${m} ${j+k}V${ty-k}Q${m} ${ty} ${m+k} ${ty}H${bx-k}Q${bx} ${ty} ${bx} ${ty+k}V${by}`;
  spis.push({id:'firma',d:[`M${a.x} ${a.b}V${j-k}Q${a.x} ${j} ${a.x+k} ${j}H${m-k}${wsp}`,`M${b.x} ${b.b}V${j-k}Q${b.x} ${j} ${b.x-k} ${j}H${m+k}Q${m} ${j} ${m} ${j+k}`],gr:sek('#o-firmie').t,od:JASNA,do:CIEMNA,y:ty,koniec:mapa.zapal,ms:1500})}
 {const[k,y,x]=doNadtytulu('#realizacje .company-name'),s=telefon()?poz(mapa.fig).b+8:poz($('.company-data')).b+20;spis.push({id:'prace',d:[`M${x} ${s}${k}`],gr:sek('#realizacje').t,od:CIEMNA,do:JASNA,y})}
 {const[k,y,x]=doNadtytulu('#referencje .company-name'),s=telefon()?poz($('.work-all')).b+14:poz($('.work-summary')).t+(parseFloat(getComputedStyle($('.work-summary')).fontSize)*.58)+16;spis.push({id:'listy',d:[`M${x} ${s}${k}`],gr:sek('#referencje').t,od:JASNA,do:CIEMNA,y})}
 {const l=poz($('.ref-logos'));if(telefon()){const[k,y,x]=doNadtytulu('#kontakt .company-name');spis.push({id:'biuro',d:[`M${x} ${l.b}${k}`],gr:sek('#kontakt').t,od:CIEMNA,do:JASNA,y,koniec:biuro})}
  else{const e=poz($('.ct-marker span'));spis.push({id:'biuro',d:[`M${e.x} ${l.b}V${e.t}`],gr:sek('#kontakt').t,od:CIEMNA,do:JASNA,y:e.t,koniec:biuro})}}
 for(const t of spis){const s=svgEl('svg',{width:1,height:1});s.style.cssText='left:0;top:0';const g=svgEl('defs');
  // Dwa kolory: granica dokładnie na styku jasnej i ciemnej sekcji.
  g.innerHTML=`<linearGradient id="ln-${t.id}" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${t.gr-1}" y2="${t.gr+1}"><stop stop-color="${t.od}"/><stop offset="1" stop-color="${t.do}"/></linearGradient><linearGradient id="lh-${t.id}" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${t.gr-1}" y2="${t.gr+1}"><stop stop-color="${t.od===JASNA?'#eafffa':'#18b89e'}"/><stop offset="1" stop-color="${t.do===JASNA?'#eafffa':'#18b89e'}"/></linearGradient>`;
  s.append(g);t.el=t.d.map(d=>{const mk=c=>{const p=svgEl('path',{d,class:c,pathLength:1,stroke:`url(#${c==='baza'?'ln':'lh'}-${t.id})`});s.append(p);return p};const o={baza:mk('baza'),blask:mk('blask'),czolo:mk('czolo')};o.baza.style.strokeDasharray='1 1';o.baza.style.strokeDashoffset=gotowe.has(t.id)||still.matches?0:1;o.blask.style.visibility=o.czolo.style.visibility='hidden';o.n=o.baza.getTotalLength();return o});
  linie.append(s);trasy.push(t);
  // Czujnik w miejscu, do którego linia dochodzi.
  const cz=document.createElement('i');cz.style.cssText=`position:absolute;left:0;top:${t.y-8}px;width:1px;height:16px`;linie.append(cz);
  t.io=new IntersectionObserver(a=>{if(a.at(-1).isIntersecting&&!gotowe.has(t.id)){gotowe.add(t.id);if(still.matches){t.koniec?.();return}impuls(t,true)}},{rootMargin:'99999px 0px -22% 0px'});t.io.observe(cz);t.cz=cz}
}
function impuls(t,rysuj){const ms=t.ms||clamp(t.el[0].n*2.4,650,1200);t.ostatni=performance.now();
 t.el.forEach(o=>{const czas=ms*(o.n/t.el[0].n),wsp={duration:czas,easing:'cubic-bezier(.4,.1,.5,.95)'};
  if(rysuj)o.baza.animate([{strokeDashoffset:1},{strokeDashoffset:0}],{...wsp,fill:'none'}),o.baza.style.strokeDashoffset=0;
  const dl=clamp(90/o.n,.06,.4);for(const e of[o.czolo,o.blask]){e.style.strokeDasharray=`${dl} 3`;e.animate([{visibility:'visible',strokeDashoffset:dl},{visibility:'visible',strokeDashoffset:-1}],wsp)}});
 if(rysuj&&t.koniec)setTimeout(t.koniec,ms-60)}
// Ponowny impuls tylko na widocznej linii. Staje razem z przyciskiem przy mapie.
setInterval(()=>{if(still.matches||document.hidden||mapa.stoi())return;const teraz=performance.now();
 for(const t of trasy)if(gotowe.has(t.id)&&teraz-(t.ostatni||0)>8500){const y=t.cz.getBoundingClientRect().top;if(y>0&&y<innerHeight*.8)impuls(t,false)}},1000);
let uloz=0;const poZmianie=()=>{clearTimeout(uloz);uloz=setTimeout(ulozLinie,120)};
new ResizeObserver(poZmianie).observe($('main'));addEventListener('resize',poZmianie);document.fonts?.ready.then(poZmianie);

document.documentElement.classList.add('z-linia');
