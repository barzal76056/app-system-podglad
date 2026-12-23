import {bindPhotoZoom} from './lupka.js?v=92c9ccb4';
const root=document.querySelector('#portfolio'),find=s=>root.querySelector(s);
const photos=find('.pf-grid'),tools=find('.pf-tools');
const filters=[...tools.querySelectorAll('[data-filter]')],modes=[...tools.querySelectorAll('[data-mode]')];
const select=find('.pf-mobile select'),status=find('.pf-status');
const viewer=find('#pf-gallery'),frame=find('.pf-frame'),expand=find('.pf-expand');
const prev=find('.pf-prev'),next=find('.pf-next'),thumbs=find('.pf-thumbs');
const motion=matchMedia('(prefers-reduced-motion: reduce)');
let filter='A',mode='grid',album=[],current=0,source=null,swipe=null,ignoreClick=false;
const enlarge=bindPhotoZoom(viewer,frame,expand);
function animate(target,x=0,y=0){
 if(motion.matches)return;
 target.getAnimations().filter(a=>a.id==='pf-change').forEach(a=>a.cancel());
 target.animate([{opacity:.55,transform:'translate('+x+'px,'+y+'px)'},{opacity:1,transform:'none'}],
  {duration:280,easing:'cubic-bezier(.22,.7,.25,1)',id:'pf-change'});
}
motion.addEventListener('change',()=>{if(motion.matches)root.getAnimations({subtree:true}).filter(a=>a.id==='pf-change').forEach(a=>a.finish())});
function show(index,direction=0){
 current=(index+album.length)%album.length;
 const slide=album[current],img=new Image();
 img.alt=slide.dataset.alt;img.src=slide.href;frame.replaceChildren(img);
 find('.pf-label').textContent=slide.textContent;
 find('.pf-count').textContent=[current+1,album.length].map(n=>String(n).padStart(2,'0')).join(' / ');
 for(const [i,key] of [...thumbs.children].entries())key.setAttribute('aria-pressed',String(i===current));
 if(direction)animate(img,14*direction);
}
function openProject(button,details){
 source=button;album=[...details.querySelectorAll('a')];
 find('#pf-title').textContent=button.querySelector('.pf-name').textContent;
 find('.pf-info h3').textContent=button.querySelector('.pf-scope').textContent;
 find('.pf-info p').textContent=details.querySelector('p').textContent;
 prev.hidden=next.hidden=album.length<2;
 thumbs.replaceChildren();
 if(album.length>1)album.forEach((slide,i)=>{
  const key=document.createElement('button'),img=new Image();
  key.setAttribute('aria-label',slide.textContent);
  img.alt='';img.src=slide.dataset.miniatura;
  key.append(img);thumbs.append(key);
  key.onclick=()=>show(i,Math.sign(i-current));
 });
 show(0);enlarge(false);viewer.showModal();
 viewer.scrollTop=find('.pf-info').scrollTop=0;
}
if(typeof viewer.showModal==='function'){
 for(const item of [...photos.children]){
  const summary=item.querySelector('summary'),details=item.querySelector('.pf-data');
  const article=document.createElement('article'),button=document.createElement('button');
  article.className=item.className;article.id=item.id;article.dataset.services=item.dataset.services;
  button.setAttribute('aria-haspopup','dialog');
  button.setAttribute('aria-label',summary.querySelector('.pf-name').textContent+' · '+summary.querySelector('.pf-scope').textContent+' · Otwórz galerię');
  button.append(...summary.childNodes);
  button.onclick=()=>openProject(button,details);
  article.append(button);item.replaceWith(article);
 }
}
prev.onclick=()=>show(current-1,-1);next.onclick=()=>show(current+1,1);
find('.pf-close').onclick=()=>viewer.close();
viewer.addEventListener('close',()=>{
 swipe=null;ignoreClick=false;thumbs.replaceChildren();
 source?.focus({preventScroll:true});
});
frame.addEventListener('click',e=>{
 if(ignoreClick&&e.detail)e.preventDefault();
 ignoreClick=false;
},true);
viewer.addEventListener('keydown',e=>{
 if(e.altKey||e.ctrlKey||e.metaKey||album.length<2)return;
 const step=e.key==='ArrowRight'?1:e.key==='ArrowLeft'?-1:0;
 if(!step)return;
 e.preventDefault();show(current+step,step);
 if(thumbs.contains(document.activeElement))thumbs.children[current].focus();
});
frame.addEventListener('touchstart',e=>{
 ignoreClick=false;swipe=e.touches.length===1&&!viewer.classList.contains('enlarged')?e.touches[0]:null;
},{passive:true});
frame.addEventListener('touchcancel',()=>{swipe=null});
frame.addEventListener('touchend',e=>{
 if(!swipe||e.touches.length)return;
 const dx=e.changedTouches[0].clientX-swipe.clientX,dy=e.changedTouches[0].clientY-swipe.clientY;
 swipe=null;
 if(Math.abs(dx)>40&&Math.abs(dx)>Math.abs(dy)*1.3){
  ignoreClick=true;
  if(album.length>1){const step=dx<0?1:-1;show(current+step,step)}
 }
},{passive:true});
const items=[...root.querySelectorAll('.pf-project')];
function layout(){
 const visible=[...photos.children].filter(e=>!e.hidden);
 for(const item of photos.children)item.classList.remove('wide','tall','half','whole');
 const cols=matchMedia('(max-width:1120px)').matches?2:3;
 if(cols===2){
  if(visible.length%2)visible[0].classList.add('whole');
  return;
 }
 if(visible.length>=2){visible[0].classList.add('wide');visible[1].classList.add('tall')}
 if(visible.length===1||visible.length>2&&(visible.length-2)%cols===1)visible.at(-1).classList.add('whole');
 if(visible.length>2&&(visible.length-2)%cols===2)visible.slice(-2).forEach(item=>item.classList.add('half'));
}
function update(service,view){
 const change=filter!==service||mode!==view;
 filter=service;mode=view;
 for(const btn of filters)btn.setAttribute('aria-pressed',String(btn.dataset.filter===filter));
 for(const btn of modes)btn.setAttribute('aria-pressed',String(btn.dataset.mode===mode));
 select.value=filter;
 for(const item of items){
  item.hidden=filter!=='A'&&!item.dataset.services.includes(filter);
  if(item.hidden&&item.open)item.open=false;
 }
 photos.classList.toggle('pf-grid',mode==='grid');photos.classList.toggle('pf-rows',mode==='list');
 layout();
 status.textContent='Liczba realizacji w widoku: '+items.filter(item=>!item.hidden).length;
 if(change)animate(photos,0,9);
}
filters.forEach(b=>b.onclick=()=>update(b.dataset.filter,mode));
modes.forEach(b=>b.onclick=()=>update(filter,b.dataset.mode));
select.onchange=()=>update(select.value,mode);
matchMedia('(max-width:1120px)').addEventListener('change',layout);
update(filter,mode);
tools.hidden=false;
