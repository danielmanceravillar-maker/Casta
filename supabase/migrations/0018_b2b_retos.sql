-- =====================================================================
-- 0018 · FASE 10: GIMNASIOS DE PAGO (B2B) Y RETOS PATROCINADOS
-- Todo apagado por defecto. Nada de esto toca la puntuación de ligas ni gimnasios:
-- un gimnasio que paga no sube en la clasificación y un reto patrocinado no da puntos.
-- =====================================================================

-- ---------- Interruptores nuevos ----------
alter table ajustes_app add column if not exists gimnasios_pro_activo boolean not null default false;
alter table ajustes_app add column if not exists precio_gimnasio_cent integer not null default 2900 check (precio_gimnasio_cent between 500 and 99900);
alter table ajustes_app add column if not exists dias_prueba_gimnasio smallint not null default 14 check (dias_prueba_gimnasio between 0 and 60);
alter table ajustes_app add column if not exists retos_activos boolean not null default false;

-- =====================================================================
-- GIMNASIOS PRO
-- =====================================================================
-- Suscripción del gimnasio (solo la escribe el servidor; la administración del gimnasio la lee)
create table if not exists suscripciones_gimnasio (
  gimnasio_id uuid primary key references gimnasios on delete cascade,
  estado text not null default 'ninguna'
    check (estado in ('trialing','active','past_due','canceled','incomplete','incomplete_expired','unpaid','paused','ninguna')),
  origen text not null default 'stripe' check (origen in ('stripe','regalo')),
  stripe_customer_id text unique,
  stripe_subscription_id text unique,
  fin_periodo timestamptz,
  fin_prueba timestamptz,
  cancela_al_final boolean not null default false,
  prueba_usada boolean not null default false,
  actualizado_en timestamptz not null default now()
);
alter table suscripciones_gimnasio enable row level security;
create policy "admin gimnasio ve su suscripcion" on suscripciones_gimnasio for select to authenticated
  using ((select es_admin_gimnasio(gimnasio_id)));
revoke all on suscripciones_gimnasio from anon, public, authenticated;
grant select on suscripciones_gimnasio to authenticated;
grant select, insert, update, delete on suscripciones_gimnasio to service_role;

create or replace function gimnasio_pro(p_gim uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from suscripciones_gimnasio s
    where s.gimnasio_id = p_gim and s.estado in ('trialing','active','past_due')
      and (s.fin_periodo is null or s.fin_periodo > now() - interval '3 days'))
$$;
revoke execute on function gimnasio_pro(uuid) from public, anon;
grant execute on function gimnasio_pro(uuid) to authenticated, service_role;

-- Marca del gimnasio (solo Pro): color y lema. El logo ya existía.
alter table gimnasios add column if not exists color_marca text check (color_marca is null or color_marca ~ '^#[0-9A-Fa-f]{6}$');
alter table gimnasios add column if not exists lema text check (lema is null or char_length(lema) <= 80);

create or replace function gimnasios_marca_pro() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if (new.color_marca is distinct from old.color_marca and new.color_marca is not null)
     or (new.lema is distinct from old.lema and new.lema is not null) then
    if not (gimnasio_pro(new.id) or es_admin()) then
      raise exception 'La marca personalizada es del plan Gimnasio Pro';
    end if;
  end if;
  return new;
end $$;
revoke execute on function gimnasios_marca_pro() from public, anon, authenticated;
create trigger gimnasios_marca_pro before update on gimnasios for each row execute function gimnasios_marca_pro();

-- Liga interna del gimnasio (Pro): ranking de CONSTANCIA de sus miembros.
-- Solo salen quienes eligieron aparecer con su alias. Gana el más constante, no el más fuerte.
create or replace function liga_interna_gimnasio(p_gim uuid, p_desde date) returns json
language plpgsql stable security definer set search_path = public as $$
declare v_desde date := greatest(p_desde, hoy_es() - 62);
begin
  if not (es_admin_gimnasio(p_gim) or exists (select 1 from perfiles where id = auth.uid() and gimnasio_id = p_gim)) then
    raise exception 'Solo para miembros del gimnasio';
  end if;
  if not gimnasio_pro(p_gim) then raise exception 'La liga interna es del plan Gimnasio Pro'; end if;
  return coalesce((
    select json_agg(x order by x.cumplimiento desc, x.dias desc, x.series desc, x.alias)
    from (
      select p.id = auth.uid() as soy_yo, p.alias,
             count(distinct e.fecha) as dias,
             count(s.id) as series,
             least(100, round(100.0 * count(distinct e.fecha)
               / greatest(1, coalesce(p.dias_entreno_semana, 3) * greatest(1, ceil((hoy_es() - v_desde + 1) / 7.0))))) as cumplimiento
      from perfiles p
      left join entrenamientos e on e.user_id = p.id and e.fecha between v_desde and hoy_es()
      left join series s on s.entrenamiento_id = e.id
      where p.gimnasio_id = p_gim and p.registro_completo and not coalesce(p.es_prueba, false)
        and (p.visibilidad = 'alias' or p.id = auth.uid())
      group by p.id, p.alias, p.dias_entreno_semana
      having count(distinct e.fecha) > 0 or p.id = auth.uid()
      limit 100
    ) x), '[]'::json);
end $$;
revoke execute on function liga_interna_gimnasio(uuid, date) from public, anon;
grant execute on function liga_interna_gimnasio(uuid, date) to authenticated;

-- Estadísticas avanzadas para la administración (Pro). Siempre agregadas:
-- los desgloses solo se muestran con 5 personas o más, para que nadie sea identificable.
create or replace function estadisticas_pro_gimnasio(p_gim uuid) returns json
language plpgsql stable security definer set search_path = public as $$
declare
  hoy date := hoy_es();
  lunes date := date_trunc('week', hoy_es())::date;
  n int;
begin
  if not es_admin_gimnasio(p_gim) then raise exception 'Solo la administración del gimnasio puede ver esto'; end if;
  if not (gimnasio_pro(p_gim) or es_admin()) then raise exception 'Las estadísticas avanzadas son del plan Gimnasio Pro'; end if;
  select count(*) into n from perfiles where gimnasio_id = p_gim and registro_completo and not coalesce(es_prueba, false);
  return json_build_object(
    'miembros', n,
    'semanas', (
      select json_agg(json_build_object('semana', w.semana, 'activos', w.activos, 'entrenos', w.entrenos, 'nuevos', w.nuevos) order by w.semana)
      from (
        select g.semana::date as semana,
          (select count(distinct e.user_id) from entrenamientos e join perfiles p on p.id = e.user_id
            where p.gimnasio_id = p_gim and not coalesce(p.es_prueba, false) and e.fecha between g.semana::date and g.semana::date + 6) as activos,
          (select count(*) from entrenamientos e join perfiles p on p.id = e.user_id
            where p.gimnasio_id = p_gim and not coalesce(p.es_prueba, false) and e.fecha between g.semana::date and g.semana::date + 6) as entrenos,
          (select count(*) from perfiles p where p.gimnasio_id = p_gim and not coalesce(p.es_prueba, false)
            and (p.gimnasio_desde at time zone 'Europe/Madrid')::date between g.semana::date and g.semana::date + 6) as nuevos
        from generate_series(lunes - 77, lunes, interval '7 days') g(semana)
      ) w),
    -- Retención: de los activos hace 4 semanas, cuántos siguen activos esta semana o la pasada
    'retencion', (
      with antes as (select distinct e.user_id from entrenamientos e join perfiles p on p.id = e.user_id
                     where p.gimnasio_id = p_gim and not coalesce(p.es_prueba, false) and e.fecha between lunes - 28 and lunes - 22),
           ahora as (select distinct e.user_id from entrenamientos e where e.fecha between lunes - 7 and hoy)
      select case when count(*) >= 5 then round(100.0 * count(*) filter (where user_id in (select user_id from ahora)) / count(*)) end from antes),
    -- En riesgo: miembros que entrenaban y llevan 14 días sin venir (solo el número)
    'en_riesgo', (
      select count(*) from perfiles p where p.gimnasio_id = p_gim and not coalesce(p.es_prueba, false)
        and exists (select 1 from entrenamientos e where e.user_id = p.id and e.fecha between hoy - 60 and hoy - 15)
        and not exists (select 1 from entrenamientos e where e.user_id = p.id and e.fecha > hoy - 14)),
    -- Horas punta (hora a la que se guardan los entrenos, últimos 30 días)
    'horas', case when n >= 5 then (
      select json_agg(json_build_object('hora', h, 'entrenos', c) order by h) from (
        select extract(hour from e.creado_en at time zone 'Europe/Madrid')::int h, count(*) c
        from entrenamientos e join perfiles p on p.id = e.user_id
        where p.gimnasio_id = p_gim and not coalesce(p.es_prueba, false) and e.fecha > hoy - 30 group by 1) t) end,
    'niveles', case when n >= 5 then (
      select json_object_agg(nivel, c) from (select nivel::text, count(*) c from perfiles
        where gimnasio_id = p_gim and registro_completo and not coalesce(es_prueba, false) group by 1) t) end,
    'ejercicios', (
      select json_agg(json_build_object('nombre', nombre, 'series', c) order by c desc) from (
        select j.nombre, count(*) c from series s join entrenamientos e on e.id = s.entrenamiento_id
          join perfiles p on p.id = s.user_id join ejercicios j on j.id = s.ejercicio_id
        where p.gimnasio_id = p_gim and not coalesce(p.es_prueba, false) and e.fecha > hoy - 30
        group by j.nombre order by c desc limit 6) t)
  );
end $$;
revoke execute on function estadisticas_pro_gimnasio(uuid) from public, anon;
grant execute on function estadisticas_pro_gimnasio(uuid) to authenticated;

-- El administrador general puede regalar Pro a un gimnasio (piloto)
create or replace function regalar_pro_gimnasio(p_gim uuid, p_dias integer) returns text
language plpgsql security definer set search_path = public as $$
begin
  if not es_admin() then raise exception 'Solo el administrador'; end if;
  if exists (select 1 from suscripciones_gimnasio where gimnasio_id = p_gim and origen = 'stripe' and estado in ('trialing','active','past_due')) then
    raise exception 'Ese gimnasio ya paga Pro';
  end if;
  insert into suscripciones_gimnasio (gimnasio_id, estado, origen, fin_periodo)
  values (p_gim, case when p_dias > 0 then 'active' else 'canceled' end, 'regalo', now() + make_interval(days => greatest(p_dias, 0)))
  on conflict (gimnasio_id) do update set estado = excluded.estado, origen = 'regalo', fin_periodo = excluded.fin_periodo,
    cancela_al_final = false, actualizado_en = now();
  return case when p_dias > 0 then 'Pro regalado ' || p_dias || ' días' else 'Pro de regalo retirado' end;
end $$;
revoke execute on function regalar_pro_gimnasio(uuid, integer) from public, anon;
grant execute on function regalar_pro_gimnasio(uuid, integer) to authenticated;

-- =====================================================================
-- RETOS PATROCINADOS
-- =====================================================================
create table if not exists patrocinadores (
  id uuid primary key default gen_random_uuid(),
  nombre text not null check (char_length(nombre) between 2 and 60),
  logo_url text,
  web text check (web is null or web ~ '^https://'),
  color text check (color is null or color ~ '^#[0-9A-Fa-f]{6}$'),
  creado_en timestamptz not null default now()
);
alter table patrocinadores enable row level security;
create policy "todos ven patrocinadores" on patrocinadores for select to authenticated using (true);
create policy "admin gestiona patrocinadores" on patrocinadores for all to authenticated using ((select es_admin())) with check ((select es_admin()));
revoke all on patrocinadores from anon, public;
grant select, insert, update, delete on patrocinadores to authenticated;

create table if not exists retos_patrocinados (
  id uuid primary key default gen_random_uuid(),
  patrocinador_id uuid not null references patrocinadores on delete cascade,
  titulo text not null check (char_length(titulo) between 3 and 70),
  descripcion text not null check (char_length(descripcion) <= 400),
  tipo text not null check (tipo in ('entrenos','dias','series','volumen')),
  objetivo numeric not null check (objetivo > 0),
  inicio date not null,
  fin date not null check (fin >= inicio),
  premio text check (premio is null or char_length(premio) <= 200),
  condiciones text not null check (char_length(condiciones) between 20 and 6000),  -- bases legales
  provincia_id smallint references provincias,   -- null = toda España
  gimnasio_id uuid references gimnasios on delete cascade,  -- null = cualquiera
  max_participantes integer check (max_participantes is null or max_participantes > 0),
  estado text not null default 'borrador' check (estado in ('borrador','activo','pausado','finalizado')),
  creado_en timestamptz not null default now()
);
create index if not exists retos_estado_idx on retos_patrocinados (estado, fin);
create index if not exists retos_patrocinador_idx on retos_patrocinados (patrocinador_id);
create index if not exists retos_provincia_idx on retos_patrocinados (provincia_id);
create index if not exists retos_gimnasio_idx on retos_patrocinados (gimnasio_id);
alter table retos_patrocinados enable row level security;
create policy "ven retos activos" on retos_patrocinados for select to authenticated
  using (estado in ('activo','finalizado') or (select es_admin()));
create policy "admin gestiona retos" on retos_patrocinados for all to authenticated using ((select es_admin())) with check ((select es_admin()));
revoke all on retos_patrocinados from anon, public;
grant select, insert, update, delete on retos_patrocinados to authenticated;

create table if not exists participaciones_reto (
  reto_id uuid not null references retos_patrocinados on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  unido_en timestamptz not null default now(),
  acepto_condiciones_en timestamptz not null default now(),
  acepta_contacto boolean not null default false,  -- consentimiento para que le contacten si gana premio
  progreso numeric not null default 0,
  completado_en timestamptz,
  primary key (reto_id, user_id)
);
create index if not exists participaciones_user_idx on participaciones_reto (user_id);
alter table participaciones_reto enable row level security;
create policy "veo mis participaciones" on participaciones_reto for select to authenticated using (user_id = (select auth.uid()));
create policy "salgo de un reto" on participaciones_reto for delete to authenticated using (user_id = (select auth.uid()));
revoke all on participaciones_reto from anon, public, authenticated;
grant select, delete on participaciones_reto to authenticated;

-- Métricas: vistas y clics únicos por persona y día (para el informe del patrocinador)
create table if not exists eventos_reto (
  reto_id uuid not null references retos_patrocinados on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  tipo text not null check (tipo in ('vista','clic')),
  dia date not null default hoy_es(),
  primary key (reto_id, user_id, tipo, dia)
);
create index if not exists eventos_reto_user_idx on eventos_reto (user_id);
alter table eventos_reto enable row level security;
revoke all on eventos_reto from anon, public, authenticated;

-- Progreso de una persona en un reto, calculado de sus entrenos reales entre las fechas del reto
create or replace function progreso_reto(p_reto retos_patrocinados, p_user uuid) returns numeric
language sql stable security definer set search_path = public as $$
  select case p_reto.tipo
    when 'entrenos' then (select count(*) from entrenamientos e where e.user_id = p_user and e.fecha between p_reto.inicio and p_reto.fin
                            and exists (select 1 from series s where s.entrenamiento_id = e.id))
    when 'dias' then (select count(distinct e.fecha) from entrenamientos e where e.user_id = p_user and e.fecha between p_reto.inicio and p_reto.fin
                            and exists (select 1 from series s where s.entrenamiento_id = e.id))
    when 'series' then (select count(*) from series s join entrenamientos e on e.id = s.entrenamiento_id
                         where s.user_id = p_user and e.fecha between p_reto.inicio and p_reto.fin)
    when 'volumen' then (select coalesce(round(sum((s.peso_kg + coalesce(s.peso_corporal_kg, 0)) * s.repeticiones)), 0)
                         from series s join entrenamientos e on e.id = s.entrenamiento_id
                         where s.user_id = p_user and e.fecha between p_reto.inicio and p_reto.fin)
  end
$$;
revoke execute on function progreso_reto(retos_patrocinados, uuid) from public, anon, authenticated;

-- Retos que puedo ver (según mi provincia y gimnasio), con mi progreso. También actualiza mi progreso.
create or replace function mis_retos() returns json
language plpgsql security definer set search_path = public as $$
declare v_yo perfiles; r retos_patrocinados; v_prog numeric; v_lista json[] := '{}'; v_part participaciones_reto;
begin
  if auth.uid() is null then raise exception 'Inicia sesión primero'; end if;
  if not (select retos_activos from ajustes_app) and not es_admin() then return '[]'::json; end if;
  select * into v_yo from perfiles where id = auth.uid();
  for r in
    select * from retos_patrocinados t
    where t.estado in ('activo','finalizado') and t.fin >= hoy_es() - 14
      and (t.provincia_id is null or t.provincia_id = v_yo.provincia_id)
      and (t.gimnasio_id is null or t.gimnasio_id = v_yo.gimnasio_id)
    order by (t.estado = 'activo') desc, t.fin
  loop
    select * into v_part from participaciones_reto where reto_id = r.id and user_id = auth.uid();
    v_prog := null;
    if found then
      v_prog := progreso_reto(r, auth.uid());
      update participaciones_reto set progreso = v_prog,
        completado_en = coalesce(completado_en, case when v_prog >= r.objetivo then now() end)
      where reto_id = r.id and user_id = auth.uid()
      returning * into v_part;
    end if;
    v_lista := v_lista || json_build_object(
      'reto', to_json(r),
      'patrocinador', (select json_build_object('id', p.id, 'nombre', p.nombre, 'logo_url', p.logo_url, 'web', p.web, 'color', p.color) from patrocinadores p where p.id = r.patrocinador_id),
      'participantes', (select count(*) from participaciones_reto where reto_id = r.id),
      'completados', (select count(*) from participaciones_reto where reto_id = r.id and completado_en is not null),
      'mia', case when v_part.reto_id is not null then json_build_object('progreso', v_part.progreso, 'completado_en', v_part.completado_en, 'unido_en', v_part.unido_en) end
    );
    v_part := null;
  end loop;
  return array_to_json(v_lista);
end $$;
revoke execute on function mis_retos() from public, anon;
grant execute on function mis_retos() to authenticated;

create or replace function unirse_reto(p_reto uuid, p_acepta_contacto boolean) returns void
language plpgsql security definer set search_path = public as $$
declare r retos_patrocinados; v_yo perfiles;
begin
  if auth.uid() is null then raise exception 'Inicia sesión primero'; end if;
  select * into r from retos_patrocinados where id = p_reto;
  select * into v_yo from perfiles where id = auth.uid();
  if r.id is null or r.estado <> 'activo' or hoy_es() > r.fin then raise exception 'Este reto no está abierto'; end if;
  if r.provincia_id is not null and r.provincia_id is distinct from v_yo.provincia_id then raise exception 'Este reto es solo para otra provincia'; end if;
  if r.gimnasio_id is not null and r.gimnasio_id is distinct from v_yo.gimnasio_id then raise exception 'Este reto es solo para los miembros de un gimnasio'; end if;
  if r.max_participantes is not null and (select count(*) from participaciones_reto where reto_id = r.id) >= r.max_participantes then
    raise exception 'El reto está completo';
  end if;
  insert into participaciones_reto (reto_id, user_id, acepta_contacto) values (r.id, auth.uid(), coalesce(p_acepta_contacto, false))
  on conflict (reto_id, user_id) do update set acepta_contacto = excluded.acepta_contacto;
end $$;
revoke execute on function unirse_reto(uuid, boolean) from public, anon;
grant execute on function unirse_reto(uuid, boolean) to authenticated;

create or replace function registrar_evento_reto(p_reto uuid, p_tipo text) returns void
language sql security definer set search_path = public as $$
  insert into eventos_reto (reto_id, user_id, tipo)
  select p_reto, auth.uid(), p_tipo where auth.uid() is not null and p_tipo in ('vista','clic')
    and exists (select 1 from retos_patrocinados where id = p_reto and estado in ('activo','finalizado'))
  on conflict do nothing
$$;
revoke execute on function registrar_evento_reto(uuid, text) from public, anon;
grant execute on function registrar_evento_reto(uuid, text) to authenticated;

-- Informe para el patrocinador (solo el administrador lo genera). Todo agregado y anónimo;
-- los desgloses con menos de 5 personas se agrupan en "Otras".
create or replace function metricas_reto(p_reto uuid) returns json
language plpgsql stable security definer set search_path = public as $$
declare r retos_patrocinados;
begin
  if not es_admin() then raise exception 'Solo el administrador'; end if;
  select * into r from retos_patrocinados where id = p_reto;
  if not found then raise exception 'Reto no encontrado'; end if;
  return json_build_object(
    'reto', to_json(r),
    'patrocinador', (select nombre from patrocinadores where id = r.patrocinador_id),
    'personas_alcanzadas', (select count(distinct user_id) from eventos_reto where reto_id = r.id and tipo = 'vista'),
    'vistas', (select count(*) from eventos_reto where reto_id = r.id and tipo = 'vista'),
    'clics_web', (select count(*) from eventos_reto where reto_id = r.id and tipo = 'clic'),
    'personas_clic', (select count(distinct user_id) from eventos_reto where reto_id = r.id and tipo = 'clic'),
    'participantes', (select count(*) from participaciones_reto where reto_id = r.id),
    'completados', (select count(*) from participaciones_reto where reto_id = r.id and completado_en is not null),
    'aceptan_contacto', (select count(*) from participaciones_reto where reto_id = r.id and acepta_contacto),
    'progreso_medio', (select round(avg(least(progreso / r.objetivo, 1)) * 100) from participaciones_reto where reto_id = r.id),
    'entrenos_registrados', (select count(*) from entrenamientos e join participaciones_reto pr on pr.user_id = e.user_id and pr.reto_id = r.id
                              where e.fecha between r.inicio and least(r.fin, hoy_es())),
    'por_dia', (select json_agg(json_build_object('dia', d, 'vistas', v, 'uniones', u) order by d) from (
        select g.d::date d,
          (select count(*) from eventos_reto where reto_id = r.id and tipo = 'vista' and dia = g.d::date) v,
          (select count(*) from participaciones_reto where reto_id = r.id and (unido_en at time zone 'Europe/Madrid')::date = g.d::date) u
        from generate_series(r.inicio, least(r.fin, hoy_es()), interval '1 day') g(d)) t),
    'por_provincia', (select json_agg(json_build_object('provincia', provincia, 'participantes', c) order by c desc) from (
        select case when count(*) >= 5 then coalesce(pv.nombre, 'Sin provincia') else 'Otras' end provincia, count(*) c
        from participaciones_reto pr join perfiles p on p.id = pr.user_id left join provincias pv on pv.id = p.provincia_id
        where pr.reto_id = r.id group by pv.nombre) t),
    'por_nivel', (select json_agg(json_build_object('nivel', nivel, 'participantes', c)) from (
        select case when count(*) >= 5 then p.nivel::text else 'otros' end nivel, count(*) c
        from participaciones_reto pr join perfiles p on p.id = pr.user_id where pr.reto_id = r.id group by p.nivel) t)
  );
end $$;
revoke execute on function metricas_reto(uuid) from public, anon;
grant execute on function metricas_reto(uuid) to authenticated;

-- Para entregar premios: solo quienes COMPLETARON y ACEPTARON que les contacten. Solo el administrador.
create or replace function ganadores_reto(p_reto uuid) returns table (alias text, email text, completado_en timestamptz)
language plpgsql stable security definer set search_path = public as $$
begin
  if not es_admin() then raise exception 'Solo el administrador'; end if;
  return query select p.alias, u.email::text, pr.completado_en
    from participaciones_reto pr join perfiles p on p.id = pr.user_id join auth.users u on u.id = pr.user_id
    where pr.reto_id = p_reto and pr.completado_en is not null and pr.acepta_contacto
    order by pr.completado_en;
end $$;
revoke execute on function ganadores_reto(uuid) from public, anon;
grant execute on function ganadores_reto(uuid) to authenticated;

-- Exportación RGPD: añade los retos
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
    'suscripcion', (select json_build_object('estado', s.estado, 'plan', s.plan, 'origen', s.origen, 'fin_periodo', s.fin_periodo, 'cancela_al_final', s.cancela_al_final) from suscripciones s where s.user_id = auth.uid()),
    'retos_patrocinados', (select coalesce(json_agg(p), '[]') from participaciones_reto p where p.user_id = auth.uid())
  )
$$;
