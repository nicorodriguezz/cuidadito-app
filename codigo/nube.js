<script>
{
// La nube. Todo se guarda primero en el teléfono y enseguida en la cuenta, así la app anda igual sin internet.
// E es lo que se sabe de la cuenta: quién entró, hasta dónde se leyó (s), qué falta subir (p: cada cosa con cómo estaba antes)
// y qué se mandó sin saber si llegó (q: cada versión por su huella). t es este teléfono
const C=/*NUBE*/null,K='pesito-nube',tel=window.telefono;
if(C){
const ya=()=>Date.now(),obj=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
const leer=()=>{try{const e=JSON.parse(localStorage.getItem(K));return e&&e.id&&e.p?e:null}catch{return null}};
let E=leer(),oyentes=[],err='',corriendo=null,otra=false,faltan=0,t1=0,t2=0,mas=false,tam=200,vista='';
const poner=()=>{try{E?localStorage.setItem(K,JSON.stringify(E)):localStorage.removeItem(K)}catch{throw{t:'lugar',code:'quota_exceeded'}}};
// Antes de tocar E se vuelve a leer: otra pestaña pudo haber anotado algo. Si en el medio alguien salió, no se toca nada
const con=f=>{const e=leer();if(!E||!e||e.id!==E.id){if(E&&!e)E=null;return}E=e;const x=f(E);poner();return x};
let sesion=0,oculta=document.visibilityState==='hidden';
// Solo escribe la pestaña que se está viendo: si en el medio se ocultó o cambió la sesión, se deja todo como estaba
const sigue=s=>{if(s!==sesion||!E)throw falla('cambio')},misma=s=>{sigue(s);if(oculta)throw falla('cambio')};
const contar=()=>{const e=estado(),j=JSON.stringify(e);if(j!==vista){vista=j;oyentes.forEach(f=>f(e))}};
// La base cambia el orden de los campos, así que se compara por contenido
const cl=o=>Object.keys(o).filter(k=>o[k]!==undefined);
const igual=(a,b)=>{if(a===b)return true;if(a==null||b==null||typeof a!=='object'||typeof b!=='object'||Array.isArray(a)!==Array.isArray(b))return false;const k=cl(a);return k.length===cl(b).length&&k.every(x=>b[x]!==undefined&&igual(a[x],b[x]))};
// Junta lo que cambió acá (l) con lo que cambió en otro teléfono (r), campo por campo, mirando cómo estaba antes (b).
// Si los dos tocaron lo mismo, queda lo de acá, salvo que se pida que gane la cuenta
const canon=o=>Array.isArray(o)?o.map(canon):obj(o)?Object.fromEntries(cl(o).sort().map(k=>[k,canon(o[k])])):o;
const huella=o=>{const s=JSON.stringify(canon(o??0));let h=5381,g=52711;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);h=(h*33^c)>>>0;g=(Math.imul(g,31)+c)>>>0}return h.toString(36)+g.toString(36)};
const tres=(b,l,r,g)=>{
  if(igual(l,r)||igual(b,r))return l;if(igual(b,l))return r;
  if(obj(l)&&obj(r)){const o={},B=obj(b)?b:{};for(const k of new Set([...Object.keys(l),...Object.keys(r)])){const v=tres(B[k],l[k],r[k],g);if(v!==undefined)o[k]=v}return o}
  return l===undefined?r:r===undefined?l:g?r:l};
// Estos valen enteros: mezclar campos de dos versiones daría una cuenta mal
const ENTEROS=/^_(plata|meta|plan)$/;
const juntar=(i,b,l,r,g)=>{
  if(!l&&!r)return null;
  if(!l)return b&&igual(b,r)?null:r; // acá se borró: vale, salvo que del otro lado lo hayan cambiado
  if(!r)return b&&igual(b,l)?null:l;
  if(ENTEROS.test(i))return igual(b||undefined,l)||g?r:l;
  return tres(b||undefined,l,r,g)};

// ---- Pedidos
const falla=(t,x)=>Object.assign(new Error(t),{t},x);
async function pedir(camino,{m='POST',b,h,token,crudo,ms=25000,viva}={}){
  const c=new AbortController(),to=setTimeout(()=>c.abort(),ms),bl=b instanceof Blob;
  try{
    const r=await fetch(C.url+camino,{method:m,signal:c.signal,cache:'no-store',...(viva&&{keepalive:true}),headers:{apikey:C.llave,...(token?{Authorization:'Bearer '+token}:{}),...(b!==undefined&&!bl?{'Content-Type':'application/json'}:{}),...h},body:b===undefined?undefined:bl?b:JSON.stringify(b)});
    if(crudo&&r.ok)return await r.blob();
    const x=await r.text();let j=null;try{j=x?JSON.parse(x):null}catch{if(r.ok)throw falla('red')} // un portal de wifi contesta cualquier cosa
    if(r.ok)return j;
    throw falla(r.status===401||r.status===403?'sesion':r.status>=500||r.status===429||r.status===408?'red':'dato',{estado:r.status,codigo:String(j?.error_code||j?.error||j?.code||''),msg:String(j?.msg||j?.message||'')});
  }catch(e){throw e?.t?e:falla('red')}finally{clearTimeout(to)}
}
let renovando=null;
const vencida=()=>{con(e=>{e.v=1});contar();return falla('sesion')};
const llave=()=>{
  if(!E||E.v)return Promise.reject(falla('sesion'));
  if(E.x-ya()>60000)return Promise.resolve(E.a);
  return renovando??=(async()=>{
    const f=async()=>{
      const e=leer();if(e&&E&&e.id===E.id&&e.r!==E.r&&e.x-ya()>60000){E=e;return E.a} // la renovó otra pestaña
      const s=sesion,j=await pedir('/auth/v1/token?grant_type=refresh_token',{b:{refresh_token:E.r}});sigue(s);
      con(e=>{e.a=j.access_token;e.r=j.refresh_token;e.x=ya()+j.expires_in*1000});sigue(s);return E.a};
    try{return await(navigator.locks?navigator.locks.request(K+'-llave',f):f())}catch(e){throw e.t==='dato'||e.t==='sesion'?vencida():e}finally{renovando=null}
  })()};
async function pedirMio(camino,o={}){for(let k=0;;k++){const token=await llave();try{return await pedir(camino,{...o,token})}catch(e){if(e.t!=='sesion')throw e;if(k)throw e.estado===401?vencida():e;if(!E)throw e;con(x=>{x.x=0})}}}
const rpc=(f,b,o)=>pedirMio('/rest/v1/rpc/'+f,{b,...o});

// ---- Subir y bajar
const malos=new Map(); // lo que la nube no aceptó: queda en el teléfono y no se insiste con lo mismo
const pend=()=>E?Object.keys(E.p).filter(i=>!(malos.has(i)&&malos.get(i)===(tel.D()[i]??null))):[];
function anotar(antes,despues){
  if(!E)return;const n=[];
  for(const i in despues)if(antes[i]!==despues[i])n.push(i);
  for(const i in antes)if(!(i in despues))n.push(i);
  if(n.length)con(e=>{for(const i of n)if(!(i in e.p))e.p[i]=antes[i]??0})}
const mandado=ids=>con(e=>{const D=tel.D(),q=e.q??={};for(const i of ids){const v=q[i]??={},h=huella(D[i]);delete v[h];v[h]=D[i]??0;const k=Object.keys(v);if(k.length>40)delete v[k[0]]}});
const paquete=(ids,D)=>ids.map(i=>({i,d:D[i]??null,v:huella(D[i])}));
function recibir(r,foto){
  tel.asentar();con(e=>{
    const no=new Set(r.no),D=tel.D(),c={},p=e.p,q=e.q??={};
    for(const i in foto)if(!no.has(i)){delete q[i];if(igual(D[i]??null,foto[i]))delete p[i];else p[i]=foto[i]??0}
    for(const{i,d,h}of r.lista){ // h: la última versión de este teléfono que ya está en la que llega. Se junta desde ahí
      if(i in p){const m=juntar(i,(h&&q[i]&&h in q[i]?q[i][h]:p[i])||null,D[i]??null,d);delete q[i];if(igual(m,d))delete p[i];else p[i]=d??0;if(!igual(m,D[i]??null))c[i]=m}
      else if(!igual(D[i]??null,d))c[i]=d}
    if(Object.keys(c).length)tel.aplicar(c); // primero los datos y después hasta dónde se leyó: si se corta en el medio, se vuelve a leer
    e.s=r.hasta;mas=r.mas});faltan=pend().length;contar()}
async function ciclo(){
  const s=sesion;for(let v=0;v<900;v++){misma(s);
    tel.asentar();const D=tel.D();for(const[i,v]of malos)if((D[i]??null)!==v){malos.delete(i);if(!D[i])con(e=>{if(!e.p[i])delete e.p[i]})} // se corrigió, o se borró sin haber llegado nunca
    const ids=mas?[]:pend().slice(0,tam),foto={};for(const i of ids)foto[i]=D[i]??null;if(ids.length)mandado(ids);
    let r;try{r=await rpc('sincronizar',{desde:E.s,cambios:paquete(ids,foto),tel:E.t})}
    catch(e){misma(s); // algo de lo que se manda no sirve: se busca cuál, partiendo a la mitad, y el resto sigue
      if(e.t!=='dato'||!ids.length)throw e;if(ids.length===1){malos.set(ids[0],foto[ids[0]]);tam=200}else tam=Math.ceil(ids.length/2);continue}
    misma(s);recibir(r,foto);tam=Math.min(200,tam*2);if(!mas&&!pend().length)return}
}
// Todo desde cero contra la cuenta: si algo quedó distinto por lo que sea, se arregla solo
async function comparar(){
  const s=sesion,R={};let d=0,m;do{const r=await rpc('sincronizar',{desde:d});misma(s);for(const x of r.lista)R[x.i]=x.d;d=r.hasta;m=r.mas}while(m);
  tel.asentar();con(e=>{const D=tel.D(),c={},p=e.p;for(const i in D)if(!(i in p)){if(!(i in R))p[i]=0;else if(!igual(D[i],R[i]))c[i]=R[i]}for(const i in R)if(R[i]&&!(i in D)&&!(i in p))c[i]=R[i];
    if(Object.keys(c).length)tel.aplicar(c);e.rv=ya()})}
const ESPERA=[4,10,30,60,180,300];let intentos=0,todo=!!tel.perdido;
function sincronizar(){
  if(!E||E.v||!tel.listo()||oculta)return Promise.resolve();
  if(corriendo){otra=true;return corriendo}
  clearTimeout(t1);clearTimeout(t2);
  const f=async()=>{
    if(!E)return;const e=leer();if(!e||e.id!==E.id)return location.reload();E=e; // otra pestaña pudo haber avanzado
    const s=sesion,t=todo||ya()-(E.rv||0)>6048e5;todo=false;if(t)try{await comparar()}catch(x){todo=true;throw x}
    await ciclo();con(e=>{e.u=ya()});misma(s);err='';intentos=0;contar();
    for(const g of[mirarCaja,pdfs,hojear,agendar])try{await g();misma(s)}catch(x){if(x?.t!=='dato')throw x}}; // si no aceptan un archivo o un aviso, los datos igual ya están
  const p=(async()=>{try{await(navigator.locks?navigator.locks.request(K,{ifAvailable:true},l=>l?f():(t2=setTimeout(sincronizar,2500),null)):f())}
    catch(e){if(e?.t==='cambio')err='';else{err=e?.t||'raro';if(!e?.t)console.error('nube',e)}if(err&&err!=='sesion')t2=setTimeout(sincronizar,ESPERA[Math.min(intentos++,5)]*1000)}
    if(corriendo===p)corriendo=null;faltan=pend().length;contar();if(otra){otra=false;pronto()}})();
  corriendo=p;contar();return p}
const pronto=()=>{if(!E||E.v)return;faltan=pend().length;contar();if(corriendo){otra=true;return}clearTimeout(t1);t1=setTimeout(sincronizar,1200)};

// ---- Los PDF de los resúmenes también van a la cuenta
const local=window.archivos,sinEste=new Set();
const quePdf=()=>{const D=tel.D();return Object.keys(D).filter(i=>i.startsWith('_r_')&&typeof D[i].pdf==='string'&&/^[\w-]{1,80}$/.test(D[i].pdf)).map(i=>D[i].pdf)};
async function pdfs(){
  const s=sesion;for(const id of Object.keys(E.fd||{})){try{await pedirMio(`/storage/v1/object/resumenes/${E.id}/${id}`,{m:'DELETE'})}catch(e){if(e.t==='red'||e.t==='sesion')throw e}misma(s);con(e=>{delete e.fd?.[id];delete e.f[id]})}
  for(const id of quePdf()){misma(s);if(E.f[id]||sinEste.has(id))continue;
    let u;try{u=await local.get(id)}catch{sinEste.add(id);continue}
    try{await pedirMio(`/storage/v1/object/resumenes/${E.id}/${id}`,{b:new Blob([u],{type:'application/pdf'}),h:{'Content-Type':'application/pdf','x-upsert':'true'},ms:90000})}catch(e){if(e.t==='red'||e.t==='sesion')throw e;sinEste.add(id);continue}
    misma(s);con(e=>{e.f[id]=1})}
}
window.archivos={
  put:async(id,f)=>{await local.put(id,f);sinEste.delete(id);con(e=>{delete e.f[id];if(e.fd)delete e.fd[id]});pronto();return id},
  get:async id=>{try{return await local.get(id)}catch(e){if(!E)throw e;const b=await pedirMio(`/storage/v1/object/authenticated/resumenes/${E.id}/${id}`,{m:'GET',crudo:1,ms:60000});local.put(id,b).then(()=>con(e=>{e.f[id]=1})).catch(()=>{});return new Uint8Array(await b.arrayBuffer())}},
  del:async id=>{con(e=>{(e.fd??={})[id]=1});pronto();return local.del(id).catch(()=>{})}};

// ---- La hoja de los dos: sube la copia chica de lo que marcó esta persona y baja la de la otra.
// En E.h queda la hoja: k cuál es, m lo de la otra persona por mes, s hasta dónde se leyó, g la huella de lo mío que ya subió
let hojaVista=false;const VACIA=huella([]);
const tomarHoja=(r,mio)=>{con(e=>{const a=e.h;if(!r.hoja){if(a){delete e.h;if(a.otro&&!mio)e.hc=a.otro}return}
  const h=a&&a.k===r.hoja?a:{k:r.hoja,m:{},g:{},s:0};h.yo=r.yo;h.otro=r.otro||'';h.codigo=r.codigo||'';h.vence=r.vence;h.creada=String(r.creada).slice(0,7);
  for(const m in r.meses){if(r.meses[m]?.length)h.m[m]=r.meses[m];else delete h.m[m];h.nuevo=1}h.s=r.hasta;e.h=h;delete e.hc});contar()};
const cambiosHoja=()=>{const h=E?.h,D=h&&window.miHoja?.(h)||{},c={};for(const m in D)if((h.g[m]||VACIA)!==huella(D[m]))c[m]=D[m];return c};
async function hojear(){ // una vez al abrir pregunta si hay hoja, y después solo si la hay
  if(!E||!E.h&&hojaVista)return;
  for(let v=0;v<2;v++){const s=sesion,k=E.h?.k,c=cambiosHoja(),r=await rpc('hoja',{p:{desde:E.h?.s||0,...(k&&{hoja:k}),...(Object.keys(c).length&&{meses:c})}});misma(s);hojaVista=true;tomarHoja(r);
    if(k&&r.hoja===k){con(e=>{for(const m in c)if(e.h)e.h.g[m]=huella(c[m])});return}if(!r.hoja)return}}
const hojaMia={
  lista:()=>!!E,ver:async()=>{await sincronizar()},cerrada:()=>E?.hc||'',alCambiar:f=>{const g=()=>f(E?.h?{...E.h}:null);oyentes.push(g);g()},
  mirar:async codigo=>{const r=await rpc('hoja',{p:{accion:'mirar',codigo}});if(r.error)throw falla('dato',{codigo:r.error});return r},
  hacer:async p=>{const s=sesion,r=await rpc('hoja',{p:{...p,desde:E?.h?.s||0}});sigue(s);if(r.error)throw falla('dato',{codigo:r.error});tomarHoja(r,p.accion==='salir');pronto();return r},
  vista:()=>{if(E?.h?.nuevo||E?.hc){con(e=>{if(e.h)delete e.h.nuevo;delete e.hc});contar()}}};

// ---- El buzón: lo que se manda con "Compartir" desde el iPhone. Se mira al abrir la app, al volver y una vez por minuto
let caja=null,cuandoCaja=0;
const conCaja=()=>!!(E.bz||tel.D()._ajustes?.buzon),rutaCaja=i=>`/storage/v1/object/resumenes/${E.id}/${i}`;
const tomarCaja=r=>{caja=r?.clave?r:null;cuandoCaja=ya();if(caja&&E&&!E.bz)con(e=>{e.bz=1});contar();return caja};
async function mirarCaja(){if(!E||!conCaja()||ya()-cuandoCaja<50000)return;const s=sesion,r=await rpc('buzon',{p:{}});misma(s);tomarCaja(r)}
const buzon={
  dir:()=>caja?C.url+'/functions/v1/recibir?c='+caja.clave:'',anduvo:()=>!!caja?.anduvo,hay:()=>caja?.archivos||[],
  abrir:async()=>tomarCaja(await rpc('buzon',{p:{abrir:1}})),cambiar:async()=>tomarCaja(await rpc('buzon',{p:{cambiar:1}})),
  mirar:async()=>tomarCaja(await rpc('buzon',{p:{}})),
  bajar:async x=>new Blob([await pedirMio('/storage/v1/object/authenticated/resumenes/'+E.id+'/'+x.i,{m:'GET',crudo:1,ms:60000})],{type:x.t}),
  // Ya lo vio: se tacha y se borra. Si justo se corta la señal, vuelve a aparecer la próxima vez
  listo:async x=>{if(caja)caja={...caja,archivos:caja.archivos.filter(y=>y.i!==x.i)};contar();const r=await rpc('buzon',{p:{listo:x.i}});await pedirMio(rutaCaja(x.i),{m:'DELETE'}).catch(()=>{});tomarCaja(r)}};

// ---- Avisos con la app cerrada
const enB64=s=>Uint8Array.from(atob(s.replace(/-/g,'+').replace(/_/g,'/')),c=>c.charCodeAt(0));
const susc=async()=>{try{return await(await navigator.serviceWorker.getRegistration())?.pushManager?.getSubscription()||null}catch{return null}};
const zona=()=>{try{return Intl.DateTimeFormat().resolvedOptions().timeZone}catch{return null}};
const horaAv=()=>{const h=tel.D()._ajustes?.avisos;return Number.isInteger(h)&&h>=0&&h<24?h:null}; // la hora vale para toda la cuenta
// La pregunta de la noche: a las 21, solo si hoy no anotó nada. Se apaga en Perfil
const nocheAv=()=>({noche:tel.D()._ajustes?.noche===false?null:21,anoto:window.anoto?.()||null});
async function anotarTel(s,h){
  const j=s.toJSON(),dias=window.agenda?.()||{},no=nocheAv();const r=await rpc('avisos',{p:{telefono:{extremo:s.endpoint,p256dh:j.keys.p256dh,auth:j.keys.auth,nombre:/iPhone/.test(navigator.userAgent)?'iPhone':/Android/.test(navigator.userAgent)?'Android':'Computadora'},dias,...no,hora:h,zona:zona()}});
  con(e=>{e.n=s.endpoint;e.g=huella([h,dias,no])});return r}
async function agendar(){ // sube qué avisar cada día, solo si cambió
  if(!E||horaAv()===null||!window.agenda)return;
  if(E.n&&'Notification'in window&&Notification.permission==='granted'){const s=await susc();if(!s||s.endpoint!==E.n){const n=await suscribir().catch(e=>{if(e?.t)throw e;return null});if(n)return void await anotarTel(n,horaAv())}} // el celular cambió la suscripción
  const h=horaAv(),dias=window.agenda(),no=nocheAv(),g=huella([h,dias,no]);if(g===E.g)return;
  await rpc('avisos',{p:{dias,...no,hora:h,zona:zona()}});con(e=>{e.g=g})}
async function suscribir(){
  const reg=await navigator.serviceWorker.ready,k=(await rpc('avisos',{p:{}})).llave;if(!k)throw falla('red');
  const v=await reg.pushManager.getSubscription();if(v){const a=v.options?.applicationServerKey;if(a&&!igual([...new Uint8Array(a)],[...enB64(k)]))await v.unsubscribe();else return v}
  return reg.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:enB64(k)})}

// ---- Entrar y salir
const preparar=async j=>{ // baja lo de la cuenta antes de tocar nada de este teléfono
  const S={mail:j.user.email,id:j.user.id,a:j.access_token,r:j.refresh_token,x:ya()+j.expires_in*1000,t:[...crypto.getRandomValues(new Uint8Array(9))].map(x=>x.toString(36).padStart(2,'0')).join(''),s:0,p:{},q:{},f:{},u:0},R={};let m;
  do{const r=await pedir('/rest/v1/rpc/sincronizar',{b:{desde:S.s},token:S.a});for(const{i,d}of r.lista)R[i]=d;S.s=r.hasta;m=r.mas}while(m);
  tel.asentar();const L=tel.D(),mio=Object.keys(L).filter(i=>i!=='_ajustes'&&i!=='_mail'),suyo=Object.keys(R).filter(i=>R[i]&&i!=='_ajustes'&&i!=='_mail'),dist=mio.filter(i=>!R[i]||!igual(L[i],R[i]));
  return{S,R,aca:dist.length,cuenta:suyo.length,preguntar:suyo.length>0&&dist.length>0}};
async function instalar({S,R},modo){
  tel.asentar();const L=tel.D(),c={};
  if(modo==='cuenta'){await tel.guardarAparte('antes-de-entrar').catch(()=>{});for(const i in L)c[i]=R[i]??null}
  else for(const i in L){if(!R[i]){S.p[i]=0;continue}const m=juntar(i,null,L[i],R[i],1);if(!igual(m,R[i]))S.p[i]=R[i];c[i]=m}
  for(const i in R)if(R[i]&&!(i in c))c[i]=R[i];
  const antes={...L};E=null;sesion++;tel.aplicar(c);E=S;S.rv=ya();
  try{poner()}catch(e){E=null;const v={};for(const i in tel.D())v[i]=antes[i]??null;for(const i in antes)v[i]=antes[i];tel.aplicar(v);localStorage.removeItem(K);throw e}
  err='';intentos=0;todo=false;hojaVista=false;caja=null;cuandoCaja=0;corriendo=null;malos.clear();sinEste.clear();mas=false;tam=200;faltan=pend().length;contar();sincronizar()}
async function cerrar(){ // al salir, los datos quedan en la cuenta y se borran de este teléfono
  const e=E;E=null;caja=null;sesion++;corriendo=null;clearTimeout(t1);clearTimeout(t2);localStorage.removeItem(K);
  if(e){const s=await susc();if(s){if(!e.v)await pedir('/rest/v1/rpc/avisos',{b:{p:{baja:s.endpoint}},token:e.a,ms:6000}).catch(()=>{});await s.unsubscribe().catch(()=>{})}if(!e.v)await pedir('/auth/v1/logout?scope=local',{token:e.a,ms:6000}).catch(()=>{})}
  err='';await tel.vaciar();vista='';contar()}

function estado(){return{llego:E?buzon.hay().map(x=>x.i).join():'',mail:E?.mail||'',vencida:!!E?.v,faltan:E?faltan:0,trabajando:!!corriendo,error:err,ultima:E?.u||0,rechazados:E?[...malos].filter(([i,v])=>i in E.p&&(tel.D()[i]??null)===v).length:0,avisos:!!E?.n,hoja:E?.h?[E.h.k,E.h.s,E.h.yo,E.h.otro,E.h.codigo,E.h.nuevo||0].join('|'):E?.hc||''}}
window.nube={
  estado,alCambiar:f=>{oyentes.push(f);f(estado())},anotar,pronto,sincronizar,
  crear:(mail,clave)=>pedir('/functions/v1/cuenta',{b:{accion:'crear',mail,clave}}),
  entrar:async(mail,clave)=>preparar(await pedir('/auth/v1/token?grant_type=password',{b:{email:mail.trim().toLowerCase(),password:clave}})),
  instalar,salir:cerrar,hoja:hojaMia,buzon,
  // Enlace con Mercado Pago: está solo si la función del servidor tiene sus llaves
  mp:C.mp?{ver:()=>pedirMio('/functions/v1/mp',{b:{accion:'ver'}}),conectar:desde=>pedirMio('/functions/v1/mp',{b:{accion:'conectar',desde}}),traer:()=>pedirMio('/functions/v1/mp',{b:{accion:'traer'}}),sacar:()=>pedirMio('/functions/v1/mp',{b:{accion:'sacar'}})}:null,
  // Con la sesión vencida, si vuelve a entrar la misma persona sigue donde estaba, sin perder lo que no se subió
  volver:async(mail,clave)=>{const j=await pedir('/auth/v1/token?grant_type=password',{b:{email:mail.trim().toLowerCase(),password:clave}});if(!E||j.user.id!==E.id)throw falla('otra');con(e=>{e.a=j.access_token;e.r=j.refresh_token;e.x=ya()+j.expires_in*1000;delete e.v});err='';contar();sincronizar()},
  olvido:mail=>pedir('/auth/v1/recover?redirect_to='+encodeURIComponent(location.origin+location.pathname),{b:{email:mail.trim().toLowerCase()}}),
  clave:async(clave,token)=>token?pedir('/auth/v1/user',{m:'PUT',b:{password:clave},token}):pedirMio('/auth/v1/user',{m:'PUT',b:{password:clave}}),
  borrarCuenta:async()=>{await pedirMio('/functions/v1/cuenta',{b:{accion:'borrar'}});E=null;sesion++;corriendo=null;clearTimeout(t1);clearTimeout(t2);localStorage.removeItem(K);err='';vista='';contar();const s=await susc();await s?.unsubscribe().catch(()=>{})},
  revisar:async()=>{todo=true;if(corriendo)await corriendo;await sincronizar()},
  avisos:{
    puede:()=>{const ios=/iPhone|iPad/.test(navigator.userAgent)||/Mac/.test(navigator.userAgent)&&navigator.maxTouchPoints>1,suelta=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;return ios&&!suelta?'instalar':!('serviceWorker'in navigator&&'PushManager'in window&&'Notification'in window)?'no':Notification.permission==='denied'?'bloqueado':'si'},
    activos:async()=>horaAv()!==null&&!!E?.n&&'Notification'in window&&Notification.permission==='granted'&&!!await susc(),hora:horaAv,
    activar:async h=>{if(await Notification.requestPermission()!=='granted')return false;const s=await suscribir();await anotarTel(s,h);contar();return true},
    probar:async()=>(await rpc('avisos',{p:{probar:E?.n||''}})).probando===true,
    apagar:async()=>{const s=await susc();con(e=>{delete e.n});if(s){await rpc('avisos',{p:{baja:s.endpoint}}).catch(()=>{});await s.unsubscribe().catch(()=>{})}contar()}}
};
faltan=pend().length;
addEventListener('storage',e=>{if(e.key===K){const v=E?.id;E=leer();if(v&&!E)location.reload();faltan=pend().length;contar()}});
addEventListener('online',()=>{intentos=0;sincronizar()});
// Al cerrar o cambiar de app manda lo que falta sin esperar respuesta. Al volver se confirma: lo que llegó, se tacha
function alIrse(){
  oculta=true;clearTimeout(t1);clearTimeout(t2);tel.asentar();if(!E||E.v||E.x-ya()<30000)return;const token=E.a,hc=cambiosHoja();if(Object.keys(hc).length)pedir('/rest/v1/rpc/hoja',{token,b:{p:{hoja:E.h.k,desde:E.h.s,meses:hc}},viva:JSON.stringify(hc).length<20000}).catch(()=>{});
  const ids=pend().slice(0,600);if(!ids.length)return;try{mandado(ids)}catch{return}const desde=E.s,yo=E.t,l=paquete(ids,tel.D());
  (async()=>{for(let k=0;k<l.length&&oculta;k+=200){const b={desde,cambios:l.slice(k,k+200),tel:yo},v=()=>pedir('/rest/v1/rpc/sincronizar',{token,b,viva:JSON.stringify(b).length<50000});await v().catch(e=>{if(e.t==='red'&&oculta)return pedir('/rest/v1/rpc/sincronizar',{token,b});throw e})}})().catch(()=>{})}
const seVe=()=>{if(!oculta)return;oculta=false;cuandoCaja=0;tel.asentar();E=leer();faltan=pend().length;intentos=0;sincronizar()};
document.addEventListener('visibilitychange',()=>document.visibilityState==='hidden'?alIrse():seVe());
for(const e of['pageshow','focus'])addEventListener(e,()=>{if(document.visibilityState!=='hidden')seVe()});
addEventListener('pointerdown',seVe,{capture:true,passive:true});addEventListener('pagehide',()=>{if(!oculta)alIrse()});
setInterval(()=>{if(E&&!E.v&&navigator.onLine!==false&&!corriendo&&!intentos)sincronizar()},60000);
tel.cuandoListo(()=>{if(E&&!E.v)sincronizar()});
}
}
</script>
