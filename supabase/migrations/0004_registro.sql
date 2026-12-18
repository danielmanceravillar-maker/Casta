-- =====================================================================
-- CASTA · Fase 2: registro inicial y test de fuerza
-- Pega este archivo en Supabase > SQL Editor > + > Run
-- =====================================================================

-- Fuerza relativa inicial (tipo DOTS) y fecha del test
alter table perfiles add column if not exists fuerza_relativa_base numeric(7,2);
alter table perfiles add column if not exists test_completado_en timestamptz;

-- Edad máxima razonable (la mínima, 14 años, ya está en la base de datos)
alter table perfiles drop constraint if exists perfiles_edad_maxima;
alter table perfiles add constraint perfiles_edad_maxima
  check (fecha_nacimiento is null or fecha_nacimiento > date '1920-01-01');
