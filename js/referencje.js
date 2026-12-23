// Katalog HTML działa również bez skryptów. Adres skanu i wystawca są przypisani do listu.
const root=document.querySelector('#referencje'),el=s=>root.querySelector(s);
const directory=el('.ref-directory');
const issuers=Array.from(directory.querySelectorAll('details'),group=>{
 const summary=group.querySelector('summary');
 return {
  name:summary.dataset.short||summary.textContent,
  scope:group.querySelector('p').textContent,
  letters:Array.from(group.querySelectorAll('a'),link=>({
   title:link.textContent,from:link.dataset.from||summary.textContent,
   scan:link.getAttribute('href'),thumbnail:link.dataset.miniatura
  }))
 };
});
const list=el('.ref-list'),sheet=el('.ref-sheet'),open=el('.ref-open'),cover=open.querySelector('img');
const caption=el('.ref-caption p'),desk=el('.ref-desk');
const dialog=document.querySelector('#letter-viewer'),frame=dialog.querySelector('.viewer-frame');
const rm=matchMedia('(prefers-reduced-motion: reduce)');
let current=0,letter=0,visible=false,swapTimer;
const number=n=>String(n).padStart(2,'0');
const alt=doc=>'List referencyjny. '+doc.from+'. '+doc.title;

issuers.forEach((p,i)=>{
 const row=document.createElement('button');
 row.type='button';
 const index=document.createElement('b'),label=document.createElement('span');
 index.setAttribute('aria-hidden','true');index.textContent=number(i+1);
 const name=document.createElement('strong'),scope=document.createElement('small');
 name.textContent=p.name;
 scope.appendChild(document.createElement('span')).textContent=p.scope;
 label.append(name,scope);row.append(index,label);
 row.onclick=()=>choose(i);
 row.onkeydown=e=>{
  const dir={ArrowUp:-1,ArrowDown:1,ArrowLeft:-1,ArrowRight:1}[e.key];
  if(!dir)return;
  e.preventDefault();
  choose(i+dir);list.children[current].focus();
 };
 list.append(row);
});

// Zmiana skanu: stara kartka unosi się i znika, nowa wjeżdża po wczytaniu. Podpis przenika się razem z nią.
function paint(immediate=false){
 const {letters}=issuers[current],doc=letters[letter],count=letters.length;
 const swap=()=>{
  cover.src=doc.thumbnail;cover.alt=alt(doc);
  caption.querySelector('strong').textContent=doc.title;
  caption.querySelector('span').textContent=doc.from+(count>1?' · '+number(letter+1)+'\u00a0/\u00a0'+number(count):'');
  open.setAttribute('aria-label','Czytaj list. '+doc.from+'. '+doc.title);
 };
 clearTimeout(swapTimer);
 if(rm.matches||immediate){
  cover.classList.remove('leaving','entering');caption.classList.remove('swapping');
  swap();return;
 }
 cover.classList.add('leaving');caption.classList.add('swapping');
 swapTimer=setTimeout(()=>{
  cover.classList.replace('leaving','entering');swap();
  caption.classList.remove('swapping');
  const reveal=()=>requestAnimationFrame(()=>cover.classList.remove('entering'));
  cover.decode().then(reveal,reveal);
 },220);
}
// Impuls startuje po odsłonięciu dokumentu i przy zmianie wystawcy.
function signal(){
 root.classList.remove('ref-scan');
 if(visible){void root.offsetWidth;root.classList.add('ref-scan')}
}
function choose(index,initial=false){
 const i=(index+issuers.length)%issuers.length;
 if(i===current&&!initial)return;
 current=i;letter=0;
 const p=issuers[i],single=p.letters.length<2;
 [...list.children].forEach((b,j)=>b.setAttribute('aria-pressed',j===i));
 sheet.dataset.count=Math.min(p.letters.length,3);
 el('.ref-scope strong').textContent=p.name;
 el('.ref-scope span').textContent=p.scope;
 el('.ref-counter').textContent=number(i+1)+' / '+number(issuers.length);
 el('.ref-nav').hidden=single;
 el('.ref-swipe').hidden=single;
 paint(initial);signal();
}
function step(d){
 const count=issuers[current].letters.length;
 if(count<2)return;
 letter=(letter+d+count)%count;
 paint(dialog.open);
}
el('.ref-touch').querySelectorAll('button').forEach((b,k)=>b.onclick=()=>choose(current+(k?1:-1)));
el('.ref-nav').querySelectorAll('button').forEach((b,k)=>b.onclick=()=>step(k?1:-1));

// Podgląd do czytania w pełnej rozdzielczości.
const zoom=dialog.querySelector('.letter-zoom');
function setZoom(enlarged){
 frame.classList.toggle('zoomed',enlarged);
 zoom.setAttribute('aria-pressed',String(enlarged));
 zoom.title=enlarged?'Dopasuj do szerokości':'Powiększ list';
}
zoom.onclick=()=>{
 const y=frame.scrollTop/frame.scrollHeight;
 setZoom(!frame.classList.contains('zoomed'));
 frame.scrollTo(Math.min(frame.scrollWidth*.08,(frame.scrollWidth-frame.clientWidth)/2),y*frame.scrollHeight);
};
frame.addEventListener('click',e=>{if(e.target.matches('img'))zoom.click()});
function renderLetter(){
 const {letters}=issuers[current],doc=letters[letter],count=letters.length;
 const img=frame.querySelector('img')||new Image(1131,1600);
 img.draggable=false;img.alt=alt(doc);img.src=doc.scan;
 if(!img.isConnected)frame.append(img);
 setZoom(false);frame.scrollTo(0,0);
 dialog.querySelector('h2').textContent=doc.from;
 dialog.querySelector('.viewer-bottom span').textContent=number(letter+1)+' / '+number(count);
 dialog.querySelector('.viewer-bottom p').textContent=doc.title;
 dialog.querySelectorAll('.viewer-bottom button').forEach(b=>b.hidden=count<2);
}
const turn=d=>{if(issuers[current].letters.length>1){step(d);renderLetter()}};
open.onclick=()=>{renderLetter();dialog.showModal()};
dialog.querySelector('[autofocus]').onclick=()=>dialog.close();
dialog.querySelectorAll('.viewer-bottom button').forEach((b,k)=>b.onclick=()=>turn(k?1:-1));
dialog.onkeydown=e=>{
 if(e.target===frame&&frame.scrollWidth>frame.clientWidth)return;
 if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();turn(e.key==='ArrowRight'?1:-1)}
};

// Przesunięcie palcem po kartce zmienia list tego samego wystawcy.
let start=null,swiped=false;
open.addEventListener('pointerdown',e=>{swiped=false;start=e.isPrimary&&e.pointerType!=='mouse'?[e.clientX,e.clientY]:null});
open.addEventListener('pointercancel',()=>start=null);
open.addEventListener('pointerup',e=>{
 if(!start)return;
 const dx=e.clientX-start[0],dy=e.clientY-start[1];
 start=null;
 if(Math.abs(dx)>Math.max(40,1.4*Math.abs(dy))&&issuers[current].letters.length>1){swiped=true;step(dx<0?1:-1)}
});
open.addEventListener('click',e=>{if(swiped&&e.detail){e.preventDefault();e.stopImmediatePropagation();swiped=false}},true);

// Karuzela: druga kopia paska domyka pętlę. Jest ukryta dla czytników i klawiatury, ale klikalna myszą.
const track=el('.ref-logos-track');
// Lista i przyciski pozostają dostępne od początku. Zarezerwowane miejsca mają proporcje znaków.
function showLogos(){
 if(track.children.length>1)return;
 prepareLogos.disconnect();
 track.removeEventListener('focusin',showLogos);
 track.querySelectorAll('img').forEach(img=>{img.loading='eager'});
 const copy=track.firstElementChild.cloneNode(true);
 copy.setAttribute('aria-hidden','true');
 copy.querySelectorAll('img').forEach(img=>img.alt='');
 copy.querySelectorAll('button').forEach(b=>b.tabIndex=-1);
 track.append(copy);
}
const prepareLogos=new IntersectionObserver(entries=>{const entry=entries.at(-1);
 if(entry.isIntersecting)showLogos();
},{rootMargin:'900px 0px'});
track.addEventListener('focusin',showLogos);
prepareLogos.observe(track.parentElement);
track.addEventListener('click',e=>{
 const logo=e.target.closest('button[data-issuer]');
 if(!logo)return;
 choose(+logo.dataset.issuer);
 if(logo.matches(':focus-visible'))open.focus({preventScroll:true});
 const box=desk.getBoundingClientRect();
 if(box.top<0||box.bottom>innerHeight)desk.scrollIntoView({block:'center',behavior:rm.matches?'instant':'smooth'});
});

choose(0,true);
directory.hidden=true;
root.classList.add('ref-ready');
rm.addEventListener('change',()=>paint(true));
new IntersectionObserver(entries=>{const entry=entries.at(-1);
 // Powtórka efektu dopiero po pełnym wyjściu dokumentu z widoku.
 const inView=visible?entry.isIntersecting:entry.intersectionRatio>=.45;
 if(visible===inView)return;
 visible=inView;
 signal();
},{threshold:[0,.45]}).observe(desk);
