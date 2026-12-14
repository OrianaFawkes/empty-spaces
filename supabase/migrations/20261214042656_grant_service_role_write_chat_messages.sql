-- Allow the Edge Function to insert messages
-- and return the inserted row.
GRANT INSERT, SELECT
ON TABLE public.chat_messages
TO service_role;