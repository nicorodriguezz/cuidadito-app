-- La hoja de los dos: dos personas, cada una con su cuenta, ven juntas solo lo que cada una marcó.
-- Acá no llega el gasto personal: la app sube una copia chica (nombre, monto, fecha, categoría) de lo marcado, por mes.
-- Si una de las dos sale o borra su cuenta, la hoja entera se borra. Lo personal de cada una no se toca.
create table if not exists pesito.hojas (
  id uuid primary key default gen_random_uuid(),
  codigo text unique check (codigo ~ '^[A-HJKMNP-Z2-9]{8}$'), -- la invitación: sirve una sola vez
  vence timestamptz,
  creada timestamptz not null default now()
);
create table if not exists pesito.miembros (
  usuario uuid primary key references auth.users (id) on delete cascade, -- una hoja por persona
  hoja uuid not null references pesito.hojas (id) on delete cascade,
  nombre text not null check (length(nombre) between 1 and 24),
  desde timestamptz not null default now()
);
create index if not exists miembros_por_hoja on pesito.miembros (hoja);
create table if not exists pesito.compartido (
  hoja uuid not null references pesito.hojas (id) on delete cascade,
  autor uuid not null references pesito.miembros (usuario) on delete cascade,
  mes text not null check (mes ~ '^20[0-9]{2}-(0[1-9]|1[0-2])$'),
  lista jsonb not null check (jsonb_typeof(lista) = 'array' and jsonb_array_length(lista) <= 400 and pg_column_size(lista) < 60000),
  rev bigint not null,
  primary key (hoja, autor, mes)
);
create index if not exists compartido_por_autor on pesito.compartido (autor);
create table if not exists pesito.intentos (usuario uuid not null references auth.users (id) on delete cascade, cuando timestamptz not null default now());
create index if not exists intentos_por_usuario on pesito.intentos (usuario, cuando);
alter table pesito.hojas enable row level security;
alter table pesito.miembros enable row level security;
alter table pesito.compartido enable row level security;
alter table pesito.intentos enable row level security;

-- Una hoja con una sola persona de las dos no tiene sentido: cuando alguien se va, se borra
create or replace function pesito.cerrar_hoja() returns trigger language plpgsql security definer set search_path = '' as $$
begin delete from pesito.hojas where id = old.hoja; return null; end $$;
drop trigger if exists cerrar_hoja on pesito.miembros;
create trigger cerrar_hoja after delete on pesito.miembros for each row execute function pesito.cerrar_hoja();

create or replace function pesito.codigo_nuevo() returns text language sql volatile set search_path = '' as $$
  select string_agg(substr('ABCDEFGHJKMNPQRSTUVWXYZ23456789', 1 + get_byte(b, i) % 31, 1), '' order by i)
    from (select decode(replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''), 'hex') as b) x, unnest(array[0,1,2,3,4,5,16,17]) i $$;

-- accion: ver (nada más mira), crear {nombre}, invitar, mirar {codigo}, sumarse {codigo, nombre}, nombre {nombre}, salir.
-- meses: {"2027-01": [...] o null} lo que marcó esta persona. desde: hasta dónde leyó lo de la otra
create or replace function public.hoja(p jsonb default '{}')
returns jsonb language plpgsql security definer set search_path = '' as $$
declare
  yo uuid := auth.uid(); a text := p ->> 'accion'; nom text := left(btrim(regexp_replace(coalesce(p ->> 'nombre', ''), '\s+', ' ', 'g')), 24);
  cod text := upper(regexp_replace(coalesce(p ->> 'codigo', ''), '[^A-Za-z0-9]', '', 'g')); m pesito.miembros; o pesito.miembros; h pesito.hojas; desde_ bigint := coalesce((p ->> 'desde')::bigint, 0); r jsonb; hasta bigint; k text;
begin
  if yo is null then raise exception 'Primero hay que entrar' using errcode = '42501'; end if;
  -- De a un cambio por persona, para que dos toques seguidos no armen dos hojas
  if a is not null or p ? 'meses' then perform pg_advisory_xact_lock(hashtextextended('hoja' || yo::text, 0)); end if;
  select * into m from pesito.miembros where usuario = yo;

  if a in ('mirar', 'sumarse') then
    delete from pesito.intentos where cuando < now() - interval '1 day';
    if (select count(*) from pesito.intentos where usuario = yo and cuando > now() - interval '1 hour') >= 8 then return jsonb_build_object('error', 'muchos'); end if;
    select * into h from pesito.hojas where codigo = cod and vence > now() for update;
    if h.id is null then insert into pesito.intentos (usuario) values (yo); return jsonb_build_object('error', 'codigo'); end if;
    if h.id = m.hoja then return jsonb_build_object('error', 'propia'); end if;
    if m.usuario is not null and (select count(*) from pesito.miembros where hoja = m.hoja) > 1 then return jsonb_build_object('error', 'ya'); end if;
    select * into o from pesito.miembros where hoja = h.id;
    if a = 'mirar' then return jsonb_build_object('invita', o.nombre); end if;
    if nom = '' then return jsonb_build_object('error', 'nombre'); end if;
    if m.usuario is not null then delete from pesito.hojas where id = m.hoja; end if; -- la suya estaba vacía
    insert into pesito.miembros (usuario, hoja, nombre) values (yo, h.id, nom) returning * into m;
    update pesito.hojas set codigo = null, vence = null where id = h.id;
  elsif a = 'crear' then
    if nom = '' then return jsonb_build_object('error', 'nombre'); end if;
    if m.usuario is null then
      insert into pesito.hojas (codigo, vence) values (pesito.codigo_nuevo(), now() + interval '7 days') returning * into h;
      insert into pesito.miembros (usuario, hoja, nombre) values (yo, h.id, nom) returning * into m;
    end if;
  elsif a = 'invitar' and m.usuario is not null then
    update pesito.hojas set codigo = pesito.codigo_nuevo(), vence = now() + interval '7 days' where id = m.hoja and (select count(*) from pesito.miembros where hoja = m.hoja) = 1;
  elsif a = 'nombre' and m.usuario is not null and nom <> '' then
    update pesito.miembros set nombre = nom where usuario = yo returning * into m;
  elsif a = 'salir' then
    delete from pesito.hojas where id = m.hoja; m := null;
  end if;
  if m.usuario is null then return jsonb_build_object('hoja', null); end if;

  -- Lo mío se guarda solo si es para esta hoja: un teléfono atrasado no puede subir a la hoja nueva lo que era de otra
  if p ? 'meses' and p ->> 'hoja' = left(m.hoja::text, 8) then
    if jsonb_typeof(p -> 'meses') <> 'object' or (select count(*) from jsonb_object_keys(p -> 'meses')) > 40 then raise exception 'Demasiados meses juntos' using errcode = '22023'; end if;
    perform pg_advisory_xact_lock(hashtextextended('hoja' || m.hoja::text, 0)); -- el número de revisión sube en el orden en que se guarda
    for k in select jsonb_object_keys(p -> 'meses') loop
      insert into pesito.compartido as c (hoja, autor, mes, lista, rev) values (m.hoja, yo, k, case when jsonb_typeof(p -> 'meses' -> k) = 'array' then p -> 'meses' -> k else '[]' end, nextval('pesito.rev'))
        on conflict (hoja, autor, mes) do update set lista = excluded.lista, rev = excluded.rev;
    end loop;
    if (select count(*) from pesito.compartido where hoja = m.hoja and autor = yo) > 120 then raise exception 'La hoja está llena' using errcode = '54000'; end if;
  end if;

  select * into h from pesito.hojas where id = m.hoja;
  select * into o from pesito.miembros where hoja = m.hoja and usuario <> yo;
  select coalesce(jsonb_object_agg(c.mes, c.lista), '{}'), max(c.rev) into r, hasta from pesito.compartido c where c.hoja = m.hoja and c.autor = o.usuario and c.rev > desde_;
  return jsonb_build_object('hoja', left(m.hoja::text, 8), 'yo', m.nombre, 'otro', o.nombre, 'codigo', h.codigo, 'vence', h.vence, 'creada', h.creada, 'meses', r, 'hasta', greatest(desde_, hasta));
end $$;

revoke all on function public.hoja(jsonb), pesito.codigo_nuevo(), pesito.cerrar_hoja() from public, anon, authenticated;
grant execute on function public.hoja(jsonb) to authenticated;
