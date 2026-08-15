ALTER TABLE public.personal_info ADD COLUMN IF NOT EXISTS availability_status text NOT NULL DEFAULT 'Available for work';

GRANT SELECT (availability_status) ON public.personal_info TO anon, authenticated;

DROP VIEW IF EXISTS public.personal_info_public;

CREATE VIEW public.personal_info_public
WITH (security_invoker = on) AS
SELECT id, name, roles, location, bio, email, cv_url, profile_image,
       availability_status,
       stats_projects, stats_experience, stats_clients, stats_awards,
       created_at, updated_at
FROM public.personal_info;

GRANT SELECT ON public.personal_info_public TO anon, authenticated;