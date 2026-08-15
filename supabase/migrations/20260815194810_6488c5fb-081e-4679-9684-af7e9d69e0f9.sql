DROP VIEW public.personal_info_public;

CREATE VIEW public.personal_info_public
WITH (security_invoker = on) AS
SELECT id, name, roles, location, bio, email, cv_url, profile_image,
       stats_projects, stats_experience, stats_clients, stats_awards,
       created_at, updated_at
FROM public.personal_info;

GRANT SELECT (email) ON public.personal_info TO anon, authenticated;
GRANT SELECT ON public.personal_info_public TO anon, authenticated;