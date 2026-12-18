-- =====================================================================
-- CASTA · Fase 7: liga de gimnasios por provincia
-- =====================================================================

-- ---------- Gimnasios: datos extra y datos de prueba ----------
alter table gimnasios add column if not exists descripcion text check (descripcion is null or char_length(descripcion) <= 300);
alter table gimnasios add column if not exists es_prueba boolean not null default false;
alter table perfiles add column if not exists es_prueba boolean not null default false;

-- Cada gimnasio nace con su código de unión (6 caracteres, sin letras que se confundan)
create or replace function codigo_aleatorio() returns text language sql volatile as $$
  select string_agg(substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 1 + floor(random() * 32)::int, 1), '')
  from generate_series(1, 6);
$$;
create or replace function gimnasio_nuevo_codigo() returns trigger
language plpgsql security definer set search_path = public as $$
declare c text;
begin
  loop
    c := codigo_aleatorio();
    exit when not exists (select 1 from gimnasio_codigos where codigo = c);
  end loop;
  insert into gimnasio_codigos (gimnasio_id, codigo) values (new.id, c) on conflict do nothing;
  return new;
end $$;
drop trigger if exists gimnasio_codigo on gimnasios;
create trigger gimnasio_codigo after insert on gimnasios for each row execute function gimnasio_nuevo_codigo();
insert into gimnasio_codigos (gimnasio_id, codigo)
  select id, codigo_aleatorio() from gimnasios g where not exists (select 1 from gimnasio_codigos c where c.gimnasio_id = g.id);

-- ---------- Clasificación semanal (la calcula el servidor) ----------
alter table puntuaciones_gimnasio add column if not exists registrados integer not null default 0;
alter table puntuaciones_gimnasio add column if not exists fuerza_media numeric(7,2) not null default 0;
alter table puntuaciones_gimnasio add column if not exists posicion smallint;
alter table puntuaciones_gimnasio add column if not exists calculado_en timestamptz not null default now();

-- Los tres top 10 de cada gimnasio (solo alias de quien eligió aparecer en rankings)
create table if not exists tops_gimnasio (
  gimnasio_id uuid references gimnasios on delete cascade,
  semana_inicio date not null,
  tipo text not null check (tipo in ('fuerza', 'progreso', 'constancia')),
  puesto smallint not null check (puesto between 1 and 10),
  user_id uuid references auth.users on delete cascade,
  alias text not null,
  valor numeric(8,2) not null,
  detalle text,
  verificado boolean not null default false,
  primary key (gimnasio_id, semana_inicio, tipo, puesto)
);
alter table tops_gimnasio enable row level security;
drop policy if exists "todos leen tops" on tops_gimnasio;
create policy "todos leen tops" on tops_gimnasio for select using (true);
grant select on tops_gimnasio to authenticated, anon;

-- ---------- Funciones para el panel del gimnasio ----------
create or replace function estadisticas_gimnasio(p_gim uuid) returns json
language plpgsql stable security definer set search_path = public as $$
declare lunes date := date_trunc('week', hoy_es())::date; r json;
begin
  if not es_admin_gimnasio(p_gim) then raise exception 'Solo la administración del gimnasio puede ver esto'; end if;
  select json_build_object(
    'registrados', count(*),
    'nuevos_30d', count(*) filter (where p.gimnasio_desde > now() - interval '30 days'),
    'publicos', count(*) filter (where p.visibilidad = 'alias'),
    'activos_semana', count(*) filter (where exists (select 1 from entrenamientos e where e.user_id = p.id and e.fecha >= lunes)),
    'entrenos_semana', (select count(*) from entrenamientos e join perfiles q on q.id = e.user_id where q.gimnasio_id = p_gim and e.fecha >= lunes),
    'videos', (select count(*) from videos_verificacion v join perfiles q on q.id = v.user_id where q.gimnasio_id = p_gim)
  ) into r from perfiles p where p.gimnasio_id = p_gim and p.registro_completo;
  return r;
end $$;

create or replace function regenerar_codigo_gimnasio(p_gim uuid) returns text
language plpgsql security definer set search_path = public as $$
declare c text;
begin
  if not es_admin_gimnasio(p_gim) then raise exception 'Solo la administración del gimnasio puede cambiar el código'; end if;
  loop c := codigo_aleatorio(); exit when not exists (select 1 from gimnasio_codigos where codigo = c); end loop;
  insert into gimnasio_codigos (gimnasio_id, codigo, actualizado_en) values (p_gim, c, now())
    on conflict (gimnasio_id) do update set codigo = excluded.codigo, actualizado_en = now();
  return c;
end $$;

-- Solo el administrador general (Daniel) nombra administradores de gimnasio, por email
create or replace function asignar_admin_gimnasio(p_gim uuid, p_email text) returns void
language plpgsql security definer set search_path = public, auth as $$
declare v uuid;
begin
  if not es_admin() then raise exception 'Solo el administrador general puede hacer esto'; end if;
  select id into v from auth.users where lower(email) = lower(trim(p_email));
  if v is null then raise exception 'No hay ninguna cuenta con ese email. Pídele que se registre primero.'; end if;
  insert into gimnasio_admins (gimnasio_id, user_id) values (p_gim, v) on conflict do nothing;
end $$;

-- Nombre público de un gimnasio y si yo lo administro (para la ficha)
create or replace function administro_gimnasio(p_gim uuid) returns boolean
language sql stable security definer set search_path = public as $$ select es_admin_gimnasio(p_gim) $$;

-- ---------- Moderación: la administración del gimnasio puede anular un registro ----------
alter table reportes add column if not exists gimnasio_id uuid references gimnasios on delete cascade;
create or replace function anular_serie_gimnasio(p_serie uuid, p_motivo text) returns void
language plpgsql security definer set search_path = public as $$
declare v_gim uuid;
begin
  select p.gimnasio_id into v_gim from series s join perfiles p on p.id = s.user_id where s.id = p_serie;
  if v_gim is null or not es_admin_gimnasio(v_gim) then raise exception 'Solo la administración de su gimnasio puede anular este registro'; end if;
  insert into reportes (reportado_por, serie_id, gimnasio_id, motivo, estado, revisado_por)
  values (auth.uid(), p_serie, v_gim, coalesce(nullif(trim(p_motivo), ''), 'Anulado por el gimnasio'), 'aprobado', auth.uid());
end $$;

-- ---------- Vídeos de verificación (opcionales, máx. 30 s) ----------
create unique index if not exists videos_una_por_serie on videos_verificacion (serie_id);
create or replace function comparte_gimnasio(otro uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from perfiles a join perfiles b on a.gimnasio_id = b.gimnasio_id
                 where a.id = auth.uid() and b.id = otro)
      or exists (select 1 from perfiles b where b.id = otro and b.gimnasio_id is not null and es_admin_gimnasio(b.gimnasio_id));
$$;
drop policy if exists "veo videos" on videos_verificacion;
create policy "veo videos" on videos_verificacion for select using (
  user_id = auth.uid() or comparte_liga(user_id) or comparte_gimnasio(user_id) or es_admin());
drop policy if exists "videos de mi gimnasio" on storage.objects;
create policy "videos de mi gimnasio" on storage.objects for select to authenticated
  using (bucket_id = 'videos' and comparte_gimnasio(((storage.foldername(name))[1])::uuid));

-- Logos: la administración de cada gimnasio sube el suyo (carpeta = id del gimnasio)
drop policy if exists "admin gimnasio sube logo" on storage.objects;
create policy "admin gimnasio sube logo" on storage.objects for insert to authenticated
  with check (bucket_id = 'logos' and es_admin_gimnasio(((storage.foldername(name))[1])::uuid));
drop policy if exists "admin gimnasio cambia logo" on storage.objects;
create policy "admin gimnasio cambia logo" on storage.objects for update to authenticated
  using (bucket_id = 'logos' and es_admin_gimnasio(((storage.foldername(name))[1])::uuid));

-- ---------- Topes de plausibilidad (también en la base de datos) ----------
-- 1RM estimado máximo creíble = tope × peso corporal (mujeres: tope × 0,8).
-- Son los mismos topes que usa la app; así nadie puede saltárselos.
create or replace function validar_serie_plausible() returns trigger
language plpgsql security definer set search_path = public as $$
declare v_sexo sexo_t; v_peso numeric; v_tope numeric; v_rm numeric;
begin
  select sexo, peso_kg into v_sexo, v_peso from perfiles where id = new.user_id;
  v_peso := coalesce(new.peso_corporal_kg, v_peso);
  if v_peso is null then return new; end if;
  v_tope := case new.ejercicio_id when 1 then 3.5 when 2 then 2.5 when 3 then 4.0 when 4 then 1.7 when 5 then 2.2 when 6 then 2.2 else 4.0 end;
  if v_sexo = 'mujer' then v_tope := v_tope * 0.8; end if;
  v_rm := (new.peso_kg + coalesce(new.peso_corporal_kg, 0)) * (1 + new.repeticiones / 30.0);
  if v_rm > v_tope * v_peso then
    raise exception 'Ese dato parece demasiado alto (1RM estimado de % kg). Revísalo.', round(v_rm);
  end if;
  return new;
end $$;
drop trigger if exists series_plausible on series;
create trigger series_plausible before insert or update of peso_kg, repeticiones, peso_corporal_kg, ejercicio_id on series
  for each row execute function validar_serie_plausible();

-- ---------- Borrar los datos de prueba (botón del administrador general) ----------
create or replace function borrar_datos_prueba() returns json
language plpgsql security definer set search_path = public, auth as $$
declare u int; g int;
begin
  if not es_admin() then raise exception 'Solo el administrador general puede hacer esto'; end if;
  delete from auth.users where id in (select id from perfiles where es_prueba);
  get diagnostics u = row_count;
  delete from gimnasios where es_prueba;
  get diagnostics g = row_count;
  return json_build_object('usuarios', u, 'gimnasios', g);
end $$;

revoke execute on function borrar_datos_prueba() from anon;
revoke execute on function asignar_admin_gimnasio(uuid, text) from anon;
