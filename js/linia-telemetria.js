import {$,$$,still,telefon,svgEl} from './linia-narzedzia.js?v=96c776c7';
import {MIETA,PETROL,punkt,sciezka,polaczenie,liniaMiedzySekcjami} from './linia-podstrony.js?v=9a2aed27';
// Kształt mieści się na prostym odcinku i zaczyna oraz kończy na jego osi, więc linia pozostaje jedną ścieżką.
function sygnal(typ,A,B){
 const L=Math.hypot(B[0]-A[0],B[1]-A[1]),u=[(B[0]-A[0])/L,(B[1]-A[1])/L],wolne=L-(telefon()?24:44);
 const maks={fala:150,bity:170,pakiety:138}[typ],n=Math.min(maks,wolne);if(n<34)return'';
 const s=(L-n)/2,w=telefon()?6:9,q=(t,h)=>{const k=[A[0]+u[0]*(s+t)+u[1]*h,A[1]+u[1]*(s+t)-u[0]*h];return k[0].toFixed(1)+' '+k[1].toFixed(1)};
 let d='L'+q(0,0);
 if(typ==='bity'){// Stałe pole bitów, stany 0 i 1.
  const wzor='01011010011010',k=n/wzor.length;let h=-0;
  [...wzor].forEach((b,i)=>{const y=b==='1'?w*1.5*(u[0]<0?-1:1):0;if(y!==h){d+='L'+q(i*k,h)+'L'+q(i*k,y);h=y}});
  return d+'L'+q(n,h)+'L'+q(n,0)}
 const okres=typ==='fala'?n/Math.max(2,Math.round(n/26)):n/Math.round(n/7.7);
 const paczek=typ==='fala'?1:Math.max(1,Math.round(n/46));
 for(let t=1;t<=n;t+=1){const e=typ==='fala'?Math.min(1,Math.sin(Math.PI*t/n)*1.5):Math.sin(Math.PI*t/n*paczek)**2;d+='L'+q(t,w*e*Math.sin(2*Math.PI*t/okres))}
 return d+'L'+q(n,0)}

const stage=$('#stage'),panel=$('.hmi-body'),tablica=$('.net-board'),laptop=$('.repair-scene');
{// Szafa: zbliżenie ma ramkę, linia dochodzi do połowy jej krawędzi.
 const w=$('.cabinet'),ramka=()=>stage.classList.toggle('blisko',!!$('.part [aria-expanded=true]')),l=polaczenie({wrap:w,wybrany:()=>$('.part:has([aria-expanded=true])'),dokad:o=>{const q=stage.getBoundingClientRect(),x=q.left-o.left,y=q.top+q.height/2-o.top;return[(a,b)=>{const m=Math.round((a+x)/2),cel=Math.abs(y-b)<24?b:y;return[[a,b],[m,b],[m,cel],[x,cel]]},false]}});
 ramka();new MutationObserver(()=>{ramka();l.zmiana()}).observe($('.parts'),{subtree:true,attributes:true,attributeFilter:['aria-expanded']})}
// Kreska nad przykładem dochodzi prosto do krawędzi panelu albo tablicy.
const wprost=(cel,prawo)=>o=>{const q=cel.getBoundingClientRect(),x=(prawo?q.right:q.left)-o.left;return[(a,b)=>[[a,b],[x,b]],prawo]};
polaczenie({wrap:$('.plc-layout'),stala:true,wybrany:()=>$('.plc-project'),dokad:wprost(panel,true)});
{const l=polaczenie({wrap:$('.net-layout'),stala:true,wybrany:()=>$('.net-example'),dokad:wprost(tablica,false)});
 $('.net-objects').addEventListener('click',l.zmiana)}
{// Trzy obiekty, jedna magistrala do tablicy. Wybrany sygnał leży na wierzchu.
 // Wiązka jest taka sama jak w kartach usług na głównej (karty-uslug/sekcja.js, run): przelot po linii, potem obie strony ramki.
 const s=$('.net-lines'),demo=$('.net-demo'),drogi=$$('.net-route',s),R=10,podklad=svgEl('g',{class:'net-podklad'}),ramka=svgEl('g',{class:'net-ramka'});
 const nowa=(g,klasa)=>{const p=svgEl('path',{class:klasa,pathLength:1});g.append(p);return p};
 const tory=drogi.map(g=>{podklad.append($('path',g));return svgEl('path',{class:'net-tor',pathLength:1})});
 const wiazki=drogi.map(g=>[nowa(g,'head'),nowa(g,'glow')]),ranty=[],boki=[-1,1].map(()=>{ranty.push(nowa(ramka,'rant'));return[nowa(ramka,'head'),nowa(ramka,'glow')]});
 s.prepend(podklad,...tory);s.append(ramka);
 // Tablica jest mniejsza od kart na głównej, więc wiązka płynie tu spokojniej.
 const LINIA=1100,OBIEG=2400,CO=4200;
 let czasy=[LINIA,LINIA,LINIA],dlugosc=[.34,.34,.34];
 const rysuj=()=>{const{width:w,height:h}=s.getBoundingClientRect();if(!w)return;s.setAttribute('viewBox',`0 0 ${w} ${h}`);
  const n=drogi.map((g,i)=>{const x=Math.round(w*(1+2*i)/6),c=Math.round(w/2),y=Math.round(h*.52),d=sciezka(x===c?[[x,3],[c,h+1]]:[[x,3],[x,y],[c,y],[c,h+1]],R);
   [podklad.children[i],tory[i],...wiazki[i]].forEach(p=>p.setAttribute('d',d));const k=$('circle',g);k.setAttribute('cx',x);k.setAttribute('cy',4);k.setAttribute('r',4);return tory[i].getTotalLength()});
  // Krótsza trasa ma tę samą prędkość i zbliżoną długość wiązki w pikselach.
  const max=Math.max(...n);dlugosc=n.map(l=>Math.min(.7,.34*max/l));czasy=n.map((l,i)=>LINIA*l*(1+dlugosc[i])/(max*1.34));
  tory.forEach((t,i)=>t.style.setProperty('--czas',Math.round(czasy[i])+'ms'));
  const o=s.getBoundingClientRect(),b=tablica.getBoundingClientRect(),m=Math.round(w/2),t=b.top-o.top+.5,z=b.bottom-o.top-.5,r=8;
  [-1,1].forEach((k,i)=>{const e=k<0?b.left-o.left+.5:b.right-o.left-.5,d=`M${m} ${t}H${e-k*r}Q${e} ${t} ${e} ${t+r}V${z-r}Q${e} ${z} ${e-k*r} ${z}H${m}`;
   [ranty[i],...boki[i]].forEach(p=>p.setAttribute('d',d))})};
 const lot=new Set();let kolej=0,zegar=0,gra=false;
 const pchnij=(p,len,opcje,koniec)=>{p.style.strokeDasharray=`${len} 3`;const a=p.animate([{visibility:'visible',strokeDashoffset:len,opacity:1},{visibility:'visible',strokeDashoffset:-1,opacity:1,...koniec}],opcje);
  lot.add(a);const zdejmij=()=>lot.delete(a);a.finished.then(zdejmij,zdejmij)};
 const wyslij=i=>{wiazki[i].forEach(p=>pchnij(p,dlugosc[i],{duration:czasy[i],easing:'linear'}));
  boki.flat().forEach(p=>pchnij(p,.13,{delay:czasy[i]/(1+dlugosc[i]),duration:OBIEG,easing:'cubic-bezier(.33,.33,.6,1)'},{opacity:0}))};
 // Obiekty nadają po kolei. Po wyborze od razu nadaje wybrany, a wiązka rysuje jego linię.
 const dalej=()=>{clearTimeout(zegar);if(!gra)return;wyslij(kolej);kolej=(kolej+1)%3;zegar=setTimeout(dalej,CO)};
 const stan=()=>{const teraz=demo.classList.contains('running');if(teraz===gra)return;gra=teraz;clearTimeout(zegar);
  if(!gra){lot.forEach(a=>a.pause());return}
  if(lot.size){lot.forEach(a=>a.play());zegar=setTimeout(dalej,CO-600)}else if(ruszyla)dalej();else spokoj()};
 // Pierwszy przelot czeka na sześć równych klatek, żeby wczytywanie modelu go nie szarpnęło. Najdłużej 2 s.
 let ruszyla=still.matches;const pokaz=()=>tory.forEach((t,k)=>t.classList.toggle('jest',ruszyla&&k===wybrana));
 const spokoj=()=>{let n=0,o=0,t0=0;const krok=t=>{if(!gra||ruszyla)return;t0||=t;n=o&&t-o<36?n+1:0;o=t;if(n<6&&t-t0<2000){requestAnimationFrame(krok);return}ruszyla=true;pokaz();dalej()};requestAnimationFrame(krok)};
 let wybrana=-1;
 const wybor=()=>{const i=drogi.findIndex(g=>g.classList.contains('selected'));if(i===wybrana)return;if(wybrana>=0)ruszyla=true;wybrana=kolej=i;pokaz();
  if(gra&&ruszyla){[...lot].forEach(a=>a.cancel());dalej()}};
 const ro=new ResizeObserver(rysuj);ro.observe(s);ro.observe(tablica);rysuj();wybor();stan();
 new MutationObserver(wybor).observe(s,{subtree:true,attributes:true,attributeFilter:['class']});
 new MutationObserver(stan).observe(demo,{attributes:true,attributeFilter:['class']})}

liniaMiedzySekcjami(sygnal,({odcinek,poz,o,spis})=>{
 odcinek('plc','.plc-copy','#sterowniki-plc',()=>{const b=poz(stage);return[Math.round(b.x),b.t+(b.b-b.t)*.86]},poz('.parts').b,'fala',MIETA,PETROL);
 odcinek('scada','.net-copy','#telemetria-scada',()=>{const b=poz(panel);return[Math.round(b.x),b.b-6]},poz('.plc-project').b,'bity',PETROL,MIETA);
 odcinek('serwis','.service-copy','#serwis-telemetrii',()=>{const b=poz(tablica);return[Math.round(b.x),b.b-3]},poz('.net-example').b,'pakiety',MIETA,PETROL);
 if(!telefon()){// Laptop leży nad linią, więc jego ruch nie odsłania początku.
  const g=punkt(laptop,520,404,o),kr=punkt(laptop,800,404,o),r=poz('.service-contact'),cx=r.l-16,m=Math.round((kr[0]+cx)/2)+4;
  spis.push({id:'kontakt',p:[g,[m,g[1]],[m,r.y],[cx,r.y]],gr:poz('#serwis-telemetrii').t,od:MIETA,do:PETROL,wezel:[cx,r.y]})}
});
