CREATE SCHEMA IF NOT EXISTS private;
REVOKE ALL ON SCHEMA private FROM PUBLIC;
GRANT USAGE ON SCHEMA private TO authenticated, anon, service_role;

CREATE OR REPLACE FUNCTION private.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path TO 'public'
AS $function$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = _user_id AND role = _role
  )
$function$;

REVOKE ALL ON FUNCTION private.has_role(uuid, public.app_role) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION private.has_role(uuid, public.app_role) TO authenticated, anon, service_role;

-- Recreate all policies to use the private helper
DROP POLICY IF EXISTS "Admins can delete experiences" ON public.experiences;
DROP POLICY IF EXISTS "Admins can insert experiences" ON public.experiences;
DROP POLICY IF EXISTS "Admins can update experiences" ON public.experiences;
CREATE POLICY "Admins can delete experiences" ON public.experiences FOR DELETE TO authenticated USING (private.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can insert experiences" ON public.experiences FOR INSERT TO authenticated WITH CHECK (private.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can update experiences" ON public.experiences FOR UPDATE TO authenticated USING (private.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Admins can delete projects" ON public.projects;
DROP POLICY IF EXISTS "Admins can insert projects" ON public.projects;
DROP POLICY IF EXISTS "Admins can update projects" ON public.projects;
CREATE POLICY "Admins can delete projects" ON public.projects FOR DELETE TO authenticated USING (private.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can insert projects" ON public.projects FOR INSERT TO authenticated WITH CHECK (private.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can update projects" ON public.projects FOR UPDATE TO authenticated USING (private.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Admins can delete skills" ON public.skills;
DROP POLICY IF EXISTS "Admins can insert skills" ON public.skills;
DROP POLICY IF EXISTS "Admins can update skills" ON public.skills;
CREATE POLICY "Admins can delete skills" ON public.skills FOR DELETE TO authenticated USING (private.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can insert skills" ON public.skills FOR INSERT TO authenticated WITH CHECK (private.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can update skills" ON public.skills FOR UPDATE TO authenticated USING (private.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Admins can delete social_links" ON public.social_links;
DROP POLICY IF EXISTS "Admins can insert social_links" ON public.social_links;
DROP POLICY IF EXISTS "Admins can update social_links" ON public.social_links;
CREATE POLICY "Admins can delete social_links" ON public.social_links FOR DELETE TO authenticated USING (private.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can insert social_links" ON public.social_links FOR INSERT TO authenticated WITH CHECK (private.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can update social_links" ON public.social_links FOR UPDATE TO authenticated USING (private.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Admins can delete resources" ON public.resources;
DROP POLICY IF EXISTS "Admins can insert resources" ON public.resources;
DROP POLICY IF EXISTS "Admins can update resources" ON public.resources;
CREATE POLICY "Admins can delete resources" ON public.resources FOR DELETE TO authenticated USING (private.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can insert resources" ON public.resources FOR INSERT TO authenticated WITH CHECK (private.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can update resources" ON public.resources FOR UPDATE TO authenticated USING (private.has_role(auth.uid(), 'admin'));

DROP POLICY IF EXISTS "Admins can manage all roles" ON public.user_roles;
CREATE POLICY "Admins can manage all roles" ON public.user_roles FOR ALL TO authenticated USING (private.has_role(auth.uid(), 'admin')) WITH CHECK (private.has_role(auth.uid(), 'admin'));

-- personal_info: hide sensitive PII from the public
DROP POLICY IF EXISTS "Admins can delete personal_info" ON public.personal_info;
DROP POLICY IF EXISTS "Admins can insert personal_info" ON public.personal_info;
DROP POLICY IF EXISTS "Admins can update personal_info" ON public.personal_info;
DROP POLICY IF EXISTS "Public can view personal_info" ON public.personal_info;
CREATE POLICY "Admins can delete personal_info" ON public.personal_info FOR DELETE TO authenticated USING (private.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can insert personal_info" ON public.personal_info FOR INSERT TO authenticated WITH CHECK (private.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can update personal_info" ON public.personal_info FOR UPDATE TO authenticated USING (private.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can view personal_info" ON public.personal_info FOR SELECT TO authenticated USING (private.has_role(auth.uid(), 'admin'));

REVOKE SELECT ON public.personal_info FROM anon;

DROP VIEW IF EXISTS public.personal_info_public;
CREATE VIEW public.personal_info_public AS
SELECT id, name, roles, location, bio, cv_url, profile_image,
       stats_projects, stats_experience, stats_clients, stats_awards,
       created_at, updated_at
FROM public.personal_info;

ALTER VIEW public.personal_info_public SET (security_invoker = off);
GRANT SELECT ON public.personal_info_public TO anon, authenticated;
GRANT ALL ON public.personal_info_public TO service_role;

-- Drop the publicly exposed SECURITY DEFINER helpers from the API schema
DROP POLICY IF EXISTS "Admins can upload resource files" ON storage.objects;
DROP POLICY IF EXISTS "Admins can update resource files" ON storage.objects;
DROP POLICY IF EXISTS "Admins can delete resource files" ON storage.objects;
CREATE POLICY "Admins can upload resource files" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'resources' AND private.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can update resource files" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'resources' AND private.has_role(auth.uid(), 'admin'));
CREATE POLICY "Admins can delete resource files" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'resources' AND private.has_role(auth.uid(), 'admin'));

DROP FUNCTION IF EXISTS public.has_role(uuid, public.app_role);
REVOKE ALL ON FUNCTION public.handle_new_user() FROM PUBLIC, anon, authenticated;