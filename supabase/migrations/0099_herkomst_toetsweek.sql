-- AFG-1123: herkomstcode `toetsweek` ontbrak in de database.
--
-- `src/lib/herkomst.ts` staat hem al toe sinds de zelf-toets vanaf de
-- startpagina `?van=toetsweek` meestuurt, maar `profiles_herkomst_check` en
-- `handle_new_user` kenden de code niet: opslaan faalde of herkomst bleef
-- leeg (telt als onbekend). Twee keer draaien verandert niets extra's.

ALTER TABLE public.profiles
  DROP CONSTRAINT IF EXISTS profiles_herkomst_check;

ALTER TABLE public.profiles
  ADD CONSTRAINT profiles_herkomst_check
  CHECK (
    herkomst IS NULL
    OR herkomst IN (
      'docent', 'youtube', 'klas', 'forum', 'proberen', 'proefsom',
      'toetsweek', 'chatgpt', 'zoeken'
    )
  );

COMMENT ON COLUMN public.profiles.herkomst IS
  'Eén van de toegestane codes uit src/lib/herkomst.ts. Gezet bij aanmelden, of vlak erna bij een aanmelding via Google. Daarna niet meer te wijzigen.';

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  code text;
BEGIN
  code := lower(btrim(coalesce(new.raw_user_meta_data->>'herkomst', '')));
  IF code NOT IN (
    'docent', 'youtube', 'klas', 'forum', 'proberen', 'proefsom',
    'toetsweek', 'chatgpt', 'zoeken'
  ) THEN
    code := NULL;
  END IF;

  INSERT INTO public.profiles (id, herkomst)
  VALUES (new.id, code)
  ON CONFLICT (id) DO NOTHING;

  RETURN new;
END;
$$;
