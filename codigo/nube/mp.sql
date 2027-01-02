-- Enlace con Mercado Pago: el permiso de cada persona y por dónde va la búsqueda de sus movimientos.
-- Las llaves se guardan cifradas con la clave de la función: lo que hay en esta tabla solo no alcanza para usarlas
create table if not exists pesito.mp (
  usuario uuid primary key references auth.users (id) on delete cascade,
  estado text unique, pide timestamptz,       -- el permiso que se está pidiendo: vale diez minutos y una sola vez
  llave text, renueva text, vence timestamptz,
  piso timestamptz, desde timestamptz,        -- nunca antes de este día (lo anterior ya estaba cargado), y a partir de cuándo buscar
  informe text, pedido timestamptz, hh timestamptz, -- el informe que Mercado Pago está armando, y hasta qué momento llega
  proximo timestamptz, tomado timestamptz,    -- cuándo toca de nuevo; quién lo tomó no lo toma otro por quince minutos
  archivo text, traidos jsonb not null default '[]', -- el último que se dejó en el buzón, con sus operaciones
  vistos jsonb not null default '[]',         -- las operaciones que ya se abrieron: no se mandan dos veces
  ultimo timestamptz, falla text, fallas smallint not null default 0
);
alter table pesito.mp enable row level security;
revoke all on pesito.mp from public, anon, authenticated;

-- Todo lo que la función del servidor puede hacer con esa tabla
create or replace function public.servidor_mp(p jsonb)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare q text := p ->> 'que'; u uuid := (p ->> 'de')::uuid; x jsonb := coalesce(p -> 'x', '{}'); r jsonb;
begin
  if q = 'pedir' then
    insert into pesito.mp (usuario, estado, pide, piso, desde) values (u, x ->> 'estado', now(), (x ->> 'desde')::timestamptz, (x ->> 'desde')::timestamptz)
      on conflict (usuario) do update set estado = excluded.estado, pide = now(), piso = case when pesito.mp.llave is null then excluded.piso else pesito.mp.piso end, desde = case when pesito.mp.llave is null then excluded.desde else pesito.mp.desde end;
    insert into pesito.buzon (usuario) values (u) on conflict do nothing;
  elsif q = 'quien' then
    return (select jsonb_build_object('de', m.usuario, 'mail', a.email) from pesito.mp m join auth.users a on a.id = m.usuario where m.estado = x ->> 'estado' and m.pide > now() - interval '10 minutes');
  elsif q = 'usar' then
    with k as (update pesito.mp m set estado = null where m.estado = x ->> 'estado' and m.pide > now() - interval '10 minutes' returning m.usuario)
      select jsonb_build_object('de', usuario) into r from k;
    return r;
  elsif q = 'anotar' then
    update pesito.mp m set
      llave = case when x ? 'llave' then x ->> 'llave' else m.llave end, renueva = case when x ? 'renueva' then x ->> 'renueva' else m.renueva end, vence = case when x ? 'vence' then (x ->> 'vence')::timestamptz else m.vence end,
      desde = case when x ? 'desde' then (x ->> 'desde')::timestamptz else m.desde end, informe = case when x ? 'informe' then x ->> 'informe' else m.informe end, pedido = case when x ? 'pedido' then (x ->> 'pedido')::timestamptz else m.pedido end, hh = case when x ? 'hh' then (x ->> 'hh')::timestamptz else m.hh end,
      proximo = case when x ? 'proximo' then (x ->> 'proximo')::timestamptz else m.proximo end, tomado = case when x ? 'sigue' then now() else null end, ultimo = case when x ? 'ultimo' then (x ->> 'ultimo')::timestamptz else m.ultimo end,
      falla = case when x ? 'falla' then x ->> 'falla' else m.falla end, fallas = case when x ->> 'falla' is not null then least(m.fallas + 1, 1000) when x ? 'falla' then 0 else m.fallas end
      where m.usuario = u;
  elsif q = 'tomar' then -- uno solo, si nadie lo está mirando
    with k as (update pesito.mp m set tomado = now() where m.usuario = u and m.llave is not null and (m.tomado is null or m.tomado < now() - interval '15 minutes') returning 1) select to_jsonb(count(*)) into r from k;
    if r = '0' then return null; end if;
  elsif q = 'toca' then -- el reloj: a quiénes les toca ahora
    if x ->> 'clave' is null or x ->> 'clave' is distinct from (select valor from pesito.claves where nombre = 'cron') then return null; end if;
    with k as (update pesito.mp m set tomado = now() where m.usuario in (select z.usuario from pesito.mp z where z.llave is not null and z.fallas < 20 and (z.informe is not null or z.proximo <= now()) and (z.tomado is null or z.tomado < now() - interval '15 minutes') order by z.proximo nulls first limit 20 for update skip locked) returning m.usuario)
      select coalesce(jsonb_agg(usuario), '[]') into r from k;
    return r;
  elsif q = 'dejar' then -- el archivo nuevo reemplaza al anterior, si todavía no lo abrió
    update pesito.buzon z set archivos = (select coalesce(jsonb_agg(e.y order by e.n), '[]') from jsonb_array_elements(z.archivos) with ordinality e (y, n) where e.y ->> 'i' is distinct from x ->> 'viejo') || jsonb_build_array(x -> 'nuevo'),
      aviso = case when x ? 'decir' and exists (select 1 from pesito.telefonos t where t.usuario = u) then x -> 'decir' else z.aviso end where z.usuario = u;
    update pesito.mp m set archivo = x -> 'nuevo' ->> 'i', traidos = x -> 'traidos', vistos = x -> 'vistos' where m.usuario = u;
    if x ? 'decir' then perform pesito.despertar(); end if;
  elsif q = 'borrar' then
    delete from pesito.mp m where m.usuario = u; return null;
  end if;
  return (select to_jsonb(m) - 'estado' || jsonb_build_object('sin_abrir', coalesce((select z.archivos @> jsonb_build_array(jsonb_build_object('i', m.archivo)) from pesito.buzon z where z.usuario = u), false)) from pesito.mp m where m.usuario = u);
end $$;
revoke all on function public.servidor_mp(jsonb) from public, anon, authenticated;
grant execute on function public.servidor_mp(jsonb) to service_role;

-- A cada hora y veinte: si hay alguien conectado al que le toca, despierta a la función
create or replace function pesito.despertar_mp()
returns void language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from pesito.mp where llave is not null and fallas < 20 and (informe is not null or proximo <= now())) then
    perform net.http_post(url := (select valor from pesito.claves where nombre = 'url') || '/functions/v1/mp', body := '{"accion":"reloj"}'::jsonb,
      headers := jsonb_build_object('Content-Type', 'application/json', 'x-clave', (select valor from pesito.claves where nombre = 'cron')));
  end if;
end $$;
revoke all on function pesito.despertar_mp() from public, anon, authenticated;
