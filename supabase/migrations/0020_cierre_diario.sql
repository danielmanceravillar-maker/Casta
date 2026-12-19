-- =====================================================================
-- CASTA · Fase 12 · Parte 1: puntos y temporadas automáticos
-- cerrar_temporadas_vencidas(): cierra (medallas) las temporadas activas ya terminadas
-- y abre la siguiente en cada liga. Solo la puede ejecutar el servidor (service_role).
-- Reloj diario 03:15 UTC que llama a la función "cierre-diario" con la clave de Vault.
-- =====================================================================
create or replace function cerrar_temporadas_vencidas() returns integer
language plpgsql security definer set search_path = public as $$
declare t temporadas; v_n int := 0; v_liga uuid; v_num int; v_inicio date;
begin
  for t in select * from temporadas where estado = 'activa' and fin < hoy_es() order by fin loop
    perform cerrar_temporada(t.id);
    v_n := v_n + 1;
  end loop;

  -- Cada liga sin temporada activa empieza la siguiente este lunes (igual que asegurar_temporada)
  v_inicio := date_trunc('week', hoy_es())::date;
  for v_liga in select l.id from ligas l where not exists (select 1 from temporadas x where x.liga_id = l.id and x.estado = 'activa') loop
    select coalesce(max(numero), 0) + 1 into v_num from temporadas where liga_id = v_liga;
    insert into temporadas (liga_id, numero, inicio, fin) values (v_liga, v_num, v_inicio, v_inicio + 27);
  end loop;
  return v_n;
end $$;
revoke execute on function cerrar_temporadas_vencidas() from public, anon, authenticated;
grant execute on function cerrar_temporadas_vencidas() to service_role;

-- Reloj diario
select cron.unschedule(jobid) from cron.job where jobname = 'casta-cierre-diario';
select cron.schedule(
  'casta-cierre-diario',
  '15 3 * * *',
  $$
  select net.http_post(
    url := 'https://nzocuxienhhuascaziel.supabase.co/functions/v1/cierre-diario',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'casta_cron')
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 120000
  );
  $$
);
