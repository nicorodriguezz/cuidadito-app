-- La nube de Pesito. Las tablas están en un esquema que la API no publica: solo se llega por las funciones de abajo,
-- y cada función trabaja únicamente con los datos de quien entró con su cuenta.
create schema if not exists pesito;
revoke all on schema pesito from public;

-- Lo que carga cada persona: un renglón por cosa. "dato" vacío quiere decir borrado
create sequence if not exists pesito.rev;
create table if not exists pesito.datos (
  usuario uuid not null references auth.users (id) on delete cascade,
  id text not null check (id ~ '^[A-Za-z0-9_-]{1,80}$'),
  dato jsonb check (dato is null or (jsonb_typeof(dato) = 'object' and pg_column_size(dato) < 200000)),
  rev bigint not null,
  cuando timestamptz not null default now(),
  hilo jsonb not null default '{}', -- la última versión de cada teléfono que está incluida en esta: {teléfono: huella}
  primary key (usuario, id)
);
create index if not exists datos_por_rev on pesito.datos (usuario, rev);

-- Avisos: los teléfonos que los reciben, y qué hay que avisar cada día (lo calcula la app)
create table if not exists pesito.telefonos (
  extremo text primary key check (length(extremo) < 1000),
  usuario uuid not null references auth.users (id) on delete cascade,
  p256dh text not null check (length(p256dh) < 200),
  auth text not null check (length(auth) < 100),
  nombre text check (length(nombre) < 80),
  creado timestamptz not null default now(),
  fallas smallint not null default 0,
  probar boolean not null default false, -- pidió un aviso de prueba
  probado timestamptz
);
create index if not exists telefonos_por_usuario on pesito.telefonos (usuario);
create table if not exists pesito.agenda (
  usuario uuid primary key references auth.users (id) on delete cascade,
  dias jsonb not null default '{}' check (jsonb_typeof(dias) = 'object' and pg_column_size(dias) < 60000),
  hora smallint not null default 9 check (hora between 0 and 23),
  zona text not null default 'America/Argentina/Buenos_Aires',
  enviado date,
  tomado timestamptz,
  noche smallint check (noche between 0 and 23), -- a qué hora pregunta si hoy gastó algo. Vacío: no pregunta
  anoto date, -- el último día que anotó algo
  nocturno date, -- la última noche que se le preguntó
  noctomado timestamptz
);
alter table pesito.agenda add column if not exists noche smallint check (noche between 0 and 23), add column if not exists anoto date,
  add column if not exists nocturno date, add column if not exists noctomado timestamptz;
-- El buzón: una dirección propia para mandar un resumen desde "Compartir" del iPhone. Solo sirve para dejar archivos
create table if not exists pesito.buzon (
  usuario uuid primary key references auth.users (id) on delete cascade,
  clave text not null unique default replace(gen_random_uuid()::text, '-', ''),
  archivos jsonb not null default '[]', -- los que llegaron y todavía no abrió: [{"i": id, "t": tipo}]
  anduvo boolean not null default false, -- ya le llegó alguno: el atajo está bien armado
  dia date, veces smallint not null default 0,
  aviso jsonb -- lo que hay que avisarle al teléfono
);
create table if not exists pesito.claves (nombre text primary key, valor text not null);
create table if not exists pesito.altas (ip text not null, cuando timestamptz not null default now());
create index if not exists altas_por_ip on pesito.altas (cuando, ip);

alter table pesito.datos enable row level security;
alter table pesito.telefonos enable row level security;
alter table pesito.agenda enable row level security;
alter table pesito.buzon enable row level security;
alter table pesito.claves enable row level security;
alter table pesito.altas enable row level security;

-- Recibe los cambios del teléfono y devuelve los que ese teléfono todavía no vio.
-- desde: hasta dónde vio. cambios: [{"i": id, "d": dato o null, "v": huella}]. tel: qué teléfono es.
-- Si algo cambió en otro teléfono después de "desde", no lo pisa: lo devuelve en "no", junto con la versión nueva, para que
-- la app junte los dos. "h" le dice cuál de sus propias versiones ya está adentro de esa: si se cortó la señal, no lo sabía.
create or replace function public.sincronizar(desde bigint default 0, cambios jsonb default '[]', tel text default null)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  yo uuid := auth.uid(); tope constant int := 1000; mios bigint[] := '{}'; ids text[] := '{}'; no jsonb := '[]'; lista jsonb; ultimo bigint; n int; hasta bigint;
begin
  if yo is null then raise exception 'Primero hay que entrar' using errcode = '42501'; end if;
  if jsonb_typeof(cambios) <> 'array' or jsonb_array_length(cambios) > 500 then raise exception 'Demasiados cambios juntos' using errcode = '22023'; end if;
  if jsonb_array_length(cambios) > 0 then
    -- De a un guardado por persona: así el número de revisión sube en el mismo orden en que queda guardado
    perform pg_advisory_xact_lock(hashtextextended(yo::text, 0));
    if (select count(*) from pesito.datos where usuario = yo) > 60000 then raise exception 'La cuenta está llena' using errcode = '54000'; end if;
    with c as (select distinct on (x ->> 'i') x ->> 'i' as i, case when jsonb_typeof(x -> 'd') = 'object' then x -> 'd' end as d,
        case when x ? 'v' and length(tel) between 1 and 40 then jsonb_build_object(tel, left(x ->> 'v', 40)) else '{}' end as h from jsonb_array_elements(cambios) x),
    g as (
      insert into pesito.datos as t (usuario, id, dato, rev, hilo) select yo, c.i, c.d, nextval('pesito.rev'), c.h from c
      on conflict (usuario, id) do update set dato = excluded.dato, rev = excluded.rev, cuando = now(),
        hilo = case when (select count(*) from jsonb_object_keys(t.hilo)) >= 12 then '{}' else t.hilo end || excluded.hilo where t.rev <= desde
      returning t.id, t.rev)
    select coalesce(array_agg(g.rev), '{}'), coalesce(array_agg(g.id), '{}') into mios, ids from g;
    select coalesce(jsonb_agg(x ->> 'i'), '[]') into no from jsonb_array_elements(cambios) x where not (x ->> 'i') = any (ids);
  end if;
  select coalesce(jsonb_agg(jsonb_build_object('i', q.id, 'd', q.dato) || case when q.hilo ? tel then jsonb_build_object('h', q.hilo ->> tel) else '{}' end order by q.rev), '[]'), max(q.rev), count(*) into lista, ultimo, n
    from (select id, dato, rev, hilo from pesito.datos where usuario = yo and rev > desde and not rev = any (mios) order by rev limit tope) q;
  -- Hasta dónde vio sale de esta misma lectura: si se mirara de nuevo la tabla, se podría saltear algo guardado en el medio
  hasta := case when n = tope then ultimo else greatest(desde, ultimo, (select max(x) from unnest(mios) x)) end;
  return jsonb_build_object('lista', lista, 'hasta', hasta, 'mas', n = tope, 'no', no);
end $$;

-- Avisos: anota o saca un teléfono, y guarda qué avisar y a qué hora. Devuelve la llave pública para suscribirse
create or replace function public.avisos(p jsonb default '{}')
returns jsonb language plpgsql security definer set search_path = '' as $$
declare yo uuid := auth.uid(); t jsonb := p -> 'telefono'; z text := p ->> 'zona'; ahora timestamp; probando boolean := false; n smallint := (p ->> 'noche')::smallint;
begin
  if yo is null then raise exception 'Primero hay que entrar' using errcode = '42501'; end if;
  if p ? 'baja' then delete from pesito.telefonos where extremo = p ->> 'baja' and usuario = yo; end if;
  if jsonb_typeof(t) = 'object' then
    if not (t ->> 'extremo') ~ '^https://([a-z0-9-]+\.)*(googleapis\.com|push\.apple\.com|push\.services\.mozilla\.com|notify\.windows\.com)/' then raise exception 'Ese teléfono no se puede anotar' using errcode = '22023'; end if;
    insert into pesito.telefonos (extremo, usuario, p256dh, auth, nombre) values (t ->> 'extremo', yo, t ->> 'p256dh', t ->> 'auth', left(t ->> 'nombre', 79))
      on conflict (extremo) do update set usuario = yo, p256dh = excluded.p256dh, auth = excluded.auth, nombre = excluded.nombre, fallas = 0;
    delete from pesito.telefonos where usuario = yo and extremo not in (select extremo from pesito.telefonos where usuario = yo order by creado desc limit 10);
  end if;
  if p ? 'dias' then
    if z is null or not exists (select 1 from pg_catalog.pg_timezone_names where name = z) then z := 'America/Argentina/Buenos_Aires'; end if;
    ahora := now() at time zone z;
    insert into pesito.agenda as a (usuario, dias, hora, zona, noche, anoto, nocturno, enviado) values (yo, p -> 'dias', coalesce((p ->> 'hora')::smallint, 9), z, n, (p ->> 'anoto')::date, case when extract(hour from ahora) >= n then ahora::date end,
        -- si la hora de hoy ya pasó, arranca mañana
        case when extract(hour from ahora) >= coalesce((p ->> 'hora')::smallint, 9) then ahora::date end)
      on conflict (usuario) do update set dias = excluded.dias, zona = excluded.zona, hora = excluded.hora,
        -- las versiones viejas de la app no mandan lo de la noche: no lo tocan
        noche = case when p ? 'noche' then excluded.noche else a.noche end, anoto = case when p ? 'anoto' then excluded.anoto else a.anoto end,
        nocturno = case when p ? 'noche' and a.noche is distinct from excluded.noche then excluded.nocturno else a.nocturno end,
        enviado = case when a.hora <> excluded.hora and a.enviado = ahora::date and extract(hour from ahora) < excluded.hora then null else a.enviado end;
  end if;
  if p ? 'probar' then -- uno por minuto como mucho
    update pesito.telefonos set probar = true, probado = now() where extremo = p ->> 'probar' and usuario = yo and (probado is null or probado < now() - interval '1 minute');
    probando := found;
    if probando then perform pesito.despertar(); end if;
  end if;
  return jsonb_build_object('probando', probando, 'llave', (select valor from pesito.claves where nombre = 'vapid_publica'),
    'telefonos', (select count(*) from pesito.telefonos where usuario = yo), 'hora', (select hora from pesito.agenda where usuario = yo));
end $$;

-- El buzón de quien entró: lo abre, le cambia la dirección, o tacha un archivo que ya vio. Devuelve cómo está
create or replace function public.buzon(p jsonb default '{}')
returns jsonb language plpgsql security definer set search_path = '' as $$
declare yo uuid := auth.uid(); b pesito.buzon;
begin
  if yo is null then raise exception 'Primero hay que entrar' using errcode = '42501'; end if;
  if p ? 'abrir' then insert into pesito.buzon (usuario) values (yo) on conflict do nothing; end if;
  if p ? 'cambiar' then update pesito.buzon set clave = default, anduvo = false where usuario = yo; end if;
  if p ? 'listo' then
    update pesito.buzon z set archivos = (select coalesce(jsonb_agg(e.x order by e.n), '[]') from jsonb_array_elements(z.archivos) with ordinality e (x, n) where e.x ->> 'i' is distinct from p ->> 'listo') where usuario = yo;
  end if;
  select * into b from pesito.buzon where usuario = yo;
  return case when b.usuario is null then '{}' else jsonb_build_object('clave', b.clave, 'archivos', b.archivos, 'anduvo', b.anduvo) end;
end $$;

-- ---- De acá para abajo, solo para las funciones del servidor (service_role)
-- De quién es ese buzón, y si puede recibir: hasta 5 sin abrir y 40 envíos por día
create or replace function public.servidor_buzon(de text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare b pesito.buzon;
begin
  update pesito.buzon z set veces = case when z.dia = current_date then least(z.veces + 1, 1000) else 1 end, dia = current_date where z.clave = de returning * into b;
  return case when b.usuario is null then '{"error":"no"}' when b.veces > 40 then '{"error":"muchos"}' when jsonb_array_length(b.archivos) >= 5 then '{"error":"lleno"}' else jsonb_build_object('usuario', b.usuario) end;
end $$;
-- Llegó un archivo, o algo que no se pudo leer: queda anotado y se le avisa al teléfono en el momento
create or replace function public.servidor_llego(de text, nuevo jsonb, decir jsonb)
returns void language plpgsql security definer set search_path = '' as $$
begin
  update pesito.buzon z set archivos = case when jsonb_typeof(nuevo) = 'object' then z.archivos || jsonb_build_array(nuevo) else z.archivos end, anduvo = z.anduvo or coalesce(jsonb_typeof(nuevo) = 'object', false),
    aviso = case when exists (select 1 from pesito.telefonos t where t.usuario = z.usuario) then decir end where z.clave = de;
  if found then perform pesito.despertar(); end if;
end $$;

-- Límite de cuentas nuevas, para que nadie llene la base
create or replace function public.servidor_alta(ip text)
returns boolean language plpgsql security definer set search_path = '' as $$
begin
  delete from pesito.altas where cuando < now() - interval '1 day';
  if (select count(*) from pesito.altas a where a.ip = servidor_alta.ip and a.cuando > now() - interval '1 hour') >= 6 or (select count(*) from pesito.altas) >= 100 then return false; end if;
  insert into pesito.altas (ip) values (servidor_alta.ip); return true;
end $$;

-- La pregunta de la noche: solo si hoy no anotó nada. A las tres noches seguidas sin anotar afloja a una por semana, y al mes no insiste más
create or replace function pesito.toca_noche(g pesito.agenda)
returns boolean language sql stable set search_path = '' as $$
  select coalesce(x.h between g.noche and g.noche + 2 and g.anoto < x.hoy and x.hoy - g.anoto <= 30 and (x.hoy - g.anoto <= 3 or extract(dow from x.hoy) = 0), false)
      and g.nocturno is distinct from x.hoy and exists (select 1 from pesito.telefonos t where t.usuario = g.usuario)
    from (select (now() at time zone g.zona)::date as hoy, extract(hour from now() at time zone g.zona) as h) x;
$$;
-- Lo que hay que avisar ahora. Queda tomado diez minutos: si algo falla, se reintenta a la hora siguiente
create or replace function public.servidor_avisos(clave text)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare r jsonb; pruebas jsonb; noches jsonb; llegaron jsonb; textos constant jsonb := '[{"t":"¿Hoy gastaste?","b":"¿Ya lo anotaste? Son dos toques."},{"t":"¿Se te pasó algo hoy?","b":"El café, el kiosco, el súper. Anotalo antes de que se te olvide."},{"t":"Antes de ir a dormir","b":"¿Hoy gastaste algo? Anotalo en dos toques."},{"t":"¿Cómo estuvo el día?","b":"Si gastaste algo, anotalo ahora. Si no gastaste nada, mejor todavía."}]';
begin
  if clave is null or clave is distinct from (select valor from pesito.claves where nombre = 'cron') then return null; end if;
  with t as (update pesito.telefonos set probar = false where probar returning usuario, extremo, p256dh, telefonos.auth)
  select coalesce(jsonb_agg(jsonb_build_object('prueba', true, 'usuario', usuario, 'aviso', '{"t":"Listo, así te aviso","b":"Cuando algo esté por vencer, te llega un aviso como este."}'::jsonb, 'extremo', extremo, 'p256dh', p256dh, 'auth', t.auth)), '[]') into pruebas from t;
  with b as (select usuario, aviso from pesito.buzon where aviso is not null for update skip locked),
    listos as (update pesito.buzon z set aviso = null from b where z.usuario = b.usuario)
  select coalesce(jsonb_agg(jsonb_build_object('prueba', true, 'usuario', b.usuario, 'aviso', b.aviso, 'extremo', t.extremo, 'p256dh', t.p256dh, 'auth', t.auth)), '[]') into llegaron from b join pesito.telefonos t using (usuario);
  with a as (
    update pesito.agenda g set tomado = now()
     where g.dias ? to_char(now() at time zone g.zona, 'YYYY-MM-DD') and extract(hour from now() at time zone g.zona) >= g.hora
       and g.enviado is distinct from (now() at time zone g.zona)::date and (g.tomado is null or g.tomado < now() - interval '10 minutes')
       and exists (select 1 from pesito.telefonos t where t.usuario = g.usuario)
    returning g.usuario, g.dias -> to_char(now() at time zone g.zona, 'YYYY-MM-DD') as hoy)
  select coalesce(jsonb_agg(jsonb_build_object('usuario', a.usuario, 'aviso', a.hoy, 'extremo', t.extremo, 'p256dh', t.p256dh, 'auth', t.auth)), '[]') into r
    from a join pesito.telefonos t using (usuario);
  with a as (
    update pesito.agenda g set noctomado = now() where pesito.toca_noche(g) and (g.noctomado is null or g.noctomado < now() - interval '10 minutes')
    returning g.usuario, (now() at time zone g.zona)::date - date '2026-01-01' as n)
  select coalesce(jsonb_agg(jsonb_build_object('noche', true, 'usuario', a.usuario, 'aviso', (textos -> (a.n % 4)) || '{"n":1}', 'extremo', t.extremo, 'p256dh', t.p256dh, 'auth', t.auth)), '[]') into noches
    from a join pesito.telefonos t using (usuario);
  return jsonb_build_object('lista', r || noches || pruebas || llegaron, 'publica', (select valor from pesito.claves where nombre = 'vapid_publica'), 'privada', (select valor from pesito.claves where nombre = 'vapid_privada'));
end $$;

drop function if exists public.servidor_avisados(text, uuid[], text[], text[]);
create or replace function public.servidor_avisados(clave text, listos uuid[], bajas text[], fallas text[], noches uuid[] default '{}')
returns void language plpgsql security definer set search_path = '' as $$
begin
  if clave is null or clave is distinct from (select valor from pesito.claves where nombre = 'cron') then return; end if;
  update pesito.agenda g set enviado = (now() at time zone g.zona)::date, tomado = null where g.usuario = any (listos);
  update pesito.agenda g set nocturno = (now() at time zone g.zona)::date, noctomado = null where g.usuario = any (noches);
  delete from pesito.telefonos t where t.extremo = any (bajas);
  update pesito.telefonos t set fallas = t.fallas + 1 where t.extremo = any (servidor_avisados.fallas);
  delete from pesito.telefonos t where t.fallas > 20;
end $$;

-- Las llaves de los avisos se crean una sola vez, en el servidor
create or replace function public.servidor_llaves(publica text, privada text)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from pesito.claves where nombre = 'vapid_privada') then return; end if;
  insert into pesito.claves values ('vapid_publica', publica), ('vapid_privada', privada);
end $$;

-- El reloj: a cada hora en punto mira si hay algo para avisar, y solo entonces despierta a la función
create or replace function pesito.despertar()
returns void language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from pesito.telefonos where probar) or exists (select 1 from pesito.buzon where aviso is not null) or exists (select 1 from pesito.agenda g where g.dias ? to_char(now() at time zone g.zona, 'YYYY-MM-DD') and extract(hour from now() at time zone g.zona) >= g.hora
      and g.enviado is distinct from (now() at time zone g.zona)::date and exists (select 1 from pesito.telefonos t where t.usuario = g.usuario)) or exists (select 1 from pesito.agenda g where pesito.toca_noche(g)) then
    perform net.http_post(url := (select valor from pesito.claves where nombre = 'url') || '/functions/v1/avisar', body := '{}'::jsonb,
      headers := jsonb_build_object('Content-Type', 'application/json', 'x-clave', (select valor from pesito.claves where nombre = 'cron')));
  end if;
end $$;

revoke all on function public.sincronizar(bigint, jsonb, text), public.avisos(jsonb), public.servidor_alta(text), public.servidor_avisos(text),
  public.servidor_avisados(text, uuid[], text[], text[], uuid[]), public.servidor_llaves(text, text), public.buzon(jsonb), public.servidor_buzon(text), public.servidor_llego(text, jsonb, jsonb),
  pesito.despertar(), pesito.toca_noche(pesito.agenda) from public, anon, authenticated;
grant execute on function public.sincronizar(bigint, jsonb, text), public.avisos(jsonb), public.buzon(jsonb) to authenticated;
grant execute on function public.servidor_alta(text), public.servidor_avisos(text), public.servidor_avisados(text, uuid[], text[], text[], uuid[]), public.servidor_llaves(text, text), public.servidor_buzon(text), public.servidor_llego(text, jsonb, jsonb) to service_role;
