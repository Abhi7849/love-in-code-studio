-- Rollback for 202612190002_hardening.sql (+ Step B proposal).
-- DO NOT RUN without explicit user approval. Data-safe: sirf
-- constraints/indexes/grants wapas, koi row delete nahi.

alter table public.lyrics drop constraint if exists lyrics_project_owner_fk;
alter table public.projects drop constraint if exists projects_id_user_unique;
-- Original single-column FK wapas (init migration jaisa):
alter table public.lyrics add constraint lyrics_project_id_fkey
  foreign key (project_id) references public.projects (id) on delete cascade;

drop index if exists public.idx_connections_user_fingerprint;
alter table public.projects drop constraint if exists projects_title_len;
alter table public.lyrics drop constraint if exists lyrics_content_len;
alter table public.presets drop constraint if exists presets_name_len;
alter table public.api_connections drop constraint if exists connections_provider_allow;
alter table public.cipher_tasks drop constraint if exists cipher_tasks_status_allow;
alter table public.cipher_jobs drop constraint if exists cipher_jobs_status_allow;
alter table public.usage_events drop constraint if exists usage_tokens_range;
drop index if exists public.idx_lyrics_user_created;
drop index if exists public.idx_presets_user_created;
drop index if exists public.idx_cipher_jobs_user_status;

-- Step B rollback (sirf agar Step B chala tha, approval ke saath):
-- grant select, insert, update, delete on all tables in schema public to authenticated;
-- alter table public.profiles drop constraint if exists profiles_id_user;
