-- =============================================================================
-- SUPABASE STRICT RLS & ANTI-IDOR HARDENING PACK (IDEMPOTENT)
-- =============================================================================
CREATE OR REPLACE FUNCTION public.jwt_app_role()
RETURNS TEXT LANGUAGE SQL STABLE AS $$
  SELECT COALESCE(auth.jwt() -> 'app_metadata' ->> 'role', 'user');
$$;

DO $$
DECLARE t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY['users','categories','assets','loans','portal_orders','audit_logs'] LOOP
    IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = t) THEN
      EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY;', t);
      EXECUTE format('ALTER TABLE public.%I FORCE ROW LEVEL SECURITY;', t);
    END IF;
  END LOOP;
END $$;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'loans') THEN
    DROP POLICY IF EXISTS "loans_select_owner_or_admin" ON public.loans;
    CREATE POLICY "loans_select_owner_or_admin" ON public.loans FOR SELECT TO authenticated
      USING (user_id = auth.uid() OR public.jwt_app_role() = 'admin');
    DROP POLICY IF EXISTS "loans_insert_owner_only" ON public.loans;
    CREATE POLICY "loans_insert_owner_only" ON public.loans FOR INSERT TO authenticated
      WITH CHECK (user_id = auth.uid());
    DROP POLICY IF EXISTS "loans_update_admin_only" ON public.loans;
    CREATE POLICY "loans_update_admin_only" ON public.loans FOR UPDATE TO authenticated
      USING (public.jwt_app_role() = 'admin') WITH CHECK (public.jwt_app_role() = 'admin');
    DROP POLICY IF EXISTS "loans_delete_blocked" ON public.loans;
    CREATE POLICY "loans_delete_blocked" ON public.loans FOR DELETE TO authenticated USING (false);
  END IF;
END $$;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_schema = 'public' AND table_name = 'audit_logs') THEN
    DROP POLICY IF EXISTS "audit_read_admin" ON public.audit_logs;
    CREATE POLICY "audit_read_admin" ON public.audit_logs FOR SELECT TO authenticated
      USING (public.jwt_app_role() = 'admin');
    DROP POLICY IF EXISTS "audit_append_auth" ON public.audit_logs;
    CREATE POLICY "audit_append_auth" ON public.audit_logs FOR INSERT TO authenticated
      WITH CHECK (auth.uid() IS NOT NULL);
    DROP POLICY IF EXISTS "audit_deny_update" ON public.audit_logs;
    CREATE POLICY "audit_deny_update" ON public.audit_logs FOR UPDATE TO authenticated USING (false);
    DROP POLICY IF EXISTS "audit_deny_delete" ON public.audit_logs;
    CREATE POLICY "audit_deny_delete" ON public.audit_logs FOR DELETE TO authenticated USING (false);
  END IF;
END $$;