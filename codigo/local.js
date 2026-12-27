// El iPhone desenfoca los primeros 30 px, debajo de la hora: ahí todo arranca un poco más abajo
if('standalone'in navigator)document.documentElement.style.setProperty('--top','20px');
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
const escribir=()=>{localStorage.setItem(KEY,JSON.stringify(D));sello=Date.now().toString(36)+Math.random().toString(36).slice(2,7);try{localStorage.setItem(SELLO,sello)}catch{}};
// Cada escritura deja un sello. Si no es el mío, escribió otra pestaña y lo que tengo en memoria quedó viejo
const SELLO='gastos-sello';let sello=localStorage.getItem(SELLO);
const refrescar=()=>{const s=localStorage.getItem(SELLO);if(s===sello)return false;sello=s;D=leer()||{};fire();return true};
const cambiar=f=>{
  if(!cola){refrescar();let antes=D;const c=cola={};c.p=new Promise((ok,no)=>{c.ya=()=>{if(cola!==c)return;cola=null;clearTimeout(c.t);
    if(localStorage.getItem(SELLO)!==sello){const n=D,v=antes;refrescar();antes=D;const m={...D};for(const i in n)if(n[i]!==v[i])m[i]=n[i];for(const i in v)if(!(i in n))delete m[i];D=m}
    try{window.nube?.anotar(antes,D);escribir()}catch{D=antes;fire();no({code:'quota_exceeded'});return}
    pronto();fire();ok();window.nube?.pronto()};c.t=setTimeout(c.ya)})}
  D=f(D);return cola.p};
const doc=(id=Date.now().toString(36)+Math.random().toString(36).slice(2,8))=>({id,
  set:async b=>cambiar(d=>({...d,[id]:b})),
  update:async b=>{if(!D[id])throw{code:'invalid_argument'};return cambiar(d=>({...d,[id]:merge(d[id],b)}))},
  delete:async()=>cambiar(d=>{const{[id]:_,...r}=d;return r})});
const db={collection:()=>({doc,onSnapshot:f=>{subs.push(f);setTimeout(fire)}})};
window.claude={use:async n=>n==='db'?db:n==='user'?{id:async()=>'yo'}:null};
addEventListener('storage',e=>{if(e.key===KEY||e.key===null){cola?.ya();sello=localStorage.getItem(SELLO);D=leer()||{};fire()}});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&tc)copiar()});
window.archivos={put:(id,f)=>idb('readwrite',s=>s.put(f,'pdf:'+id)).then(()=>id),get:id=>idb('readonly',s=>s.get('pdf:'+id)).then(async f=>{if(!f)throw 0;return new Uint8Array(await f.arrayBuffer())}),del:id=>idb('readwrite',s=>s.delete('pdf:'+id))};
window.respaldo={load:()=>D,restore:d=>cambiar(x=>merge(x,d))};
// Lo que usa la nube para leer y escribir en el teléfono
let listo=!!sano,cuando=[];const lista=()=>{listo=true;cuando.forEach(f=>f());cuando=[]};
window.telefono={perdido:!sano,D:()=>D,asentar:()=>{cola?.ya();refrescar()},listo:()=>listo,cuandoListo:f=>listo?setTimeout(f):cuando.push(f),
  aplicar:c=>{refrescar();const a=D,n={...D};for(const i in c)if(c[i]==null)delete n[i];else n[i]=c[i];D=n;try{escribir()}catch{D=a;throw{t:'lugar',code:'quota_exceeded'}}pronto();fire()},
  guardarAparte:k=>idb('readwrite',s=>s.put(D,k)),
  vaciar:async()=>{cola?.ya();D={};localStorage.setItem(KEY,'{}');clearTimeout(tc);tc=0;fire();await idb('readwrite',s=>s.clear()).catch(()=>{})}};
if(sano)pronto();
else idb('readonly',s=>s.get('ultima')).then(d=>{if(!d||typeof d!=='object')return;const c={};for(const i in d)if(!(i in D))c[i]=d[i];if(Object.keys(c).length)telefono.aplicar(c)}).catch(()=>{}).finally(lista);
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
