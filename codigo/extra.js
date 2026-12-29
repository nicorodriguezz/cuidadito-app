<dialog id="copdlg" aria-labelledby="copdlgt"><div class="dh"><h2 id="copdlgt">Copias y Excel</h2><button type="button" class="nav" id="copx" aria-label="Cerrar">✕</button></div><div class="lst" style="margin-top:6px"><button class="op" id="bxls"><span>Exportar a Excel<small>Todo lo cargado hasta este mes</small></span></button><button class="op" id="bsave"><span>Guardar una copia<small>Un archivo con todo, por si perdés o cambiás el teléfono</small></span></button><button class="op" id="brest"><span>Recuperar una copia<small>Trae los datos de una que guardaste</small></span></button></div><p id="bmsg" role="status" class="hint" style="margin:10px 0 0"></p><input type="file" id="bfile" accept=".json,application/json" hidden></dialog>
<script>
{
// Archivo que llegó con "Compartir"
const lista=f=>{const i=setInterval(()=>{if(document.getElementById('imp').disabled)return;clearInterval(i);f()},60)},va=location.search;
if(/^\?(compartido|gasto|alertas|mp|llego|instalar)$/.test(va))history.replaceState(null,'','./'+location.hash);window.entrada=va||window.entrada||'';
if(va==='?compartido'&&window.caches)caches.open('compartido').then(async c=>{const r=await c.match('archivo');if(!r)return;await c.delete('archivo');const f=await r.blob();lista(()=>{window.subir();window.recibir(f)})}).catch(()=>{});
// Accesos directos: mantener apretado el ícono de la app
if(va==='?gasto')lista(()=>irA('mas'));
if(va==='?alertas')lista(()=>irA('ale'));
// Fue a buscar el resumen a Mercado Pago y el celular cerró la app mientras tanto
let fue=0;try{fue=+localStorage.getItem('pesito-mp')||0;if(fue)localStorage.removeItem('pesito-mp')}catch{}
if(va==='?llego')lista(()=>irA('llego'));
if(va==='?mp'||!va&&Date.now()-fue<36e5)lista(()=>irA('mp'));
// El botón Atrás del teléfono vuelve al Inicio antes de salir. Si la app se actualiza sola, queda en la misma sección
if(!va&&history.state?.t&&history.state.t!=='mas')irA(history.state.t);
// Volver atrás tarda un instante: mientras tanto solo se anota a dónde fue la persona, así dos toques seguidos no la sacan de la app
let volviendo=0,quiere='ini';
window.alCambiar=t=>{quiere=t;if(volviendo)return;const h=history.state?.t;if(t==='ini'){if(h){volviendo=setTimeout(()=>volviendo=0,600);history.back()}}else if(h)history.replaceState({t},'');else history.pushState({t},'')};
addEventListener('popstate',e=>{if(!volviendo)return irA(e.state?.t||'ini');clearTimeout(volviendo);volviendo=0;if(quiere!=='ini')history.pushState({t:quiere},'')});
const $=i=>document.getElementById(i),say=t=>{$('bmsg').textContent=t};
const hoy=()=>{const d=new Date();return`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
const entregar=async(f,ok)=>{
  if(matchMedia('(pointer:coarse)').matches&&navigator.canShare?.({files:[f]}))try{await navigator.share({files:[f]});return say(ok)}catch(e){if(e.name==='AbortError')return}
  const a=document.createElement('a');a.href=URL.createObjectURL(f);a.download=f.name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),9e3);say(ok);
};
$('bcop').onclick=()=>{say('');$('copdlg').showModal()};$('copx').onclick=()=>$('copdlg').close();
$('bxls').onclick=async()=>{
  const l=window.movimientos();if(!l.length)return say('Todavía no hay nada para exportar.');
  try{if(!window.XLSX)await new Promise((ok,no)=>{const s=document.createElement('script');s.src='xlsx.js';s.onload=ok;s.onerror=no;document.head.append(s)});
    const h=XLSX.utils.json_to_sheet(l),w=XLSX.utils.book_new();h['!cols']=[11,28,16,13,9,10,13,11].map(wch=>({wch}));XLSX.utils.book_append_sheet(w,h,'Movimientos');
    await entregar(new File([XLSX.write(w,{type:'array',bookType:'xlsx'})],`cuidadito-${hoy()}.xlsx`,{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}),'Planilla lista.')}catch{say('No se pudo armar la planilla. Probá de nuevo.')}
};
$('bsave').onclick=()=>{
  entregar(new File([JSON.stringify({app:'gastos',v:1,datos:respaldo.load()})],`cuidadito-${hoy()}.json`,{type:'application/json'}),'Copia lista.');
  try{localStorage.setItem('pesito-copia-f',hoy())}catch{}
};
$('brest').onclick=()=>$('bfile').click();
$('bfile').onchange=async e=>{
  try{const j=JSON.parse(await e.target.files[0].text());if(j.app!=='gastos'||!j.datos||typeof j.datos!=='object')throw 0;await respaldo.restore(j.datos);say('Copia restaurada.')}catch(x){if(x?.code)return say('No hay lugar en el teléfono para restaurar esa copia.');say('Ese archivo no es una copia de esta app.')}
  e.target.value='';
};
}
</script>
