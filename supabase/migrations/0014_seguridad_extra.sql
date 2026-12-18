-- CASTA · Seguridad extra (revisión Fase 8)
-- pg_net fuera del esquema público
drop extension if exists pg_net;
create extension if not exists pg_net schema extensions;
-- Quien no ha iniciado sesión no puede llamar a ninguna función
revoke execute on function public.es_admin(), public.es_admin_gimnasio(uuid), public.es_miembro_liga(uuid),
  public.comparte_liga(uuid), public.comparte_gimnasio(uuid), public.administro_gimnasio(uuid) from anon;
