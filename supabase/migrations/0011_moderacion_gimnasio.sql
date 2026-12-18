-- =====================================================================
-- CASTA · Moderación del gimnasio: últimos récords de sus miembros
-- (solo para la administración del gimnasio; nunca muestra peso ni edad
--  del perfil, solo los datos del propio registro)
-- =====================================================================
create or replace function records_gimnasio(p_gim uuid) returns table (
  serie_id uuid, alias text, ejercicio text, peso_kg numeric, peso_corporal_kg numeric, repeticiones smallint,
  rm_estimado numeric, ratio numeric, fecha date, marcada_revision boolean, video_ruta text, anulada boolean)
language sql stable security definer set search_path = public as $$
  select s.id, p.alias, e.nombre, s.peso_kg, s.peso_corporal_kg, s.repeticiones, s.rm_estimado,
         round(s.rm_estimado / nullif(coalesce(s.peso_corporal_kg, p.peso_kg), 0), 2),
         en.fecha, s.marcada_revision, v.ruta,
         exists (select 1 from reportes r where r.serie_id = s.id and r.estado = 'aprobado')
  from series s
  join perfiles p on p.id = s.user_id
  join ejercicios e on e.id = s.ejercicio_id
  join entrenamientos en on en.id = s.entrenamiento_id
  left join videos_verificacion v on v.serie_id = s.id
  where es_admin_gimnasio(p_gim) and p.gimnasio_id = p_gim and s.es_record and e.creado_por is null
    and en.fecha >= hoy_es() - 21
  order by s.marcada_revision desc, (s.rm_estimado / nullif(coalesce(s.peso_corporal_kg, p.peso_kg), 0)) desc
  limit 60;
$$;
revoke execute on function records_gimnasio(uuid) from anon;
