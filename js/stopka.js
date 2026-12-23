// Rok w HTML jest wpisany na stałe, skrypt podnosi go w kolejnych latach. Linia rysuje się raz, po wejściu stopki w kadr.
{
 const stopka=document.querySelector('.ct-footer'),rok=stopka.querySelector('[data-year]');
 rok.textContent=Math.max(rok.textContent,new Date().getFullYear());
 stopka.classList.add('st-czeka');
 new IntersectionObserver((wpisy,o)=>{
  if(!wpisy.at(-1).isIntersecting)return;
  o.disconnect();stopka.classList.replace('st-czeka','st-rusza');
 },{threshold:.35}).observe(stopka);
}
