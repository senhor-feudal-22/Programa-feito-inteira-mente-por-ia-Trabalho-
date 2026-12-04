-- Mantem public.profiles (interface antiga) e public.perfis (interface atual) sincronizadas.
DO $migration$
BEGIN
  IF to_regclass('public.profiles') IS NULL THEN
    RAISE NOTICE 'public.profiles nao existe; sincronizacao legada ignorada.';
    RETURN;
  END IF;

  IF to_regclass('public.perfis') IS NULL
     OR to_regtype('public.user_role') IS NULL THEN
    RAISE EXCEPTION 'A sincronizacao exige public.perfis e o tipo public.user_role.';
  END IF;

  EXECUTE 'GRANT SELECT, UPDATE ON TABLE public.profiles TO authenticated';

  EXECUTE $sql$
    UPDATE public.profiles AS legacy
    SET role = CASE current_profile.papel::text
      WHEN 'admin' THEN 'admin'
      WHEN 'gerente' THEN 'manager'
      WHEN 'estoquista' THEN 'stock_clerk'
      WHEN 'funcionario' THEN 'employee'
    END::public.user_role
    FROM public.perfis AS current_profile
    WHERE legacy.id = current_profile.id
      AND legacy.role::text IS DISTINCT FROM CASE current_profile.papel::text
        WHEN 'admin' THEN 'admin'
        WHEN 'gerente' THEN 'manager'
        WHEN 'estoquista' THEN 'stock_clerk'
        WHEN 'funcionario' THEN 'employee'
      END
  $sql$;

  EXECUTE $sql$
    CREATE OR REPLACE FUNCTION public.sync_legacy_profile_role_to_perfis()
    RETURNS trigger
    LANGUAGE plpgsql
    SECURITY DEFINER
    SET search_path = public, pg_temp
    AS $fn$
    DECLARE
      app_role public.papel_usuario;
    BEGIN
      IF pg_trigger_depth() > 1 OR NEW.role IS NOT DISTINCT FROM OLD.role THEN
        RETURN NEW;
      END IF;

      app_role := CASE NEW.role::text
        WHEN 'admin' THEN 'admin'
        WHEN 'manager' THEN 'gerente'
        WHEN 'stock_clerk' THEN 'estoquista'
        WHEN 'employee' THEN 'funcionario'
      END::public.papel_usuario;

      UPDATE public.perfis
      SET papel = app_role
      WHERE id = NEW.id
        AND papel IS DISTINCT FROM app_role;

      RETURN NEW;
    END;
    $fn$
  $sql$;

  EXECUTE $sql$
    CREATE OR REPLACE FUNCTION public.sync_profile_role_to_legacy_profiles()
    RETURNS trigger
    LANGUAGE plpgsql
    SECURITY DEFINER
    SET search_path = public, pg_temp
    AS $fn$
    DECLARE
      legacy_role public.user_role;
    BEGIN
      IF pg_trigger_depth() > 1 OR NEW.papel IS NOT DISTINCT FROM OLD.papel THEN
        RETURN NEW;
      END IF;

      legacy_role := CASE NEW.papel::text
        WHEN 'admin' THEN 'admin'
        WHEN 'gerente' THEN 'manager'
        WHEN 'estoquista' THEN 'stock_clerk'
        WHEN 'funcionario' THEN 'employee'
      END::public.user_role;

      UPDATE public.profiles
      SET role = legacy_role
      WHERE id = NEW.id
        AND role IS DISTINCT FROM legacy_role;

      RETURN NEW;
    END;
    $fn$
  $sql$;

  EXECUTE 'DROP TRIGGER IF EXISTS profiles_sync_role_to_perfis ON public.profiles';
  EXECUTE $sql$
    CREATE TRIGGER profiles_sync_role_to_perfis
      AFTER UPDATE OF role ON public.profiles
      FOR EACH ROW
      EXECUTE FUNCTION public.sync_legacy_profile_role_to_perfis();
  $sql$;
  EXECUTE 'DROP TRIGGER IF EXISTS perfis_sync_role_to_profiles ON public.perfis';
  EXECUTE $sql$
    CREATE TRIGGER perfis_sync_role_to_profiles
      AFTER UPDATE OF papel ON public.perfis
      FOR EACH ROW
      EXECUTE FUNCTION public.sync_profile_role_to_legacy_profiles();
  $sql$;

  EXECUTE 'DROP POLICY IF EXISTS "profiles_update_policy" ON public.profiles';
  EXECUTE 'DROP POLICY IF EXISTS "profiles_update_politica" ON public.profiles';

  EXECUTE $sql$
    CREATE POLICY profiles_update_policy ON public.profiles
      FOR UPDATE TO authenticated
      USING (public.obter_meu_papel() = 'admin')
      WITH CHECK (public.obter_meu_papel() = 'admin')
  $sql$;
END
$migration$;
