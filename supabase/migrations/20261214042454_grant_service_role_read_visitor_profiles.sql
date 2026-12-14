-- Allow the Edge Function's service-role client
-- to retrieve visitor display names.
GRANT SELECT ON TABLE public.visitor_profiles TO service_role;