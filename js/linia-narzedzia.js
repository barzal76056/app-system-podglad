// Drobne funkcje wspólne dla linii łączącej sekcje.
export const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
export const still=matchMedia('(prefers-reduced-motion:reduce)'); const NS='http://www.w3.org/2000/svg';
export const clamp=(v,a=0,b=1)=>v<a?a:v>b?b:v,ease=k=>{k=clamp(k);return k*k*(3-2*k)};
export const telefon=()=>innerWidth<=850;
export const svgEl=(n,a={})=>{const e=document.createElementNS(NS,n);for(const k in a)e.setAttribute(k,a[k]);return e};
