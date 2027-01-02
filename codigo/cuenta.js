<dialog id="cu_dlg" aria-labelledby="cu_dlgt"><div class="dh"><h2 id="cu_dlgt">Tu cuenta</h2><button type="button" class="nav" id="cu_x" aria-label="Cerrar">✕</button></div><div id="cu_b"></div></dialog>
<dialog id="in_dlg" aria-labelledby="in_dlgt"><div class="dh"><h2 id="in_dlgt">Cuidadito en tu inicio</h2><button type="button" class="nav" id="in_x" aria-label="Cerrar">✕</button></div><div id="in_b"></div></dialog>
<style>.psg{display:flex;gap:14px;padding:14px 0;border-top:1px solid var(--line)}.psg:first-of-type{border:0}.psg i{flex:none;width:46px;height:46px;border-radius:14px;background:var(--pill);display:grid;place-items:center}.psg b{display:block;font-weight:600;font-size:17px}.psg span{color:var(--mut);font-size:15px;line-height:1.4}.nerr{color:var(--red);font-size:15px;margin:0 0 10px}.fcl{position:relative}.fcl input{padding-right:64px}.fcl button{position:absolute;right:4px;bottom:2px;height:44px;padding:0 12px;font-size:15px;font-weight:500;color:var(--mut)}#cu_b .lnk{margin:4px auto 0;display:flex}.ini2{display:flex;gap:8px;border-top:1px solid var(--line);margin:8px -4px 0;padding-top:6px}.ini2 button{flex:1;min-height:44px;font-weight:600;font-size:15px}.punto{display:inline-block;width:9px;height:9px;border-radius:50%;background:var(--ok);margin-right:7px}.punto.no{background:var(--red)}.punto.va{background:#e0a100}</style>
<script>
{
// Tu cuenta, los avisos y el ícono en el inicio. El motor está en nube.js
const $=i=>document.getElementById(i),{svg,toast,esc}=piezas,N=window.nube,H=t=>{$('cu_b').innerHTML=aca(t)};
const suelta=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true,UA=navigator.userAgent,ios=/iPhone|iPad/.test(UA)||/Mac/.test(UA)&&navigator.maxTouchPoints>1,andro=/Android/.test(UA);

// ---- El ícono en la pantalla de inicio
let bip=null;addEventListener('beforeinstallprompt',e=>{e.preventDefault();bip=e;if($('in_dlg').open)guia()});
addEventListener('appinstalled',()=>{bip=null;if($('in_dlg').open)$('in_dlg').close();toast('Listo, ya está en tu inicio')});
const paso=(i,t,s)=>`<div class="psg"><i>${svg(i,24)}</i><p style="margin:0"><b>${t}</b><span>${s}</span></p></div>`,link=()=>location.origin+location.pathname;
function guia(){
  const saf=/Safari\//.test(UA)&&!/Instagram|FBAN|FBAV|WhatsApp|Line\//.test(UA);
  $('in_b').innerHTML=suelta?'<p class="hint" style="margin-top:12px">Ya estás usando Cuidadito desde tu inicio.</p>':
    bip?'<p class="hint" style="margin:12px 0 18px;font-size:16px">Queda con su ícono, como cualquier app. No ocupa casi nada.</p><button class="go" id="in_i">Poner en mi inicio</button>':
    ios&&!saf?paso('share','Abrilo en Safari','Desde acá el iPhone no deja. Copiá el link, abrí Safari y pegalo.')+'<button class="go" id="in_c" style="margin-top:10px">Copiar el link</button>':
    ios?paso('share','Tocá Compartir','Es el cuadrado con la flecha para arriba. Si no lo ves, está en los tres puntitos.')+paso('square-plus','Elegí Agregar a inicio','Está más abajo en la lista. Si no aparece, tocá Ver más.')+paso('smartphone','Tocá Agregar','Queda la monedita en tu inicio. Desde ahora, abrila siempre desde ahí.'):
    andro?paso('ellipsis-vertical','Tocá los tres puntitos','Están arriba a la derecha, en Chrome.')+paso('square-plus','Elegí Agregar a la pantalla principal','En algunos celulares dice Instalar app.')+paso('smartphone','Tocá Instalar','Queda la monedita en tu inicio. Desde ahora, abrila siempre desde ahí.'):
    paso('smartphone','Abrilo en tu celular','Mandate este link y seguí los pasos desde ahí.')+'<button class="go" id="in_c" style="margin-top:10px">Copiar el link</button>';
  if($('in_i'))$('in_i').onclick=async()=>{const b=bip;bip=null;b.prompt();const r=await b.userChoice.catch(()=>null);if(r?.outcome!=='accepted')guia()};
  if($('in_c'))$('in_c').onclick=async()=>{try{await navigator.clipboard.writeText(link()+'?instalar');toast('Link copiado')}catch{if($('in_c'))$('in_c').outerHTML=`<p class="hint" style="font-size:16px;overflow-wrap:anywhere;user-select:all;-webkit-user-select:all">${esc(link())}?instalar</p>`}};
  if(!$('in_dlg').open){$('in_dlg').showModal();$('in_dlg').scrollTop=0}
}
$('in_x').onclick=()=>$('in_dlg').close();window.lugar={suelta,ios,andro};window.guiaInicio=guia;$('in_dlg').addEventListener('close',()=>{window.entrada='';piezas.hola()});
if(!suelta){$('mcol').closest('.card').insertAdjacentHTML('beforeend','<button class="op" id="cu_ins"><span>Poner Cuidadito en tu inicio<small>Con su ícono, como cualquier app</small></span></button>');$('cu_ins').onclick=guia}

// ---- Tu cuenta
if(N){
const HORAS=[7,8,9,10,12,18,20,21];let est=N.estado(),modo='',mail='',listo_=null;
const cuandoFue=u=>{if(!u)return'';const s=(Date.now()-u)/1e3,d=new Date(u),h=`${d.getHours()}:${String(d.getMinutes()).padStart(2,'0')}`;return s<90?'recién':s<3600?`hace ${Math.round(s/60)} minutos`:d.toDateString()===new Date().toDateString()?`hoy a las ${h}`:`el ${d.getDate()}/${d.getMonth()+1} a las ${h}`};
const comoVa=()=>est.vencida?['no','Hace falta que vuelvas a entrar']:est.error==='lugar'?['no','No hay más espacio en el teléfono']:est.faltan&&est.trabajando?['va',est.faltan>5?`Guardando, faltan ${est.faltan}`:'Guardando']:est.faltan?['va',`${est.faltan===1?'Falta guardar un cambio':`Faltan guardar ${est.faltan} cambios`}. ${navigator.onLine===false||est.error==='red'?'Se sube solo cuando haya internet':'Ya sigo'}`]:!est.ultima?['va','Preparando tu cuenta']:est.rechazados?['no',est.rechazados===1?'Una cosa no se pudo subir, queda en este teléfono':`${est.rechazados} cosas no se pudieron subir, quedan en este teléfono`]:['',`Todo guardado, ${cuandoFue(est.ultima)}`];
$('cu_card').innerHTML='<div class="ch"><h2>Tu cuenta</h2></div><button class="op" id="cu_btn"><span></span></button><label class="sw" id="cu_aw" hidden><span>Avisos de vencimientos<small id="cu_as"></small></span><input type="checkbox" id="cu_ac"></label><label class="sw" id="cu_hw" hidden><span>A qué hora</span><select class="inp" id="cu_ah" style="text-align:left">'+HORAS.map(h=>`<option value="${h}">${h}:00</option>`).join('')+'</select></label><label class="sw" id="cu_nw" hidden><span>Preguntarme a la noche<small>A las 21, solo si ese día no anotaste nada</small></span><input type="checkbox" id="cu_nc"></label><button class="op" id="cu_rs" hidden><span>Recordarme subir los resúmenes<small>Mercado Pago, la tarjeta y el banco</small></span></button>';
let activos=false;window.avisosOn=()=>activos;
function pintar(){
  const s=$('cu_btn').firstChild,[c,t]=comoVa().map(aca);
  s.innerHTML=est.mail?`<span style="display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${esc(est.mail)}</span><small><i class="punto ${c}"></i>${t}</small>`:'Guardá todo en la nube<small>Con tu mail y una clave, no perdés nada aunque cambies de teléfono</small>';
  $('cu_aw').hidden=!est.mail;$('cu_ac').checked=activos;$('cu_hw').hidden=$('cu_nw').hidden=!est.mail||!activos;$('cu_nc').checked=piezas.aj().noche!==false;$('cu_rs').hidden=!est.mail||!activos;const h=N.avisos.hora()??9;if(![...$('cu_ah').options].some(o=>+o.value===h))$('cu_ah').insertAdjacentHTML('beforeend',`<option value="${h}">${h}:00</option>`);$('cu_ah').value=h;
  $('cu_as').textContent=activos?'Te llegan aunque la app esté cerrada':'El día antes y el mismo día, aunque la app esté cerrada';
  if(modo==='cuenta'&&$('cu_es'))$('cu_es').innerHTML=`<i class="punto ${c}"></i>${t}`}
N.alCambiar(e=>{const m=est.mail;est=e;pintar();N.avisos.activos().then(a=>{if(a!==activos){activos=a;pintar()}});if(m!==e.mail||e.vencida)piezas.otra();if(m!==e.mail)piezas.hola()});
setInterval(()=>{if(document.visibilityState==='visible'&&!$('t-per').hidden)pintar()},20000);

const ERR={red:'No hay conexión. Probá de nuevo en un rato.',existe:'Ese mail ya tiene cuenta. Entrá con tu clave.',mail:'Revisá el mail, parece mal escrito.',clave:'La clave tiene que tener al menos 8 caracteres.',debil:'Esa clave es muy fácil de adivinar. Probá con otra.',weak_password:'Esa clave es muy fácil de adivinar. Probá con otra.',muchas:'Se crearon muchas cuentas desde esta conexión. Probá en una hora.',invalid_credentials:'Ese mail y esa clave no coinciden. Fijate si están bien escritos.',same_password:'Esa ya era tu clave. Poné una distinta.',otra:'Esa es otra cuenta. Entrá con el mismo mail de antes.',over_request_rate_limit:'Probaste muchas veces. Esperá unos minutos.',lugar:'No hay más espacio en el teléfono.'};
const queError=e=>ERR[e?.codigo]||ERR[e?.t]||'Algo no anduvo. Probá de nuevo.';
const campoClave=(n,l)=>`<label class="f fcl">${l}<input id="cu_c" type="password" name="password" autocomplete="${n?'new-password':'current-password'}" maxlength="72" required><button type="button" id="cu_v" aria-label="Mostrar la clave">Ver</button></label>`;
const campoMail=(ro)=>`<label class="f">Mail<input id="cu_m" type="email" name="email" autocomplete="username" inputmode="email" autocapitalize="off" spellcheck="false" maxlength="200" value="${esc(mail)}" required ${ro?'readonly':''}></label>`;
function ver(m,o={}){
  modo=m;const T={crear:'Tu cuenta',entrar:'Tu cuenta',volver:'Volvé a entrar',olvido:'Me olvidé la clave',nueva:'Clave nueva',prueba:'Listo, te aviso',cambiar:'Cambiar la clave',juntar:'Ya tenías cosas guardadas',avisos:'¿Te aviso lo que vence?',cuenta:'Tu cuenta',salir:'Cerrar sesión',borrar:'Borrar la cuenta'};$('cu_dlgt').textContent=T[m];
  const err='<p class="nerr" id="cu_e" role="alert" hidden></p>',seg=`<div class="seg"><label><input type="radio" name="nmo" value="crear" ${m==='crear'?'checked':''}>Crear cuenta</label><label><input type="radio" name="nmo" value="entrar" ${m==='entrar'?'checked':''}>Ya tengo cuenta</label></div>`;
  if(m==='crear')H(`<form id="cu_f" novalidate>${seg}${campoMail()}${campoClave(1,'Inventá una clave, mínimo 8 caracteres')}${err}<button class="go">Crear mi cuenta</button></form><p class="hint" style="margin:14px 0 0">Lo que cargues queda en tu cuenta y lo ves en cualquier celular donde entres. Cada persona entra solo a lo suyo.</p>`);
  if(m==='entrar')H(`<form id="cu_f" novalidate>${seg}${campoMail()}${campoClave(0,'Clave')}${err}<button class="go">Entrar</button></form><button class="lnk" data-m="olvido">Me olvidé la clave</button>`);
  if(m==='volver'){mail=est.mail;H(`<p class="hint" style="margin-top:12px">Pasó mucho tiempo o cambiaste la clave. Lo que cargaste sigue en el teléfono y se sube cuando entres.</p><form id="cu_f" novalidate>${campoMail(1)}${campoClave(0,'Clave')}${err}<button class="go">Entrar</button></form><button class="lnk" data-m="olvido">Me olvidé la clave</button>`)}
  if(m==='olvido')H(`<p class="hint" style="margin-top:12px">Te mando un mail con un link para poner una clave nueva.</p><form id="cu_f" novalidate>${campoMail()}${err}<button class="go">Mandame el mail</button></form>`);
  if(m==='nueva'||m==='cambiar')H(`<form id="cu_f" novalidate>${campoClave(1,'Tu clave nueva, mínimo 8 caracteres')}${err}<button class="go">Guardar la clave</button></form>`);
  if(m==='juntar'){const a=listo_.aca,c=listo_.cuenta;H(`<p style="font-size:17px;margin:14px 0 6px">Tu cuenta tiene ${c===1?'una cosa guardada':`${c} cosas guardadas`}, y en este teléfono hay ${a===1?'otra que no está ahí':`${a} que no están ahí`}.</p><p class="hint">Si lo del teléfono era para probar, usá solo lo de tu cuenta.</p>${err}<button class="go" data-j="sumar">Sumar lo de este teléfono</button><button class="ancho" data-j="cuenta" style="margin-top:10px">Usar solo lo de mi cuenta</button>`)}
  if(m==='avisos'){const p=N.avisos.puede();H((o.entro?'<p class="hint" style="margin:12px 0 -4px"><i class="punto"></i>Listo, desde ahora todo se guarda solo.</p>':'')+(p==='instalar'?`<p style="font-size:17px;margin:14px 0 18px">El iPhone manda avisos solo si Cuidadito está en tu inicio. Ponelo ahí, abrilo desde el ícono y entrá con tu mail.</p><button class="go" id="cu_ig">Mostrame cómo</button>`:p==='bloqueado'?`<p style="font-size:17px;margin:14px 0 8px">Los avisos de Cuidadito están apagados en tu celular.</p><p class="hint">${ios?'Abrí Configuración, Notificaciones, Cuidadito, y activalos.':'Mantené apretado el ícono de Cuidadito, tocá la información de la app, Notificaciones, y activalas.'} Después volvé acá.</p><button class="ancho" data-x>Entendido</button>`:p==='no'?`<p style="font-size:17px;margin:14px 0 18px">Este navegador no recibe avisos. Probá en el celular, con Cuidadito en tu inicio.</p><button class="ancho" data-x>Entendido</button>`:`<p style="font-size:17px;margin:14px 0 4px">El día antes de cada vencimiento, y el mismo día si falta, te llega un aviso al celular. Aunque la app esté cerrada.</p><p class="hint" style="margin:0 0 4px">Y a la noche, si no anotaste nada, te pregunto si gastaste algo. Se apaga en Perfil.</p><label class="sw" style="margin:6px 0 14px"><span>A qué hora</span><select class="inp" id="cu_h2" style="text-align:left">${HORAS.map(h=>`<option value="${h}" ${h===(N.avisos.hora()??9)?'selected':''}>${h}:00</option>`).join('')}</select></label>${err}<button class="go" id="cu_si">Sí, avisame</button><button class="ancho" data-x style="margin-top:10px">Ahora no</button>`))}
  if(m==='prueba')H(`<p style="font-size:17px;margin:14px 0 4px">En unos segundos te tiene que llegar un aviso de prueba a este celular.</p><p class="hint">Si no aparece, fijate que los avisos de Cuidadito estén permitidos en la configuración del celular y que no esté en No molestar.</p><button class="go" data-x>Entendido</button>`);
  if(m==='cuenta'){H(`<p style="font-size:17px;font-weight:600;margin:14px 0 2px;overflow-wrap:anywhere">${esc(est.mail)}</p><p class="hint" id="cu_es"></p><div class="lst"><button class="op" id="cu_ya"><span>Guardar ahora<small>Revisa que todo esté igual en la nube</small></span></button><button class="op" data-m="cambiar"><span>Cambiar la clave</span></button><button class="op" data-m="salir"><span>Cerrar sesión<small>Tus datos quedan en tu cuenta</small></span></button><button class="op" data-m="borrar" style="color:var(--red)"><span>Borrar mi cuenta</span></button></div>`);pintar()}
  if(m==='salir')H(`<p style="font-size:17px;margin:14px 0 18px">${est.faltan?`Ojo: ${est.faltan===1?'hay un cambio que todavía no se subió':`hay ${est.faltan} cambios que todavía no se subieron`}. Si cerrás ahora, ${est.faltan===1?'se pierde':'se pierden'}.`:'Tus datos quedan guardados en tu cuenta y se borran de este teléfono. Cuando vuelvas a entrar, aparecen.'}</p>${err}<button class="go" id="cu_sa">${est.faltan?'Cerrar igual':'Cerrar sesión'}</button><button class="ancho" data-m="cuenta" style="margin-top:10px">Volver</button>`);
  if(m==='borrar')H(`<p style="font-size:17px;margin:14px 0 4px">Se borra de la nube todo lo que guardaste, para siempre. Lo de este teléfono queda acá.</p><label class="f">Para confirmar, escribí BORRAR<input id="cu_bo" autocomplete="off" autocapitalize="characters" maxlength="10"></label>${err}<button class="del" id="cu_bs">Borrar mi cuenta</button><button class="ancho" data-m="cuenta">Mejor no</button>`);
  if(o.e)mal(o.e);if(!$('cu_dlg').open){$('cu_dlg').showModal()}$('cu_dlg').scrollTop=0;
  const p=o.foco||(m==='crear'||m==='entrar'||m==='olvido'?(mail?'cu_c':'cu_m'):m==='volver'||m==='nueva'||m==='cambiar'?'cu_c':null);if(p&&matchMedia('(pointer:fine)').matches)($(p)||$('cu_m'))?.focus()}
const mal=e=>{const p=$('cu_e');if(!p)return toast(queError(e));p.textContent=typeof e==='string'?e:queError(e);p.hidden=false};
const ocupado=async(b,t,f)=>{const v=b.textContent;b.disabled=true;b.textContent=t;try{return await f()}finally{if(b.isConnected){b.disabled=false;b.textContent=v}}};
async function adentro(p){ // ya entró: si hay cosas de los dos lados, pregunta
  if(p.preguntar){listo_=p;return ver('juntar')}
  await fin_(p,'sumar')}
async function fin_(p,m){await N.instalar(p,m);listo_=null;const si=N.avisos.puede();if((si==='si'||si==='instalar')&&!(await N.avisos.activos()))ver('avisos',{entro:1});else{$('cu_dlg').close();toast('Listo. Todo queda guardado en tu cuenta')}}
$('cu_b').addEventListener('submit',async e=>{
  e.preventDefault();const b=e.target.querySelector('.go');if(b.disabled)return;$('cu_e').hidden=true;if($('cu_m'))mail=$('cu_m').value.trim();const c=$('cu_c')?.value||'';
  if($('cu_m')&&!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(mail)){mal({codigo:'mail'});return $('cu_m').focus()}
  if($('cu_c')&&(modo==='entrar'||modo==='volver'?!c:c.length<8)){mal(c?{codigo:'clave'}:'Falta la clave.');return $('cu_c').focus()}
  try{await ocupado(b,modo==='olvido'?'Mandando':modo==='nueva'||modo==='cambiar'?'Guardando':'Un momento',async()=>{
    if(modo==='crear'){try{await N.crear(mail,c)}catch(x){if(x.codigo!=='existe')throw x;try{return await adentro(await N.entrar(mail,c))}catch(y){if(y.t==='red')throw y;return ver('entrar',{e:x})}}await adentro(await N.entrar(mail,c))}
    else if(modo==='entrar')await adentro(await N.entrar(mail,c));
    else if(modo==='volver'){await N.volver(mail,c);$('cu_dlg').close();toast('Listo, entraste')}
    else if(modo==='olvido'){try{await N.olvido(mail)}catch(x){if(x.t==='red'&&!(x.estado>=500)||/rate_limit/.test(x.codigo))throw x;return mal('Por ahora no puedo mandar mails a esa dirección. Pedile ayuda a quien te pasó la app.')}H('<p style="font-size:17px;margin:14px 0 18px">Listo. Si ese mail tiene cuenta, en unos minutos te llega un link para poner una clave nueva. Fijate también en correo no deseado.</p><button class="ancho" data-x>Cerrar</button>')}
    else if(modo==='cambiar'){await N.clave(c);$('cu_dlg').close();toast('Clave cambiada')}
    else if(modo==='nueva'){await N.clave(c,rec.access_token);rec=null;$('cu_dlg').close();toast(suelta||!ios?'Clave cambiada. Ya podés entrar':'Clave cambiada. Entrá desde el ícono de Cuidadito');}
  })}catch(x){if(!x?.t)console.error('cuenta',x);mal(x)}
});
$('cu_b').addEventListener('change',async e=>{if(e.target.name==='nmo'){if($('cu_m'))mail=$('cu_m').value.trim();ver(e.target.value)}});
$('cu_b').addEventListener('click',async e=>{
  const q=s=>e.target.closest(s);let b;
  if(q('#cu_v')){const i=$('cu_c'),v=i.type==='password';i.type=v?'text':'password';$('cu_v').textContent=v?'Ocultar':'Ver';$('cu_v').setAttribute('aria-label',v?'Ocultar la clave':'Mostrar la clave')}
  else if(b=q('[data-m]')){if($('cu_m'))mail=$('cu_m').value.trim();ver(b.dataset.m)}
  else if(q('[data-x]'))$('cu_dlg').close();
  else if(b=q('[data-j]')){const p=listo_;try{await ocupado(b,'Un momento',()=>fin_(p,b.dataset.j))}catch(x){mal(x)}}
  else if(q('#cu_ig')){$('cu_dlg').close();guia()}
  else if(b=q('#cu_si')){const h=+$('cu_h2').value;b.disabled=true;try{if(await N.avisos.activar(h)){activos=true;await piezas.ajuste({avisos:h});ver('prueba');pintar();N.avisos.probar().catch(()=>{})}else ver('avisos')}catch(x){if(!x?.t)console.error('avisos',x);mal(x)}if(b.isConnected)b.disabled=false}
  else if(b=q('#cu_ya')){const s=b.querySelector('small'),v=s.textContent;b.disabled=true;s.textContent='Revisando…';try{await N.revisar();est=N.estado();if(est.error)throw{t:est.error};s.textContent='Todo está igual en la nube'}catch(x){s.textContent=queError(x)}b.disabled=false;setTimeout(()=>{if(s.isConnected)s.textContent=v},5000)}
  else if(b=q('#cu_sa')){if(est.faltan&&!b.dataset.v&&navigator.onLine!==false){b.dataset.v=1;await ocupado(b,'Subiendo lo que falta',()=>N.sincronizar());est=N.estado();if(est.faltan)return ver('salir')}b.disabled=true;b.textContent='Cerrando';await N.salir();try{for(const k of Object.keys(localStorage))if(k.startsWith('pesito-'))localStorage.removeItem(k);sessionStorage.setItem('pesito-dice','Cerraste sesión')}catch{}location.reload()}
  else if(b=q('#cu_bs')){if($('cu_bo').value.trim().toUpperCase()!=='BORRAR'){mal('Escribí BORRAR para confirmar.');return $('cu_bo').focus()}try{await ocupado(b,'Borrando',()=>N.borrarCuenta());activos=false;$('cu_dlg').close();toast('Cuenta borrada')}catch(x){mal(x)}}
});
$('cu_x').onclick=()=>$('cu_dlg').close();
window.abrirCuenta=m=>ver(est.vencida?'volver':est.mail?m==='avisos'&&!est.avisos?m:'cuenta':m||'crear');$('cu_btn').onclick=()=>abrirCuenta();
$('cu_ac').onchange=async()=>{if($('cu_ac').checked){$('cu_ac').checked=false;ver('avisos')}else{activos=false;pintar();await N.avisos.apagar();toast(aca('No te aviso más en este celular'))}};
$('cu_nc').onchange=async()=>{const x=$('cu_nc').checked;await piezas.ajuste({noche:x});N.sincronizar();toast(x?'A la noche te pregunto si anotaste':'Listo, a la noche no te pregunto')};
$('cu_rs').onclick=()=>verRec();
$('cu_ah').onchange=async()=>{const h=+$('cu_ah').value;await piezas.ajuste({avisos:h});N.sincronizar();toast(`Te aviso a las ${h}:00`)};
// El link del mail para poner una clave nueva
let rec=null;{const p=new URLSearchParams(location.hash.slice(1));if(p.get('type')==='recovery'&&p.get('access_token')){rec=Object.fromEntries(p);history.replaceState(history.state,'',location.pathname);ver('nueva')}else if(p.get('error_code')){history.replaceState(history.state,'',location.pathname);ver('olvido',{e:'Ese link ya no sirve. Pedí otro.'})}}
}
// Lo que se suma a Alertas
window.masAlertas=n=>{const r=[],e=N?.estado(),T=new Date(),m=T.getFullYear()+'-'+T.getMonth();
  if(e?.vencida)r.push({k:'sesion|'+T.toDateString(),i:'cloud-off',t:'Volvé a entrar a tu cuenta',s:'Hace falta para seguir guardando en la nube',f:()=>abrirCuenta()});
  else if(N&&!e.mail&&n>=5)r.push({k:'nube|'+m+(T.getDate()>15?'b':'a'),i:'cloud',t:'Guardá todo en la nube',s:aca('Tus datos están solo en este teléfono. Con tu mail quedan a salvo'),f:()=>abrirCuenta()});
  if(!suelta&&(ios||andro)&&n>=3)r.push({k:'inicio|1',i:'smartphone',t:'Poné Cuidadito en tu inicio',s:'Queda con su ícono, como cualquier app',f:guia});
  return r};
// Arriba de todo en el Inicio, si hay cosas cargadas y todavía no hay cuenta. Con ✕ se va por una semana
const sinCuenta=n=>N&&!N.estado().mail&&n>=3;
window.arriba=n=>{const d=Math.floor(Date.now()/864e5);let v=[];try{v=JSON.parse(localStorage.getItem('pesito-vistos')||'[]')}catch{}
  const r=sinCuenta(n)&&!v.some(k=>k.startsWith('nube-ini|')&&d-k.slice(9)<7)?[{k:'nube-ini|'+d,t:'Guardá tus datos en la nube',s:aca('Hoy están solo en este teléfono. Si lo perdés o borrás la app, se pierden.'),b:'Crear mi cuenta',f:()=>abrirCuenta('crear')}]:[];
  if(!suelta&&(ios||andro)&&n>=3&&!v.includes('nube-ini|'+d))r.push({k:'inicio-ini',t:'Poné Cuidadito en tu inicio',s:'La abrís con un toque, como cualquier app.',b:bip?'Poner en mi inicio':'Mostrame cómo',f:guia});return r};
// Debajo de los primeros pasos
window.antes=n=>{const a=!suelta&&(ios||andro),b=N&&!N.estado().mail&&!($('aviso').dataset.k||'').startsWith('nube-ini');return a||b?`<div class="ini2">${a?'<button data-cu="inicio">Poner en mi inicio</button>':b?'<button data-cu="crear">Crear mi cuenta</button>':''}${b?'<button data-cu="entrar">Ya tengo cuenta</button>':''}</div>`:''};
document.addEventListener('click',e=>{const b=e.target.closest?.('[data-cu]');if(b)b.dataset.cu==='inicio'?guia():abrirCuenta(b.dataset.cu)});
navigator.serviceWorker?.addEventListener('message',e=>{if(e.data?.ir&&!document.querySelector('dialog[open]'))irA(e.data.ir)});
try{const d=sessionStorage.getItem('pesito-dice');if(d){sessionStorage.removeItem('pesito-dice');setTimeout(()=>toast(d),400)}}catch{}
if(window.entrada==='?instalar'){guia();$('in_x').blur()}
piezas.otra();
}
</script>
