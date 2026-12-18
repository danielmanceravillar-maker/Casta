-- =====================================================================
-- 0016 · FASE 9: MONETIZACIÓN (todo apagado por defecto)
-- Premium nunca da ventaja competitiva: el motor de puntos no lee nada de aquí.
-- =====================================================================

-- ---------- Interruptores (1 sola fila). Solo el administrador los cambia ----------
create table if not exists ajustes_app (
  id boolean primary key default true check (id),
  premium_activo boolean not null default false,      -- enseña Premium y aplica los límites del plan gratis
  pagos_activos boolean not null default false,       -- permite cobrar con Stripe
  anuncios_activos boolean not null default false,    -- anuncios suaves para usuarios gratis
  anuncios_red boolean not null default false,        -- además de los propios, red externa (solo con consentimiento)
  recompensados_activos boolean not null default false, -- anuncios recompensados opcionales
  precio_mensual_cent integer not null default 499 check (precio_mensual_cent between 99 and 9999),
  precio_anual_cent integer not null default 3999 check (precio_anual_cent between 99 and 99999),
  dias_prueba smallint not null default 7 check (dias_prueba between 0 and 30),
  historial_gratis_dias smallint not null default 90 check (historial_gratis_dias between 7 and 3650),
  miembros_liga_premium smallint not null default 20 check (miembros_liga_premium between 12 and 30),
  actualizado_en timestamptz not null default now(),
  actualizado_por uuid
);
insert into ajustes_app (id) values (true) on conflict do nothing;
alter table ajustes_app enable row level security;
drop policy if exists "todos leen ajustes" on ajustes_app;
create policy "todos leen ajustes" on ajustes_app for select to authenticated using (true);
drop policy if exists "admin cambia ajustes" on ajustes_app;
create policy "admin cambia ajustes" on ajustes_app for update to authenticated using ((select es_admin())) with check ((select es_admin()));
revoke all on ajustes_app from anon, public;
grant select, update on ajustes_app to authenticated;
grant select on ajustes_app to service_role;

create or replace function ajustes_sello() returns trigger language plpgsql set search_path = public as $$
begin new.actualizado_en := now(); new.actualizado_por := auth.uid(); return new; end $$;
drop trigger if exists ajustes_sello on ajustes_app;
create trigger ajustes_sello before update on ajustes_app for each row execute function ajustes_sello();

-- ---------- Suscripciones (solo el servidor escribe; cada uno lee la suya) ----------
create table if not exists suscripciones (
  user_id uuid primary key references auth.users on delete cascade,
  estado text not null default 'ninguna'
    check (estado in ('trialing','active','past_due','canceled','incomplete','incomplete_expired','unpaid','paused','ninguna')),
  plan text check (plan in ('mensual','anual','regalo')),
  origen text not null default 'stripe' check (origen in ('stripe','apple','google','regalo')),
  stripe_customer_id text unique,
  stripe_subscription_id text unique,
  fin_periodo timestamptz,
  fin_prueba timestamptz,
  cancela_al_final boolean not null default false,
  prueba_usada boolean not null default false,
  actualizado_en timestamptz not null default now()
);
alter table suscripciones enable row level security;
drop policy if exists "veo mi suscripcion" on suscripciones;
create policy "veo mi suscripcion" on suscripciones for select to authenticated using (user_id = (select auth.uid()));
revoke all on suscripciones from anon, public, authenticated;
grant select on suscripciones to authenticated;
grant select, insert, update, delete on suscripciones to service_role;

-- Eventos de Stripe ya procesados (para no aplicar dos veces el mismo)
create table if not exists eventos_stripe (id text primary key, tipo text not null, recibido_en timestamptz not null default now());
alter table eventos_stripe enable row level security;
revoke all on eventos_stripe from anon, public, authenticated;
grant select, insert, delete on eventos_stripe to service_role;

-- ¿Tiene Premium ahora? (3 días de margen si un cobro falla)
create or replace function es_premium(p_user uuid default auth.uid()) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from suscripciones s
    where s.user_id = p_user
      and s.estado in ('trialing','active','past_due')
      and (s.fin_periodo is null or s.fin_periodo > now() - interval '3 days')
  )
$$;
revoke execute on function es_premium(uuid) from public, anon;
grant execute on function es_premium(uuid) to authenticated, service_role;

-- ---------- Extras cosméticos en el perfil ----------
alter table perfiles add column if not exists tema text not null default 'oro' check (tema in ('oro','esmeralda','acero','rubi','platino'));
alter table perfiles add column if not exists insignia text check (insignia in ('fundador','corona','rayo','diamante','llama'));
alter table perfiles add column if not exists anuncios_consentimiento text check (anuncios_consentimiento in ('aceptado','rechazado'));
alter table perfiles add column if not exists anuncios_consentimiento_en timestamptz;

-- Temas e insignias son Premium: el servidor lo comprueba (no basta con esconder el botón)
create or replace function perfiles_extras_premium() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (new.tema is distinct from old.tema and new.tema <> 'oro')
     or (new.insignia is distinct from old.insignia and new.insignia is not null) then
    if not (es_premium(new.id) or es_admin()) then
      raise exception 'Los temas y las insignias son de CASTA Premium';
    end if;
  end if;
  return new;
end $$;
revoke execute on function perfiles_extras_premium() from public, anon, authenticated;
drop trigger if exists perfiles_extras_premium on perfiles;
create trigger perfiles_extras_premium before update on perfiles for each row execute function perfiles_extras_premium();

-- La insignia se ve junto al alias (nunca datos de salud)
create or replace view perfiles_publicos with (security_barrier) as
  select id, alias, nivel, gimnasio_id, provincia_id,
         case when es_premium(id) then insignia end as insignia
  from perfiles
  where id = auth.uid() or comparte_liga(id) or visibilidad = 'alias';
grant select on perfiles_publicos to authenticated;
revoke select on perfiles_publicos from anon;

-- ---------- Premium de regalo (lo da el administrador, por email) ----------
create or replace function regalar_premium(p_email text, p_dias integer) returns text
language plpgsql security definer set search_path = public as $$
declare v_id uuid;
begin
  if not es_admin() then raise exception 'Solo el administrador'; end if;
  select id into v_id from auth.users where lower(email) = lower(trim(p_email));
  if v_id is null then raise exception 'No hay ninguna cuenta con ese email'; end if;
  if exists (select 1 from suscripciones where user_id = v_id and origen = 'stripe' and estado in ('trialing','active','past_due')) then
    raise exception 'Esa persona ya paga Premium';
  end if;
  insert into suscripciones (user_id, estado, plan, origen, fin_periodo)
  values (v_id, case when p_dias > 0 then 'active' else 'canceled' end, 'regalo', 'regalo', now() + make_interval(days => greatest(p_dias, 0)))
  on conflict (user_id) do update set estado = excluded.estado, plan = 'regalo', origen = 'regalo',
    fin_periodo = excluded.fin_periodo, cancela_al_final = false, actualizado_en = now();
  return case when p_dias > 0 then 'Premium regalado ' || p_dias || ' días' else 'Premium de regalo retirado' end;
end $$;
revoke execute on function regalar_premium(text, integer) from public, anon;
grant execute on function regalar_premium(text, integer) to authenticated;

-- Cuántos usuarios tienen Premium (para el panel del administrador)
create or replace function resumen_monetizacion() returns json
language plpgsql stable security definer set search_path = public as $$
begin
  if not es_admin() then raise exception 'Solo el administrador'; end if;
  return json_build_object(
    'usuarios', (select count(*) from perfiles where not coalesce(es_prueba, false)),
    'premium', (select count(*) from suscripciones where estado in ('trialing','active','past_due')),
    'en_prueba', (select count(*) from suscripciones where estado = 'trialing'),
    'regalo', (select count(*) from suscripciones where origen = 'regalo' and estado = 'active'),
    'cancelan', (select count(*) from suscripciones where cancela_al_final and estado in ('trialing','active')),
    'consienten_anuncios', (select count(*) from perfiles where anuncios_consentimiento = 'aceptado')
  );
end $$;
revoke execute on function resumen_monetizacion() from public, anon;
grant execute on function resumen_monetizacion() to authenticated;

-- La exportación RGPD incluye la suscripción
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
    'notificaciones', (select coalesce(json_agg(n order by n.creado_en), '[]') from notificaciones n where n.user_id = auth.uid()),
    'suscripcion', (select json_build_object('estado', s.estado, 'plan', s.plan, 'origen', s.origen, 'fin_periodo', s.fin_periodo, 'cancela_al_final', s.cancela_al_final) from suscripciones s where s.user_id = auth.uid())
  )
$$;
