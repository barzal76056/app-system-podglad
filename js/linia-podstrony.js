// Linia sygnału na podstronach usług: połączenia list z rysunkami i przejścia między sekcjami.
// Podstrona podaje kształt sygnału i przebieg tras.
import {$,still,clamp,ease,telefon,svgEl} from './linia-narzedzia.js?v=96c776c7';
export const MIETA='#57d6bc',PETROL='#005f60';
// Punkt rysunku SVG w układzie wskazanego elementu.
export const punkt=(svg,x,y,o)=>{const b=svg.getBoundingClientRect(),v=svg.viewBox.baseVal,k=b.width/v.width;return[b.left+x*k-o.left,b.top+y*k-o.top]};
let sygnal;
export function sciezka(p,R=14,ksztalt=null){
 p=p.filter((q,i)=>!i||Math.hypot(q[0]-p[i-1][0],q[1]-p[i-1][1])>.5);let d=`M${p[0][0]} ${p[0][1]}`;
 const znak=i=>{if(ksztalt&&ksztalt[0]===i)d+=sygnal(ksztalt[1],p[i],p[i+1])};znak(0);
 for(let i=1;i<p.length-1;i++){const[a,b,c]=[p[i-1],p[i],p[i+1]],la=Math.hypot(b[0]-a[0],b[1]-a[1]),lc=Math.hypot(c[0]-b[0],c[1]-b[1]),r=Math.min(R,la/2,lc/2);
  d+=`L${b[0]+(a[0]-b[0])/la*r} ${b[1]+(a[1]-b[1])/la*r}Q${b[0]} ${b[1]} ${b[0]+(c[0]-b[0])/lc*r} ${b[1]+(c[1]-b[1])/lc*r}`;znak(i)}
 const k=p.at(-1);return d+`L${k[0]} ${k[1]}`}

// Własny zegar ruchu. Gdy przeglądarka zatnie się przy wczytywaniu modelu, linia czeka i rysuje się dalej, zamiast przeskoczyć na koniec.
function plynnie(spis,stan={czas:0}){
 const koniec=Math.max(...spis.map(a=>a.effect.getComputedTiming().endTime));let o=0;
 spis.forEach(a=>{a.pause();a.currentTime=stan.czas});
 const krok=t=>{if(!spis[0].effect.target.isConnected)return;if(o)stan.czas+=Math.min(t-o,40);o=t;
  if(stan.czas<koniec){spis.forEach(a=>a.currentTime=stan.czas);requestAnimationFrame(krok)}else spis.forEach(a=>a.finish())};
 requestAnimationFrame(krok)}

/* ───────── Wybrany wiersz łączy się z rysunkiem ───────── */
export function polaczenie({wrap,wybrany,dokad,kropka=true,stala=false}){
 const s=svgEl('svg',{class:'szyna','aria-hidden':'true'}),p=svgEl('path'),i=svgEl('path',{class:'iskra',pathLength:1}),k=svgEl('circle',{r:4});s.append(p,i);if(kropka)s.append(k);wrap.append(s);
 let jest=null,widac=false,biezacy=null,cofanie=[];
 function cel(){const r=wybrany();if(!r)return null;const o=wrap.getBoundingClientRect(),b=r.getBoundingClientRect();if(!b.width)return null;
  const[pt,prawo]=dokad(o),y1=Math.round(b.top-o.top)+1;return{x0:(prawo?b.right:b.left)-o.left,x1:(prawo?b.left:b.right)-o.left,y1,pt}}
 function rysuj(c){const d=sciezka([[c.x0,c.y1],...c.pt(c.x1,c.y1)],12),e=c.pt(c.x1,c.y1).at(-1);p.setAttribute('d',d);i.setAttribute('d',d);k.setAttribute('cx',e[0]);k.setAttribute('cy',e[1]);jest=c}
 function ustaw(){if(telefon())return;const c=cel();s.classList.toggle('jest',widac&&!!c);if(c)rysuj(c);else jest=null}
 function wejscie(){ustaw();if(still.matches||telefon()||!jest)return;
  p.setAttribute('pathLength',1);p.style.strokeDasharray='1 1';const a=p.animate([{strokeDashoffset:1},{strokeDashoffset:0}],{duration:800,easing:'cubic-bezier(.4,.1,.3,1)'});a.finished.catch(()=>{}).then(()=>{p.style.strokeDasharray='';p.removeAttribute('pathLength')});
  plynnie([a,k.animate([{opacity:0},{opacity:0,offset:.8},{opacity:1}],{duration:900})])}
 const iskra=()=>{i.style.strokeDasharray='.12 2';i.animate([{visibility:'visible',strokeDashoffset:.12,opacity:0},{opacity:.9,offset:.25},{opacity:.9,offset:.75},{visibility:'visible',strokeDashoffset:-1,opacity:0}],{duration:900,easing:'ease-in-out'})};
 function zmiana(){if(telefon())return;if(stala){if(widac&&!still.matches)iskra();return}const n=cel();biezacy=null;cofanie.forEach(a=>a.cancel());cofanie=[];if(!n){schowaj();return}if(!widac)return;if(!jest){wejscie();sledz();return}if(still.matches){ustaw();return}
  const od=jest;let t0=0;const krok=now=>{if(krok!==biezacy)return;t0||=now;const ms=now-t0,e=ease((ms-120)/330),c=cel();if(!c)return;
   // Kreska chowa się z wiersza, zjeżdża w odstępie obok listy i wysuwa się w nowym. Nie przecina tekstu.
   const w=ms<320?1-ease(ms/190):ease((ms-370)/290),bok=c.x1;
   rysuj({...c,x0:bok+(c.x0-bok)*w,y1:od.y1+(c.y1-od.y1)*e});
   if(ms<670)requestAnimationFrame(krok);else{biezacy=null;rysuj(c);iskra()}};
  biezacy=krok;requestAnimationFrame(krok)}
 // Zamknięty wiersz: linia cofa się do niego i dopiero wtedy znika.
 function schowaj(){if(!jest||!widac||still.matches){ustaw();return}
  const znak=biezacy={},w={duration:420,easing:'cubic-bezier(.45,.05,.4,1)',fill:'forwards'};p.setAttribute('pathLength',1);p.style.strokeDasharray='1 1';
  cofanie=[p.animate([{strokeDashoffset:0},{strokeDashoffset:1}],w),k.animate([{opacity:1},{opacity:0}],{...w,duration:140})];
  const koniec=()=>{p.style.strokeDasharray='';p.removeAttribute('pathLength')};
  cofanie[0].finished.then(()=>{koniec();if(biezacy===znak){biezacy=null;ustaw()}cofanie.forEach(a=>a.cancel());cofanie=[]},koniec)}
 // Rozwijany wiersz zmienia wysokość listy, więc przez chwilę pilnujemy położenia.
 function sledz(){const k0=performance.now(),f=now=>{if(!biezacy)ustaw();if(now-k0<350)requestAnimationFrame(f)};requestAnimationFrame(f)}
 new ResizeObserver(()=>{if(!biezacy)ustaw()}).observe(wrap);
 new IntersectionObserver((a,o)=>{if(a.at(-1).intersectionRatio>=.3){o.disconnect();widac=true;wejscie()}},{threshold:[0,.3]}).observe(wrap);
 return{zmiana,ustaw}}

let trasyStrony;
export function liniaMiedzySekcjami(ksztalt,przebieg){
 sygnal=ksztalt;trasyStrony=przebieg;
 new ResizeObserver(uloz).observe($('main'));addEventListener('resize',uloz);document.fonts?.ready.then(uloz);
}
/* ───────── Linia między sekcjami ───────── */
const linie=document.createElement('div');linie.className='linie';linie.setAttribute('aria-hidden','true');document.body.append(linie);document.documentElement.classList.add('z-linia');
let trasy=[],podpis='';const gotowe=new Set(),ruch=new Map();
const tempo=n=>clamp(n*2.6,telefon()?700:900,1700);
// Linia rysuje się od początku do końca. Kreskowanie z przerwą zostaje do końca ruchu, bez przerwy cała linia pokazałaby się od razu.
function pusc(t){
 const r=ruch.get(t.id)||{czas:0,duration:tempo(t.n),delay:t.po?tempo(t.po.n)*.75:0};ruch.set(t.id,r);
 const w={duration:r.duration,delay:r.delay,easing:'cubic-bezier(.3,.15,.45,1)',fill:'both'},dl=clamp(90/t.n,.06,.4);
 const a=t.baza.animate([{strokeDashoffset:1},{strokeDashoffset:0}],w),spis=[a];
 a.finished.then(()=>{t.baza.style.cssText='';a.cancel()},()=>{});
 if(t.kolko){t.kolko.style.opacity=1;if(t.wezel[1]===t.p.at(-1)[1])spis.push(t.kolko.animate([{opacity:0},{opacity:0,offset:.85},{opacity:1}],{...w,fill:'backwards',easing:'linear'}))}
 t.czolo.style.strokeDasharray=`${dl} 3`;spis.push(t.czolo.animate([{visibility:'visible',strokeDashoffset:dl},{visibility:'visible',strokeDashoffset:-1}],{...w,fill:'none'}));
 // Po zmianie układu w trakcie ruchu nowa linia rusza z miejsca, do którego doszła poprzednia.
 plynnie(spis,r)}
function uloz(){
 const o={left:-scrollX,top:-scrollY},poz=s=>{const b=(typeof s==='string'?$(s):s).getBoundingClientRect();return{l:b.left+scrollX,r:b.right+scrollX,t:b.top+scrollY,b:b.bottom+scrollY,x:b.left+scrollX+b.width/2,y:b.top+scrollY+b.height/2}};
 const nad=s=>{const b=poz(s+' .company-name');return[Math.round(b.l)+1,Math.round(b.y)]},spis=[];
 const dol=([x,y])=>[[x,y],[x+15,y]];
 const odcinek=(id,nadt,sekcja,start,koniecTel,typ,od,doK)=>{const a=nad(nadt),gr=poz(sekcja).t;
  if(telefon()){// Na wąskim ekranie kształt sygnału wychodzi z nadtytułu w prawo.
   const e=$(nadt+' .company-name'),z=document.createRange();z.selectNodeContents(e);const x=Math.round(z.getBoundingClientRect().right+scrollX+12),x2=Math.min(x+150,Math.round(poz(e).r));
   spis.push({id,p:[[a[0],koniecTel+12],...dol(a)],gr,od,do:doK},{id:id+'-s',p:[[x,a[1]],[x2,a[1]]],k:[0,typ],gr,od,do:doK});return}
  const[x,yS]=start(),y=Math.round(gr+Math.max(30,(a[1]-gr)*.42));spis.push({id,p:[[x,yS],[x,y],[a[0],y],...dol(a)],k:[1,typ],gr,od,do:doK})};
 trasyStrony({odcinek,poz,o,spis});
 // Nic się nie przesunęło: zostaw linie i trwające przejście.
 const nowy=spis.map(t=>sciezka(t.p,14,t.k)+t.gr).join();if(nowy===podpis)return;podpis=nowy;
 linie.replaceChildren();trasy.forEach(t=>t.io.disconnect());trasy=[];
 for(const t of spis){const s=svgEl('svg',{width:1,height:1}),d=sciezka(t.p,14,t.k),y=t.p.at(-1)[1];s.style.cssText='left:0;top:0';
  const def=svgEl('defs');def.innerHTML=[['b',t.od,t.do],['c',t.od===MIETA?'#eafffa':'#18b89e',t.do===MIETA?'#eafffa':'#18b89e']].map(([n,p,q])=>`<linearGradient id="l${n}-${t.id}" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="${t.gr-1}" y2="${t.gr+1}"><stop stop-color="${p}"/><stop offset="1" stop-color="${q}"/></linearGradient>`).join('');
  t.baza=svgEl('path',{d,pathLength:1,stroke:`url(#lb-${t.id})`});t.czolo=svgEl('path',{d,pathLength:1,class:'czolo'});t.czolo.style.stroke=`url(#lc-${t.id})`;s.append(def,t.baza,t.czolo);
  const r=ruch.get(t.id),trwa=!still.matches&&r&&r.czas<r.delay+r.duration,juz=!trwa&&(gotowe.has(t.id)||still.matches),wezel=t.wezel&&svgEl('circle',{cx:t.wezel[0],cy:t.wezel[1],r:4,fill:t.wezel[1]<t.gr?t.od:t.do});
  if(wezel){wezel.style.opacity=juz?1:0;s.append(wezel);t.kolko=wezel}
  t.baza.style.cssText=juz?'':'stroke-dasharray:1 1;stroke-dashoffset:1';linie.append(s);t.n=t.baza.getTotalLength();if(t.id.endsWith('-s'))t.po=trasy.at(-1);if(trwa)pusc(t);
  const cz=document.createElement('i');cz.style.cssText=`position:absolute;left:0;top:${y-8}px;width:1px;height:16px`;linie.append(cz);trasy.push(t);
  t.io=new IntersectionObserver(e=>{if(!e.at(-1).isIntersecting||gotowe.has(t.id))return;gotowe.add(t.id);if(still.matches)return;
   pusc(t)},{rootMargin:`99999px 0px -${Math.min(120,Math.round(innerHeight*.18))}px 0px`});t.io.observe(cz)}
}
