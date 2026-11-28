CREATE OR REPLACE FUNCTION private.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $function$
  SELECT CASE
    WHEN auth.uid() IS NOT NULL
      AND _user_id IS DISTINCT FROM auth.uid()
      AND NOT EXISTS (
        SELECT 1
        FROM public.user_roles
        WHERE user_id = auth.uid()
          AND role IN ('admin'::public.app_role, 'super_admin'::public.app_role)
      )
    THEN false
    ELSE EXISTS (
      SELECT 1
      FROM public.user_roles
      WHERE user_id = _user_id
        AND role = _role
    )
  END
$function$;

REVOKE ALL ON FUNCTION private.has_role(uuid, public.app_role) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION private.has_role(uuid, public.app_role) TO authenticated, service_role;

CREATE TABLE public.audit_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  actor_user_id uuid,
  actor_email text,
  action text NOT NULL CHECK (action IN ('CREATE', 'UPDATE', 'DELETE', 'GRANT', 'REVOKE', 'ROLE_CHANGE')),
  entity_type text NOT NULL,
  entity_id uuid,
  entity_label text,
  changed_fields text[] NOT NULL DEFAULT ARRAY[]::text[],
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.audit_logs TO authenticated;
GRANT ALL ON public.audit_logs TO service_role;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Admins can view activity logs"
ON public.audit_logs
FOR SELECT
TO authenticated
USING (
  private.has_role(auth.uid(), 'admin')
  OR private.has_role(auth.uid(), 'super_admin')
);

CREATE OR REPLACE FUNCTION private.prevent_last_super_admin_removal()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  other_super_admins integer;
BEGIN
  IF TG_OP = 'DELETE' THEN
    IF OLD.role = 'super_admin'::public.app_role THEN
      SELECT count(*) INTO other_super_admins
      FROM public.user_roles
      WHERE role = 'super_admin'::public.app_role
        AND user_id <> OLD.user_id;
      IF other_super_admins = 0 THEN
        RAISE EXCEPTION USING ERRCODE = '23514', MESSAGE = 'At least one Super Admin must remain.';
      END IF;
    END IF;
    RETURN OLD;
  END IF;

  IF TG_OP = 'UPDATE' THEN
    IF OLD.role = 'super_admin'::public.app_role
      AND (NEW.role <> OLD.role OR NEW.user_id <> OLD.user_id) THEN
      SELECT count(*) INTO other_super_admins
      FROM public.user_roles
      WHERE role = 'super_admin'::public.app_role
        AND user_id <> OLD.user_id;
      IF other_super_admins = 0 THEN
        RAISE EXCEPTION USING ERRCODE = '23514', MESSAGE = 'At least one Super Admin must remain.';
      END IF;
    END IF;
    RETURN NEW;
  END IF;

  RETURN NEW;
END
$function$;
REVOKE ALL ON FUNCTION private.prevent_last_super_admin_removal() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS prevent_last_super_admin_removal ON public.user_roles;
CREATE TRIGGER prevent_last_super_admin_removal
BEFORE UPDATE OR DELETE ON public.user_roles
FOR EACH ROW EXECUTE FUNCTION private.prevent_last_super_admin_removal();

CREATE OR REPLACE FUNCTION private.capture_admin_activity()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $function$
DECLARE
  old_row jsonb := '{}'::jsonb;
  new_row jsonb := '{}'::jsonb;
  subject_row jsonb;
  actor_id uuid;
  actor_email text;
  target_user_id uuid;
  record_id uuid;
  entity_type text := TG_TABLE_NAME;
  entity_label text;
  action_name text;
  changed_fields text[] := ARRAY[]::text[];
BEGIN
  IF TG_OP IN ('UPDATE', 'DELETE') THEN
    old_row := to_jsonb(OLD);
  END IF;
  IF TG_OP IN ('UPDATE', 'INSERT') THEN
    new_row := to_jsonb(NEW);
  END IF;

  subject_row := CASE WHEN TG_OP = 'DELETE' THEN old_row ELSE new_row END;
  actor_id := auth.uid();
  IF actor_id IS NULL THEN
    IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
    RETURN NEW;
  END IF;
  actor_email := auth.jwt() ->> 'email';

  IF TG_OP = 'INSERT' THEN
    action_name := 'CREATE';
    SELECT COALESCE(array_agg(field.key ORDER BY field.key), ARRAY[]::text[])
      INTO changed_fields
    FROM jsonb_object_keys(new_row) AS field(key)
    WHERE field.key NOT IN ('id', 'created_at', 'updated_at');
  ELSIF TG_OP = 'UPDATE' THEN
    action_name := 'UPDATE';
    SELECT COALESCE(array_agg(new_field.key ORDER BY new_field.key), ARRAY[]::text[])
      INTO changed_fields
    FROM jsonb_each(new_row) AS new_field(key, value)
    JOIN jsonb_each(old_row) AS old_field USING (key)
    WHERE new_field.value IS DISTINCT FROM old_field.value
      AND new_field.key NOT IN ('id', 'created_at', 'updated_at');
  ELSE
    action_name := 'DELETE';
    SELECT COALESCE(array_agg(field.key ORDER BY field.key), ARRAY[]::text[])
      INTO changed_fields
    FROM jsonb_object_keys(old_row) AS field(key)
    WHERE field.key NOT IN ('id', 'created_at', 'updated_at');
  END IF;

  record_id := NULLIF(subject_row ->> 'id', '')::uuid;
  entity_label := COALESCE(
    subject_row ->> 'title',
    subject_row ->> 'name',
    subject_row ->> 'platform',
    subject_row ->> 'role',
    subject_row ->> 'company'
  );

  IF TG_TABLE_NAME = 'user_roles' THEN
    target_user_id := NULLIF(subject_row ->> 'user_id', '')::uuid;
    record_id := target_user_id;
    entity_type := 'administrator access';
    SELECT users.email INTO entity_label
    FROM auth.users AS users
    WHERE users.id = target_user_id;
    changed_fields := ARRAY['role']::text[];
    IF TG_OP = 'INSERT' THEN
      action_name := 'GRANT';
    ELSIF TG_OP = 'DELETE' THEN
      action_name := 'REVOKE';
    ELSE
      action_name := 'ROLE_CHANGE';
    END IF;
  END IF;

  INSERT INTO public.audit_logs (
    actor_user_id,
    actor_email,
    action,
    entity_type,
    entity_id,
    entity_label,
    changed_fields
  ) VALUES (
    actor_id,
    actor_email,
    action_name,
    entity_type,
    record_id,
    entity_label,
    changed_fields
  );

  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END
$function$;
REVOKE ALL ON FUNCTION private.capture_admin_activity() FROM PUBLIC, anon, authenticated;

DROP TRIGGER IF EXISTS audit_experiences ON public.experiences;
CREATE TRIGGER audit_experiences AFTER INSERT OR UPDATE OR DELETE ON public.experiences FOR EACH ROW EXECUTE FUNCTION private.capture_admin_activity();
DROP TRIGGER IF EXISTS audit_personal_info ON public.personal_info;
CREATE TRIGGER audit_personal_info AFTER INSERT OR UPDATE OR DELETE ON public.personal_info FOR EACH ROW EXECUTE FUNCTION private.capture_admin_activity();
DROP TRIGGER IF EXISTS audit_projects ON public.projects;
CREATE TRIGGER audit_projects AFTER INSERT OR UPDATE OR DELETE ON public.projects FOR EACH ROW EXECUTE FUNCTION private.capture_admin_activity();
DROP TRIGGER IF EXISTS audit_resources ON public.resources;
CREATE TRIGGER audit_resources AFTER INSERT OR UPDATE OR DELETE ON public.resources FOR EACH ROW EXECUTE FUNCTION private.capture_admin_activity();
DROP TRIGGER IF EXISTS audit_skills ON public.skills;
CREATE TRIGGER audit_skills AFTER INSERT OR UPDATE OR DELETE ON public.skills FOR EACH ROW EXECUTE FUNCTION private.capture_admin_activity();
DROP TRIGGER IF EXISTS audit_social_links ON public.social_links;
CREATE TRIGGER audit_social_links AFTER INSERT OR UPDATE OR DELETE ON public.social_links FOR EACH ROW EXECUTE FUNCTION private.capture_admin_activity();
DROP TRIGGER IF EXISTS audit_user_roles ON public.user_roles;
CREATE TRIGGER audit_user_roles AFTER INSERT OR UPDATE OR DELETE ON public.user_roles FOR EACH ROW EXECUTE FUNCTION private.capture_admin_activity();

DROP POLICY IF EXISTS "Admins can delete experiences" ON public.experiences;
DROP POLICY IF EXISTS "Admins can insert experiences" ON public.experiences;
DROP POLICY IF EXISTS "Admins can update experiences" ON public.experiences;
CREATE POLICY "Admins can delete experiences" ON public.experiences FOR DELETE TO authenticated USING (private.has_role(auth.uid(), 'admin') OR private.has_role(auth.uid(), 'super_admin'));
CREATE POLICY "Admins can insert experiences" ON public.experiences FOR INSERT TO authenticated WITH CHECK (private.has_role(auth.uid(), 'admin') OR private.has_role(auth.uid(), 'super_admin'));
CREATE POLICY "Admins can update experiences" ON public.experiences FOR UPDATE TO authenticated USING (private.has_role(auth.uid(), 'admin') OR private.has_role(auth.uid(), 'super_admin'));

DROP POLICY IF EXISTS "Admins can delete projects" ON public.projects;
DROP POLICY IF EXISTS "Admins can insert projects" ON public.projects;
DROP POLICY IF EXISTS "Admins can update projects" ON public.projects;
CREATE POLICY "Admins can delete projects" ON public.projects FOR DELETE TO authenticated USING (private.has_role(auth.uid(), 'admin') OR private.has_role(auth.uid(), 'super_admin'));
CREATE POLICY "Admins can insert projects" ON public.projects FOR INSERT TO authenticated WITH CHECK (private.has_role(auth.uid(), 'admin') OR private.has_role(auth.uid(), 'super_admin'));
CREATE POLICY "Admins can update projects" ON public.projects FOR UPDATE TO authenticated USING (private.has_role(auth.uid(), 'admin') OR private.has_role(auth.uid(), 'super_admin'));

DROP POLICY IF EXISTS "Admins can delete skills" ON public.skills;
DROP POLICY IF EXISTS "Admins can insert skills" ON public.skills;
DROP POLICY IF EXISTS "Admins can update skills" ON public.skills;
CREATE POLICY "Admins can delete skills" ON public.skills FOR DELETE TO authenticated USING (private.has_role(auth.uid(), 'admin') OR private.has_role(auth.uid(), 'super_admin'));
CREATE POLICY "Admins can insert skills" ON public.skills FOR INSERT TO authenticated WITH CHECK (private.has_role(auth.uid(), 'admin') OR private.has_role(auth.uid(), 'super_admin'));
CREATE POLICY "Admins can update skills" ON public.skills FOR UPDATE TO authenticated USING (private.has_role(auth.uid(), 'admin') OR private.has_role(auth.uid(), 'super_admin'));

DROP POLICY IF EXISTS "Admins can delete social_links" ON public.social_links;
DROP POLICY IF EXISTS "Admins can insert social_links" ON public.social_links;
DROP POLICY IF EXISTS "Admins can update social_links" ON public.social_links;
CREATE POLICY "Admins can delete social_links" ON public.social_links FOR DELETE TO authenticated USING (private.has_role(auth.uid(), 'admin') OR private.has_role(auth.uid(), 'super_admin'));
CREATE POLICY "Admins can insert social_links" ON public.social_links FOR INSERT TO authenticated WITH CHECK (private.has_role(auth.uid(), 'admin') OR private.has_role(auth.uid(), 'super_admin'));
CREATE POLICY "Admins can update social_links" ON public.social_links FOR UPDATE TO authenticated USING (private.has_role(auth.uid(), 'admin') OR private.has_role(auth.uid(), 'super_admin'));

DROP POLICY IF EXISTS "Admins can delete resources" ON public.resources;
DROP POLICY IF EXISTS "Admins can insert resources" ON public.resources;
DROP POLICY IF EXISTS "Admins can update resources" ON public.resources;
CREATE POLICY "Admins can delete resources" ON public.resources FOR DELETE TO authenticated USING (private.has_role(auth.uid(), 'admin') OR private.has_role(auth.uid(), 'super_admin'));
CREATE POLICY "Admins can insert resources" ON public.resources FOR INSERT TO authenticated WITH CHECK (private.has_role(auth.uid(), 'admin') OR private.has_role(auth.uid(), 'super_admin'));
CREATE POLICY "Admins can update resources" ON public.resources FOR UPDATE TO authenticated USING (private.has_role(auth.uid(), 'admin') OR private.has_role(auth.uid(), 'super_admin'));

DROP POLICY IF EXISTS "Admins can delete personal_info" ON public.personal_info;
DROP POLICY IF EXISTS "Admins can insert personal_info" ON public.personal_info;
DROP POLICY IF EXISTS "Admins can update personal_info" ON public.personal_info;
DROP POLICY IF EXISTS "Admins can view personal_info" ON public.personal_info;
CREATE POLICY "Admins can delete personal_info" ON public.personal_info FOR DELETE TO authenticated USING (private.has_role(auth.uid(), 'admin') OR private.has_role(auth.uid(), 'super_admin'));
CREATE POLICY "Admins can insert personal_info" ON public.personal_info FOR INSERT TO authenticated WITH CHECK (private.has_role(auth.uid(), 'admin') OR private.has_role(auth.uid(), 'super_admin'));
CREATE POLICY "Admins can update personal_info" ON public.personal_info FOR UPDATE TO authenticated USING (private.has_role(auth.uid(), 'admin') OR private.has_role(auth.uid(), 'super_admin'));
CREATE POLICY "Admins can view personal_info" ON public.personal_info FOR SELECT TO authenticated USING (private.has_role(auth.uid(), 'admin') OR private.has_role(auth.uid(), 'super_admin'));

DROP POLICY IF EXISTS "Admins can manage all roles" ON public.user_roles;
DROP POLICY IF EXISTS "Super admins can manage all roles" ON public.user_roles;
CREATE POLICY "Super admins can manage all roles" ON public.user_roles FOR ALL TO authenticated USING (private.has_role(auth.uid(), 'super_admin')) WITH CHECK (private.has_role(auth.uid(), 'super_admin'));

DROP POLICY IF EXISTS "Admins can upload resource files" ON storage.objects;
DROP POLICY IF EXISTS "Admins can update resource files" ON storage.objects;
DROP POLICY IF EXISTS "Admins can delete resource files" ON storage.objects;
CREATE POLICY "Admins can upload resource files" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'resources' AND (private.has_role(auth.uid(), 'admin') OR private.has_role(auth.uid(), 'super_admin')));
CREATE POLICY "Admins can update resource files" ON storage.objects FOR UPDATE TO authenticated USING (bucket_id = 'resources' AND (private.has_role(auth.uid(), 'admin') OR private.has_role(auth.uid(), 'super_admin')));
CREATE POLICY "Admins can delete resource files" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'resources' AND (private.has_role(auth.uid(), 'admin') OR private.has_role(auth.uid(), 'super_admin')));