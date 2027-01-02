<dialog id="mxdlg" aria-labelledby="mxdlgt"><div class="dh"><h2 id="mxdlgt">Mercado Pago</h2><button type="button" class="nav" id="mx_x" aria-label="Cerrar">✕</button></div><div id="mx_b"></div></dialog>
<script>
{
// Enlace con Mercado Pago: se da permiso una sola vez y los gastos llegan solos al buzón de la cuenta.
// Acá se anotan sin preguntar, o se muestran antes, según lo que eligió. mpc: 1 se anotan solos, 2 los muestra antes
const $=i=>document.getElementById(i),{toast,esc}=piezas,N=window.nube,K='pesito-mpc',mail=()=>N.estado().mail,modo=()=>piezas.aj().mpc||0,esMP=x=>x.i.startsWith('mp-');
let est=null,reloj=null;
// ---- Dónde aparece: en Perfil, y arriba de los pasos para traerlo a mano
$('cu_card').insertAdjacentHTML('beforeend','<button class="op" id="cu_mp" hidden><span></span></button>');$('cu_mp').onclick=()=>abrir();
$('mpw').insertAdjacentHTML('afterbegin','<button type="button" class="op" id="mx_i" style="margin-top:8px"><span>Que lleguen solos<small>Conectá Mercado Pago una sola vez</small></span></button>');$('mx_i').onclick=()=>abrir();
function fila(){$('cu_mp').hidden=!mail();$('cu_mp').firstChild.innerHTML='Mercado Pago<small>'+(est?.falla==='permiso'?'<i class="punto no"></i>Se cortó el permiso':modo()?'<i class="punto"></i>Conectado: tus gastos llegan solos':'Conectalo y tus gastos llegan solos')+'</small>'}
const cuando=u=>{const d=new Date(u),h=`${d.getHours()}:${String(d.getMinutes()).padStart(2,'0')}`,T=new Date();return d.toDateString()===T.toDateString()?`hoy a las ${h}`:new Date(T-864e5).toDateString()===d.toDateString()?`ayer a las ${h}`:`el ${d.getDate()}/${d.getMonth()+1} a las ${h}`};
function dibujar(){
  const b=$('mx_b');
  if(!mail()){b.innerHTML='<p style="font-size:17px;margin:14px 0 18px">Para esto necesitás tu cuenta: así tus gastos te llegan a vos y a nadie más.</p><button class="go" id="mx_cu">Crear mi cuenta</button>';$('mx_cu').onclick=()=>{$('mxdlg').close();abrirCuenta('crear')};return}
  if(!est){b.innerHTML='<p class="hint" style="margin:14px 0 10px" role="status">Un momento…</p>';return}
  if(est==='red'){b.innerHTML='<p style="font-size:17px;margin:14px 0 18px">No hay conexión. Probá de nuevo en un rato.</p><button class="ancho" id="mx_r">Probar de nuevo</button>';$('mx_r').onclick=mirar;return}
  const corto=est.conectado&&est.falla==='permiso';
  if(est.conectado&&!corto){
    b.innerHTML=`<p style="margin:14px 0 2px;font-size:17px;font-weight:600"><i class="punto${est.buscando?' va':''}"></i>${est.buscando?'Buscando tus gastos':'Conectado'}</p><p class="hint" role="status" style="margin:0 0 14px">${est.buscando?'Puede tardar unos minutos. Podés cerrar esta ventana: aparecen solos.':est.ultimo?`La última vez fue ${cuando(est.ultimo)}. Busco varias veces por día.`:'Busco varias veces por día.'}</p>
<label class="sw"><span>Anotarlos solos<small>Si lo apagás, te los muestro antes de cargarlos</small></span><input type="checkbox" id="mx_s"${modo()!==2?' checked':''}></label>
<p class="hint" style="margin:14px 0">Lo que pagás con una tarjeta de crédito no viene acá: está en el resumen de esa tarjeta.</p>
<button class="ancho" id="mx_t"${est.buscando?' disabled':''}>Buscar ahora</button><button class="del" id="mx_q">Desconectar</button>`;
    $('mx_s').onchange=e=>piezas.ajuste({mpc:e.target.checked?1:2}).then(()=>traer());
    $('mx_t').onclick=async()=>{$('mx_t').disabled=true;try{const r=await N.mp.traer();if(!r.buscando)toast('Busqué hace un ratito. Probá de nuevo en unos minutos');tomar(r)}catch{toast('No hay conexión. Probá de nuevo en un rato');$('mx_t').disabled=false}};
    $('mx_q').onclick=()=>{b.innerHTML='<p style="font-size:17px;margin:14px 0 4px">Tus gastos de Mercado Pago dejan de llegar solos. Lo que ya está anotado queda.</p><p class="hint">También podés sacarle el permiso desde tu cuenta de Mercado Pago.</p><button class="del" id="mx_si">Desconectar</button><button class="ancho" id="mx_no">Mejor no</button>';$('mx_no').onclick=dibujar;$('mx_si').onclick=async()=>{try{const r=await N.mp.sacar();b.innerHTML='';tomar(r);toast('Listo, Mercado Pago quedó desconectado')}catch{toast('No hay conexión. Probá de nuevo en un rato')}}};
    return}
  b.innerHTML=`${corto?'<p style="margin:14px 0 0;font-size:17px;font-weight:600"><i class="punto no"></i>Se cortó el permiso</p><p class="hint" style="margin:2px 0 0">Pasa si cambiaste tu clave de Mercado Pago o si lo sacaste vos. Conectalo de nuevo y sigue donde estaba.</p>':'<p style="margin:14px 0 0;font-size:17px;line-height:1.45">Lo que pagás con tu plata de Mercado Pago se anota solo: el QR, las transferencias y los pagos desde la app.</p>'}
<ol class="pas"><li>Tocá <b>Conectar</b> y entrá en Mercado Pago, como siempre.</li><li>Aceptá el permiso.</li><li>Volvé acá. En unos minutos aparecen tus gastos.</li></ol>
<button class="go" id="mx_c">Conectar</button><p class="hint" style="margin:12px 0 0">Tu clave la ponés en Mercado Pago, nunca acá.</p>`;
  $('mx_c').onclick=async()=>{const c=$('mx_c');c.disabled=true;c.textContent='Abriendo Mercado Pago';
    try{const h=piezas.mpHasta(),r=await N.mp.conectar(h?sig(h):'');if(!r.ir)throw 0;try{localStorage.setItem(K,1)}catch{}location.href=r.ir;setTimeout(()=>{if($('mx_c')){c.disabled=false;c.textContent='Conectar'}},4000)}catch{c.disabled=false;c.textContent='Conectar';toast('No pude abrir Mercado Pago. Probá de nuevo en un rato')}};
}
// El día siguiente a lo último cargado: lo anterior ya está y no se trae de nuevo
const sig=d=>{const x=new Date(d+'T12:00');x.setDate(x.getDate()+1);const h=new Date(),f=x>h?h:x;return`${f.getFullYear()}-${String(f.getMonth()+1).padStart(2,'0')}-${String(f.getDate()).padStart(2,'0')}`};
function tomar(r){
  const antes=est;est=r;clearTimeout(reloj);
  const m=r.conectado&&r.falla!=='permiso';
  if(m&&!modo())piezas.ajuste({mpc:1,buzon:piezas.aj().buzon||1}).then(()=>toast('Mercado Pago quedó conectado'));
  if(!m&&modo())piezas.ajuste({mpc:null}).then(()=>r.falla==='permiso'&&!$('mxdlg').open&&toast('Se cortó el permiso de Mercado Pago',()=>abrir(),'Conectar'));
  if(m){try{localStorage.removeItem(K)}catch{}if(antes?.buscando&&!r.buscando||!antes)N.buzon.mirar().catch(()=>{})}
  if(r.buscando)reloj=setTimeout(mirar,9000);
  fila();if($('mxdlg').open&&!$('mx_si'))dibujar()}
async function mirar(){if(!mail())return;try{tomar(await N.mp.ver())}catch{if(!est||est==='red'){est='red';if($('mxdlg').open)dibujar()}else if(est.buscando)reloj=setTimeout(mirar,15000)}}
const abrir=window.abrirMP=()=>{if($('idlg').open)$('idlg').close();if(est==='red')est=null;dibujar();if(!$('mxdlg').open)$('mxdlg').showModal();$('mxdlg').scrollTop=0;mirar()};
$('mx_x').onclick=()=>$('mxdlg').close();

// ---- Lo que dejó el servidor se anota sin abrir nada. Si hay una ventana abierta, espera a que se cierre
let yendo=false;const hechos=new Set();
async function traer(){
  if(yendo||modo()!==1||document.visibilityState!=='visible')return;const x=N.buzon.hay().find(x=>esMP(x)&&!hechos.has(x.i));if(!x)return;yendo=true;
  try{
    let f;try{f=await N.buzon.bajar(x)}catch(e){if(e?.estado===400||e?.estado===404){hechos.add(x.i);await N.buzon.listo(x)}return}
    const l=await window.anotarSolo(f);if(!l)return;
    hechos.add(x.i);await N.buzon.listo(x).catch(()=>{});
    if(l.length)toast(l.length===1?`Anoté un gasto de Mercado Pago: ${l[0].name}`:`Anoté ${l.length} gastos de Mercado Pago`,()=>piezas.verMes(l[0].date),'Ver');
  }catch{}finally{yendo=false}}
N.alCambiar(()=>{fila();traer()});document.addEventListener('close',()=>setTimeout(traer,600),true);setInterval(traer,30000);
// Al volver de dar el permiso
document.addEventListener('visibilitychange',()=>{let p=0;try{p=localStorage.getItem(K)}catch{}if(document.visibilityState==='visible'){traer();if(p||$('mxdlg').open)mirar()}});
{let p=0;try{p=localStorage.getItem(K)}catch{}if(p||modo())setTimeout(mirar,1500)}

fila();
}
</script>
