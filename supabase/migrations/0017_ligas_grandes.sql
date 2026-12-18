-- 0017 · Ligas Premium más grandes: sube el tope de 12 a 30 miembros (lo decide ajustes_app.miembros_liga_premium).
-- Aparte porque quitar la regla antigua necesita la aprobación de Daniel en Supabase.
-- ---------- Ligas más grandes (Premium del creador). No cambia cómo se puntúa ----------
alter table ligas drop constraint if exists ligas_max_miembros_check;
alter table ligas add constraint ligas_max_miembros_check check (max_miembros between 2 and 30);

create or replace function ampliar_liga(p_liga uuid) returns smallint
language plpgsql security definer set search_path = public as $$
declare v_aj ajustes_app; v_liga ligas;
begin
  select * into v_aj from ajustes_app;
  select * into v_liga from ligas where id = p_liga;
  if not found or v_liga.creador_id <> auth.uid() then raise exception 'Solo quien creó la liga puede ampliarla'; end if;
  if not v_aj.premium_activo then raise exception 'Premium no está disponible todavía'; end if;
  if not es_premium(auth.uid()) then raise exception 'Ampliar la liga es de CASTA Premium'; end if;
  update ligas set max_miembros = greatest(max_miembros, v_aj.miembros_liga_premium) where id = p_liga;
  return v_aj.miembros_liga_premium;
end $$;
revoke execute on function ampliar_liga(uuid) from public, anon;
grant execute on function ampliar_liga(uuid) to authenticated;

