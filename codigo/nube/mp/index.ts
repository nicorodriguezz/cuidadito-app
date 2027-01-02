// Enlace con Mercado Pago. La persona da permiso una sola vez. Después, cada unas horas, esta función pide el informe de su cuenta,
// le pone el nombre a cada gasto y lo deja en el buzón. La app lo abre igual que un resumen que le mandaron
const URL_ = Deno.env.get('SUPABASE_URL')!;
const LLAVE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}').default;
const ID = Deno.env.get('MP_ID') || '', SECRETO = Deno.env.get('MP_SECRETO') || '';
const API = Deno.env.get('MP_API') || 'https://api.mercadopago.com', QUIEN = Deno.env.get('MP_QUIEN') || 'https://api.mercadolibre.com', ENTRAR = Deno.env.get('MP_ENTRAR') || 'https://auth.mercadopago.com/authorization';
const VUELTA = Deno.env.get('MP_VUELTA') || 'https://nicorodriguezz.github.io/cuidadito-app/mercadopago.html'; // igual a la que está en la aplicación de Mercado Pago
const HORA = 3600e3, DIA = 24 * HORA, CADA = 6 * HORA;
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Max-Age': '86400' };
const di = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...CORS, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
const servidor = (camino: string, o: RequestInit = {}) => fetch(URL_ + camino, { ...o, headers: { apikey: LLAVE, Authorization: 'Bearer ' + LLAVE, 'Content-Type': 'application/json', ...(o.headers || {}) } });
// deno-lint-ignore no-explicit-any
type Dato = any;
const bd = async (que: string, de?: string, x?: unknown): Promise<Dato> => {
  const r = await servidor('/rest/v1/rpc/servidor_mp', { method: 'POST', body: JSON.stringify({ p: { que, de, x } }) });
  if (!r.ok) throw new Error(`${que} ${r.status}`);
  return r.status === 204 ? null : await r.json();
};
const un = (ms: number) => new Promise((r) => setTimeout(r, ms)), iso = (t: number) => new Date(t).toISOString();
// Lo que falla por el permiso hay que pedirlo de nuevo; lo demás se reintenta solo
class Falla extends Error { constructor(public clase: 'permiso' | 'rato', m: string) { super(m); } }

// ---- Las llaves, cifradas: la tabla sola no alcanza para usarlas
const te = new TextEncoder();
const cofre = async () => crypto.subtle.importKey('raw', await crypto.subtle.digest('SHA-256', te.encode('cuidadito mercado pago ' + SECRETO)), 'AES-GCM', false, ['encrypt', 'decrypt']);
export const guardar = async (t: string) => { const iv = crypto.getRandomValues(new Uint8Array(12)), c = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await cofre(), te.encode(t))); return btoa(String.fromCharCode(...iv, ...c)); };
export const sacar = async (t: string) => { const b = Uint8Array.from(atob(t), (c) => c.charCodeAt(0)); try { return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.slice(0, 12) }, await cofre(), b.slice(12))); } catch { throw new Falla('permiso', 'llave vieja'); } };

// ---- Hablar con Mercado Pago
async function mp(camino: string, llave: string, o: { m?: string; b?: unknown; crudo?: boolean; base?: string } = {}): Promise<{ e: number; d: Dato }> {
  let r: Response;
  for (let k = 0; ; k++) { // si se corta la conexión, prueba de nuevo: pedir dos veces lo mismo no cambia nada
    try { r = await fetch((o.base || API) + camino, { method: o.m || 'GET', signal: AbortSignal.timeout(20000), body: o.b ? JSON.stringify(o.b) : undefined, headers: { accept: 'application/json', 'content-type': 'application/json', Authorization: 'Bearer ' + llave } }); break; } catch { if (k > 1) throw new Falla('rato', 'sin respuesta'); await un(500 * (k + 1)); }
  }
  if (r.status === 401) { await r.body?.cancel(); throw new Falla('permiso', camino.split('?')[0].replace(/\d{4,}/g, 'N') + ' 401'); }
  if (r.status === 429 || r.status >= 500) { await r.body?.cancel(); throw new Falla('rato', 'estado ' + r.status); }
  const t = await r.text();
  if (o.crudo) return { e: r.status, d: t };
  try { return { e: r.status, d: t ? JSON.parse(t) : null }; } catch { return { e: r.status, d: null }; }
}
async function pedirLlave(b: Record<string, string>) {
  let r: Response;
  try { r = await fetch(API + '/oauth/token', { method: 'POST', signal: AbortSignal.timeout(20000), headers: { 'Content-Type': 'application/json', accept: 'application/json' }, body: JSON.stringify({ client_id: ID, client_secret: SECRETO, ...b }) }); } catch { throw new Falla('rato', 'sin respuesta'); }
  const j = await r.json().catch(() => null);
  if (!r.ok || !j?.access_token) throw new Falla(r.status >= 500 || r.status === 429 ? 'rato' : 'permiso', 'llave ' + r.status);
  return { llave: await guardar(j.access_token), ...(j.refresh_token ? { renueva: await guardar(j.refresh_token) } : {}), vence: iso(Date.now() + (+j.expires_in || 180 * 86400) * 1000) };
}

// ---- El informe: "Todas las transacciones"
const COL = ['TRANSACTION_DATE', 'SOURCE_ID', 'EXTERNAL_REFERENCE', 'TRANSACTION_TYPE', 'TRANSACTION_AMOUNT', 'SETTLEMENT_NET_AMOUNT', 'REAL_AMOUNT', 'TRANSACTION_CURRENCY', 'PAYMENT_METHOD_TYPE', 'PAYMENT_METHOD'];
const RUTA = '/v1/account/settlement_report';
async function preparar(llave: string) {
  const { e, d } = await mp(RUTA + '/config', llave), hay = e === 200 && d ? d : null, c: string[] = (hay?.columns || []).map((x: Dato) => String(x?.key || ''));
  if (e === 403) throw new Falla('permiso', 'config 403');
  // Si esa persona ya usaba este informe para otra cosa, se respeta lo suyo y solo se suman las columnas que faltan
  if (hay && COL.every((x) => c.includes(x)) && hay.include_withdraw !== false && hay.header_language === 'en') return;
  const b = { file_name_prefix: 'cuidadito', show_fee_prevision: false, show_chargeback_cancel: true, coupon_detailed: false, shipping_detail: false, refund_detailed: false, display_timezone: 'GMT-03', separator: ';', frequency: { hour: 0, type: 'monthly', value: 1 }, ...(hay || {}), include_withdraw: true, header_language: 'en', columns: [...c, ...COL.filter((x) => !c.includes(x))].map((key) => ({ key })) };
  delete (b as Dato).scheduled;
  const r = await mp(RUTA + '/config', llave, { m: hay ? 'PUT' : 'POST', b });
  if (r.e >= 300) throw new Falla(r.e === 403 ? 'permiso' : 'rato', 'config ' + r.e);
}
const fecha = (t: number) => iso(t).slice(0, 19) + 'Z';
async function pedir(llave: string, a: number, b: number) {
  const r = await mp(RUTA, llave, { m: 'POST', b: { begin_date: fecha(a), end_date: fecha(b) } });
  if (r.e === 403) throw new Falla('permiso', 'informe 403');
  if (r.e === 203 || r.e >= 300) throw new Falla('rato', 'informe ' + r.e);
  return /^\d+$/.test(String(r.d?.id ?? '')) ? String(r.d.id) : `${a}_${b}`;
}
async function archivoDe(llave: string, inf: string): Promise<string> { // '' si todavía lo está armando
  let d: Dato = null;
  if (/^\d+$/.test(inf)) { const r = await mp(`${RUTA}/task/${inf}`, llave); if (r.e === 200) d = r.d; }
  if (!d) {
    const r = await mp(RUTA + '/list', llave), l: Dato[] = Array.isArray(r.d) ? r.d : r.d?.results || [], [a, b] = inf.split('_').map(Number), s = (x: string, t: number) => Math.abs(+new Date(x) - t) < 2000;
    d = l.find((x) => String(x.id) === inf || b && s(x.begin_date, a) && s(x.end_date, b));
  }
  if (!d) return '';
  const e = String(d.status || '').toLowerCase();
  if (/fail|error/.test(e)) throw new Falla('rato', 'informe fallido');
  if (!['', 'processed', 'available', 'ready', 'finished'].includes(e)) return '';
  const f = d.file_name || (d.files || []).find((x: Dato) => /\.csv$/i.test(x?.name || ''))?.name || '';
  return /^[\w.\- ]+$/.test(f) ? f : '';
}

// ---- Leer el archivo
export function tabla(t: string) {
  t = t.replace(/^\ufeff/, ''); const ini = t.slice(0, t.indexOf('\n') < 0 ? undefined : t.indexOf('\n')), sep = ini.split(';').length > ini.split(',').length ? ';' : ',', out: string[][] = [];
  let r: string[] = [], f = '', q = false;
  for (let i = 0; i < t.length; i++) { const x = t[i]; if (q) { if (x === '"') { if (t[i + 1] === '"') { f += '"'; i++; } else q = false; } else f += x; } else if (x === '"' && !f) q = true; else if (x === sep) { r.push(f); f = ''; } else if (x === '\n') { r.push(f); out.push(r); r = []; f = ''; } else if (x !== '\r') f += x; }
  if (f || r.length) { r.push(f); out.push(r); }
  return out;
}
export type Gasto = { id: string; dia: string; t: number; a: number; mon: string; clase: string; n: string };
// Solo lo que salió de la cuenta. Lo que se pagó con una tarjeta de crédito viene en el resumen de esa tarjeta: no se cuenta dos veces
export function gastos(t: string): Gasto[] {
  const l = tabla(t), H = (l[0] || []).map((x) => x.trim().toUpperCase()), c = (n: string) => H.indexOf(n);
  if (c('TRANSACTION_DATE') < 0 || c('SOURCE_ID') < 0) throw new Falla('rato', 'informe sin columnas');
  const plata = (r: string[]) => { for (const k of ['SETTLEMENT_NET_AMOUNT', 'REAL_AMOUNT', 'TRANSACTION_AMOUNT']) { const v = c(k) < 0 ? NaN : parseFloat(r[c(k)]); if (v) return v; } return 0; };
  const m = new Map<string, Gasto>();
  for (const r of l.slice(1)) {
    const id = r[c('SOURCE_ID')]?.trim(), d = +new Date(r[c('TRANSACTION_DATE')] || ''), a = plata(r), clase = (r[c('TRANSACTION_TYPE')] || '').toUpperCase();
    if (!id || !d || !a || /credit_card|digital_currency|consumer_credits/i.test(r[c('PAYMENT_METHOD_TYPE')] || '')) continue;
    const y = m.get(id);
    if (y) { y.a += a; if (d < y.t) { y.t = d; y.dia = iso(d - 3 * HORA).slice(0, 10); y.clase = clase; } } // una devolución tiene el mismo número: se resta
    else m.set(id, { id, t: d, dia: iso(d - 3 * HORA).slice(0, 10), a, mon: (r[c('TRANSACTION_CURRENCY')] || 'ARS').trim().toUpperCase(), clase, n: '' });
  }
  return [...m.values()].map((x) => ({ ...x, a: Math.round(x.a * 100) / 100 })).filter((x) => x.a < 0).sort((a, b) => a.t - b.t);
}
// El nombre del comercio o de la persona, de lo más claro a lo menos
const limpio = (s: unknown) => typeof s === 'string' ? s.replace(/[;"\r\n\t]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 60) : '';
const igual = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().split(/[^a-z]+/).filter((x) => x.length > 2);
export function nombre(p: Dato, yo: string[]) {
  const i = p?.point_of_interaction || {}, t = i.transaction_data || {}, c = p?.collector || {}, per = [c.first_name, c.last_name].map(limpio).filter(Boolean).join(' '), banco = limpio(t.bank_info?.collector?.account_holder_name) || limpio(t.bank_info?.collector?.long_name);
  const envio = /transfer/i.test(`${p?.operation_type || ''} ${p?.payment_type_id || ''}`), quien = banco || per;
  if (envio && quien) { const q = igual(quien); return yo.length > 1 && yo.filter((x) => q.includes(x)).length >= Math.min(3, yo.length) ? 'Transferencia entre cuentas propias' : 'Transferencia a ' + quien; }
  for (const x of [t.store_name, i.business_info?.branch, p?.statement_descriptor, i.business_info?.name, c.nickname && !/\d{5}/.test(c.nickname) ? c.nickname : '', per, p?.description]) { const s = limpio(x); if (s && !/^(mercado ?pago|mercpago|producto|varios|compra|venta)$/i.test(s)) return s; }
  return '';
}
async function nombrar(l: Gasto[], llave: string) {
  const y = (await mp('/users/me', llave, { base: QUIEN }).catch(() => null))?.d, yo = igual([y?.first_name, y?.last_name].filter(Boolean).join(' ')), cola = l.slice(-120);
  await Promise.all(Array.from({ length: 6 }, async () => {
    for (let g = cola.shift(); g; g = cola.shift()) {
      if (/WITHDRAW/.test(g.clase)) { g.n = 'Retiro a tu cuenta propia'; continue; }
      try { const r = await mp('/v1/payments/' + encodeURIComponent(g.id), llave); if (r.e === 200) g.n = nombre(r.d, yo); } catch { /* queda sin nombre, pero no se pierde el gasto */ }
    }
  }));
  for (const g of l) g.n ||= /PAYOUT/.test(g.clase) ? 'Transferencia enviada' : 'Pago con Mercado Pago';
}
export const planilla = (l: Gasto[]) => 'TRANSACTION_DATE;DESCRIPCION;IMPORTE;MONEDA\n' + l.map((g) => [g.dia, g.n, g.a.toFixed(2).replace('.', ','), g.mon].join(';')).join('\n') + '\n';

// ---- Una vuelta completa para una persona: pide el informe, espera un rato y, si está, lo deja en el buzón. Si no está, sigue la próxima
async function mirar(de: string, espera = 45000) {
  const m = await bd('tomar', de); if (!m) return;
  try {
    if (!m.llave) return;
    if (+new Date(m.vence) < Date.now() + 15 * DIA && m.renueva) { const n = await pedirLlave({ grant_type: 'refresh_token', refresh_token: await sacar(m.renueva) }); Object.assign(m, n); await bd('anotar', de, { ...n, sigue: 1 }); }
    const llave = await sacar(m.llave), piso = +new Date(m.piso);
    // Si lo anterior ya se abrió, se sigue desde ahí. Si no, el archivo nuevo lo reemplaza y trae todo junto
    const vistos: string[] = m.sin_abrir ? m.vistos : [...m.vistos, ...m.traidos].slice(-600), desde = m.sin_abrir || !m.ultimo ? +new Date(m.desde) : +new Date(m.ultimo);
    if (m.informe && Date.now() - +new Date(m.pedido) > 6 * HORA) m.informe = null;
    if (!m.informe) {
      await preparar(llave);
      const b = Math.floor(Date.now() / 1000) * 1000, a = Math.max(piso, desde - 3 * DIA, b - 59 * DIA);
      m.informe = await pedir(llave, a, b); m.hh = iso(b);
      await bd('anotar', de, { informe: m.informe, pedido: iso(Date.now()), hh: m.hh, sigue: 1 });
    }
    let f = '';
    for (const fin = Date.now() + espera; !(f = await archivoDe(llave, m.informe)) && Date.now() < fin;) await un(6000);
    if (!f) return await bd('anotar', de, {});
    const { e, d } = await mp(`${RUTA}/${encodeURIComponent(f)}`, llave, { crudo: true });
    if (e !== 200) return await bd('anotar', de, {}); // figura en la lista pero todavía no se puede bajar
    const ya = new Set(vistos), l = gastos(d).filter((g) => g.t >= piso && !ya.has(g.id));
    await nombrar(l, llave);
    if (l.length) {
      const i = 'mp-' + Date.now().toString(36) + crypto.randomUUID().slice(0, 8);
      const s = await servidor(`/storage/v1/object/resumenes/${de}/${i}`, { method: 'POST', body: planilla(l), headers: { 'Content-Type': 'text/csv' } });
      if (!s.ok) throw new Falla('rato', 'archivo ' + s.status); await s.body?.cancel();
      await bd('dejar', de, { nuevo: { i, t: 'text/csv', n: l.length }, viejo: m.archivo, traidos: l.map((g) => g.id), vistos, ...(m.ultimo ? {} : { decir: { t: 'Mercado Pago quedó conectado', b: l.length === 1 ? 'Te llegó un gasto para cargar.' : `Te llegaron ${l.length} gastos para cargar.`, r: 1 } }) });
      if (m.archivo) await servidor('/storage/v1/object/resumenes', { method: 'DELETE', body: JSON.stringify({ prefixes: [`${de}/${m.archivo}`] }) }).then((r) => r.body?.cancel()).catch(() => {});
    }
    await bd('anotar', de, { informe: null, desde: iso(desde), ultimo: m.hh, proximo: iso(Date.now() + CADA), falla: null });
  } catch (e) {
    const p = (e as Falla).clase === 'permiso';
    console.error('mp', (e as Error).message); // sin llaves, nombres ni montos en el registro
    await bd('anotar', de, { informe: null, falla: p ? 'permiso' : 'rato', proximo: iso(Date.now() + (p ? 30 * DIA : Math.min(DIA, HORA * 2 ** Math.min(m.fallas, 5)))) }).catch(() => {});
  }
}
// Sigue trabajando después de contestar
const aparte = (p: Promise<unknown>) => { const E = (globalThis as Dato).EdgeRuntime; if (E?.waitUntil) E.waitUntil(p); else p.catch(() => {}); };
const tapado = (m: string) => m.replace(/^(.)(.*)(@.*)$/, (_, a, b, c) => a + '•'.repeat(Math.min(6, Math.max(3, b.length))) + c);

Deno.serve(async (r) => {
  if (r.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  if (r.method !== 'POST') return di({ error: 'metodo' }, 405);
  let p: Record<string, unknown>;
  try { p = await r.json(); if (!p || typeof p !== 'object') throw 0; } catch { return di({ error: 'datos' }, 400); }
  try {
    if (!ID || !SECRETO) return di({ error: 'apagado' }, 503);
    if (p.accion === 'reloj') {
      const l = await bd('toca', undefined, { clave: r.headers.get('x-clave') || '' }); if (!l) return di({ error: 'no' }, 403);
      await Promise.all(l.map((u: string) => mirarTomado(u))); return di({ ok: l.length });
    }
    // Lo que usa la página de vuelta: con el número al azar del permiso, sin sesión
    if (p.accion === 'quien' || p.accion === 'terminar') {
      const estado = String(p.estado || ''); if (!/^[0-9a-f]{48}$/.test(estado)) return di({ error: 'vencido' }, 410);
      if (p.accion === 'quien') { const q = await bd('quien', undefined, { estado }); return q ? di({ mail: tapado(q.mail) }) : di({ error: 'vencido' }, 410); }
      const codigo = String(p.codigo || ''); if (!/^[\w.-]{8,300}$/.test(codigo)) return di({ error: 'datos' }, 400);
      const q = await bd('usar', undefined, { estado }); if (!q) return di({ error: 'vencido' }, 410);
      let n; try { n = await pedirLlave({ grant_type: 'authorization_code', code: codigo, redirect_uri: VUELTA }); } catch (e) { return di({ error: (e as Falla).clase === 'permiso' ? 'rechazado' : 'rato' }, 502); }
      await bd('anotar', q.de, { ...n, informe: null, proximo: iso(Date.now()), falla: null });
      aparte(mirar(q.de)); return di({ ok: true });
    }
    // De acá en más, con la sesión de la persona
    const u = await fetch(URL_ + '/auth/v1/user', { headers: { apikey: r.headers.get('apikey') || LLAVE, Authorization: r.headers.get('authorization') || '' } });
    if (!u.ok) return di({ error: 'sesion' }, 401);
    const { id } = await u.json(); if (!/^[0-9a-f-]{36}$/.test(id)) return di({ error: 'sesion' }, 401);
    if (p.accion === 'conectar') {
      const d = String(p.desde || ''), hoy = iso(Date.now() - 3 * HORA).slice(0, 10), dia = /^\d{4}-\d\d-\d\d$/.test(d) && d <= hoy && +new Date(d) > Date.now() - 59 * DIA ? d : hoy.slice(0, 8) + '01';
      const estado = [...crypto.getRandomValues(new Uint8Array(24))].map((x) => x.toString(16).padStart(2, '0')).join('');
      await bd('pedir', id, { estado, desde: dia + 'T03:00:00Z' });
      return di({ ir: `${ENTRAR}?${new URLSearchParams({ client_id: ID, response_type: 'code', platform_id: 'mp', state: estado, redirect_uri: VUELTA })}` });
    }
    if (p.accion === 'sacar') { await bd('borrar', id); return di({ conectado: false }); }
    if (p.accion === 'ver' || p.accion === 'traer') {
      const m = await bd('ver', id); if (!m?.llave) return di({ conectado: false });
      const pide = p.accion === 'traer' && !m.informe && m.falla !== 'permiso' && (!m.ultimo || Date.now() - +new Date(m.ultimo) > 10 * 60e3);
      if (pide || m.informe) aparte(mirar(id, p.accion === 'traer' ? 45000 : 0));
      return di({ conectado: true, buscando: pide || !!m.informe, ultimo: m.ultimo, falla: m.falla });
    }
    return di({ error: 'accion' }, 400);
  } catch (e) {
    console.error('mp', (e as Error).message);
    return di({ error: 'servidor' }, 500);
  }
});
// El reloj ya los tomó en la base: se sueltan para que la vuelta los tome como siempre
async function mirarTomado(u: string) { await bd('anotar', u, {}); await mirar(u, 40000); }
