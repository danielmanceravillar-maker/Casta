-- =====================================================================
-- CASTA · Permisos del servidor (service_role)
-- Este proyecto se creó sin los permisos por defecto de Supabase para service_role,
-- así que las funciones del servidor (calcular-puntos, ranking-gimnasios, cierre-diario,
-- foto-comida…) no podían leer la mayoría de tablas y fallaban sin que se viera.
-- service_role solo existe en el servidor (nunca en la app) y ya se salta RLS por diseño.
-- =====================================================================
grant usage on schema public to service_role;
grant select, insert, update, delete on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;
alter default privileges in schema public grant select, insert, update, delete on tables to service_role;
alter default privileges in schema public grant usage, select on sequences to service_role;
