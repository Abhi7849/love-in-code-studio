-- v116 hardening. Run AFTER 202612180001_init.sql in Supabase SQL editor.
-- Code works without this; DB-level guards are defence-in-depth.
-- NOT VALID constraints: existing rows par turant fail nahi hoga;
-- naye/updated rows par lagu. Baad me VALIDATE CONSTRAINT alag se.

-- Lyrics cross-user guard at DB level: (project_id, user_id) composite FK.
alter table public.projects drop constraint if exists projects_id_user_unique;
alter table public.projects add constraint projects_id_user_unique unique (id, user_id);
alter table public.lyrics drop constraint if exists lyrics_project_id_fkey;
alter table public.lyrics drop constraint if exists lyrics_project_owner_fk;
alter table public.lyrics add constraint lyrics_project_owner_fk
  foreign key (project_id, user_id) references public.projects (id, user_id)
  on delete cascade not valid;

-- Duplicate stored key per user band.
create unique index if not exists idx_connections_user_fingerprint
  on public.api_connections (user_id, fingerprint);

-- Length/status/provider checks mirroring backend validators.
alter table public.projects drop constraint if exists projects_title_len;
alter table public.projects add constraint projects_title_len
  check (char_length(title) between 1 and 200) not valid;
alter table public.lyrics drop constraint if exists lyrics_content_len;
alter table public.lyrics add constraint lyrics_content_len
  check (char_length(content) between 1 and 100000) not valid;
alter table public.presets drop constraint if exists presets_name_len;
alter table public.presets add constraint presets_name_len
  check (char_length(name) between 1 and 200) not valid;
alter table public.api_connections drop constraint if exists connections_provider_allow;
alter table public.api_connections add constraint connections_provider_allow
  check (provider in ('openai','anthropic','gemini','groq','openrouter','xai','other')) not valid;
alter table public.cipher_tasks drop constraint if exists cipher_tasks_status_allow;
alter table public.cipher_tasks add constraint cipher_tasks_status_allow
  check (status in ('queued','running','done','failed','cancelled')) not valid;
alter table public.cipher_jobs drop constraint if exists cipher_jobs_status_allow;
alter table public.cipher_jobs add constraint cipher_jobs_status_allow
  check (status in ('queued','running','done','failed','cancelled')) not valid;
alter table public.usage_events drop constraint if exists usage_tokens_range;
alter table public.usage_events add constraint usage_tokens_range
  check (tokens between 0 and 10000000) not valid;

create index if not exists idx_lyrics_user_created on public.lyrics (user_id, created_at desc);
create index if not exists idx_presets_user_created on public.presets (user_id, created_at desc);
create index if not exists idx_cipher_jobs_user_status on public.cipher_jobs (user_id, status);
