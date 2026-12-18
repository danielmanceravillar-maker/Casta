-- =====================================================================
-- CASTA · Reloj de recordatorios: cada 15 minutos llama a la función
-- "enviar-recordatorios" con la clave secreta guardada en Vault (casta_cron).
-- =====================================================================
create extension if not exists pg_cron;
create extension if not exists pg_net schema extensions;

select cron.unschedule(jobid) from cron.job where jobname = 'casta-recordatorios';
select cron.schedule(
  'casta-recordatorios',
  '*/15 * * * *',
  $$
  select net.http_post(
    url := 'https://nzocuxienhhuascaziel.supabase.co/functions/v1/enviar-recordatorios',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'casta_cron')
    ),
    body := '{}'::jsonb,
    timeout_milliseconds := 30000
  );
  $$
);
