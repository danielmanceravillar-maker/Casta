-- =====================================================================
-- CASTA · Fase 3: entrenamientos, ejercicios propios y récords
-- =====================================================================

-- 1) Ejercicios propios: creado_por = usuario. NULL = ejercicio oficial.
--    Los propios solo los ve su creador y no cuentan para la competición.
alter table ejercicios add column if not exists creado_por uuid references auth.users on delete cascade;
alter table ejercicios drop constraint if exists ejercicios_nombre_key;
create unique index if not exists ejercicios_nombre_oficial on ejercicios (lower(nombre)) where creado_por is null;
create unique index if not exists ejercicios_nombre_propio on ejercicios (creado_por, lower(nombre)) where creado_por is not null;

drop policy if exists "logueados leen ejercicios" on ejercicios;
create policy "leo oficiales y los mios" on ejercicios for select to authenticated
  using (creado_por is null or creado_por = auth.uid() or es_admin());
create policy "creo mis ejercicios" on ejercicios for insert to authenticated
  with check (creado_por = auth.uid());
create policy "edito mis ejercicios" on ejercicios for update to authenticated
  using (creado_por = auth.uid()) with check (creado_por = auth.uid());
create policy "borro mis ejercicios" on ejercicios for delete to authenticated
  using (creado_por = auth.uid());

-- 2) Récords personales automáticos.
--    Una serie es récord si su 1RM estimado supera todo lo anterior
--    (series previas y test inicial). Si la mejora es > 10 % se marca para revisión.
--    Se recalcula al añadir, editar o borrar series, así nunca queda desfasado.
create or replace function recalcular_records(p_user uuid, p_ejercicio int) returns void
language sql security definer set search_path = public as $$
  with base as (
    select max(rm_estimado) as b from tests_fuerza where user_id = p_user and ejercicio_id = p_ejercicio
  ), s as (
    select se.id, se.rm_estimado,
           max(se.rm_estimado) over (order by e.fecha, se.creado_en, se.id
             rows between unbounded preceding and 1 preceding) as previo
    from series se join entrenamientos e on e.id = se.entrenamiento_id
    where se.user_id = p_user and se.ejercicio_id = p_ejercicio
  ), calc as (
    select s.id,
           greatest(s.previo, base.b) is not null and s.rm_estimado > greatest(s.previo, base.b) as rec,
           greatest(s.previo, base.b) is not null and s.rm_estimado > greatest(s.previo, base.b) * 1.10 as rev
    from s cross join base
  )
  update series t set es_record = calc.rec, marcada_revision = calc.rev
  from calc where t.id = calc.id and (t.es_record <> calc.rec or t.marcada_revision <> calc.rev);
$$;

create or replace function series_records_trigger() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  if pg_trigger_depth() > 1 then return null; end if;  -- evita bucles
  if tg_op in ('INSERT', 'UPDATE') then perform recalcular_records(new.user_id, new.ejercicio_id); end if;
  if tg_op in ('UPDATE', 'DELETE') and (tg_op = 'DELETE' or old.ejercicio_id <> new.ejercicio_id) then
    perform recalcular_records(old.user_id, old.ejercicio_id);
  end if;
  return null;
end $$;
drop trigger if exists series_records on series;
create trigger series_records after insert or update of peso_kg, repeticiones, peso_corporal_kg, ejercicio_id or delete
  on series for each row execute function series_records_trigger();

-- Si cambia la fecha de un entreno, se recalculan sus ejercicios
create or replace function entreno_fecha_trigger() returns trigger
language plpgsql security definer set search_path = public as $$
declare r record;
begin
  for r in select distinct ejercicio_id from series where entrenamiento_id = new.id loop
    perform recalcular_records(new.user_id, r.ejercicio_id);
  end loop;
  return null;
end $$;
drop trigger if exists entreno_fecha on entrenamientos;
create trigger entreno_fecha after update of fecha on entrenamientos
  for each row execute function entreno_fecha_trigger();

-- Las series solo pueden ir en entrenos propios
drop policy if exists "mis series" on series;
create policy "mis series" on series for all
  using (user_id = auth.uid())
  with check (user_id = auth.uid() and exists (select 1 from entrenamientos e where e.id = entrenamiento_id and e.user_id = auth.uid()));

revoke execute on function recalcular_records(uuid, int) from public, anon, authenticated;
