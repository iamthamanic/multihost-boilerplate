-- Multihost boilerplate — Supabase schema for CloudTransport
-- Run in Supabase SQL editor when CLOUD_PROVIDER=supabase

create table if not exists projects (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  local_project_id text,
  manifest_json jsonb,
  database_base64 text,
  status text not null default 'committed',
  created_at timestamptz not null default now()
);

create table if not exists items (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects(id) on delete cascade,
  item_id text not null,
  title text not null,
  body text not null default '',
  updated_at timestamptz not null default now(),
  unique (project_id, item_id)
);

create table if not exists promote_keys (
  id uuid primary key default gen_random_uuid(),
  local_project_id text not null unique,
  cloud_project_id uuid not null references projects(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table if not exists project_assets (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects(id) on delete cascade,
  relative_path text not null,
  content_base64 text not null,
  unique (project_id, relative_path)
);

create table if not exists project_members (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references projects(id) on delete cascade,
  user_id text not null,
  role text not null check (role in ('owner', 'editor', 'viewer')),
  unique (project_id, user_id)
);

alter publication supabase_realtime add table items;
