-- =====================================================================
-- CASTA · Fase 5: ligas, temporadas, medallas, feed y reportes
-- =====================================================================

-- Fecha de hoy en España (el servidor trabaja en UTC)
create or replace function hoy_es() returns date language sql stable as $$
  select (now() at time zone 'Europe/Madrid')::date $$;

-- ---------- Temporadas de 4 semanas ----------
-- Cierra la temporada vencida (repartiendo medallas) y abre la siguiente.
create or replace function cerrar_temporada(p_temporada uuid) returns void
language plpgsql security definer set search_path = public as $$
declare t temporadas; r record; pos int := 0;
begin
  select * into t from temporadas where id = p_temporada for update;
  if t.estado = 'cerrada' then return; end if;

  -- Oro, plata y bronce: más puntos sumando las 4 semanas
  for r in
    select m.user_id, coalesce(sum(p.total), 0) as total
    from miembros_liga m left join puntuaciones_semanales p
      on p.user_id = m.user_id and p.semana_inicio between t.inicio and t.fin
    where m.liga_id = t.liga_id group by m.user_id having coalesce(sum(p.total), 0) > 0
    order by 2 desc limit 3
  loop
    pos := pos + 1;
    insert into medallas_temporada values (t.id, r.user_id, (array['oro','plata','bronce'])[pos]) on conflict do nothing;
  end loop;

  -- MVP: la mejor semana individual · Mayor progreso · Más constante
  insert into medallas_temporada
  select t.id, user_id, 'mvp' from (
    select p.user_id from puntuaciones_semanales p join miembros_liga m on m.user_id = p.user_id and m.liga_id = t.liga_id
    where p.semana_inicio between t.inicio and t.fin and p.total > 0 order by p.total desc limit 1) x
  on conflict do nothing;
  insert into medallas_temporada
  select t.id, user_id, 'mayor_progreso' from (
    select p.user_id, sum(p.progreso) s from puntuaciones_semanales p join miembros_liga m on m.user_id = p.user_id and m.liga_id = t.liga_id
    where p.semana_inicio between t.inicio and t.fin group by 1 having sum(p.progreso) > 0 order by 2 desc limit 1) x
  on conflict do nothing;
  insert into medallas_temporada
  select t.id, user_id, 'mas_constante' from (
    select p.user_id, sum(p.consistencia) s from puntuaciones_semanales p join miembros_liga m on m.user_id = p.user_id and m.liga_id = t.liga_id
    where p.semana_inicio between t.inicio and t.fin group by 1 having sum(p.consistencia) > 0 order by 2 desc limit 1) x
  on conflict do nothing;

  update temporadas set estado = 'cerrada' where id = t.id;
  insert into feed_liga (liga_id, user_id, tipo, datos)
  select t.liga_id, user_id, 'medalla', jsonb_build_object('medalla', tipo, 'temporada', t.numero)
  from medallas_temporada where temporada_id = t.id;
end $$;

create or replace function asegurar_temporada(p_liga uuid) returns uuid
language plpgsql security definer set search_path = public as $$
declare t temporadas; v_inicio date; v_num int;
begin
  if not (es_miembro_liga(p_liga) or es_admin()) then raise exception 'No perteneces a esta liga'; end if;
  for t in select * from temporadas where liga_id = p_liga and estado = 'activa' and fin < hoy_es() loop
    perform cerrar_temporada(t.id);
  end loop;
  select * into t from temporadas where liga_id = p_liga and estado = 'activa' order by numero desc limit 1;
  if found then return t.id; end if;
  select coalesce(max(numero), 0) + 1 into v_num from temporadas where liga_id = p_liga;
  v_inicio := date_trunc('week', hoy_es())::date;  -- lunes
  insert into temporadas (liga_id, numero, inicio, fin) values (p_liga, v_num, v_inicio, v_inicio + 27) returning * into t;
  return t.id;
end $$;

-- Al crear una liga: el creador entra como miembro y empieza la temporada 1
create or replace function liga_anadir_creador() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into miembros_liga (liga_id, user_id, rol) values (new.id, new.creador_id, 'creador');
  insert into temporadas (liga_id, numero, inicio, fin)
    values (new.id, 1, date_trunc('week', hoy_es())::date, date_trunc('week', hoy_es())::date + 27);
  return new;
end $$;

-- Unirse por código: además publica en el feed
create or replace function unirse_liga(p_codigo text) returns uuid
language plpgsql security definer set search_path = public as $$
declare v_liga ligas;
begin
  if auth.uid() is null then raise exception 'Inicia sesión primero'; end if;
  select * into v_liga from ligas where codigo = upper(trim(p_codigo));
  if not found then raise exception 'Código de liga no válido'; end if;
  if exists (select 1 from miembros_liga where liga_id = v_liga.id and user_id = auth.uid()) then return v_liga.id; end if;
  if (select count(*) from miembros_liga where liga_id = v_liga.id) >= v_liga.max_miembros then
    raise exception 'La liga está completa (máximo % miembros)', v_liga.max_miembros;
  end if;
  insert into miembros_liga (liga_id, user_id) values (v_liga.id, auth.uid());
  insert into feed_liga (liga_id, user_id, tipo) values (v_liga.id, auth.uid(), 'union');
  return v_liga.id;
end $$;

-- ---------- Feed automático de récords ----------
-- "X ha batido su récord" y, en fuerza RELATIVA a su peso, "X ha superado tu marca".
create or replace function feed_record() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_ej text; v_peso numeric; v_mejora numeric; l record; rival record;
begin
  if not new.es_record or coalesce(old.es_record, false) then return null; end if;
  if (select creado_por from ejercicios where id = new.ejercicio_id) is not null then return null; end if; -- propios no
  select nombre into v_ej from ejercicios where id = new.ejercicio_id;
  select peso_kg into v_peso from perfiles where id = new.user_id;
  select round((new.rm_estimado / nullif(max(rm), 0) - 1) * 100, 1) into v_mejora from (
    select rm_estimado rm from series where user_id = new.user_id and ejercicio_id = new.ejercicio_id and id <> new.id and rm_estimado < new.rm_estimado
    union all select rm_estimado from tests_fuerza where user_id = new.user_id and ejercicio_id = new.ejercicio_id) x;

  for l in select liga_id from miembros_liga where user_id = new.user_id loop
    insert into feed_liga (liga_id, user_id, tipo, datos) values (l.liga_id, new.user_id, 'record',
      jsonb_build_object('ejercicio', v_ej, 'rm', new.rm_estimado, 'mejora', v_mejora, 'serie_id', new.id));
    -- ¿supera la marca relativa (kg levantados por kg de peso corporal) de algún compañero?
    for rival in
      select m.user_id, pp.alias, max(s.rm_estimado) / nullif(max(pp.peso_kg), 0) as ratio
      from miembros_liga m join perfiles pp on pp.id = m.user_id
      join series s on s.user_id = m.user_id and s.ejercicio_id = new.ejercicio_id
      where m.liga_id = l.liga_id and m.user_id <> new.user_id group by m.user_id, pp.alias
    loop
      if v_peso > 0 and new.rm_estimado / v_peso > rival.ratio
         and coalesce((select max(rm_estimado) from series where user_id = new.user_id and ejercicio_id = new.ejercicio_id and id <> new.id), 0) / v_peso <= rival.ratio then
        insert into feed_liga (liga_id, user_id, tipo, datos) values (l.liga_id, new.user_id, 'supera',
          jsonb_build_object('ejercicio', v_ej, 'rival_id', rival.user_id, 'rival', rival.alias));
      end if;
    end loop;
  end loop;
  return null;
end $$;
drop trigger if exists series_feed_record on series;
create trigger series_feed_record after insert or update of es_record on series
  for each row execute function feed_record();

-- ---------- Reportes ----------
alter table reportes drop constraint if exists reportes_unico;
alter table reportes add constraint reportes_unico unique (reportado_por, serie_id);
drop policy if exists "reporto" on reportes;
create policy "reporto" on reportes for insert with check (
  reportado_por = auth.uid() and liga_id is not null and es_miembro_liga(liga_id));

-- El creador de la liga (o el administrador) ve los reportes con el detalle del registro
create or replace function reportes_liga(p_liga uuid) returns table (
  id uuid, motivo text, estado estado_revision_t, creado_en timestamptz, reporta text, autor text,
  ejercicio text, peso_kg numeric, peso_corporal_kg numeric, repeticiones smallint, rm_estimado numeric, fecha date)
language sql stable security definer set search_path = public as $$
  select r.id, r.motivo, r.estado, r.creado_en, pr.alias, pa.alias, e.nombre, s.peso_kg, s.peso_corporal_kg, s.repeticiones, s.rm_estimado, en.fecha
  from reportes r join series s on s.id = r.serie_id join ejercicios e on e.id = s.ejercicio_id
  join entrenamientos en on en.id = s.entrenamiento_id
  join perfiles pr on pr.id = r.reportado_por join perfiles pa on pa.id = s.user_id
  where r.liga_id = p_liga and (es_admin() or exists (select 1 from ligas where ligas.id = p_liga and creador_id = auth.uid()))
  order by (r.estado = 'pendiente') desc, r.creado_en desc;
$$;

-- Resolver: anular = el registro no cuenta para la competición (estado 'aprobado' = reporte aceptado)
create or replace function resolver_reporte(p_reporte uuid, p_anular boolean) returns void
language plpgsql security definer set search_path = public as $$
declare r reportes;
begin
  select * into r from reportes where id = p_reporte;
  if not (es_admin() or exists (select 1 from ligas where id = r.liga_id and creador_id = auth.uid())) then
    raise exception 'Solo el creador de la liga puede revisar reportes';
  end if;
  update reportes set estado = case when p_anular then 'aprobado' else 'rechazado' end::estado_revision_t, revisado_por = auth.uid()
  where id = p_reporte;
end $$;

-- ---------- Tiempo real (ranking y feed en vivo) ----------
do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime') then
    begin alter publication supabase_realtime add table feed_liga; exception when duplicate_object then null; end;
    begin alter publication supabase_realtime add table puntuaciones_semanales; exception when duplicate_object then null; end;
    begin alter publication supabase_realtime add table reacciones; exception when duplicate_object then null; end;
  end if;
end $$;

-- Ligas que ya existan sin temporada
insert into temporadas (liga_id, numero, inicio, fin)
select l.id, 1, date_trunc('week', hoy_es())::date, date_trunc('week', hoy_es())::date + 27
from ligas l where not exists (select 1 from temporadas t where t.liga_id = l.id);

revoke execute on function cerrar_temporada(uuid) from public, anon, authenticated;
grant execute on function asegurar_temporada(uuid), reportes_liga(uuid), resolver_reporte(uuid, boolean), unirse_liga(text) to authenticated;
