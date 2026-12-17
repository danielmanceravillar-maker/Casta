-- =====================================================================
-- CASTA · Permisos de acceso a las tablas
-- Los proyectos nuevos de Supabase no dan acceso automático a las tablas.
-- Esto lo da; la seguridad por filas (RLS) sigue decidiendo qué ve cada uno.
-- =====================================================================
grant usage on schema public to anon, authenticated;

grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;
grant execute on all functions in schema public to authenticated;

-- Visitantes sin sesión: solo catálogos públicos
grant select on provincias, gimnasios, provincias_estado, puntuaciones_gimnasio to anon;

-- Para las tablas que se creen en el futuro
alter default privileges in schema public grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema public grant usage, select on sequences to authenticated;
alter default privileges in schema public grant execute on functions to authenticated;
