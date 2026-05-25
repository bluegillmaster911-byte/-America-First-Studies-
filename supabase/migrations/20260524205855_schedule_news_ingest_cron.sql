/*
  # Schedule news-ingest Edge Function via pg_cron

  Runs the news-ingest Edge Function 3 times daily:
  - 5:00 AM UTC
  - 12:00 PM UTC
  - 9:00 PM UTC (21:00)

  Uses pg_cron extension to invoke the Edge Function via net.http_post.
*/

-- Enable required extensions
CREATE EXTENSION IF NOT EXISTS pg_cron;
CREATE EXTENSION IF NOT EXISTS pg_net;

-- Remove any existing schedules for this job
SELECT cron.unschedule(jobid)
FROM cron.job
WHERE jobname IN ('news-ingest-5am', 'news-ingest-noon', 'news-ingest-9pm');

-- Schedule 5:00 AM UTC
SELECT cron.schedule(
  'news-ingest-5am',
  '0 5 * * *',
  $$
  SELECT net.http_post(
    url := current_setting('app.supabase_url') || '/functions/v1/news-ingest',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || current_setting('app.supabase_service_role_key')
    ),
    body := '{}'::jsonb
  );
  $$
);

-- Schedule 12:00 PM UTC
SELECT cron.schedule(
  'news-ingest-noon',
  '0 12 * * *',
  $$
  SELECT net.http_post(
    url := current_setting('app.supabase_url') || '/functions/v1/news-ingest',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || current_setting('app.supabase_service_role_key')
    ),
    body := '{}'::jsonb
  );
  $$
);

-- Schedule 9:00 PM UTC (21:00)
SELECT cron.schedule(
  'news-ingest-9pm',
  '0 21 * * *',
  $$
  SELECT net.http_post(
    url := current_setting('app.supabase_url') || '/functions/v1/news-ingest',
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || current_setting('app.supabase_service_role_key')
    ),
    body := '{}'::jsonb
  );
  $$
);
