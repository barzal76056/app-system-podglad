const section=document.querySelector('#kontakt'),find=s=>section.querySelector(s);
// Formularz. Pola nie są zapisywane na urządzeniu, wysyłka idzie w tle do kontakt.php.
const modal=document.querySelector('#ct-dialog'),form=modal.querySelector('form'),done=modal.querySelector('.fm-done');
const status=modal.querySelector('#ct-status'),submit=form.querySelector('[type=submit]'),caption=submit.querySelector('span');
const fields=['name','email','message'].map(name=>form.elements[name]),message=form.elements.message;
const counter=form.querySelector('.fm-count'),wait=ms=>new Promise(r=>setTimeout(r,ms));
// Wersja do pokazania klientowi nie ma serwera pocztowego.
const preview='podglad' in form.dataset,endpoint='kontakt.php';
const MAX_LINKS=2,READY=3300;
const problems={
 limit:'Z tego miejsca wysłano już kilka wiadomości. Spróbuj ponownie za godzinę.',
 przerwa:'Formularz przyjął dziś bardzo dużo wiadomości. Spróbuj ponownie jutro.',
 siec:'Połączenie zostało przerwane i nie mamy potwierdzenia wysyłki. Spróbuj ponownie. Ta sama wiadomość nie wyjdzie dwa razy.',
 blad:'Nie udało się wysłać wiadomości. Tekst został w formularzu.'
};
let busy=false,ticket=null,pending=null;

function say(text,problem=false){
 status.classList.toggle('fm-problem',problem);
 status.textContent=text;
 if(!problem)return;
 const mail=section.querySelector('.ct-office a[href^="mailto:"]'),phone=section.querySelector('.ct-office a[href^="tel:"]');
 [['  Możesz też zadzwonić: ',phone],[' lub napisać: ',mail]].forEach(([lead,source])=>{
  if(!source)return;
  const a=document.createElement('a');a.href=source.href;a.textContent=source.textContent;status.append(lead.replace('  ',' '),a);
 });
 status.append('.');
}
// Te same reguły sprawdza ponownie serwer.
function fault(field){
 const value=field.value.trim();
 if(field.name==='name')return value?'':'Wpisz imię i nazwisko.';
 if(field.name==='email')return !value?'Wpisz adres e-mail.':/^[\w.!#$%&'*+\/=?^`{|}~-]+@[a-z\d-]+(\.[a-z\d-]+)*\.[a-z]{2,}$/i.test(value)&&!/^\.|\.\.|\.@/.test(value)?'':'Sprawdź adres e-mail, np. jan@firma.pl.';
 if(!value)return'Wpisz treść wiadomości.';
 return (form.elements.name.value+' '+value).match(/(?:https?:\/\/|www\.)\S+/gi)?.length>MAX_LINKS?'Zostaw najwyżej dwa linki.':'';
}
function mark(field,text){
 const note=document.getElementById(field.id+'-error');
 note.textContent=text;note.hidden=!text;
 field.setAttribute('aria-invalid',String(!!text));
 return !text;
}
function check(){
 const wrong=fields.filter(field=>!mark(field,fault(field)));
 wrong[0]?.focus();
 return !wrong.length;
}
// Jedno pobranie naraz. Wiek biletu liczymy od chwili, gdy przyszedł.
function getTicket(){
 if(ticket&&Date.now()-ticket.at<80000000)return Promise.resolve(ticket);
 return pending??=fetch(endpoint+'?bilet',{cache:'no-store',credentials:'omit',redirect:'error',signal:AbortSignal.timeout(15000)})
  .then(r=>r.ok?r.json():Promise.reject()).then(data=>{if(!data.bilet)throw 0;return ticket={value:data.bilet,at:Date.now()}})
  .finally(()=>pending=null);
}
async function post(){
 let current;
 try{current=await getTicket()}catch{return{status:'blad'}}
 await wait(Math.max(0,READY-(Date.now()-current.at)));
 const data=new FormData(form);data.set('bilet',current.value);
 try{
  const reply=await fetch(endpoint,{method:'POST',body:data,cache:'no-store',credentials:'omit',redirect:'error',signal:AbortSignal.timeout(30000)});
  return await reply.json();
 }catch{return{status:'siec'}}
}
function setBusy(on){
 busy=on;form.classList.toggle('fm-busy',on);
 submit.setAttribute('aria-disabled',String(on));caption.textContent=on?'Wysyłam…':'Wyślij wiadomość';
 fields.forEach(field=>field.readOnly=on);
}
function count(){
 const left=message.maxLength-message.value.length;
 counter.textContent=left<=500?`Zostało ${left}`:'';
}
function openForm(){
 if(!done.hidden){done.hidden=true;form.hidden=false}
 if(!modal.open)modal.showModal();
 count();
 if(!preview)getTicket().catch(()=>{});
}
form.noValidate=true;
say(preview?'To podgląd formularza. Wysyłka jest wyłączona.':'');
const write=find('#write-office');
write.onclick=openForm;
write.hidden=false;
modal.querySelector('.ct-dialog-head button').onclick=()=>modal.close();
done.querySelector('button').onclick=()=>modal.close();
form.oninput=e=>{
 if(!fields.includes(e.target))return;
 if(e.target.getAttribute('aria-invalid')==='true')mark(e.target,fault(e.target));
 if(e.target===message)count();
};
form.onsubmit=async e=>{
 e.preventDefault();
 if(busy||!check())return;
 if(preview){say('Wersja podglądowa. Wiadomość nie została wysłana.');status.scrollIntoView({block:'nearest'});return}
 const address=form.elements.email.value.trim();
 setBusy(true);say('');
 let reply=await post();
 // Przeterminowany lub zbyt świeży bilet to nie wina piszącego, więc ponawiamy raz.
 if(reply.status==='bilet'||reply.status==='chwila'){
  if(reply.status==='bilet')ticket=null;else await wait(2500);
  reply=await post();
 }
 setBusy(false);
 if(reply.status==='wyslano'){
  form.reset();ticket=null;count();fields.forEach(field=>{mark(field,'');field.removeAttribute('aria-invalid')});
  done.querySelector('b').textContent=address;
  form.hidden=true;done.hidden=false;done.focus();
  return;
 }
 const wrong=fields.filter(field=>reply.pola?.includes?.(field.name));
 if(wrong.length){wrong.forEach(field=>mark(field,fault(field)||'Popraw to pole.'));wrong[0].focus();return}
 say(problems[reply.status]??problems.blad,true);
 status.scrollIntoView({block:'nearest'});
};
// W historii oznaczamy tylko otwarty dialog. Pola odtwarza sama przeglądarka.
form.querySelector('.fm-foot a').addEventListener('click',e=>{
 if(e.defaultPrevented||e.ctrlKey||e.metaKey||e.shiftKey||e.altKey||e.button!==0)return;
 history.replaceState({...history.state,returnToContact:true},'');
});
window.addEventListener('pageshow',()=>{
 if(!history.state?.returnToContact)return;
 const {returnToContact,...rest}=history.state;
 history.replaceState(rest,'');
 openForm();
 form.querySelector('.fm-foot a').focus();
});
