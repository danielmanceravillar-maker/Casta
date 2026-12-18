-- =====================================================================
-- CASTA · Velocidad de la base de datos (revisión Fase 8)
-- 1) En las reglas de seguridad, auth.uid() se calcula una vez por consulta
--    (y no una vez por fila): se cambia por (select auth.uid()).
-- 2) Índices en las columnas que enlazan tablas y aún no tenían.
-- =====================================================================
do $$
declare
  p record;
  v_using text;
  v_check text;
  sql text;
begin
  for p in select * from pg_policies where schemaname = 'public' loop
    v_using := p.qual;
    v_check := p.with_check;
    if coalesce(v_using, '') !~ 'auth\.uid\(\)' and coalesce(v_check, '') !~ 'auth\.uid\(\)' then continue; end if;
    v_using := replace(replace(v_using, '( SELECT auth.uid() AS uid)', '§'), 'auth.uid()', '( SELECT auth.uid() AS uid)');
    v_using := replace(v_using, '§', '( SELECT auth.uid() AS uid)');
    v_check := replace(replace(v_check, '( SELECT auth.uid() AS uid)', '§'), 'auth.uid()', '( SELECT auth.uid() AS uid)');
    v_check := replace(v_check, '§', '( SELECT auth.uid() AS uid)');
    sql := format('alter policy %I on %I.%I', p.policyname, p.schemaname, p.tablename);
    if v_using is not null then sql := sql || ' using (' || v_using || ')'; end if;
    if v_check is not null then sql := sql || ' with check (' || v_check || ')'; end if;
    execute sql;
  end loop;
end $$;

create index if not exists alimentos_creado_por_idx on alimentos (creado_por);
create index if not exists comidas_alimento_idx on comidas (alimento_id);
create index if not exists comidas_favoritas_user_idx on comidas_favoritas (user_id);
create index if not exists comodines_user_idx on comodines (user_id);
create index if not exists feed_liga_user_idx on feed_liga (user_id);
create index if not exists fotos_progreso_user_idx on fotos_progreso (user_id);
create index if not exists gimnasio_admins_user_idx on gimnasio_admins (user_id);
create index if not exists ligas_creador_idx on ligas (creador_id);
create index if not exists logros_usuario_logro_idx on logros_usuario (logro_id);
create index if not exists medallas_temporada_user_idx on medallas_temporada (user_id);
create index if not exists perfiles_gimnasio_idx on perfiles (gimnasio_id);
create index if not exists perfiles_provincia_idx on perfiles (provincia_id);
create index if not exists reacciones_user_idx on reacciones (user_id);
create index if not exists reportes_gimnasio_idx on reportes (gimnasio_id);
create index if not exists reportes_liga_idx on reportes (liga_id);
create index if not exists reportes_revisado_por_idx on reportes (revisado_por);
create index if not exists reportes_serie_idx on reportes (serie_id);
create index if not exists series_ejercicio_idx on series (ejercicio_id);
create index if not exists tests_fuerza_ejercicio_idx on tests_fuerza (ejercicio_id);
create index if not exists tops_gimnasio_user_idx on tops_gimnasio (user_id);
create index if not exists videos_verificacion_user_idx on videos_verificacion (user_id);
