-- =====================================================================
-- CASTA · Fase 12 parte 5: entrar a una liga de amigos en menos de un minuto
-- - perfiles.test_aplazado_en: quien llega por invitación puede dejar el test de fuerza
--   para su primera semana (la app le recuerda hacerlo en el inicio).
-- - info_invitacion(codigo): nombre de la liga y número de miembros para la pantalla
--   de invitación, también sin cuenta. Solo devuelve eso: nunca alias, puntos ni datos de salud.
-- =====================================================================
alter table perfiles add column if not exists test_aplazado_en timestamptz;

create or replace function info_invitacion(p_codigo text)
returns table (nombre text, miembros integer, llena boolean)
language sql stable security definer set search_path = public as $$
  select l.nombre, count(m.user_id)::int, count(m.user_id) >= l.max_miembros
  from ligas l left join miembros_liga m on m.liga_id = l.id
  where l.codigo = upper(trim(p_codigo))
  group by l.id, l.nombre, l.max_miembros
$$;
revoke execute on function info_invitacion(text) from public;
grant execute on function info_invitacion(text) to anon, authenticated;
