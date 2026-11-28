-- Ask Nami / asknami.com. Apply as the project's postgres administrator.
-- Shares a Supabase project with Nami2027; only asknami_* objects are managed here.
-- The app initializes the single state row with its published seed answers.
-- Application writes compare the previous revision and retry conflicts.

begin;

create schema if not exists asknami_private authorization postgres;
alter schema asknami_private owner to postgres;
revoke all on schema asknami_private from public, anon, authenticated, service_role;

create table if not exists public.asknami_state (
  id text primary key default 'main' check (id = 'main'),
  revision bigint not null default 0 check (revision between 0 and 9007199254740991),
  data jsonb not null,
  updated_at timestamptz not null default now(),
  constraint asknami_state_envelope check (
    coalesce(jsonb_typeof(data) = 'object'
      and data ?& array['version','next_answer_id','next_id','answers','questions','suggestions','reports','quota','votes','salt']
      and data->'version' = '1'::jsonb
      and jsonb_typeof(data->'next_answer_id') = 'number'
      and data->>'next_answer_id' ~ '^[1-9][0-9]{0,15}$'
      and (data->>'next_answer_id')::numeric <= 9007199254740991
      and jsonb_typeof(data->'next_id') = 'number'
      and data->>'next_id' ~ '^[1-9][0-9]{0,15}$'
      and (data->>'next_id')::numeric <= 9007199254740991
      and jsonb_typeof(data->'answers') = 'array'
      and jsonb_typeof(data->'questions') = 'array'
      and jsonb_typeof(data->'suggestions') = 'array'
      and jsonb_typeof(data->'reports') = 'array'
      and jsonb_typeof(data->'quota') = 'object'
      and jsonb_typeof(data->'votes') = 'object'
      and jsonb_typeof(data->'salt') = 'string'
      and data->>'salt' ~ '^[a-f0-9]{32}$', false)
  )
);
alter table public.asknami_state owner to postgres;
lock table public.asknami_state in share row exclusive mode;

-- This function has no SQL/RPC entry point. It validates server-written state
-- before query views can cast fields and ensures stale revisions cannot overwrite data.
create or replace function asknami_private.check_state_update()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  collection text;
  entry jsonb;
  field text;
  strings text[];
  identifiers text[];
  seen text[];
  numeric_value numeric;
begin
  if tg_op = 'INSERT' then
    if new.revision <> 0 then
      raise exception using errcode = '23514', message = 'Ask Nami state must start at revision zero.';
    end if;
  elsif new.id is distinct from old.id or new.revision <> old.revision + 1 then
    raise exception using errcode = '23514', message = 'Ask Nami state updates require the next revision.';
  end if;

  -- Guard collection iteration before PostgreSQL checks the full envelope constraint.
  if jsonb_typeof(new.data) is distinct from 'object' then
    raise exception using errcode = '23514', message = 'Invalid Ask Nami state.';
  end if;
  foreach collection in array array['answers','questions','suggestions','reports'] loop
    if jsonb_typeof(new.data->collection) is distinct from 'array' then
      raise exception using errcode = '23514', message = 'Invalid Ask Nami state collection.';
    end if;
    seen := array[]::text[];
    for entry in select value from jsonb_array_elements(new.data->collection) loop
      if jsonb_typeof(entry) is distinct from 'object' then
        raise exception using errcode = '23514', message = 'Invalid Ask Nami record.';
      end if;
      strings := case collection
        when 'answers' then array['question','answer','lang','topic','source','created_at']
        when 'questions' then array['ref','question','lang','kind','status','topic','contact_email','contact_whatsapp','created_at','answered_at']
        when 'suggestions' then array['text','topic','lang','created_at']
        else array['ref','reason','note','created_at'] end;
      foreach field in array strings loop
        if jsonb_typeof(entry->field) is distinct from 'string' then
          raise exception using errcode = '23514', message = 'Invalid Ask Nami text field.';
        end if;
      end loop;
      if collection <> 'questions' then
        if jsonb_typeof(entry->'id') is distinct from 'number'
          or not coalesce(entry->>'id' ~ '^[1-9][0-9]{0,15}$', false) then
          raise exception using errcode = '23514', message = 'Invalid Ask Nami record number.';
        end if;
        numeric_value := (entry->>'id')::numeric;
        if numeric_value > 9007199254740991
          or numeric_value >= (new.data->>case when collection = 'answers' then 'next_answer_id' else 'next_id' end)::numeric then
          raise exception using errcode = '23514', message = 'Invalid Ask Nami record counter.';
        end if;
        identifiers := array[entry->>'id'];
      else
        if not coalesce(entry->>'ref' ~ '^NM-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{6}$', false) then
          raise exception using errcode = '23514', message = 'Invalid Ask Nami question reference.';
        end if;
        identifiers := array[entry->>'ref'];
      end if;
      if seen && identifiers then
        raise exception using errcode = '23514', message = 'Duplicate Ask Nami record identity.';
      end if;
      seen := seen || identifiers;
      if collection in ('answers','questions','suggestions') and entry->>'lang' not in ('en','ha') then
        raise exception using errcode = '23514', message = 'Invalid Ask Nami language.';
      end if;
      if collection in ('questions','reports') then
        if not entry ? 'answer_id' or (entry->'answer_id' <> 'null'::jsonb
          and (jsonb_typeof(entry->'answer_id') <> 'number'
            or not coalesce(entry->>'answer_id' ~ '^[1-9][0-9]{0,15}$', false)
            or (entry->>'answer_id')::numeric > 9007199254740991)) then
          raise exception using errcode = '23514', message = 'Invalid Ask Nami answer reference.';
        end if;
      end if;
      if collection = 'answers' then
        if entry->>'source' not in ('official','bank','generated')
          or jsonb_typeof(entry->'published') is distinct from 'boolean'
          or jsonb_typeof(entry->'citations') is distinct from 'array' then
          raise exception using errcode = '23514', message = 'Invalid Ask Nami answer.';
        end if;
        if exists (select 1 from jsonb_array_elements(entry->'citations') c where jsonb_typeof(c) <> 'string') then
          raise exception using errcode = '23514', message = 'Invalid Ask Nami citation.';
        end if;
        foreach field in array array['up','down'] loop
          if jsonb_typeof(entry->field) is distinct from 'number'
            or not coalesce(entry->>field ~ '^(0|[1-9][0-9]{0,15})$', false)
            or (entry->>field)::numeric > 9007199254740991 then
            raise exception using errcode = '23514', message = 'Invalid Ask Nami feedback count.';
          end if;
        end loop;
      elsif collection = 'questions' then
        if entry->>'kind' not in ('bank','generated','refused','personal','declined','unavailable','video')
          or entry->>'status' not in ('answered_auto','pending','answered','closed','declined')
          or jsonb_typeof(entry->'latency_ms') is distinct from 'number'
          or not coalesce(entry->>'latency_ms' ~ '^(0|[1-9][0-9]{0,15})$', false) then
          raise exception using errcode = '23514', message = 'Invalid Ask Nami question.';
        end if;
        if entry ? 'video' and entry->'video' <> 'null'::jsonb then
          if jsonb_typeof(entry->'video') is distinct from 'object'
            or not coalesce(entry->'video'->>'file' ~ '^[0-9a-f-]{36}\.(mp4|mov|webm|3gp)$', false)
            or jsonb_typeof(entry->'video'->'mime') is distinct from 'string'
            or entry->'video'->>'mime' not in ('video/mp4','video/quicktime','video/webm','video/3gpp')
            or jsonb_typeof(entry->'video'->'bytes') is distinct from 'number'
            or not coalesce(entry->'video'->>'bytes' ~ '^[1-9][0-9]{0,15}$', false)
            or jsonb_typeof(entry->'video'->'seconds') is distinct from 'number'
            or (entry->'video'->>'seconds')::numeric < 0 then
            raise exception using errcode = '23514', message = 'Invalid Ask Nami video metadata.';
          end if;
        end if;
      elsif collection = 'reports' and jsonb_typeof(entry->'resolved') is distinct from 'boolean' then
        raise exception using errcode = '23514', message = 'Invalid Ask Nami report.';
      end if;
    end loop;
  end loop;
  if exists (
    select 1 from (
      select value->>'id' as id from jsonb_array_elements(new.data->'suggestions')
      union all
      select value->>'id' as id from jsonb_array_elements(new.data->'reports')
    ) records group by id having count(*) > 1
  ) then
    raise exception using errcode = '23514', message = 'Duplicate Ask Nami shared record number.';
  end if;
  new.updated_at := now();
  return new;
end;
$$;
alter function asknami_private.check_state_update() owner to postgres;
revoke all on function asknami_private.check_state_update() from public, anon, authenticated, service_role;
drop trigger if exists asknami_check_state_update on public.asknami_state;
create trigger asknami_check_state_update before insert or update on public.asknami_state
  for each row execute function asknami_private.check_state_update();

alter table public.asknami_state enable row level security;
alter table public.asknami_state force row level security;
revoke all on table public.asknami_state from public, anon, authenticated, service_role;
grant usage on schema public to service_role;
grant select, insert, update, delete on table public.asknami_state to service_role;

-- Private row views make each form submission convenient to review in the dashboard.
-- Invoker security keeps the underlying state table's grants and RLS in effect.
create or replace view public.asknami_questions with (security_invoker = true, security_barrier = true) as
select q->>'ref' as ref, q->>'question' as question, q->>'lang' as lang,
  q->>'kind' as kind, q->>'status' as status, (q->>'answer_id')::bigint as answer_id,
  q->>'topic' as topic, q->>'contact_email' as contact_email,
  q->>'contact_whatsapp' as contact_whatsapp, q->>'created_at' as created_at,
  q->>'answered_at' as answered_at, (q->>'latency_ms')::bigint as latency_ms, q->'video' as video
from public.asknami_state s cross join lateral jsonb_array_elements(s.data->'questions') q
where s.id = 'main';
create or replace view public.asknami_answers with (security_invoker = true, security_barrier = true) as
select (a->>'id')::bigint as id, a->>'question' as question, a->>'answer' as answer,
  a->>'lang' as lang, a->>'topic' as topic, a->'citations' as citations,
  a->>'source' as source, (a->>'published')::boolean as published,
  a->>'created_at' as created_at, (a->>'up')::bigint as up, (a->>'down')::bigint as down
from public.asknami_state s cross join lateral jsonb_array_elements(s.data->'answers') a
where s.id = 'main';
create or replace view public.asknami_suggestions with (security_invoker = true, security_barrier = true) as
select (x->>'id')::bigint as id, x->>'text' as text, x->>'topic' as topic,
  x->>'lang' as lang, x->>'created_at' as created_at
from public.asknami_state s cross join lateral jsonb_array_elements(s.data->'suggestions') x
where s.id = 'main';
create or replace view public.asknami_reports with (security_invoker = true, security_barrier = true) as
select (r->>'id')::bigint as id, r->>'ref' as ref, (r->>'answer_id')::bigint as answer_id,
  r->>'reason' as reason, r->>'note' as note, r->>'created_at' as created_at,
  (r->>'resolved')::boolean as resolved
from public.asknami_state s cross join lateral jsonb_array_elements(s.data->'reports') r
where s.id = 'main';
alter view public.asknami_questions owner to postgres;
alter view public.asknami_answers owner to postgres;
alter view public.asknami_suggestions owner to postgres;
alter view public.asknami_reports owner to postgres;
revoke all on table public.asknami_questions, public.asknami_answers, public.asknami_suggestions, public.asknami_reports
  from public, anon, authenticated, service_role;
grant select on table public.asknami_questions, public.asknami_answers, public.asknami_suggestions, public.asknami_reports to service_role;

comment on table public.asknami_state is 'Private Ask Nami state. Writes require a matching revision; server service role only.';

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('asknami-videos', 'asknami-videos', false, 52428800,
  array['video/mp4','video/quicktime','video/webm','video/3gpp'])
on conflict (id) do update set public = false,
  file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;
drop policy if exists asknami_videos_server_only on storage.objects;
create policy asknami_videos_server_only on storage.objects
  as restrictive for all to anon, authenticated
  using (bucket_id <> 'asknami-videos') with check (bucket_id <> 'asknami-videos');

-- Make the new table and views visible to the Data API immediately.
notify pgrst, 'reload schema';

commit;
