-- =========================================================
-- EMPTY SPACES: CONTACT CHAT
-- Migration: add_chat_rate_limiting
-- =========================================================

-- Store rate-limit state privately.
-- One row per authenticated visitor.

create schema if not exists private;

create table private.chat_message_rate_limits (
  user_id uuid primary key
    references auth.users(id) on delete cascade,

  window_started_at timestamptz not null default now(),

  message_count integer not null default 0,

  updated_at timestamptz not null default now()
);

-- This table is only accessed by the trusted database function.
revoke all on table private.chat_message_rate_limits
  from public, anon, authenticated, service_role;

-- Atomically consume one message allowance.
--
-- Returns true if the visitor is within the limit.
-- Returns false if they have exceeded it.
--
-- Limit: 5 messages per 30-second window.

create or replace function public.consume_chat_message_rate_limit(
  p_user_id uuid
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_count integer;
begin
  if p_user_id is null then
    raise exception 'A user ID is required';
  end if;

  insert into private.chat_message_rate_limits as rate_limit (
    user_id,
    window_started_at,
    message_count,
    updated_at
  )
  values (
    p_user_id,
    now(),
    1,
    now()
  )
  on conflict (user_id) do update
  set
    window_started_at =
      case
        when rate_limit.window_started_at
          <= now() - interval '30 seconds'
        then now()
        else rate_limit.window_started_at
      end,

    message_count =
      case
        when rate_limit.window_started_at
          <= now() - interval '30 seconds'
        then 1
        else rate_limit.message_count + 1
      end,

    updated_at = now()

  returning message_count into current_count;

  return current_count <= 5;
end;
$$;

-- Only trusted Edge Functions using the service role
-- may invoke this function through the Supabase API.

revoke all on function
  public.consume_chat_message_rate_limit(uuid)
  from public, anon, authenticated;

grant execute on function
  public.consume_chat_message_rate_limit(uuid)
  to service_role;
