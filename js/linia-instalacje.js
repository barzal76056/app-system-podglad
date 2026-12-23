import {$,telefon} from './linia-narzedzia.js?v=96c776c7';
import {MIETA,PETROL,punkt,polaczenie,liniaMiedzySekcjami} from './linia-podstrony.js?v=9a2aed27';
const WYJSCIE=752; // Wyjście linii spod miernika, na prawo od podpisu.
// Znak elektryczny na prostym odcinku: prąd przemienny, rezystancja, cewka. Zaczyna się i kończy na osi, więc linia pozostaje jedną ścieżką.
function sygnal(typ,A,B){
 const L=Math.hypot(B[0]-A[0],B[1]-A[1]),u=[(B[0]-A[0])/L,(B[1]-A[1])/L],wolne=L-(telefon()?24:44),n=Math.min(150,wolne);if(n<34)return'';
 const s=(L-n)/2,w=telefon()?6:10,znak=u[0]<0?-1:1,q=(t,h)=>{const k=[A[0]+u[0]*(s+t)+u[1]*h*znak,A[1]+u[1]*(s+t)-u[0]*h*znak];return k[0].toFixed(1)+' '+k[1].toFixed(1)};
 let d='L'+q(0,0);
 if(typ==='opor'){const z=Math.max(3,Math.round(n/25)),k=n/z;for(let i=0;i<z;i++)d+='L'+q((i+.25)*k,w)+'L'+q((i+.75)*k,-w);return d+'L'+q(n,0)}
 const ile=typ==='sinus'?Math.max(2,Math.round(n/50)):Math.max(3,Math.round(n/(w*2.5))),k=n/ile;
 for(let t=1;t<n;t+=1){const x=t%k/k;d+='L'+q(t,typ==='sinus'?w*Math.sin(2*Math.PI*x):w*1.25*Math.sqrt(Math.max(0,1-(2*x-1)**2)))}
 return d+'L'+q(n,0)}

const stage=$('#power-stage'),hala=$('.site-drawing'),miernik=$('.meter-art'),wykop=$('#dig-scene');
{// Rozdzielnica: zbliżenie ma ramkę, linia dochodzi do połowy jej krawędzi.
 const w=$('.power-layout'),l=polaczenie({wrap:w,wybrany:()=>$('.power-item[open]'),dokad:o=>{const q=stage.getBoundingClientRect(),x=q.left-o.left,y=q.top+q.height/2-o.top;return[(a,b)=>{const m=Math.round((a+x)/2),cel=Math.abs(y-b)<24?b:y;return[[a,b],[m,b],[m,cel],[x,cel]]},false]}});
 new MutationObserver(l.zmiana).observe($('.power-parts'),{subtree:true,attributes:true,attributeFilter:['open']})}
if(hala){// Hala: narożnik płyty.
 const w=$('.site-layout'),l=polaczenie({wrap:w,wybrany:()=>$('.site-list label:has(:checked)'),dokad:o=>{const[x,y]=punkt(hala,830,416,o);return[(a,b)=>{const m=Math.round((a+x)/2),c=Math.abs(y-b)<24?b:y;return[[a,b],[m,b],[m,c],[x,c]]},true]}});
 $('.site-list').addEventListener('change',l.zmiana)}
if(miernik){// Miernik: linia wiersza staje się przewodem pomiarowym i wchodzi od góry w gniazdo.
 const w=$('.measure-layout'),l=polaczenie({wrap:w,kropka:false,wybrany:()=>$('.measure-options label:has(:checked)'),dokad:o=>{const[x,y]=punkt(miernik,329,79,o),[,g]=punkt(miernik,329,22,o),[lewo]=punkt(miernik,100,0,o);return[(a,b)=>{const m=Math.round((a+lewo)/2);return[[a,b],[m,b],[m,g],[x,g],[x,y]]},false]}});
 new MutationObserver(l.zmiana).observe($('.measure-explain'),{subtree:true,attributes:true,attributeFilter:['class']})}

liniaMiedzySekcjami(sygnal,({odcinek,poz,o,spis})=>{
 const gora=x=>poz(x).t;
 // Start pod płytą modelu: przy obrocie płyta zasłania początek linii, więc styk się nie rozjeżdża.
 if(hala)odcinek('hala','.site-intro','#instalacje-w-obiektach',()=>{const b=poz('#power-stage');return[Math.round(b.x),b.t+(b.b-b.t)*.83]},poz('.power-case').b,'sinus',MIETA,PETROL);
 if(miernik)odcinek('miernik','.measure-intro','#pomiary-elektryczne',()=>{const[x,y]=punkt(hala,468.1,640,o);return[Math.round(x),y]},poz('.site-case').b,'opor',PETROL,MIETA);
 if(wykop){odcinek('wykop','.dig-intro','#prace-ziemne',()=>{const[x,y]=punkt(miernik,WYJSCIE,440,o);return[Math.round(x),y]},poz('.zapytaj').b,'cewka',MIETA,PETROL);
  if(!telefon()){const gr=gora('#prace-ziemne'),g=punkt(wykop,911,532,o),r=poz('.dig-contact'),cx=r.l-16,m=Math.round((g[0]+cx)/2);
   spis.push({id:'telefon',p:[[g[0]-1,g[1]],[m,g[1]],[m,r.y],[cx,r.y]],gr,od:MIETA,do:PETROL,wezel:[cx,r.y]})}}
});
