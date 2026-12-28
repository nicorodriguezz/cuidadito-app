// Manda los avisos del día. La despierta el reloj de la base, a cada hora, si hay algo para avisar
const URL_ = Deno.env.get('SUPABASE_URL')!;
const LLAVE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}').default;
const te = new TextEncoder();
const b64 = (b: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(b as ArrayBuffer))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const de64 = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
const junta = (...l: Uint8Array[]) => { const o = new Uint8Array(l.reduce((a, x) => a + x.length, 0)); let i = 0; for (const x of l) { o.set(x, i); i += x.length; } return o; };
const rpc = async (f: string, o: unknown) => {
  const r = await fetch(`${URL_}/rest/v1/rpc/${f}`, { method: 'POST', headers: { apikey: LLAVE, Authorization: 'Bearer ' + LLAVE, 'Content-Type': 'application/json' }, body: JSON.stringify(o) });
  if (!r.ok) throw new Error(`${f} ${r.status}`);
  return r.status === 204 ? null : await r.json();
};
const hkdf = async (sal: Uint8Array, ikm: Uint8Array, info: Uint8Array, n: number) =>
  new Uint8Array(await crypto.subtle.deriveBits({ name: 'HKDF', hash: 'SHA-256', salt: sal, info }, await crypto.subtle.importKey('raw', ikm, 'HKDF', false, ['deriveBits']), n * 8));

// Cifrado de los avisos (RFC 8291): solo ese teléfono los puede leer, ni Apple ni Google ven el texto
export async function cifrar(texto: string, p256dh: string, auth: string) {
  const suya = de64(p256dh), k = await crypto.subtle.generateKey({ name: 'ECDH', namedCurve: 'P-256' }, true, ['deriveBits']) as CryptoKeyPair;
  const mia = new Uint8Array(await crypto.subtle.exportKey('raw', k.publicKey)), sal = crypto.getRandomValues(new Uint8Array(16));
  const comun = new Uint8Array(await crypto.subtle.deriveBits({ name: 'ECDH', public: await crypto.subtle.importKey('raw', suya, { name: 'ECDH', namedCurve: 'P-256' }, false, []) }, k.privateKey, 256));
  const ikm = await hkdf(de64(auth), comun, junta(te.encode('WebPush: info\0'), suya, mia), 32);
  const cek = await hkdf(sal, ikm, te.encode('Content-Encoding: aes128gcm\0'), 16), nonce = await hkdf(sal, ikm, te.encode('Content-Encoding: nonce\0'), 12);
  const c = await crypto.subtle.encrypt({ name: 'AES-GCM', iv: nonce }, await crypto.subtle.importKey('raw', cek, 'AES-GCM', false, ['encrypt']), junta(te.encode(texto), new Uint8Array([2])));
  return junta(sal, new Uint8Array([0, 0, 16, 0, 65]), mia, new Uint8Array(c));
}
// Firma que identifica a Cuidadito ante Apple y Google (RFC 8292)
export async function firmar(extremo: string, publica: string, privada: string) {
  const u = de64(publica), jwk = { kty: 'EC', crv: 'P-256', x: b64(u.slice(1, 33)), y: b64(u.slice(33, 65)), d: privada };
  const k = await crypto.subtle.importKey('jwk', jwk, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign']);
  const h = b64(te.encode('{"typ":"JWT","alg":"ES256"}')) + '.' + b64(te.encode(JSON.stringify({ aud: new URL(extremo).origin, exp: Math.floor(Date.now() / 1000) + 43200, sub: 'https://nicorodriguezz.github.io/cuidadito-app/' })));
  return `vapid t=${h}.${b64(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, k, te.encode(h)))}, k=${publica}`;
}
async function mandar(x: { extremo: string; p256dh: string; auth: string }, aviso: unknown, publica: string, privada: string) {
  try {
    const r = await fetch(x.extremo, { method: 'POST', signal: AbortSignal.timeout(15000), body: await cifrar(JSON.stringify(aviso), x.p256dh, x.auth), headers: { Authorization: await firmar(x.extremo, publica, privada), 'Content-Encoding': 'aes128gcm', 'Content-Type': 'application/octet-stream', TTL: '36000', Urgency: 'high' } });
    await r.body?.cancel();
    return r.status;
  } catch { return 0; }
}

Deno.serve(async (r) => {
  if (r.method !== 'POST') return new Response('no', { status: 405 });
  const clave = r.headers.get('x-clave') || '';
  try {
    let q = await rpc('servidor_avisos', { clave });
    if (!q) return new Response('no', { status: 403 });
    if (!q.privada) { // la primera vez, crea las llaves
      const k = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign']) as CryptoKeyPair;
      await rpc('servidor_llaves', { publica: b64(await crypto.subtle.exportKey('raw', k.publicKey)), privada: (await crypto.subtle.exportKey('jwk', k.privateKey)).d });
      q = { ...await rpc('servidor_avisos', { clave }), lista: q.lista };
    }
    const est = new Map<string, boolean>(), noche = new Map<string, boolean>(), bajas: string[] = [], fallas: string[] = [];
    for (let i = 0; i < q.lista.length; i += 20) {
      await Promise.all(q.lista.slice(i, i + 20).map(async (x: { prueba?: boolean; noche?: boolean; usuario: string; aviso: unknown; extremo: string; p256dh: string; auth: string }) => {
        const s = await mandar(x, x.aviso, q.publica, q.privada), bien = s >= 200 && s < 300;
        if (s === 404 || s === 410) bajas.push(x.extremo); else if (!bien) fallas.push(x.extremo);
        const m = x.noche ? noche : est;
        if (!x.prueba) m.set(x.usuario, m.get(x.usuario) || bien || s === 404 || s === 410);
      }));
    }
    const van = (m: Map<string, boolean>) => [...m].filter(([, b]) => b).map(([u]) => u);
    if (q.lista.length) await rpc('servidor_avisados', { clave, listos: van(est), noches: van(noche), bajas, fallas });
    return Response.json({ mandados: q.lista.length - bajas.length - fallas.length, bajas: bajas.length, fallas: fallas.length });
  } catch (e) {
    console.error('avisar', (e as Error).message);
    return new Response('error', { status: 500 });
  }
});
