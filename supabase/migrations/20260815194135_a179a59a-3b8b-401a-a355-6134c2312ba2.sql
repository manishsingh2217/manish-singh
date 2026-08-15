ALTER VIEW public.personal_info_public SET (security_invoker = on);

CREATE POLICY "Public can view personal_info basics"
ON public.personal_info FOR SELECT TO anon USING (true);

REVOKE SELECT ON public.personal_info FROM anon;
GRANT SELECT (id, name, roles, location, bio, cv_url, profile_image,
  stats_projects, stats_experience, stats_clients, stats_awards,
  created_at, updated_at) ON public.personal_info TO anon;