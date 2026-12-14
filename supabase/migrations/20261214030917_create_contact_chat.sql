-- =========================================================
-- EMPTY SPACES: CONTACT CHAT
-- Migration: create_contact_chat
-- =========================================================

-- Database tables

create table public.visitor_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null unique,
  created_at timestamptz not null default now(),

  constraint visitor_profiles_display_name_format
    check (
      char_length(display_name) between 6 and 32
      and display_name ~ '^[A-Za-z]+[0-9]{3}$'
    )
);

create table public.chat_admins (
  user_id uuid primary key references auth.users(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.chat_messages (
  id uuid primary key default gen_random_uuid(),

  sender_id uuid references auth.users(id) on delete set null,

  sender_type text not null
    check (sender_type in ('visitor', 'admin', 'system')),

  sender_name text not null,

  content text not null,

  is_pinned boolean not null default false,

  created_at timestamptz not null default now(),

  constraint chat_messages_sender_name_length
    check (
      char_length(sender_name) between 1 and 32
      and sender_name = btrim(sender_name)
    ),

  constraint chat_messages_content_length
    check (
      char_length(content) between 1 and 280
      and content = btrim(content)
    ),

  constraint chat_messages_sender_type_identity
    check (
      (
        sender_type = 'system'
        and sender_id is null
      )
      or (
        sender_type in ('visitor', 'admin')
        and sender_id is not null
      )
    )
);

-- Indexes for chronological message retrieval

create index chat_messages_created_at_idx
  on public.chat_messages (created_at desc, id desc);

create index chat_messages_sender_id_idx
  on public.chat_messages (sender_id);

-- Automatically create a visitor profile
-- whenever a new Supabase Auth user is registered.

create schema if not exists private;

create or replace function private.handle_new_chat_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  adjectives text[] := array[
    'Velvet', 'Quiet', 'Neon', 'Silver', 'Static',
    'Paper', 'Hidden', 'Cosmic', 'Hollow', 'Crimson',
    'Midnight', 'Electric', 'Faded', 'Lunar', 'Amber',
    'Gentle', 'Phantom', 'Distant', 'Frozen', 'Lucid',
    'Silent', 'Golden', 'Misty', 'Digital', 'Clever',
    'Wandering', 'Shadow', 'Soft', 'Forgotten', 'Wild'
  ];

  nouns text[] := array[
    'Fox', 'Signal', 'Moth', 'Ghost', 'Comet',
    'Bloom', 'Echo', 'Raven', 'Orbit', 'Cipher',
    'Lantern', 'Wisp', 'Sparrow', 'Voyager', 'Dream',
    'Circuit', 'Harbor', 'Nova', 'Willow', 'Specter',
    'Beacon', 'Drifter', 'Cloud', 'Mirage', 'Violet',
    'Nomad', 'Clover', 'Pixel', 'Fable', 'Meteor'
  ];

  generated_name text;
begin
  for attempt in 1..20 loop
    generated_name :=
      adjectives[
        1 + floor(random() * cardinality(adjectives))::integer
      ]
      ||
      nouns[
        1 + floor(random() * cardinality(nouns))::integer
      ]
      ||
      lpad(
        floor(random() * 1000)::integer::text,
        3,
        '0'
      );

    insert into public.visitor_profiles (
      id,
      display_name
    )
    values (
      new.id,
      generated_name
    )
    on conflict (display_name) do nothing;

    -- Retry if another visitor already has this name.
    if found then
      return new;
    end if;
  end loop;

  raise exception 'Unable to generate a unique visitor display name';
end;
$$;

revoke all on function private.handle_new_chat_user()
  from public, anon, authenticated;
  
create trigger on_auth_user_created_chat_profile
  after insert on auth.users
  for each row
  execute function private.handle_new_chat_user();

-- Enable Row Level Security

alter table public.visitor_profiles
  enable row level security;

alter table public.chat_admins
  enable row level security;

alter table public.chat_messages
  enable row level security;

-- Explicit database permissions

revoke all on table public.visitor_profiles
  from anon, authenticated;

revoke all on table public.chat_admins
  from anon, authenticated;

revoke all on table public.chat_messages
  from anon, authenticated;

grant select on table public.visitor_profiles
  to authenticated;

grant select on table public.chat_messages
  to authenticated;

-- Visitors may only read their own profile.

create policy "Users can read their own visitor profile"
  on public.visitor_profiles
  for select
  to authenticated
  using ((select auth.uid()) = id);

-- Authenticated visitors and administrators may read
-- the shared conversation.

create policy "Authenticated users can read chat messages"
  on public.chat_messages
  for select
  to authenticated
  using ((select auth.uid()) is not null);

-- Deliberately no INSERT, UPDATE, or DELETE policies.
-- Message writes will go through trusted Edge Functions.

-- chat_admins has no client-facing policies.
-- Administrator checks will be performed server-side.

-- Add chat messages to Supabase Realtime.

do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'chat_messages'
  ) then
    alter publication supabase_realtime
      add table public.chat_messages;
  end if;
end;
$$;

-- Seed Ori's initial welcome messages.
-- These are system-authored messages displayed as ORI.

insert into public.chat_messages (
  sender_type,
  sender_name,
  content,
  is_pinned,
  created_at
)
values
  (
    'system',
    'ORI',
    'Hey. I''m away from the console for a little while, but the channel is open.',
    true,
    now() - interval '3 seconds'
  ),
  (
    'system',
    'ORI',
    'If you need to reach me about a project or collaboration, the email link in Open Channel is the best way to get in touch.',
    true,
    now() - interval '2 seconds'
  ),
  (
    'system',
    'ORI',
    'Messages here are shared through the channel, but they don''t send notifications to me, so please use email if you need a reply.',
    true,
    now() - interval '1 second'
  );
