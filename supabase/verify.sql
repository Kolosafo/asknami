-- Run as the Supabase postgres administrator after schema.sql.
-- Returns readiness booleans only; no questions, contact details, secrets or media.
select
  to_regclass('public.asknami_state') is not null as state_table_exists,
  (select relrowsecurity and relforcerowsecurity from pg_catalog.pg_class
    where oid = 'public.asknami_state'::regclass) as state_rls_enabled,
  not has_table_privilege('anon', 'public.asknami_state', 'select,insert,update,delete') as anonymous_state_access_blocked,
  not has_table_privilege('authenticated', 'public.asknami_state', 'select,insert,update,delete') as authenticated_state_access_blocked,
  (has_table_privilege('service_role', 'public.asknami_state', 'select')
    and has_table_privilege('service_role', 'public.asknami_state', 'insert')
    and has_table_privilege('service_role', 'public.asknami_state', 'update')
    and has_table_privilege('service_role', 'public.asknami_state', 'delete')) as server_state_access,
  exists (select 1 from pg_catalog.pg_trigger
    where tgrelid = 'public.asknami_state'::regclass and tgname = 'asknami_check_state_update'
      and tgenabled = 'O') as revision_validation_trigger_enabled,
  not has_schema_privilege('service_role', 'asknami_private', 'usage') as validation_schema_hidden,
  (select count(*) = 4 from pg_catalog.pg_class c join pg_catalog.pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind = 'v'
      and c.relname in ('asknami_questions','asknami_answers','asknami_suggestions','asknami_reports')
      and c.reloptions @> array['security_invoker=true','security_barrier=true']
      and has_table_privilege('service_role', c.oid, 'select')
      and not has_table_privilege('anon', c.oid, 'select')
      and not has_table_privilege('authenticated', c.oid, 'select')) as private_review_views_ready,
  exists (select 1 from storage.buckets where id = 'asknami-videos'
    and public = false and file_size_limit = 52428800
    and allowed_mime_types = array['video/mp4','video/quicktime','video/webm','video/3gpp']) as private_video_bucket_ready,
  exists (select 1 from pg_catalog.pg_policies where schemaname = 'storage'
    and tablename = 'objects' and policyname = 'asknami_videos_server_only'
    and permissive = 'RESTRICTIVE') as video_deny_guard_present;
