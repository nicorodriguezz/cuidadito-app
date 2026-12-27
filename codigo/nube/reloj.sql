-- Avisos a cada hora en punto. Antes hay que guardar en pesito.claves la "url" del proyecto y una "cron" al azar
create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net with schema extensions;
insert into pesito.claves values ('cron', encode(extensions.gen_random_bytes(24), 'hex')) on conflict (nombre) do nothing;
select cron.schedule('pesito-avisos', '0 * * * *', 'select pesito.despertar()');
