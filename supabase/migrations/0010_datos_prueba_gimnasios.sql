-- =====================================================================
-- CASTA · DATOS DE PRUEBA de la liga de gimnasios (Sevilla y Cádiz)
-- Gimnasios y atletas FICTICIOS para ver la sección funcionando.
-- Todo va marcado con es_prueba = true y se borra con el botón
-- "Borrar datos de prueba" del panel (función borrar_datos_prueba()).
-- Los atletas de prueba no pueden iniciar sesión (no tienen contraseña).
-- =====================================================================
do $$
declare
  gyms text[][] := array[
    ['Forja Gym Triana', 'Calle Pagés del Corro, Triana', '18', '0.92'],
    ['Atlas Nervión', 'Av. Eduardo Dato, Nervión', '16', '0.85'],
    ['Bastión Fitness Los Remedios', 'Calle Asunción, Los Remedios', '14', '0.80'],
    ['Olimpo Training Alameda', 'Alameda de Hércules', '13', '0.88'],
    ['Titán Club Sevilla Este', 'Av. de las Ciencias, Sevilla Este', '12', '0.62'],
    ['Hércules Box Macarena', 'Calle San Luis, Macarena', '8', '0.90']];
  nombres_h text[] := array['Alvaro','Pablo','Javi','Sergio','Manu','Dani','Carlos','Rafa','Antonio','Jose','Fran','Curro','Miguel','Adrian','Ivan','Ruben','Hugo','Mario','Diego','Alex','Nacho','Juanma','Paco','Raul','Victor','Marcos','Jesus','Kike'];
  nombres_m text[] := array['Lucia','Marta','Carmen','Laura','Paula','Rocio','Elena','Sara','Ana','Irene','Alba','Cristina','Nerea','Julia','Maria','Ines','Claudia','Andrea','Noelia','Esther'];
  ej int[] := array[1, 2, 3, 4, 6];
  ratio_h numeric[] := array[1.45, 1.05, 1.75, 0.68, 0.95];  -- 1RM / peso corporal medio (hombre intermedio)
  hoy date := hoy_es();
  lunes date := date_trunc('week', hoy_es())::date;
  g uuid; u uuid; e uuid; n int := 0; i int; k int; w int; d int; s int; dia int; j int;
  v_sexo text; v_peso numeric; v_nivel text; v_dias int; constancia numeric; crece numeric; factor numeric;
  v_base numeric[]; rm numeric; reps int; carga numeric; v_fecha date; usados int[]; v_publico boolean; activo_semana boolean;
begin
  if exists (select 1 from gimnasios where es_prueba) then
    raise notice 'Los datos de prueba ya existen'; return;
  end if;
  perform setseed(0.4242);
  perform set_config('casta.union_gimnasio', '1', true);

  -- Dos gimnasios en Cádiz para ver una provincia "En desbloqueo" (2 de 5)
  insert into gimnasios (nombre, provincia_id, direccion, es_prueba) values
    ('Marea Fitness Cádiz', 11, 'Paseo Marítimo, Cádiz', true),
    ('Faro Gym San Fernando', 11, 'Calle Real, San Fernando', true);

  for i in 1 .. array_length(gyms, 1) loop
    insert into gimnasios (nombre, provincia_id, direccion, descripcion, es_prueba)
      values (gyms[i][1], 41, gyms[i][2], 'Gimnasio de prueba para ver la liga funcionando.', true) returning id into g;

    for k in 1 .. gyms[i][3]::int loop
      n := n + 1;
      u := gen_random_uuid();
      v_sexo := case when random() < 0.62 then 'hombre' else 'mujer' end;
      v_peso := round((case when v_sexo = 'hombre' then 66 + random() * 28 else 52 + random() * 20 end)::numeric, 1);
      v_nivel := (array['principiante','intermedio','intermedio','avanzado'])[1 + floor(random() * 4)::int];
      v_dias := 3 + floor(random() * 3)::int;
      constancia := least(1, gyms[i][4]::numeric + (random() - 0.5) * 0.3);
      crece := case v_nivel when 'principiante' then 0.015 + random() * 0.015 when 'intermedio' then 0.006 + random() * 0.008 else 0.002 + random() * 0.005 end;
      factor := (case v_nivel when 'principiante' then 0.75 when 'intermedio' then 1.0 else 1.25 end) * (0.85 + random() * 0.3)
                * (case when v_sexo = 'mujer' then 0.64 else 1 end);
      v_publico := random() > 0.1;

      insert into auth.users (instance_id, id, aud, role, email, encrypted_password, email_confirmed_at, raw_app_meta_data, raw_user_meta_data,
                              created_at, updated_at, confirmation_token, recovery_token, email_change_token_new, email_change)
      values ('00000000-0000-0000-0000-000000000000', u, 'authenticated', 'authenticated', 'prueba-' || n || '@casta.test', '', now(),
              '{"provider":"email","providers":["email"]}', '{"prueba":true}', now() - interval '60 days', now(), '', '', '', '');
      insert into perfiles (id) values (u) on conflict do nothing;
      update perfiles set
        alias = (case when v_sexo = 'hombre' then nombres_h[1 + floor(random() * array_length(nombres_h, 1))::int]
                      else nombres_m[1 + floor(random() * array_length(nombres_m, 1))::int] end) || '_' || n,
        sexo = v_sexo::sexo_t, fecha_nacimiento = hoy - ((18 + floor(random() * 22)::int) * 365), altura_cm = case when v_sexo = 'hombre' then 170 + floor(random() * 18) else 158 + floor(random() * 15) end,
        peso_kg = v_peso, nivel = v_nivel::nivel_t, objetivo = (array['ganar_musculo','mantenimiento','perder_grasa'])[1 + floor(random() * 3)::int]::objetivo_t,
        dias_entreno_semana = v_dias, objetivo_kcal = case when v_sexo = 'hombre' then 2300 + floor(random() * 6) * 100 else 1800 + floor(random() * 5) * 100 end,
        objetivo_proteina_g = round(v_peso * 1.8), visibilidad = (case when v_publico then 'alias' else 'privado' end)::visibilidad_t,
        consentimiento_salud_en = now(), terminos_aceptados_en = now(), registro_completo = true, es_prueba = true,
        gimnasio_id = g, provincia_id = 41
      where id = u;
      update perfiles set gimnasio_desde = now() - ((10 + floor(random() * 80)::int) || ' days')::interval where id = u;

      -- Línea base: test de fuerza hace 6 semanas
      v_base := array[]::numeric[];
      for s in 1 .. 5 loop
        v_base := v_base || round(v_peso * ratio_h[s] * factor, 1);
        insert into tests_fuerza (user_id, ejercicio_id, peso_kg, repeticiones, creado_en)
        values (u, ej[s], round(v_base[s] / (1 + 6 / 30.0) / 2.5) * 2.5, 6, now() - interval '42 days');
      end loop;

      -- 6 semanas de entrenos (la actual solo hasta hoy)
      for w in reverse 5 .. 0 loop
        usados := array[]::int[];
        activo_semana := w > 0 or random() < constancia;
        for d in 1 .. v_dias loop
          continue when random() > constancia;
          dia := floor(random() * 7)::int;
          continue when dia = any(usados);
          v_fecha := lunes - w * 7 + dia;
          continue when v_fecha > hoy or (w = 0 and not activo_semana);
          usados := usados || dia;
          insert into entrenamientos (user_id, fecha, duracion_min, kcal_estimadas, creado_en)
            values (u, v_fecha, 50 + floor(random() * 40)::int, 300 + floor(random() * 250)::int, v_fecha + time '19:00') returning id into e;
          for s in 1 .. 5 loop
            continue when random() < 0.35;   -- no todos los ejercicios cada día
            rm := v_base[s] * power(1 + crece, 6 - w) * (0.97 + random() * 0.04);
            for j in 1 .. 3 loop
              reps := 5 + floor(random() * 4)::int;
              carga := greatest(2.5, floor(rm / (1 + reps / 30.0) / 2.5) * 2.5);
              insert into series (entrenamiento_id, user_id, ejercicio_id, orden, peso_kg, repeticiones, creado_en)
                values (e, u, ej[s], j, carga, reps, v_fecha + time '19:00' + j * interval '3 minutes');
            end loop;
          end loop;
        end loop;
      end loop;
    end loop;
  end loop;
  raise notice 'Creados % atletas de prueba', n;
end $$;
