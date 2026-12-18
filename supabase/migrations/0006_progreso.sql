-- =====================================================================
-- CASTA · Fase 4: logros desbloqueables
-- =====================================================================
insert into logros (id, nombre, descripcion, icono) values
 ('primer_entreno','Primer paso','Registra tu primer entrenamiento','footprints'),
 ('test_completo','Punto de partida','Completa el test inicial de fuerza','flag'),
 ('primer_record','Nuevo récord','Bate tu primer récord personal','trophy'),
 ('mejora_10','+10 %','Mejora un 10 % tu fuerza estimada en un ejercicio','trending-up'),
 ('racha_4','Un mes sin fallar','Cumple tu objetivo de entrenos 4 semanas seguidas','flame'),
 ('racha_12','Imparable','Cumple tu objetivo de entrenos 12 semanas seguidas','flame'),
 ('entrenos_10','Ya es costumbre','Completa 10 entrenamientos','dumbbell'),
 ('entrenos_50','Medio centenar','Completa 50 entrenamientos','dumbbell'),
 ('entrenos_100','Centurión','Completa 100 entrenamientos','crown'),
 ('records_10','Coleccionista','Bate 10 récords personales','medal'),
 ('volumen_100k','100 toneladas','Mueve 100.000 kg en total','weight'),
 ('pasos_10k','Caminante','Llega a 10.000 pasos en un día','footprints'),
 ('sueno_7','Descanso de campeón','Registra tu sueño 7 días','moon'),
 ('foto_1','Antes y después','Sube tu primera foto de progreso','camera'),
 ('liga_creada','Anfitrión','Crea tu primera liga','users')
on conflict (id) do update set nombre = excluded.nombre, descripcion = excluded.descripcion, icono = excluded.icono;

-- Comprueba qué logros ha conseguido el usuario y los desbloquea.
-- Devuelve los NUEVOS logros (para mostrar la celebración en pantalla).
create or replace function comprobar_logros() returns setof text
language sql security definer set search_path = public as $$
  with yo as (select auth.uid() as u, coalesce((select dias_entreno_semana from perfiles where id = auth.uid()), 3) as objetivo),
  entrenos as (
    select e.fecha from entrenamientos e, yo
    where e.user_id = yo.u and exists (select 1 from series s where s.entrenamiento_id = e.id)
  ),
  semanas as (
    select date_trunc('week', fecha)::date as semana from entrenos, yo
    group by 1 having count(distinct fecha) >= max(yo.objetivo)
  ),
  islas as (
    select count(*) as largo from (
      select semana, semana - (row_number() over (order by semana) * 7)::int as grupo from semanas) x
    group by grupo
  ),
  st as (
    select
      (select count(*) from entrenos) as n_entrenos,
      (select count(*) from series s, yo where s.user_id = yo.u and s.es_record) as n_records,
      (select exists (select 1 from tests_fuerza t, yo where t.user_id = yo.u)) as test,
      (select coalesce(sum((s.peso_kg + coalesce(s.peso_corporal_kg, 0)) * s.repeticiones), 0) from series s, yo where s.user_id = yo.u) as volumen,
      (select exists (select 1 from series s join tests_fuerza t on t.user_id = s.user_id and t.ejercicio_id = s.ejercicio_id, yo
                      where s.user_id = yo.u and s.rm_estimado >= t.rm_estimado * 1.10)) as mejora,
      (select coalesce(max(largo), 0) from islas) as racha,
      (select exists (select 1 from actividad_diaria a, yo where a.user_id = yo.u and a.pasos >= 10000)) as pasos,
      (select count(*) from actividad_diaria a, yo where a.user_id = yo.u and a.horas_sueno is not null) as sueno,
      (select exists (select 1 from fotos_progreso f, yo where f.user_id = yo.u)) as foto,
      (select exists (select 1 from ligas l, yo where l.creador_id = yo.u)) as liga
  ),
  ganados as (
    select unnest(array_remove(array[
      case when n_entrenos >= 1 then 'primer_entreno' end,
      case when test then 'test_completo' end,
      case when n_records >= 1 then 'primer_record' end,
      case when mejora then 'mejora_10' end,
      case when racha >= 4 then 'racha_4' end,
      case when racha >= 12 then 'racha_12' end,
      case when n_entrenos >= 10 then 'entrenos_10' end,
      case when n_entrenos >= 50 then 'entrenos_50' end,
      case when n_entrenos >= 100 then 'entrenos_100' end,
      case when n_records >= 10 then 'records_10' end,
      case when volumen >= 100000 then 'volumen_100k' end,
      case when pasos then 'pasos_10k' end,
      case when sueno >= 7 then 'sueno_7' end,
      case when foto then 'foto_1' end,
      case when liga then 'liga_creada' end
    ], null)) as logro_id from st
  )
  insert into logros_usuario (user_id, logro_id)
  select yo.u, g.logro_id from ganados g, yo where yo.u is not null
  on conflict do nothing
  returning logro_id;
$$;
revoke execute on function comprobar_logros() from public, anon;
grant execute on function comprobar_logros() to authenticated;
