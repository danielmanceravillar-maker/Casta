-- =====================================================================
-- 0019 · FASE 11: COMIDA POR FOTO CON IA (Claude)
-- Apagado por defecto. Límite diario por persona y presupuesto mensual total.
-- La foto NO se guarda: se analiza y se descarta. Solo se apunta el uso (para el coste).
-- =====================================================================
alter table ajustes_app add column if not exists foto_ia_activa boolean not null default false;
alter table ajustes_app add column if not exists foto_ia_modelo text not null default 'claude-opus-5-5'
  check (foto_ia_modelo in ('claude-opus-5-5', 'claude-sonnet-5-5', 'claude-haiku-5-5'));
alter table ajustes_app add column if not exists foto_ia_gratis_dia smallint not null default 2 check (foto_ia_gratis_dia between 0 and 50);
alter table ajustes_app add column if not exists foto_ia_premium_dia smallint not null default 8 check (foto_ia_premium_dia between 0 and 100);
alter table ajustes_app add column if not exists foto_ia_presupuesto_mes_cent integer not null default 1000 check (foto_ia_presupuesto_mes_cent between 0 and 1000000);

-- Registro de cada análisis (lo escribe solo el servidor)
create table if not exists usos_ia (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users on delete cascade,
  creado_en timestamptz not null default now(),
  dia date not null default hoy_es(),
  modelo text not null,
  tokens_entrada integer not null default 0,
  tokens_salida integer not null default 0,
  coste_usd numeric(10,6) not null default 0,
  resultado text not null default 'ok' check (resultado in ('ok', 'no_comida', 'error', 'rechazo'))
);
create index if not exists usos_ia_user_dia_idx on usos_ia (user_id, dia);
create index if not exists usos_ia_creado_idx on usos_ia (creado_en);
alter table usos_ia enable row level security;
create policy "veo mis usos de ia" on usos_ia for select to authenticated using (user_id = (select auth.uid()));
revoke all on usos_ia from anon, public, authenticated;
grant select on usos_ia to authenticated;
grant select, insert on usos_ia to service_role;

-- Cuántas fotos me quedan hoy (para enseñarlo en la app)
create or replace function mis_fotos_ia() returns json
language sql stable security definer set search_path = public as $$
  select json_build_object(
    'usadas', (select count(*) from usos_ia where user_id = auth.uid() and dia = hoy_es() and (resultado <> 'error' or coste_usd > 0)),
    'limite', case when es_admin() then 50 when es_premium(auth.uid()) then a.foto_ia_premium_dia else a.foto_ia_gratis_dia end,
    'activa', a.foto_ia_activa or es_admin())
  from ajustes_app a
$$;
revoke execute on function mis_fotos_ia() from public, anon;
grant execute on function mis_fotos_ia() to authenticated;

-- Resumen de gasto para el administrador
create or replace function resumen_ia() returns json
language plpgsql stable security definer set search_path = public as $$
begin
  if not es_admin() then raise exception 'Solo el administrador'; end if;
  return json_build_object(
    'hoy', (select count(*) from usos_ia where dia = hoy_es()),
    'mes', (select count(*) from usos_ia where dia >= date_trunc('month', hoy_es())::date),
    'personas_mes', (select count(distinct user_id) from usos_ia where dia >= date_trunc('month', hoy_es())::date),
    'coste_mes_usd', (select coalesce(sum(coste_usd), 0) from usos_ia where dia >= date_trunc('month', hoy_es())::date),
    'coste_medio_usd', (select coalesce(avg(coste_usd), 0) from usos_ia where dia >= date_trunc('month', hoy_es())::date and resultado = 'ok'),
    'por_dia', (select coalesce(json_agg(json_build_object('dia', d, 'usos', n, 'coste_usd', c) order by d), '[]') from (
      select dia d, count(*) n, sum(coste_usd) c from usos_ia where dia > hoy_es() - 30 group by dia) t)
  );
end $$;
revoke execute on function resumen_ia() from public, anon;
grant execute on function resumen_ia() to authenticated;
