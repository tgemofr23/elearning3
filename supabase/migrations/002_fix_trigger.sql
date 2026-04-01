-- Fix: Le trigger handle_new_user doit bypasser RLS
-- On recrée la fonction avec SET search_path pour éviter les problèmes

CREATE OR REPLACE FUNCTION handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.user_roles (user_id, role) VALUES (NEW.id, 'learner');
  INSERT INTO public.learner_profiles (user_id) VALUES (NEW.id);
  INSERT INTO public.user_streaks (user_id) VALUES (NEW.id);
  RETURN NEW;
EXCEPTION
  WHEN others THEN
    -- Log but don't fail user creation
    RAISE WARNING 'handle_new_user failed: %', SQLERRM;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER SET search_path = public;
