-- =====================================================================
-- CASTA · Fase 8: recordatorios, tutorial, derechos RGPD y seguridad
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Seguridad: nadie sin sesión puede llamar a las funciones internas
-- ---------------------------------------------------------------------
alter function public.hoy_es() set search_path = public;
alter function public.proteger_objetivo_kcal() set search_path = public;
alter function public.codigo_aleatorio() set search_path = public;

-- Por defecto, quitar el permiso de ejecutar a "public" y a "anon"
revoke execute on all functions in schema public from public, anon;
alter default privileges for role postgres in schema public revoke execute on functions from public, anon;

-- Las funciones de comprobación que usan las reglas de seguridad (RLS)
-- se dejan para "anon": devuelven siempre "no" a quien no ha iniciado sesión.
grant execute on function public.es_admin(), public.es_admin_gimnasio(uuid), public.es_miembro_liga(uuid),
  public.comparte_liga(uuid), public.comparte_gimnasio(uuid), public.administro_gimnasio(uuid),
  public.hoy_es() to anon;

-- Las funciones de los disparadores (triggers) no se llaman a mano
revoke execute on function public.crear_perfil_nuevo_usuario(), public.entreno_fecha_trigger(), public.feed_record(),
  public.gimnasio_nuevo_codigo(), public.liga_anadir_creador(), public.series_records_trigger(),
  public.validar_serie_plausible(), public.proteger_objetivo_kcal(), public.validar_perfil()
  from authenticated;

-- La vista de perfiles públicos solo muestra alias, nivel, gimnasio y provincia
-- (nunca peso, medidas ni edad). Solo para usuarios con sesión.
revoke all on public.perfiles_publicos from anon;

-- ---------------------------------------------------------------------
-- 2. Tutorial
-- ---------------------------------------------------------------------
alter table perfiles add column if not exists tutorial_visto_en timestamptz;

-- ---------------------------------------------------------------------
-- 3. Notificaciones y recordatorios
-- ---------------------------------------------------------------------
alter table notificaciones add column if not exists url text;
drop policy if exists "borro mis notificaciones" on notificaciones;
create policy "borro mis notificaciones" on notificaciones for delete using (user_id = auth.uid());

-- Cada móvil/navegador donde el usuario ha activado los avisos
create table if not exists suscripciones_push (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade default auth.uid(),
  endpoint text not null unique,
  p256dh text not null,
  auth text not null,
  dispositivo text,
  creado_en timestamptz not null default now()
);
create index if not exists suscripciones_push_user on suscripciones_push (user_id);
alter table suscripciones_push enable row level security;
drop policy if exists "mis dispositivos" on suscripciones_push;
create policy "mis dispositivos" on suscripciones_push for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());
grant select, insert, update, delete on suscripciones_push to authenticated;

-- Qué recordatorios quiere cada usuario y a qué hora
create table if not exists recordatorios (
  user_id uuid primary key references auth.users on delete cascade default auth.uid(),
  zona text not null default 'Europe/Madrid',
  entreno boolean not null default true,
  entreno_hora time not null default '19:00',
  entreno_dias smallint[] not null default '{1,2,3,4,5}',  -- 1 = lunes … 7 = domingo
  comida boolean not null default true,
  comida_hora time not null default '21:30',
  semana boolean not null default true,                     -- domingo por la tarde
  semana_hora time not null default '19:00',
  enviado jsonb not null default '{}'::jsonb,               -- último día enviado de cada tipo
  actualizado_en timestamptz not null default now(),
  constraint recordatorios_dias_ok check (entreno_dias <@ array[1,2,3,4,5,6,7]::smallint[])
);
alter table recordatorios enable row level security;
drop policy if exists "mis recordatorios" on recordatorios;
create policy "mis recordatorios" on recordatorios for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());
grant select, insert, update, delete on recordatorios to authenticated;

-- Clave interna (VAPID / cron) guardada en el baúl cifrado de Supabase.
-- Solo la puede leer el servidor (service_role), nunca la app.
create or replace function secreto_interno(p_nombre text) returns text
language sql stable security definer set search_path = public, vault as $$
  select decrypted_secret from vault.decrypted_secrets where name = p_nombre and p_nombre like 'casta_%'
$$;
revoke execute on function secreto_interno(text) from public, anon, authenticated;
grant execute on function secreto_interno(text) to service_role;

-- ---------------------------------------------------------------------
-- 4. RGPD: descargar mis datos y borrar mi cuenta
-- ---------------------------------------------------------------------
create or replace function exportar_mis_datos() returns json
language sql stable security invoker set search_path = public as $$
  select json_build_object(
    'exportado_en', now(),
    'cuenta', json_build_object('id', auth.uid(), 'email', auth.jwt() ->> 'email'),
    'perfil', (select row_to_json(p) from perfiles p where p.id = auth.uid()),
    'tests_fuerza', (select coalesce(json_agg(t), '[]') from tests_fuerza t where t.user_id = auth.uid()),
    'entrenamientos', (select coalesce(json_agg(e order by e.fecha), '[]') from entrenamientos e where e.user_id = auth.uid()),
    'series', (select coalesce(json_agg(s order by s.creado_en), '[]') from series s where s.user_id = auth.uid()),
    'medidas', (select coalesce(json_agg(m order by m.fecha), '[]') from medidas_corporales m where m.user_id = auth.uid()),
    'fotos_progreso', (select coalesce(json_agg(f order by f.fecha), '[]') from fotos_progreso f where f.user_id = auth.uid()),
    'comidas', (select coalesce(json_agg(c order by c.fecha), '[]') from comidas c where c.user_id = auth.uid()),
    'comidas_favoritas', (select coalesce(json_agg(c), '[]') from comidas_favoritas c where c.user_id = auth.uid()),
    'alimentos_propios', (select coalesce(json_agg(a), '[]') from alimentos a where a.creado_por = auth.uid()),
    'actividad_diaria', (select coalesce(json_agg(a order by a.fecha), '[]') from actividad_diaria a where a.user_id = auth.uid()),
    'ligas', (select coalesce(json_agg(m), '[]') from miembros_liga m where m.user_id = auth.uid()),
    'puntuaciones_semanales', (select coalesce(json_agg(p), '[]') from puntuaciones_semanales p where p.user_id = auth.uid()),
    'logros', (select coalesce(json_agg(l), '[]') from logros_usuario l where l.user_id = auth.uid()),
    'videos', (select coalesce(json_agg(v), '[]') from videos_verificacion v where v.user_id = auth.uid()),
    'reportes_enviados', (select coalesce(json_agg(r), '[]') from reportes r where r.reportado_por = auth.uid()),
    'recordatorios', (select row_to_json(r) from recordatorios r where r.user_id = auth.uid()),
    'notificaciones', (select coalesce(json_agg(n order by n.creado_en), '[]') from notificaciones n where n.user_id = auth.uid())
  )
$$;
grant execute on function exportar_mis_datos() to authenticated;

-- Borra la cuenta y TODOS sus datos (en cascada). Si creó ligas con más gente,
-- la liga pasa al miembro más antiguo para no dejar a sus amigos sin liga.
create or replace function borrar_mi_cuenta() returns void
language plpgsql security definer set search_path = public as $$
declare
  v_yo uuid := auth.uid();
  v_liga record;
  v_otro uuid;
begin
  if v_yo is null then raise exception 'Tienes que iniciar sesión'; end if;
  for v_liga in select id from ligas where creador_id = v_yo loop
    select user_id into v_otro from miembros_liga
      where liga_id = v_liga.id and user_id <> v_yo order by unido_en limit 1;
    if v_otro is not null then
      update ligas set creador_id = v_otro where id = v_liga.id;
      update miembros_liga set rol = 'creador' where liga_id = v_liga.id and user_id = v_otro;
    end if;
  end loop;
  delete from auth.users where id = v_yo;
end $$;
revoke execute on function borrar_mi_cuenta() from public, anon;
grant execute on function borrar_mi_cuenta() to authenticated;
revoke execute on function exportar_mis_datos() from public, anon;

-- El servidor (service_role) necesita leer y escribir estas tablas para enviar los avisos
grant select, insert, update, delete on suscripciones_push, recordatorios, notificaciones to service_role;
grant select on entrenamientos, comidas to service_role;

-- NOTA: las claves (VAPID y la del cron) se guardan en Vault con
--   select vault.create_secret('<valor>', 'casta_vapid_privada'); … 'casta_vapid_publica', 'casta_cron'
-- y NUNCA se suben a GitHub.
