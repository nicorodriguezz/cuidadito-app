{const R=document.querySelector(".pg");
const MON="<svg class=\"mon\" viewBox=\"-104 -112 208 216\" aria-hidden=\"true\"><circle r=\"100\" fill=\"#E9A21B\"/><circle r=\"100\" cy=\"-7\" fill=\"#FFC93C\"/><circle r=\"80\" cy=\"-7\" fill=\"none\" stroke=\"#E9A21B\" stroke-width=\"7\"/><path d=\"M-30 14Q0 44 30 14\" fill=\"none\" stroke=\"#4A2C0A\" stroke-width=\"11\" stroke-linecap=\"round\"/><circle cx=\"-30\" cy=\"-20\" r=\"10\" fill=\"#4A2C0A\"/><circle cx=\"30\" cy=\"-20\" r=\"10\" fill=\"#4A2C0A\"/></svg>";const q=s=>R.querySelector(s),mob=()=>innerWidth<=760,quieto=matchMedia('(prefers-reduced-motion:reduce)'),pap=q('#pap'),hela=q('.hela'),fon=q('#fon'),pan=q('#pan'),cal=q('#cal .pan');
// facturas: las mismas cinco cuentas que muestra la pantalla de la app. y = altura de su renglón (en la foto de 393x852)
const fac=(n,c,m,v)=>`<div><h4 style="background:${c}">${n}</h4><b>Factura</b><u></u><u style="width:72%"></u><u style="width:86%"></u><div class="to"><span>Vence<br>${v}</span><b>${m}</b></div></div>`;
const dibujo='<svg class="mon" viewBox="-104 -112 208 216"><circle r="98" cy="-7" fill="#ffd95e" stroke="#e08b00" stroke-width="7" stroke-dasharray="60 5 90 4"/><path d="M-34 12Q-4 52 34 8" fill="none" stroke="#6b3d0c" stroke-width="9" stroke-linecap="round"/><circle cx="-30" cy="-24" r="10" fill="#6b3d0c"/><circle cx="31" cy="-20" r="10" fill="#6b3d0c"/></svg>';
// cada papel: clase, imán, contenido, orden en la app, altura del renglón, lugar [x,y,giro] en compu y en celular
const L=[
['fac','#2f6fe0',fac('Luz','#f0a000','$52.480','17/12'),0,161.8,[.34,0,-5],[0,0,-5]],
['fac','#e8432e',fac('Internet','#5b3fc4','$47.900','20/12'),2,355.8,[1,.30,4],[1,.03,4]],
['pos','#2f6fe0','<div>Colegio<span class="pre">$165.000</span>vence mañana</div>',1,221.8,[-.03,.43,-7],[1,.52,6]],
['fac','#17a981',fac('Celular','#1b8fc2','$23.500','22/12'),3,415.8,[.41,.62,3],[0,.50,-3]],
['fac','#ffc93c',fac('Gas','#0f8a68','$19.800','23/12'),4,475.7,[1,1,-4],[1,1,-4]],
['piz','','<div>Pizzería<small>Envíos a domicilio</small></div>',-1,0,[.96,0,6],null],
['lis','#e8432e','<div>leche<br>yerba<br>huevos<br>pan<br>queso</div>',-1,0,[.13,1.02,4],null],
['dib','#ffc93c',`<div>${dibujo}</div>`,-1,0,[-.28,1.02,-5],[.02,1,5]]];
pap.innerHTML=L.map((x,i)=>`<div class="h ${x[0]}" style="z-index:${10+i}">${x[1]?`<i class="im" style="background:${x[1]}"></i>`:''}${x[2]}</div>`).join('');
// tapas blancas sobre la pantalla: los cinco renglones y los tres totales; se corren cuando llega cada papel
const T=[...L.filter(x=>x[3]>=0).sort((a,b)=>a[3]-b[3]).map(x=>[26,x[4]+1,341,58]),[14,79,120,21],[270,132,96,25],[270,326,96,25]];
pan.insertAdjacentHTML('beforeend',T.map(t=>`<i style="left:${t[0]/3.93}%;top:${t[1]/8.52}%;width:${t[2]/3.93}%;height:${t[3]/8.52}%"></i>`).join(''));
// calendario: pedazos de la pantalla ya ordenada (día de cada cuenta, lista de abajo, total y campanita) que se encienden cuando llega cada papel
const DIA=[[181.1,329.2],[227.8,329.2],[321.3,329.2],[87.7,375.2],[134.4,375.2]],Z=[...DIA.map(d=>[d[0]-.5,d[1]-1,47.7,48,'dia']),[0,497,393,293,'lista'],[204,88,172,40,''],[278,792,24,24,'']];
cal.insertAdjacentHTML('beforeend',Z.map(z=>`<i class="z ${z[4]}" style="left:${z[0]/3.93}%;top:${z[1]/8.52}%;width:${z[2]/3.93}%;height:${z[3]/8.52}%;background-size:${393/z[2]*100}% ${852/z[3]*100}%;background-position:${z[2]<393?z[0]/(393-z[2])*100:0}% ${z[1]/(852-z[3])*100}%"></i>`).join('')+[0,1,2].map(k=>`<i class="t" style="left:${26/3.93}%;top:${(554+60*k)/8.52}%;width:${341/3.93}%;height:${58/8.52}%"></i>`).join(''));
const zon=[...cal.querySelectorAll('.z')],ren=[...cal.querySelectorAll('.t')];
const tapas=[...pan.querySelectorAll('i')],H=[...pap.querySelectorAll('.h')],P=[],C=[];let E=1,si=false,rel=[];
const pon=(h,[x,y],g,e=E)=>h.style.transform=`translate(${x}px,${y}px) rotate(${g}deg) scale(${e})`;
const ubica=()=>{const m=mob(),W=hela.clientWidth,A=hela.clientHeight,t=q('.tit'),b=q('#h1'),x0=m?14:W*.44,x1=W-(m?16:W*.024+78),y0=m?t.offsetTop+b.offsetHeight+30:96,y1=m?t.offsetTop+q('#or').offsetTop-22:A-66;E=m?Math.min(.8,(y1-y0)/(y1-y0>430?560:480),W/430):Math.min(1.24,(x1-x0)/620,(y1-y0)/610);
H.forEach((h,i)=>{const p=L[i][m?6:5];h.hidden=!p;if(!p)return;P[i]=[x0+p[0]*(x1-x0-h.offsetWidth*E),y0+p[1]*(y1-y0-h.offsetHeight*E)];C[i]=p[2];h.style.opacity=1;pon(h,P[i],C[i])});mide()};
const mide=()=>{const W=hela.clientWidth,A=hela.clientHeight,al=Math.min(352,(innerHeight-138)/2.2);hela.classList.remove('lista');q('#ver').textContent='Ver la lista';if(mob()){hela.classList.add('uno');fon.style.cssText='';return}
const fs=Math.min(Math.max(46,Math.min(W*.064,128)),A*.155),z0=W*.04+fs*6.25+26,z1=W-W*.024-46-24,g=22;let w=Math.min(al,(z1-z0-g)/2);const uno=w<222;if(uno)w=Math.min(al,z1-z0);const t=uno?w:2*w+g,r=z1-z0-t,x=z0+(r<150?r/2:Math.max(0,(r-262)/2));hela.classList.toggle('uno',uno);hela.style.setProperty('--fo',fs+'px');fon.style.cssText=`width:${t}px;left:${x+t/2}px`};
const lugar=e=>{let x=0,y=0;for(;e&&e!==hela;e=e.offsetParent){x+=e.offsetLeft;y+=e.offsetTop}return[x-(fon.offsetWidth/2),y]};
const espera=(f,ms)=>rel.push(setTimeout(f,quieto.matches?0:ms));
const texto=(h,p,b)=>{const t=q('.tit');t.classList.add('cam');espera(()=>{q('#h1').textContent=h;q('#resu').textContent=p;q('#or').textContent=b;t.classList.toggle('ord',si);t.classList.remove('cam');if(mob()&&si)hela.style.setProperty('--ft',t.offsetTop+q('#resu').offsetTop+q('#resu').offsetHeight+22+'px')},240)};
const ordena=()=>{const m=mob();texto('Cinco cuentas. La primera, hoy.','Suman $308.680. Te aviso antes de que venza cada una.','Volver a los papeles');hela.classList.add('si');
espera(()=>{const[ox,oy]=lugar(cal),k=cal.offsetWidth/393;zon[5].className='z lista ok';
H.forEach((h,i)=>{if(h.hidden)return;const n=L[i][3];if(n<0){if(m)h.style.opacity=0;else{const c=fon.offsetLeft+fon.offsetWidth/2,z=q('.man').offsetLeft-c,j={piz:0,dib:1,lis:2}[L[i][0]],e=Math.min(1,(z-44)/215,(hela.clientHeight-200)/620),y=[104,104+124*e,104+366*e][j];pon(h,[c+(z-h.offsetWidth*e)/2,y],0,e);if(e<.5)h.style.opacity=0}return}
h.style.zIndex=50+n;espera(()=>{const s=50*k/h.offsetWidth;pon(h,[ox+(DIA[n][0]+23.3)*k-h.offsetWidth*s/2,oy+(DIA[n][1]+23)*k-h.offsetHeight*s/2],0,s)},260+n*300);espera(()=>{h.style.opacity=0;zon[n].className='z dia ok ya';tapas[n].className='ll';if(ren[n])ren[n].className='t ll'},260+n*300+560);espera(()=>{tapas[n].className='ok';if(ren[n])ren[n].className='t ok'},260+n*300+980)});
espera(()=>{tapas.slice(5).forEach(t=>t.className='ok');zon.slice(6).forEach(z=>z.classList.add('ok'))},260+5*300+500)},460)};
const vuelve=()=>{texto('¿Qué vence esta semana?','','Ordenar con Cuidadito');hela.classList.remove('si');tapas.forEach(t=>t.className='');zon.forEach(z=>z.classList.remove('ok','ya'));ren.forEach(t=>t.className='t');H.forEach((h,i)=>h.style.zIndex=10+i);espera(ubica,300)};
q('#or').onclick=()=>{rel.forEach(clearTimeout);rel=[];q('.tit').classList.remove('cam');si=!si;hela.dataset.si=si;si?ordena():vuelve();hela.scrollIntoView({behavior:quieto.matches?'auto':'smooth'})};
q('#ver').onclick=()=>{const l=hela.classList.toggle('lista');q('#ver').textContent=l?'Ver el calendario':'Ver la lista'};
let an=innerWidth;addEventListener('resize',()=>{if(innerWidth===an&&mob())return;an=innerWidth;if(si)q('#or').click();else ubica()});ubica();document.fonts.ready.then(()=>si||ubica());
// mover papeles
let a=null;pap.addEventListener('pointerdown',e=>{const h=e.target.closest('.h');if(!h||si)return;const i=H.indexOf(h);a={h,i,x:e.clientX-P[i][0],y:e.clientY-P[i][1]};h.classList.add('ag');h.setPointerCapture(e.pointerId)});
hela.addEventListener('pointermove',e=>{if(si||!a)return;P[a.i]=[e.clientX-a.x,e.clientY-a.y];pon(a.h,P[a.i],C[a.i]*.3)});
const fin=()=>{if(a){a.h.classList.remove('ag');pon(a.h,P[a.i],C[a.i]);a=null}};pap.addEventListener('pointerup',fin);pap.addEventListener('pointercancel',fin);
// cada tanto, un papel se mueve apenas
let k=0;const sopla=()=>{if(quieto.matches||a||si||scrollY>innerHeight)return;const v=H.filter(h=>!h.hidden),h=v[[2,0,3,1,4][k++%5]%v.length];h.classList.add('aire');setTimeout(()=>h.classList.remove('aire'),1550)};setTimeout(sopla,1600);setInterval(sopla,5200);
q('#hue').innerHTML=Array.from({length:12},(_,i)=>`<i${i<5?' class="p"':''}>${i<5?'✓':i+1}</i>`).join('');
}
