// Wczytywanie modeli 3D. Najpierw widać nieruchomy kadr, a biblioteka i model pobierają się dopiero, gdy scena jest blisko ekranu.
async function whenNear(stage){
 if(document.readyState!=='complete')await new Promise(resolve=>addEventListener('load',resolve,{once:true}));
 await stage.querySelector('img').decode().catch(()=>{});
 // Chwila na narysowanie kadru, zanim biblioteka 3D zajmie łącze i procesor.
 await new Promise(resolve=>setTimeout(resolve,200));
 await new Promise(resolve=>{
  new IntersectionObserver((entries,observer)=>{
   if(entries.at(-1).isIntersecting){observer.disconnect();resolve()}
  },{rootMargin:'250px'}).observe(stage);
 });
}
// Plik modelu jest spakowany gzipem. Część serwerów rozpakowuje go sama, dlatego sprawdzamy nagłówek.
async function fetchModel(url){
 const response=await fetch(url,{priority:'low'});
 if(!response.ok)throw new Error('Nie udało się wczytać '+url);
 const data=await response.arrayBuffer(),[a,b]=new Uint8Array(data,0,2);
 if(a!==0x1f||b!==0x8b)return data;
 return new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}
export async function loadModel(stage,url){
 await whenNear(stage);
 const [T,{RoomEnvironment},{mergeGeometries},loader,data]=await Promise.all([
  import('./vendor/three.js?v=f7cee3c7'),import('./vendor/RoomEnvironment.js?v=59a4da0e'),import('./vendor/BufferGeometryUtils.js?v=78a52a59'),
  url&&import('./vendor/GLTFLoader.js?v=2daaa9a3'),url&&fetchModel(url)
 ]);
 return {T,RoomEnvironment,mergeGeometries,GLTFLoader:loader?.GLTFLoader,data};
}
// Dopasowanie modelu 3D do zmierzonej płynności. Podajemy czas między klatkami ciągłego ruchu.
// Płynny wariant zaczyna od 60 klatek na sekundę. Gdy urządzenie nie nadąża, przechodzi na równe 30,
// potem zmniejsza liczbę pikseli. W ostateczności ruch staje i można go wznowić przyciskiem.
export function matchPace(smooth,setScale,stop){
 // Skala rozdzielczości i najkrótszy odstęp między klatkami w ms.
 const steps=(smooth?[[1,12],[.8,12]]:[]).concat([[1,30],[.8,30],[.64,30],[.5,30]]);
 let level=0,sum=0,count=0,settled=false;
 return {
  gap:()=>steps[level][1],
  add(ms){
   if(settled||ms>1000){sum=count=0;return}
   sum+=ms;count++;
   if(sum<1600)return;
   const mean=sum/count;sum=count=0;
   if(mean<(steps[level][1]<30?21.5:46))return;
   if(level<steps.length-1){
    level=mean>90?steps.length-1:level+1;
    setScale(steps[level][0]);
   }else if(mean>70){settled=true;stop()}
  }
 };
}
