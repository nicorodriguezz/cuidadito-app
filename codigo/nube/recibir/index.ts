// Recibe un resumen desde "Compartir" del iPhone (lo manda un Atajo) y lo deja en la cuenta de su dueño, para que la app lo abra.
// La dirección trae la clave del buzón: sirve solo para dejar archivos, no para leer nada
const URL_ = Deno.env.get('SUPABASE_URL')!;
const LLAVE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}').default;
const TOPE = 8 * 1024 * 1024;
const di = (t: string, status = 200) => new Response(t, { status, headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' } });
const servidor = (camino: string, o: RequestInit = {}) => fetch(URL_ + camino, { ...o, headers: { apikey: LLAVE, Authorization: 'Bearer ' + LLAVE, 'Content-Type': 'application/json', ...(o.headers || {}) } });
const rpc = async (f: string, o: unknown) => {
  const r = await servidor('/rest/v1/rpc/' + f, { method: 'POST', body: JSON.stringify(o) });
  if (!r.ok) throw new Error(`${f} ${r.status}`);
  return r.status === 204 ? null : await r.json();
};
// Lee como mucho TOPE, aunque el que manda no diga cuánto pesa
async function leer(b: ReadableStream<Uint8Array> | null) {
  const l: Uint8Array[] = []; let n = 0;
  if (b) for await (const x of b) { n += x.length; if (n > TOPE) return null; l.push(x); }
  const o = new Uint8Array(n); let i = 0; for (const x of l) { o.set(x, i); i += x.length; }
  return o;
}
// Qué es, mirando el contenido: el nombre y el tipo que dice el teléfono no son de fiar
export function tipo(b: Uint8Array) {
  const ini = new TextDecoder('latin1').decode(b.subarray(0, 1024));
  if (ini.includes('%PDF-')) return 'application/pdf';
  if (ini.startsWith('PK\x03\x04')) return 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet';
  if (ini.startsWith('\xd0\xcf\x11\xe0')) return 'application/vnd.ms-excel';
  // Una planilla en texto: varios renglones, con separadores y números
  const t = new TextDecoder('latin1').decode(b.subarray(0, 20000));
  if (!t.includes('\0') && !/^\s*</.test(t) && t.split(/\r?\n/).filter((x) => /[;,\t].*\d|\d.*[;,\t]/.test(x)).length > 1) return 'text/csv';
  return '';
}

Deno.serve(async (r) => {
  const clave = new URL(r.url).searchParams.get('c') || '';
  if (r.method !== 'POST') return di('Esta es tu dirección para el atajo. Pegala en la app Atajos, no acá.', r.method === 'GET' ? 200 : 405);
  if (!/^[0-9a-f]{32}$/.test(clave)) return di('Falta tu dirección. Copiala de nuevo desde Cuidadito.', 404);
  try {
    const q = await rpc('servidor_buzon', { de: clave });
    if (q.error === 'no') return di('Esa dirección ya no sirve. Copiala de nuevo desde Cuidadito.', 404);
    if (q.error === 'muchos') return di('Mandaste muchos hoy. Probá mañana.', 429);
    if (q.error) {
      await rpc('servidor_llego', { de: clave, nuevo: null, decir: { t: 'Tenés 5 resúmenes sin abrir', b: 'Abrilos primero y después mandá este de nuevo.', r: 1 } });
      return di('Tenés 5 sin abrir. Abrí Cuidadito y cargalos primero.', 429);
    }
    const no = async (b: string, status: number) => { await rpc('servidor_llego', { de: clave, nuevo: null, decir: { t: 'No pude abrir lo que mandaste', b, m: 1 } }); return di(b, status); };
    let crudo: Uint8Array | null;
    if (/^multipart\/form-data/i.test(r.headers.get('content-type') || '')) {
      if (+(r.headers.get('content-length') || 0) > TOPE + 4096) crudo = null;
      else {
        const l = [...(await r.formData()).values()].filter((x): x is File => x instanceof File).sort((a, b) => b.size - a.size);
        crudo = !l.length ? new Uint8Array() : l[0].size > TOPE ? null : new Uint8Array(await l[0].arrayBuffer());
      }
    } else crudo = await leer(r.body);
    if (!crudo) return await no('El archivo es muy grande. Pedí un resumen de menos días.', 413);
    const t = tipo(crudo);
    if (!t) return await no('Tiene que ser el PDF del resumen, no una foto ni un link.', 415);
    const id = 'llego-' + Date.now().toString(36) + crypto.randomUUID().slice(0, 8);
    const s = await servidor(`/storage/v1/object/resumenes/${q.usuario}/${id}`, { method: 'POST', body: crudo, headers: { 'Content-Type': t } });
    if (!s.ok) throw new Error('archivo ' + s.status);
    await s.body?.cancel();
    await rpc('servidor_llego', { de: clave, nuevo: { i: id, t }, decir: { t: 'Llegó tu resumen', b: 'Tocá para verlo y cargarlo.', r: 1 } });
    return di('Listo. Abrí Cuidadito y lo vas a ver.');
  } catch (e) {
    console.error('recibir', (e as Error).message); // sin la clave ni nada del archivo en el registro
    return di('No se pudo mandar. Probá de nuevo en un rato.', 500);
  }
});
