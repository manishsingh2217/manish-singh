DROP POLICY IF EXISTS "Public can view resources" ON public.resources;
CREATE POLICY "Public can view resources"
ON public.resources
FOR SELECT
TO public
USING (category IN ('study_material', 'project'));