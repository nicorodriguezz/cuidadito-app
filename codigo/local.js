// Guardado en el propio teléfono, con la misma interfaz que usa la app
{
const KEY='gastos-v1';let subs=[];
// Segunda copia automática, en otro lugar del teléfono (IndexedDB)
const idb=(modo,f)=>new Promise((ok,no)=>{const q=indexedDB.open('pesito-copia',1);q.onupgradeneeded=()=>q.result.createObjectStore('c');q.onerror=()=>no(q.error);
  q.onsuccess=()=>{const b=q.result,t=b.transaction('c',modo),r=f(t.objectStore('c'));t.oncomplete=()=>{b.close();ok(r.result)};t.onerror=t.onabort=()=>{b.close();no(t.error)}}});
const leer=()=>{try{const d=JSON.parse(localStorage.getItem(KEY));return d&&typeof d==='object'&&!Array.isArray(d)?d:null}catch{return null}};
const merge=(a,b)=>{const o={...a};for(const k in b)o[k]=b[k]&&typeof b[k]==='object'&&!Array.isArray(b[k])?merge(o[k]||{},b[k]):b[k];return o};
const sano=leer();let D=sano||{},cola=null,tc=0;
// La copia espera a que termines de tocar cosas, o a que salgas de la app
const copiar=()=>{clearTimeout(tc);tc=0;return idb('readwrite',s=>s.put(D,'ultima')).catch(()=>{})},pronto=()=>{clearTimeout(tc);tc=setTimeout(copiar,900)};
const fire=()=>{const d=D,k=Object.keys(d).sort();subs.forEach(f=>f({docs:k.map(id=>({id,data:()=>d[id]})),empty:!k.length,metadata:{fromCache:false}}))};
// Los cambios hechos a la vez se escriben juntos. Si no entran en el teléfono, no se cambia nada
const cambiar=f=>{
  if(!cola){const antes=D,c=cola={};c.p=new Promise((ok,no)=>setTimeout(()=>{cola=null;try{localStorage.setItem(KEY,JSON.stringify(D))}catch{D=antes;fire();no({code:'quota_exceeded'});return}pronto();fire();ok()}))}
  D=f(D);return cola.p};
const doc=(id=Date.now().toString(36)+Math.random().toString(36).slice(2,8))=>({id,
  set:async b=>cambiar(d=>({...d,[id]:b})),
  update:async b=>{if(!D[id])throw{code:'invalid_argument'};return cambiar(d=>({...d,[id]:merge(d[id],b)}))},
  delete:async()=>cambiar(d=>{const{[id]:_,...r}=d;return r})});
const db={collection:()=>({doc,onSnapshot:f=>{subs.push(f);setTimeout(fire)}})};
window.claude={use:async n=>n==='db'?db:n==='user'?{id:async()=>'yo'}:null};
addEventListener('storage',e=>{if(e.key===KEY||e.key===null){D=leer()||{};fire()}});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&tc)copiar()});
window.archivos={put:(id,f)=>idb('readwrite',s=>s.put(f,'pdf:'+id)).then(()=>id),get:id=>idb('readonly',s=>s.get('pdf:'+id)).then(async f=>{if(!f)throw 0;return new Uint8Array(await f.arrayBuffer())}),del:id=>idb('readwrite',s=>s.delete('pdf:'+id))};
window.respaldo={load:()=>D,restore:d=>cambiar(x=>merge(x,d))};
if(sano)pronto();
else idb('readonly',s=>s.get('ultima')).then(d=>{if(d&&typeof d==='object')return cambiar(x=>merge(d,x))}).catch(()=>{});
navigator.storage?.persist?.().catch(()=>{});
if('serviceWorker'in navigator){
  // Busca versiones nuevas al abrir y al volver a la app. Si ya la estás usando, espera a la próxima vez que vuelvas para no cortarte
  const sw=navigator.serviceWorker,V='VERSION';let habia=!!sw.controller,nueva=false,toco=false;
  const recargar=()=>{if(nueva&&!document.querySelector('dialog[open]')){nueva=false;location.reload()}};
  addEventListener('pointerdown',()=>toco=true,{once:true,capture:true});
  sw.addEventListener('controllerchange',()=>{const h=habia;habia=true;if(h)sw.controller?.postMessage('version')});
  sw.addEventListener('message',e=>{if(typeof e.data==='string'&&e.data!==V){nueva=true;if(!toco)recargar()}});
  addEventListener('load',()=>sw.register('sw.js',{updateViaCache:'none'}).catch(()=>{}));
  document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){recargar();sw.getRegistration().then(r=>r?.update()).catch(()=>{})}});
}
}
