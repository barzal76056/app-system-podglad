const section=document.querySelector('#pomiary-elektryczne');
const device=section.querySelector('#tester'),dial=device.querySelector('.meter-dial');
const toggle=section.querySelector('.meter-play');
const options=[...section.querySelectorAll('.measure-options input')];
const display=[...device.querySelectorAll('.meter-digit')].map(e=>[...e.children]);
const scale=[...device.querySelectorAll('.meter-bar rect')];
const symbols=[...device.querySelectorAll('.meter-range')];
const motion=matchMedia('(prefers-reduced-motion: reduce)');
// Dane wyłącznie ilustracyjne, niezwiązane z przeglądami w Warszawie.
const modes=[
 ['Zs','Ω',['0,19','0,21','0,20']],
 ['RISO','MΩ',['348','351','349']],
 ['RCD','ms',['23','24','22']],
 ['RE','Ω',['4,36','4,38','4,35']]
];
const segments=['abcdef','bc','abdeg','abcdg','bcfg','acdfg','acdefg','abc','abcdefg','abcdfg'];
let index=0,visible=!('IntersectionObserver' in window),paused=false,elapsed=0,startTime=0,timer;
function paint(time){
 const [code,unit,values]=modes[index],duration=4400;
 const t=(time%duration)/duration;
 const sample=Math.floor(time/duration);
 const value=values[(sample+(t>=.66?1:0))%values.length];
 const chars=value.replace(',','').padStart(4,' ');
 if(device.dataset.value!==value){
  device.dataset.value=value;
  device.querySelector('.meter-point').setAttribute('opacity',value.includes(',')?1:.055);
  display.forEach((digit,i)=>digit.forEach((path,k)=>{
   const lit=segments[chars[i]]?.includes('abcdefg'[k]);
   path.setAttribute('opacity',lit?1:.055);
  }));
  device.querySelector('#meter-desc').textContent='Symulacja pomiaru. '+code+' · '+value+' '+unit+'.';
 }
 const level=Math.round(30*Math.min(1,t/.66,(1-t)/.125));
 if(device.dataset.level!==String(level)){
  device.dataset.level=level;
  scale.forEach((e,i)=>e.setAttribute('opacity',i<level?1:.12));
 }
}
function sync(reset=false){
 if(timer){clearInterval(timer);timer=null;elapsed+=performance.now()-startTime}
 if(reset)elapsed=0;
 toggle.hidden=motion.matches;
 toggle.classList.toggle('is-paused',paused);
 toggle.setAttribute('aria-label',paused?'Wznów symulację pomiaru':'Wstrzymaj symulację pomiaru');
 if(reset||motion.matches)paint(motion.matches||paused?2250:0);
 if(!motion.matches&&visible&&!document.hidden&&!paused){
  startTime=performance.now();
  timer=setInterval(()=>paint(elapsed+performance.now()-startTime),75);
 }
}
function select(i){
 index=i;
 options[i].checked=true;
 device.style.setProperty('--angle',(-45+i*30)+'deg');
 device.querySelector('.meter-code').textContent=modes[i][0];
 device.querySelector('.meter-unit').textContent=modes[i][1];
 symbols.forEach((el,k)=>el.setAttribute('fill',k===i?'var(--accent)':'#dce8e7'));
 section.querySelectorAll('.measure-explain span').forEach((el,k)=>el.classList.toggle('active',k===i));
 dial.setAttribute('aria-label',options[i].labels[0].querySelector('span').textContent+'. Obróć pokrętło do następnego pomiaru');
 sync(true);
}
options.forEach((option,i)=>{
 option.disabled=false;
 option.addEventListener('change',()=>select(i));
});
dial.hidden=false;
dial.addEventListener('click',()=>select((index+1)%options.length));
toggle.addEventListener('click',()=>{paused=!paused;sync()});
motion.addEventListener('change',()=>sync(true));
document.addEventListener('visibilitychange',()=>sync());
if('IntersectionObserver' in window){
 new IntersectionObserver(entries=>{const entry=entries.at(-1);
  visible=entry.isIntersecting&&entry.intersectionRatio>=.15;sync();
 },{threshold:.15}).observe(device);
}
select(options.findIndex(el=>el.checked));
