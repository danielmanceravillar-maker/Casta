-- =====================================================================
-- CASTA · Fase 12 parte 2: avisos de competición
-- posiciones_liga: el puesto de cada persona en cada liga en el último cierre diario,
-- para saber quién ha bajado. notificaciones.push_pendiente: avisos que el servidor
-- prepara de madrugada y enviar-recordatorios manda como push a partir de las 9:00.
-- =====================================================================
create table if not exists posiciones_liga (
  liga_id uuid not null references ligas on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  semana_inicio date not null,
  puesto smallint not null,
  total integer not null default 0,
  actualizado_en timestamptz not null default now(),
  primary key (liga_id, user_id)
);
create index if not exists posiciones_liga_user_id_idx on posiciones_liga (user_id);
alter table posiciones_liga enable row level security;
revoke all on posiciones_liga from anon, authenticated;
grant select on posiciones_liga to authenticated;
grant select, insert, update, delete on posiciones_liga to service_role;
-- Cada persona solo puede ver sus propios puestos (lo escribe solo el servidor)
create policy "veo mis puestos" on posiciones_liga for select to authenticated using (user_id = (select auth.uid()));

alter table notificaciones add column if not exists push_pendiente boolean not null default false;
create index if not exists notificaciones_push_pendiente_idx on notificaciones (creado_en) where push_pendiente;
create index if not exists notificaciones_user_tipo_idx on notificaciones (user_id, tipo, creado_en desc);
