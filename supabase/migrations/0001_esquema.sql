-- =====================================================================
-- CASTA · Esquema completo de la base de datos (Fase 1)
-- Pega TODO este archivo en Supabase > SQL Editor > New query > Run.
-- Crea las tablas, la seguridad por filas (RLS) y las funciones básicas.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 0. Tipos (listas cerradas de valores)
-- ---------------------------------------------------------------------
create type sexo_t as enum ('hombre', 'mujer');
create type nivel_t as enum ('principiante', 'intermedio', 'avanzado');
create type objetivo_t as enum ('ganar_musculo', 'perder_grasa', 'mantenimiento');
create type visibilidad_t as enum ('alias', 'privado');
create type tipo_ejercicio_t as enum ('barra', 'mancuerna', 'maquina', 'polea', 'peso_corporal', 'otro');
create type estado_revision_t as enum ('pendiente', 'aprobado', 'rechazado');

-- ---------------------------------------------------------------------
-- 1. Administradores de la app (Daniel). No se pueden autoasignar desde la app.
-- ---------------------------------------------------------------------
create table administradores (
  user_id uuid primary key references auth.users on delete cascade,
  creado_en timestamptz not null default now()
);

create or replace function es_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from administradores where user_id = auth.uid());
$$;

-- ---------------------------------------------------------------------
-- 2. Provincias y gimnasios
-- ---------------------------------------------------------------------
create table provincias (
  id smallint primary key,
  nombre text not null unique,
  slug text not null unique,
  orden smallint not null default 100   -- Sevilla primero
);

create table gimnasios (
  id uuid primary key default gen_random_uuid(),
  nombre text not null,
  provincia_id smallint not null references provincias,
  direccion text,
  logo_url text,
  activo boolean not null default true,
  creado_en timestamptz not null default now()
);
create index on gimnasios (provincia_id);

-- Código de unión (y QR) de cada gimnasio: separado para que no sea público
create table gimnasio_codigos (
  gimnasio_id uuid primary key references gimnasios on delete cascade,
  codigo text not null unique,
  actualizado_en timestamptz not null default now()
);

create table gimnasio_admins (
  gimnasio_id uuid references gimnasios on delete cascade,
  user_id uuid references auth.users on delete cascade,
  primary key (gimnasio_id, user_id)
);

create or replace function es_admin_gimnasio(g uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select es_admin() or exists (
    select 1 from gimnasio_admins where gimnasio_id = g and user_id = auth.uid());
$$;

-- ---------------------------------------------------------------------
-- 3. Perfiles (datos de salud: solo los ve su dueño)
-- ---------------------------------------------------------------------
create table perfiles (
  id uuid primary key references auth.users on delete cascade,
  alias text unique check (alias ~ '^[A-Za-z0-9_.ñÑ-]{3,20}$'),
  sexo sexo_t,
  fecha_nacimiento date,
  altura_cm numeric(5,1) check (altura_cm between 100 and 250),
  peso_kg numeric(5,1) check (peso_kg between 30 and 300),
  nivel nivel_t,
  objetivo objetivo_t,
  dias_entreno_semana smallint check (dias_entreno_semana between 1 and 7),
  objetivo_kcal integer check (objetivo_kcal between 1200 and 6000),   -- nunca objetivos peligrosamente bajos
  objetivo_proteina_g integer check (objetivo_proteina_g between 30 and 400),
  gimnasio_id uuid references gimnasios on delete set null,
  gimnasio_desde timestamptz,
  provincia_id smallint references provincias,
  visibilidad visibilidad_t not null default 'privado',
  consentimiento_salud_en timestamptz,  -- RGPD: consentimiento explícito
  terminos_aceptados_en timestamptz,
  registro_completo boolean not null default false,
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now()
);

-- Reglas de perfil: edad mínima 14 y 30 días de espera para cambiar de gimnasio
create or replace function validar_perfil() returns trigger
language plpgsql set search_path = public as $$
begin
  if new.fecha_nacimiento is not null
     and new.fecha_nacimiento > (current_date - interval '14 years') then
    raise exception 'Debes tener al menos 14 años para usar CASTA';
  end if;

  if tg_op = 'UPDATE' and new.gimnasio_id is distinct from old.gimnasio_id then
    -- Solo se entra a un gimnasio con su código (función unirse_gimnasio)
    if new.gimnasio_id is not null and coalesce(current_setting('casta.union_gimnasio', true), '') <> '1'
       and not es_admin() then
      raise exception 'Para unirte a un gimnasio usa su código o QR';
    end if;
    if old.gimnasio_id is not null and old.gimnasio_desde > now() - interval '30 days'
       and not es_admin() then
      raise exception 'Solo puedes cambiar de gimnasio cada 30 días';
    end if;
    new.gimnasio_desde := case when new.gimnasio_id is null then null else now() end;
  end if;

  new.actualizado_en := now();
  return new;
end $$;
create trigger perfiles_validar before insert or update on perfiles
  for each row execute function validar_perfil();

-- Al registrarse un usuario se le crea su perfil vacío automáticamente
create or replace function crear_perfil_nuevo_usuario() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into perfiles (id) values (new.id) on conflict do nothing;
  return new;
end $$;
create trigger al_crear_usuario after insert on auth.users
  for each row execute function crear_perfil_nuevo_usuario();

-- ---------------------------------------------------------------------
-- 4. Ejercicios (catálogo que gestiona el administrador)
-- ---------------------------------------------------------------------
create table ejercicios (
  id serial primary key,
  nombre text not null unique,
  grupo_muscular text not null,          -- pecho, espalda, piernas, hombros, brazos, core, gluteos
  musculos_secundarios text[] not null default '{}',
  tipo tipo_ejercicio_t not null,
  usa_peso_corporal boolean not null default false,  -- dominadas, fondos, muscle up: peso corporal + lastre
  es_test boolean not null default false,            -- forma parte del test inicial de fuerza
  activo boolean not null default true,
  orden smallint not null default 100
);

-- ---------------------------------------------------------------------
-- 5. Test inicial de fuerza (mejor serie reciente, 3 a 10 repeticiones)
-- ---------------------------------------------------------------------
create table tests_fuerza (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade default auth.uid(),
  ejercicio_id int not null references ejercicios,
  peso_kg numeric(6,2) not null check (peso_kg >= 0 and peso_kg <= 500),
  peso_corporal_kg numeric(5,1),
  repeticiones smallint not null check (repeticiones between 3 and 10),
  -- Fórmula de Epley: 1RM = carga × (1 + repeticiones / 30)
  rm_estimado numeric(7,2) generated always as
    ((peso_kg + coalesce(peso_corporal_kg, 0)) * (1 + repeticiones / 30.0)) stored,
  creado_en timestamptz not null default now()
);
create index on tests_fuerza (user_id);

-- ---------------------------------------------------------------------
-- 6. Entrenamientos y series
-- ---------------------------------------------------------------------
create table entrenamientos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade default auth.uid(),
  fecha date not null default current_date,
  duracion_min smallint check (duracion_min between 1 and 600),
  kcal_estimadas integer,   -- ESTIMACIÓN según ejercicio, duración y peso
  notas text,
  creado_en timestamptz not null default now()
);
create index on entrenamientos (user_id, fecha);

create table series (
  id uuid primary key default gen_random_uuid(),
  entrenamiento_id uuid not null references entrenamientos on delete cascade,
  user_id uuid not null references auth.users on delete cascade default auth.uid(),
  ejercicio_id int not null references ejercicios,
  orden smallint not null default 1,
  peso_kg numeric(6,2) not null default 0 check (peso_kg >= 0 and peso_kg <= 500), -- carga o lastre
  peso_corporal_kg numeric(5,1),   -- solo en ejercicios de peso corporal
  repeticiones smallint not null check (repeticiones between 1 and 100),
  rm_estimado numeric(7,2) generated always as
    ((peso_kg + coalesce(peso_corporal_kg, 0)) * (1 + repeticiones / 30.0)) stored,
  es_record boolean not null default false,
  marcada_revision boolean not null default false,  -- mejora sospechosa (> +10 % semanal)
  creado_en timestamptz not null default now()
);
create index on series (user_id, ejercicio_id);
create index on series (entrenamiento_id);

-- ---------------------------------------------------------------------
-- 7. Cuerpo, nutrición, actividad y sueño (privado)
-- ---------------------------------------------------------------------
create table medidas_corporales (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade default auth.uid(),
  fecha date not null default current_date,
  peso_kg numeric(5,1) check (peso_kg between 30 and 300),
  cintura_cm numeric(5,1), brazo_cm numeric(5,1), pecho_cm numeric(5,1),
  unique (user_id, fecha)
);

create table fotos_progreso (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade default auth.uid(),
  fecha date not null default current_date,
  ruta text not null,           -- archivo en el almacenamiento privado "fotos-progreso"
  creado_en timestamptz not null default now()
);

create table comidas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade default auth.uid(),
  fecha date not null default current_date,
  momento text check (momento in ('desayuno','almuerzo','comida','merienda','cena','otro')),
  descripcion text,
  kcal integer not null default 0 check (kcal between 0 and 10000),
  proteinas_g numeric(6,1) not null default 0,
  carbohidratos_g numeric(6,1) not null default 0,
  grasas_g numeric(6,1) not null default 0,
  creado_en timestamptz not null default now()
);
create index on comidas (user_id, fecha);

create table actividad_diaria (
  user_id uuid not null references auth.users on delete cascade default auth.uid(),
  fecha date not null default current_date,
  pasos integer check (pasos between 0 and 150000),
  kcal_quemadas_estimadas integer,   -- siempre ESTIMACIÓN en la web
  horas_sueno numeric(3,1) check (horas_sueno between 0 and 24),
  calidad_sueno smallint check (calidad_sueno between 1 and 5),
  origen text not null default 'manual',  -- manual, importado, apple_salud, health_connect
  primary key (user_id, fecha)
);

-- ---------------------------------------------------------------------
-- 8. Ligas con amigos
-- ---------------------------------------------------------------------
create table ligas (
  id uuid primary key default gen_random_uuid(),
  nombre text not null check (char_length(nombre) between 3 and 40),
  codigo text not null unique default upper(substr(md5(gen_random_uuid()::text), 1, 6)),
  creador_id uuid not null references auth.users on delete cascade default auth.uid(),
  max_miembros smallint not null default 12 check (max_miembros between 2 and 12),
  creado_en timestamptz not null default now()
);

create table miembros_liga (
  liga_id uuid references ligas on delete cascade,
  user_id uuid references auth.users on delete cascade,
  rol text not null default 'miembro' check (rol in ('creador','miembro')),
  unido_en timestamptz not null default now(),
  primary key (liga_id, user_id)
);
create index on miembros_liga (user_id);

create or replace function es_miembro_liga(l uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from miembros_liga where liga_id = l and user_id = auth.uid());
$$;

-- ¿Comparto alguna liga con este usuario?
create or replace function comparte_liga(otro uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from miembros_liga a join miembros_liga b on a.liga_id = b.liga_id
    where a.user_id = auth.uid() and b.user_id = otro);
$$;

-- El creador entra automáticamente como miembro
create or replace function liga_anadir_creador() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into miembros_liga (liga_id, user_id, rol) values (new.id, new.creador_id, 'creador');
  return new;
end $$;
create trigger ligas_creador after insert on ligas
  for each row execute function liga_anadir_creador();

create table temporadas (
  id uuid primary key default gen_random_uuid(),
  liga_id uuid not null references ligas on delete cascade,
  numero smallint not null,
  inicio date not null,
  fin date not null,   -- 4 semanas
  estado text not null default 'activa' check (estado in ('activa','cerrada')),
  unique (liga_id, numero)
);

create table medallas_temporada (
  temporada_id uuid references temporadas on delete cascade,
  user_id uuid references auth.users on delete cascade,
  tipo text check (tipo in ('oro','plata','bronce','mvp','mayor_progreso','mas_constante')),
  primary key (temporada_id, user_id, tipo)
);

-- Día comodín: uno por temporada y usuario
create table comodines (
  temporada_id uuid references temporadas on delete cascade,
  user_id uuid references auth.users on delete cascade default auth.uid(),
  fecha date not null,
  primary key (temporada_id, user_id)
);

create table feed_liga (
  id uuid primary key default gen_random_uuid(),
  liga_id uuid not null references ligas on delete cascade,
  user_id uuid not null references auth.users on delete cascade default auth.uid(),
  tipo text not null,   -- record, supera_record, medalla, racha...
  datos jsonb not null default '{}',
  creado_en timestamptz not null default now()
);
create index on feed_liga (liga_id, creado_en desc);

create table reacciones (
  feed_id uuid references feed_liga on delete cascade,
  user_id uuid references auth.users on delete cascade default auth.uid(),
  emoji text not null check (char_length(emoji) <= 8),
  creado_en timestamptz not null default now(),
  primary key (feed_id, user_id)
);

-- ---------------------------------------------------------------------
-- 9. Puntuaciones (las calcula el servidor; el usuario no puede escribirlas)
-- ---------------------------------------------------------------------
create table puntuaciones_semanales (
  user_id uuid references auth.users on delete cascade,
  semana_inicio date not null,   -- lunes
  progreso smallint not null default 0 check (progreso between 0 and 400),
  consistencia smallint not null default 0 check (consistencia between 0 and 300),
  nutricion smallint not null default 0 check (nutricion between 0 and 200),
  bonus smallint not null default 0 check (bonus between 0 and 100),
  total smallint generated always as (progreso + consistencia + nutricion + bonus) stored,
  desglose jsonb not null default '{}',   -- explicación transparente de los puntos
  fuerza_relativa numeric(7,2),           -- coeficiente tipo DOTS
  calculado_en timestamptz not null default now(),
  primary key (user_id, semana_inicio)
);

create table puntuaciones_gimnasio (
  gimnasio_id uuid references gimnasios on delete cascade,
  semana_inicio date not null,
  fuerza numeric(6,2) not null default 0,        -- 40 %
  progreso numeric(6,2) not null default 0,      -- 30 %
  participacion numeric(6,2) not null default 0, -- 30 %
  total numeric(6,2) not null default 0,
  usuarios_activos integer not null default 0,
  oficial boolean not null default false,        -- false = provisional (< 10 activos)
  primary key (gimnasio_id, semana_inicio)
);

-- ---------------------------------------------------------------------
-- 10. Logros
-- ---------------------------------------------------------------------
create table logros (
  id text primary key,
  nombre text not null,
  descripcion text not null,
  icono text
);
create table logros_usuario (
  user_id uuid references auth.users on delete cascade,
  logro_id text references logros on delete cascade,
  conseguido_en timestamptz not null default now(),
  primary key (user_id, logro_id)
);

-- ---------------------------------------------------------------------
-- 11. Vídeos (opcionales), reportes y notificaciones
-- ---------------------------------------------------------------------
create table videos_verificacion (
  id uuid primary key default gen_random_uuid(),
  serie_id uuid not null references series on delete cascade,
  user_id uuid not null references auth.users on delete cascade default auth.uid(),
  ruta text not null,   -- almacenamiento privado "videos" (máx. 30 s)
  duracion_s smallint check (duracion_s between 1 and 30),
  creado_en timestamptz not null default now()
);

create table reportes (
  id uuid primary key default gen_random_uuid(),
  reportado_por uuid not null references auth.users on delete cascade default auth.uid(),
  serie_id uuid not null references series on delete cascade,
  liga_id uuid references ligas on delete cascade,
  motivo text not null check (char_length(motivo) between 3 and 300),
  estado estado_revision_t not null default 'pendiente',
  revisado_por uuid references auth.users on delete set null,
  creado_en timestamptz not null default now()
);

create table notificaciones (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  tipo text not null,
  titulo text not null,
  cuerpo text,
  leida boolean not null default false,
  creado_en timestamptz not null default now()
);
create index on notificaciones (user_id, leida);

-- =====================================================================
-- SEGURIDAD POR FILAS (RLS): cada usuario solo ve lo que le corresponde
-- =====================================================================
alter table administradores enable row level security;
alter table provincias enable row level security;
alter table gimnasios enable row level security;
alter table gimnasio_codigos enable row level security;
alter table gimnasio_admins enable row level security;
alter table perfiles enable row level security;
alter table ejercicios enable row level security;
alter table tests_fuerza enable row level security;
alter table entrenamientos enable row level security;
alter table series enable row level security;
alter table medidas_corporales enable row level security;
alter table fotos_progreso enable row level security;
alter table comidas enable row level security;
alter table actividad_diaria enable row level security;
alter table ligas enable row level security;
alter table miembros_liga enable row level security;
alter table temporadas enable row level security;
alter table medallas_temporada enable row level security;
alter table comodines enable row level security;
alter table feed_liga enable row level security;
alter table reacciones enable row level security;
alter table puntuaciones_semanales enable row level security;
alter table puntuaciones_gimnasio enable row level security;
alter table logros enable row level security;
alter table logros_usuario enable row level security;
alter table videos_verificacion enable row level security;
alter table reportes enable row level security;
alter table notificaciones enable row level security;

-- Administradores: solo un admin ve la lista; nadie la modifica desde la app
create policy "admin ve admins" on administradores for select using (es_admin());

-- Catálogos públicos (provincias, gimnasios, ejercicios, logros, ranking de gimnasios)
create policy "todos leen provincias" on provincias for select using (true);
create policy "admin gestiona provincias" on provincias for all using (es_admin()) with check (es_admin());

create policy "todos leen gimnasios" on gimnasios for select using (true);
create policy "admin crea gimnasios" on gimnasios for insert with check (es_admin());
create policy "admin gimnasio edita" on gimnasios for update using (es_admin_gimnasio(id)) with check (es_admin_gimnasio(id));
create policy "admin borra gimnasios" on gimnasios for delete using (es_admin());

create policy "admin gimnasio ve codigo" on gimnasio_codigos for select using (es_admin_gimnasio(gimnasio_id));
create policy "admin gimnasio cambia codigo" on gimnasio_codigos for all
  using (es_admin_gimnasio(gimnasio_id)) with check (es_admin_gimnasio(gimnasio_id));

create policy "ver admins de gimnasio" on gimnasio_admins for select using (user_id = auth.uid() or es_admin());
create policy "admin asigna admins de gimnasio" on gimnasio_admins for all using (es_admin()) with check (es_admin());

create policy "logueados leen ejercicios" on ejercicios for select to authenticated using (true);
create policy "admin gestiona ejercicios" on ejercicios for all using (es_admin()) with check (es_admin());

create policy "logueados leen logros" on logros for select to authenticated using (true);
create policy "admin gestiona logros" on logros for all using (es_admin()) with check (es_admin());

create policy "todos leen ranking gimnasios" on puntuaciones_gimnasio for select using (true);

-- Perfil: solo el dueño (son datos de salud)
create policy "veo mi perfil" on perfiles for select using (id = auth.uid());
create policy "edito mi perfil" on perfiles for update using (id = auth.uid()) with check (id = auth.uid());

-- Datos personales: solo el dueño puede verlos y modificarlos
create policy "mis tests" on tests_fuerza for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "mis entrenos" on entrenamientos for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "mis series" on series for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "mis medidas" on medidas_corporales for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "mis fotos" on fotos_progreso for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "mis comidas" on comidas for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "mi actividad" on actividad_diaria for all using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "mis logros" on logros_usuario for select using (user_id = auth.uid() or comparte_liga(user_id));
create policy "mis notificaciones" on notificaciones for select using (user_id = auth.uid());
create policy "marco notificaciones leidas" on notificaciones for update using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Ligas: solo las ven sus miembros. Para unirse se usa la función unirse_liga(código).
create policy "miembros ven su liga" on ligas for select using (es_miembro_liga(id) or creador_id = auth.uid());
create policy "crear liga" on ligas for insert with check (creador_id = auth.uid());
create policy "creador edita liga" on ligas for update using (creador_id = auth.uid()) with check (creador_id = auth.uid());
create policy "creador borra liga" on ligas for delete using (creador_id = auth.uid());

create policy "miembros ven miembros" on miembros_liga for select using (es_miembro_liga(liga_id));
create policy "salir o expulsar" on miembros_liga for delete using (
  user_id = auth.uid() or exists (select 1 from ligas where id = liga_id and creador_id = auth.uid()));

create policy "miembros ven temporadas" on temporadas for select using (es_miembro_liga(liga_id));
create policy "miembros ven medallas" on medallas_temporada for select using (
  exists (select 1 from temporadas t where t.id = temporada_id and es_miembro_liga(t.liga_id)));
create policy "mi comodin" on comodines for select using (user_id = auth.uid() or comparte_liga(user_id));
create policy "uso mi comodin" on comodines for insert with check (
  user_id = auth.uid() and exists (select 1 from temporadas t where t.id = temporada_id and es_miembro_liga(t.liga_id)));

create policy "miembros ven feed" on feed_liga for select using (es_miembro_liga(liga_id));
create policy "publico en mi liga" on feed_liga for insert with check (user_id = auth.uid() and es_miembro_liga(liga_id));

create policy "miembros ven reacciones" on reacciones for select using (
  exists (select 1 from feed_liga f where f.id = feed_id and es_miembro_liga(f.liga_id)));
create policy "reacciono" on reacciones for insert with check (
  user_id = auth.uid() and exists (select 1 from feed_liga f where f.id = feed_id and es_miembro_liga(f.liga_id)));
create policy "quito mi reaccion" on reacciones for delete using (user_id = auth.uid());

-- Puntuaciones: las mías y las de mis compañeros de liga (solo lectura)
create policy "veo puntuaciones de mis ligas" on puntuaciones_semanales for select using (
  user_id = auth.uid() or comparte_liga(user_id));

-- Vídeos: los míos y los de mis compañeros de liga
create policy "veo videos" on videos_verificacion for select using (user_id = auth.uid() or comparte_liga(user_id) or es_admin());
create policy "subo mis videos" on videos_verificacion for insert with check (user_id = auth.uid());
create policy "borro mis videos" on videos_verificacion for delete using (user_id = auth.uid());

-- Reportes: el autor, el creador de la liga y el administrador
create policy "reporto" on reportes for insert with check (reportado_por = auth.uid());
create policy "veo reportes" on reportes for select using (
  reportado_por = auth.uid() or es_admin()
  or exists (select 1 from ligas l where l.id = liga_id and l.creador_id = auth.uid()));
create policy "reviso reportes" on reportes for update using (
  es_admin() or exists (select 1 from ligas l where l.id = liga_id and l.creador_id = auth.uid()));

-- =====================================================================
-- VISTA PÚBLICA de perfiles: solo alias (nunca peso, altura ni edad)
-- =====================================================================
create view perfiles_publicos with (security_barrier) as
  select id, alias, nivel, gimnasio_id, provincia_id
  from perfiles
  where id = auth.uid() or comparte_liga(id) or visibilidad = 'alias';
grant select on perfiles_publicos to authenticated;
revoke select on perfiles_publicos from anon;

-- =====================================================================
-- FUNCIONES que la app llama (con sus comprobaciones de seguridad)
-- =====================================================================

-- Unirse a una liga con su código
create or replace function unirse_liga(p_codigo text) returns uuid
language plpgsql security definer set search_path = public as $$
declare v_liga ligas;
begin
  if auth.uid() is null then raise exception 'Inicia sesión primero'; end if;
  select * into v_liga from ligas where codigo = upper(trim(p_codigo));
  if not found then raise exception 'Código de liga no válido'; end if;
  if (select count(*) from miembros_liga where liga_id = v_liga.id) >= v_liga.max_miembros then
    raise exception 'La liga está completa';
  end if;
  insert into miembros_liga (liga_id, user_id) values (v_liga.id, auth.uid()) on conflict do nothing;
  return v_liga.id;
end $$;

-- Unirse a un gimnasio con su código o QR
create or replace function unirse_gimnasio(p_codigo text) returns uuid
language plpgsql security definer set search_path = public as $$
declare v_gim uuid;
begin
  if auth.uid() is null then raise exception 'Inicia sesión primero'; end if;
  select gimnasio_id into v_gim from gimnasio_codigos where codigo = upper(trim(p_codigo));
  if v_gim is null then raise exception 'Código de gimnasio no válido'; end if;
  perform set_config('casta.union_gimnasio', '1', true);
  update perfiles set gimnasio_id = v_gim,
    provincia_id = (select provincia_id from gimnasios where id = v_gim)
  where id = auth.uid();
  perform set_config('casta.union_gimnasio', '', true);
  return v_gim;
end $$;

-- Estado de cada provincia: "en desbloqueo" (x de 5) o "activa"
create view provincias_estado with (security_invoker) as
  select p.id, p.nombre, p.slug, p.orden,
         count(g.id) filter (where g.activo) as gimnasios,
         case when count(g.id) filter (where g.activo) >= 5 then 'activa' else 'en_desbloqueo' end as estado
  from provincias p left join gimnasios g on g.provincia_id = p.id
  group by p.id;
grant select on provincias_estado to anon, authenticated;

-- =====================================================================
-- ALMACENAMIENTO de archivos (fotos privadas, vídeos, logos)
-- =====================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types) values
  ('fotos-progreso', 'fotos-progreso', false, 5242880, array['image/jpeg','image/png','image/webp']),
  ('videos', 'videos', false, 52428800, array['video/mp4','video/quicktime','video/webm']),
  ('logos', 'logos', true, 2097152, array['image/jpeg','image/png','image/webp','image/svg+xml'])
on conflict (id) do nothing;

-- Cada usuario solo toca su carpeta (la carpeta se llama como su id)
create policy "mis fotos privadas" on storage.objects for all to authenticated
  using (bucket_id = 'fotos-progreso' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'fotos-progreso' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "mis videos" on storage.objects for all to authenticated
  using (bucket_id = 'videos' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'videos' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "videos de mis ligas" on storage.objects for select to authenticated
  using (bucket_id = 'videos' and comparte_liga(((storage.foldername(name))[1])::uuid));
create policy "logos publicos" on storage.objects for select using (bucket_id = 'logos');
create policy "admin sube logos" on storage.objects for insert to authenticated
  with check (bucket_id = 'logos' and es_admin());
