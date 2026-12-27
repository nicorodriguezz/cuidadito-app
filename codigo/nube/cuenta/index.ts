// Cuentas de Cuidadito: crear una con mail y clave, y borrarla con todo lo que tiene
const URL_ = Deno.env.get('SUPABASE_URL')!;
const LLAVE = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') || JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') || '{}').default;
const CORS = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, apikey, content-type, x-client-info', 'Access-Control-Allow-Methods': 'POST, OPTIONS', 'Access-Control-Max-Age': '86400' };
const di = (o: unknown, status = 200) => new Response(JSON.stringify(o), { status, headers: { ...CORS, 'Content-Type': 'application/json' } });
const servidor = (camino: string, o: RequestInit = {}) => fetch(URL_ + camino, { ...o, headers: { apikey: LLAVE, Authorization: 'Bearer ' + LLAVE, 'Content-Type': 'application/json', ...(o.headers || {}) } });

Deno.serve(async (r) => {
  if (r.method === 'OPTIONS') return new Response(null, { status: 204, headers: CORS });
  if (r.method !== 'POST') return di({ error: 'metodo' }, 405);
  let p: Record<string, unknown>;
  try { p = await r.json(); if (!p || typeof p !== 'object') throw 0; } catch { return di({ error: 'datos' }, 400); }
  try {
    if (p.accion === 'crear') {
      const mail = String(p.mail || '').trim().toLowerCase(), clave = String(p.clave || '');
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(mail) || mail.length > 200) return di({ error: 'mail' }, 400);
      if (clave.length < 8 || new TextEncoder().encode(clave).length > 72) return di({ error: 'clave' }, 400);
      const ip = (r.headers.get('x-forwarded-for') || '').split(',')[0].trim() || 'sin ip';
      const l = await servidor('/rest/v1/rpc/servidor_alta', { method: 'POST', body: JSON.stringify({ ip }) });
      if (!l.ok) throw new Error('límite ' + l.status);
      if (await l.json() !== true) return di({ error: 'muchas' }, 429);
      const a = await servidor('/auth/v1/admin/users', { method: 'POST', body: JSON.stringify({ email: mail, password: clave, email_confirm: true }) });
      if (a.ok) return di({ ok: true });
      const e = await a.json().catch(() => ({})), c = String(e.error_code || e.code || ''), m = String(e.msg || e.message || '');
      if (c === 'email_exists' || c === 'user_already_exists' || /already/i.test(m)) return di({ error: 'existe' }, 409);
      if (c === 'weak_password') return di({ error: 'debil' }, 400);
      if (c === 'validation_failed' || c === 'email_address_invalid') return di({ error: 'mail' }, 400);
      throw new Error(`alta ${a.status} ${c}`);
    }
    if (p.accion === 'borrar') {
      const u = await fetch(URL_ + '/auth/v1/user', { headers: { apikey: r.headers.get('apikey') || LLAVE, Authorization: r.headers.get('authorization') || '' } });
      if (!u.ok) return di({ error: 'sesion' }, 401);
      const { id } = await u.json();
      if (!/^[0-9a-f-]{36}$/.test(id)) return di({ error: 'sesion' }, 401);
      // Primero los PDF, después la cuenta. Las tablas se vacían solas al borrar la cuenta
      for (let k = 0; k < 20; k++) {
        const l = await servidor('/storage/v1/object/list/resumenes', { method: 'POST', body: JSON.stringify({ prefix: id, limit: 100 }) });
        const f: { name: string }[] = l.ok ? await l.json() : [];
        if (!f.length) break;
        const d = await servidor('/storage/v1/object/resumenes', { method: 'DELETE', body: JSON.stringify({ prefixes: f.map((x) => `${id}/${x.name}`) }) });
        if (!d.ok) throw new Error('archivos ' + d.status);
      }
      const b = await servidor('/auth/v1/admin/users/' + id, { method: 'DELETE' });
      if (!b.ok) throw new Error('baja ' + b.status);
      return di({ ok: true });
    }
    return di({ error: 'accion' }, 400);
  } catch (e) {
    console.error('cuenta', (e as Error).message); // sin mails ni claves en el registro
    return di({ error: 'servidor' }, 500);
  }
});
