// Wspólne powiększanie zdjęć w galeriach.
export function bindPhotoZoom(viewer,frame,button){
 function center(){
  if(!viewer.classList.contains('enlarged'))return;
  const image=frame.querySelector('img');
  if(image.naturalHeight)frame.style.setProperty('--photo-ratio',image.naturalWidth/image.naturalHeight);
  frame.scrollLeft=(frame.scrollWidth-frame.clientWidth)/2;
  frame.scrollTop=(frame.scrollHeight-frame.clientHeight)/2;
 }
 function enlarge(on){
  viewer.classList.toggle('enlarged',on);
  button.setAttribute('aria-pressed',String(on));
  button.title=on?'Zmniejsz zdjęcie':'Powiększ zdjęcie';
  button.setAttribute('aria-label',button.title);
  viewer.scrollTop=0;
  frame.tabIndex=on?0:-1;
  center();
 }
 frame.addEventListener('load',center,true);
 button.onclick=()=>enlarge(!viewer.classList.contains('enlarged'));
 // Dotknięcie okładki potrafi zakończyć się kliknięciem już otwartego zdjęcia.
 let pressed=null;
 frame.addEventListener('pointerdown',e=>{pressed=e.target});
 frame.addEventListener('pointercancel',()=>{pressed=null});
 frame.addEventListener('click',e=>{
  if((!e.detail||pressed===e.target)&&e.target.matches('img')&&!e.defaultPrevented)button.click();
  pressed=null;
 });
 viewer.addEventListener('close',()=>{pressed=null;enlarge(false)});
 return enlarge;
}
