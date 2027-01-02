<dialog id="atdlg" aria-labelledby="atdlgt"><div class="dh"><h2 id="atdlgt">Compartir a Cuidadito</h2><button type="button" class="nav" id="at_x" aria-label="Cerrar">✕</button></div><div id="at_b"></div></dialog>
<style>#at_b .pas li .ancho{margin:8px 0 2px;height:46px;background:var(--pill);border:0}.atj{border:1px solid var(--line);border-radius:18px;padding:4px 16px;margin:0 0 14px}.atj p{display:flex;justify-content:space-between;gap:12px;margin:0;padding:10px 0;border-top:1px solid var(--line);font-size:15px;color:var(--mut)}.atj p:first-child{border:0;color:var(--ink);font-weight:600}.atj b{font-weight:600;color:#3f8cff;text-align:right}#mpc{border-top:1px solid var(--line);border-bottom:1px solid var(--line);margin:0 0 -1px}</style>
<script>
{
// En el iPhone una página no puede aparecer en "Compartir", pero un Atajo sí: manda el archivo al buzón de la cuenta y acá se abre solo.
// En Android no hace falta: la app instalada ya aparece en Compartir
const $=i=>document.getElementById(i),{toast,esc}=piezas,N=window.nube,L=window.lugar,puede=!!N&&L.ios,mail=()=>N.estado().mail;
const anda=()=>puede&&!!mail()&&(piezas.aj().buzon===2||N.buzon.anduvo());
// Lo que cambia en las ventanas para subir un resumen
window.comparte=()=>{const b=$('mpc');b.hidden=!puede;if(puede)b.innerHTML=`<span>${anda()?'Compartir a Cuidadito':'Que Cuidadito aparezca en Compartir'}<small>${anda()?'Ya anda en este iPhone. Tocá para ver los pasos':'Se arma una sola vez, y no buscás más el archivo'}</small></span>`;return anda()};
if(N){
const pasos=()=>{
  if(!mail()){$('at_b').innerHTML='<p style="font-size:17px;margin:14px 0 18px">Para esto necesitás tu cuenta: así el resumen te llega a vos y a nadie más.</p><button class="go" id="at_cu">Crear mi cuenta</button>';$('at_cu').onclick=()=>{$('atdlg').close();abrirCuenta('crear')};return}
  $('at_b').innerHTML=(anda()?'<p style="margin:12px 0 0;font-size:16px"><i class="punto"></i>Ya anda. En el resumen tocá <b>Compartir</b> y elegí <b>Cuidadito</b>.</p>':'<p style="margin:12px 0 0;font-size:16px;line-height:1.45">Se arma una sola vez, en dos minutos. Después tocás <b>Compartir</b>, elegís <b>Cuidadito</b> y el resumen se abre solo acá.</p>')+
  `<ol class="pas"><li>Copiá tu dirección.<button type="button" class="ancho" id="at_c">Copiar mi dirección</button></li>
<li>Abrí la app Atajos, que ya viene en el iPhone.<a class="ancho" id="at_a" href="shortcuts://create-shortcut">Abrir Atajos</a></li>
<li>Buscá <b>Obtener contenido de URL</b> y tocalo.</li>
<li>Tocá donde dice <b>URL</b> y pegá tu dirección.</li>
<li>Tocá la flechita de al lado. En <b>Método</b> elegí <b>POST</b>.</li>
<li>En <b>Solicitar cuerpo</b> elegí <b>Archivo</b>, y ahí <b>Entrada del atajo</b>.</li>
<li>Tocá la <b>ⓘ</b> y prendé <b>Mostrar en hoja de compartir</b>.</li>
<li>Tocá el nombre, arriba de todo, y ponele <b>Cuidadito</b>.</li></ol>
<p class="hint" style="margin:0 0 6px;font-size:15px">Tiene que quedar así:</p><div class="atj" role="img" aria-label="Obtener contenido de tu dirección. Método: POST. Solicitar cuerpo: Archivo. Archivo: Entrada del atajo"><p>Obtener contenido de<b>tu dirección</b></p><p>Método<b>POST</b></p><p>Solicitar cuerpo<b>Archivo</b></p><p>Archivo<b>Entrada del atajo</b></p></div>
<p style="font-size:16px;line-height:1.45;margin:0 0 14px"><b>Probalo:</b> abrí un resumen en PDF, tocá Compartir y elegí Cuidadito, más abajo en la lista. La primera vez el iPhone pregunta si lo deja mandar: tocá <b>Permitir siempre</b>.</p>
<details class="guia"><summary>¿No te sale?</summary><p>Fijate que diga <b>POST</b> y <b>Archivo</b>: es lo que más se pasa de largo. Los nombres pueden cambiar un poco según tu iPhone.</p><p>Si no lo ves en Compartir, bajá hasta el final de la lista y tocá <b>Editar acciones</b>.</p></details>
<details class="guia"><summary>¿Le pasaste tu dirección a alguien?</summary><p>Con ella solo se pueden mandar archivos a tu Cuidadito, no ver nada. Si querés, la cambio y la vieja deja de andar. Después hay que pegar la nueva en el atajo.</p><button type="button" class="pill" id="at_n" style="margin-bottom:12px">Cambiar mi dirección</button></details>`;
  $('at_c').onclick=async()=>{
    const b=$('at_c');b.disabled=true;
    // El iPhone solo deja copiar en el momento del toque: la dirección se le da como promesa
    const d=(async()=>{const u=N.buzon.dir()||(await N.buzon.abrir(),N.buzon.dir());if(!u)throw 0;if(!piezas.aj().buzon)await piezas.ajuste({buzon:1});return u})();
    try{if(window.ClipboardItem&&!N.buzon.dir())await navigator.clipboard.write([new ClipboardItem({'text/plain':d.then(u=>new Blob([u],{type:'text/plain'}))})]);else await navigator.clipboard.writeText(await d);b.textContent='Copiada. Seguí con el paso 2'}
    catch{const u=await d.catch(()=>'');if(u)b.outerHTML=`<p class="hint" style="margin:8px 0 0;font-size:15px;overflow-wrap:anywhere;user-select:all;-webkit-user-select:all">${esc(u)}</p>`;else toast('No hay conexión. Probá de nuevo en un rato')}
    b.disabled=false};
  $('at_n').onclick=async()=>{try{await N.buzon.cambiar();await piezas.ajuste({buzon:1});pasos();$('atdlg').scrollTop=0;toast('Listo. Copiá la nueva y pegala en el atajo')}catch{toast('No hay conexión. Probá de nuevo en un rato')}}};
const abrir=window.abrirCompartir=()=>{if($('idlg').open)$('idlg').close();pasos();if(!$('atdlg').open)$('atdlg').showModal();$('atdlg').scrollTop=0;if(mail())N.buzon.abrir().then(()=>{if(!piezas.aj().buzon)piezas.ajuste({buzon:1})}).catch(()=>{})};
$('mpc').onclick=abrir;$('at_x').onclick=()=>$('atdlg').close();

// ---- Lo que llegó: se baja, se abre como si lo hubiera elegido, y al cerrar la ventana se borra de la nube
let abierto=null,yendo=false;const vistos=new Set(),deMP=x=>x.i.startsWith('mp-'),hay=()=>N.buzon.hay().filter(x=>!vistos.has(x.i)&&!(deMP(x)&&piezas.aj().mpc===1)),un=ms=>new Promise(r=>setTimeout(r,ms));
async function llegado(pide){
  if(yendo||abierto)return;yendo=true;
  try{
    if(pide&&!hay().length){toast('Buscando lo que mandaste…');try{for(let k=0;k<4&&!hay().length;k++){if(k)await un(1500);await N.buzon.mirar()}}catch{return toast(mail()?'No hay conexión. Probá de nuevo en un rato':'Entrá a tu cuenta para verlo')}}
    const x=hay()[0];if(!x){if(pide)toast('No hay nada nuevo para abrir');return}
    if(pide||libre())document.querySelectorAll('dialog[open]').forEach(d=>d.close());else return;await un(80);
    window.subir();const e=$('ierr');$('i1').hidden=true;$('it').textContent=deMP(x)?'Tus gastos de Mercado Pago':'Tu resumen';e.textContent='Abriendo lo que mandaste…';e.style.color='var(--mut)';e.hidden=false;let f;
    try{f=await N.buzon.bajar(x)}catch(r){if(r?.estado===400||r?.estado===404){vistos.add(x.i);N.buzon.listo(x).catch(()=>{})}else if($('idlg').open)e.textContent='No lo pude bajar. Fijate si hay internet: lo tenés esperando en el Inicio.';return}
    finally{e.style.color='var(--red)'}
    if(!$('idlg').open)return;e.hidden=true;$('i1').hidden=false;abierto=x;window.recibir(f);
    if(N.buzon.anduvo()&&piezas.aj().buzon!==2)piezas.ajuste({buzon:2});
  }finally{yendo=false}
}
window.abrirLlegado=llegado;
// Lo que trae Mercado Pago solo se tacha si lo cargó: si cerró la ventana, sigue esperando
let cargo=false;$('isave').addEventListener('click',()=>{cargo=true});
$('idlg').addEventListener('close',()=>{const x=abierto,si=cargo;cargo=false;if(!x)return;abierto=null;if(deMP(x)&&!si)return piezas.otra();vistos.add(x.i);N.buzon.listo(x).catch(()=>vistos.delete(x.i));piezas.otra()});
// Se abre solo en el iPhone si no hay otra cosa en el medio. Si no, queda esperando en el Inicio y en Alertas
const libre=()=>[...document.querySelectorAll('dialog[open]')].every(d=>d===$('atdlg')||d===$('idlg')&&!$('i1').hidden&&!$('itext').value),solo=()=>{if(L.ios&&hay().length&&!deMP(hay()[0])&&!$('imp').disabled&&document.visibilityState==='visible'&&libre())llegado()};
let antes='';N.alCambiar(e=>{if(e.llego===antes)return;antes=e.llego;piezas.otra();setTimeout(solo,300)});
document.addEventListener('close',()=>setTimeout(solo,500),true);
const fila=()=>hay().slice(0,1).map(x=>({ya:1,k:'llego|'+x.i,i:'file-up',t:deMP(x)?x.n===1?'Te llegó un gasto de Mercado Pago':`Te llegaron ${x.n||'tus'} gastos de Mercado Pago`:hay().length>1?`Te llegaron ${hay().length} resúmenes`:'Te llegó un resumen',s:'Todavía no lo cargaste',b:'Verlo',f:()=>llegado(1)}));
const ar=window.arriba,ma=window.masAlertas;window.arriba=n=>[...fila(),...ar(n)];window.masAlertas=n=>[...fila(),...ma(n)];
}
}
</script>
