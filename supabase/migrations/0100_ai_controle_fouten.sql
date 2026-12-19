-- Een mislukte extra AI-controle moet ergens te zien zijn (AFG-1162).
--
-- Bij een fout antwoord vraagt de site aan Gemini of het antwoord misschien
-- tóch goed is, anders opgeschreven. Lukt dat niet, dan bleef dat tot nu toe
-- alleen in `console.error` hangen: niemand leest dat. Daardoor lag die
-- controle vanaf 1 november 2026 zeven weken stil zonder dat het opviel —
-- er kwam in die tijd geen enkele nieuwe rij meer in
-- `known_wrong_answers_new`, terwijl er wel 290 foute antwoorden binnenkwamen.
--
-- Deze tabel bewaart alleen de technische foutmelding, geteld per dag. Nooit
-- het antwoord van een leerling, nooit een vraag, nooit een gebruiker.
-- Daarom is er ook maar één rij per (dag, site, fase, melding), met een
-- teller erbij.
--
-- Twee keer draaien verandert niets en voegt niets dubbel toe.

CREATE TABLE IF NOT EXISTS public.ai_controle_fouten (
  dag date NOT NULL,
  site text NOT NULL,
  fase text NOT NULL,
  melding text NOT NULL,
  aantal integer NOT NULL DEFAULT 1,
  laatst_op timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (dag, site, fase, melding)
);

COMMENT ON TABLE public.ai_controle_fouten IS
  'Mislukte extra AI-controles, geteld per dag. Alleen technische foutmeldingen; nooit een antwoord, vraag of gebruiker.';
COMMENT ON COLUMN public.ai_controle_fouten.fase IS
  'Waar het misging, bijvoorbeeld antwoord-controle. Vaste korte naam uit de code.';
COMMENT ON COLUMN public.ai_controle_fouten.melding IS
  'De foutmelding zelf, hoogstens 300 tekens. Bijvoorbeeld "Gemini 429: ...".';

ALTER TABLE public.ai_controle_fouten ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.ai_controle_fouten FROM anon, authenticated;

-- Eén rij per (dag, site, fase, melding), met een teller. Zo blijft de tabel
-- klein, ook als dezelfde fout een hele dag lang bij elk fout antwoord
-- terugkomt. Alles ouder dan een half jaar gaat weg; dat is ruim genoeg om
-- terug te kijken wanneer iets begon.
CREATE OR REPLACE FUNCTION public.ai_controle_fout_melden(
  p_site text,
  p_fase text,
  p_melding text
) RETURNS void
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.ai_controle_fouten (dag, site, fase, melding)
  VALUES (
    (now() AT TIME ZONE 'Europe/Amsterdam')::date,
    left(coalesce(nullif(p_site, ''), 'afgeleide'), 40),
    left(coalesce(nullif(p_fase, ''), 'onbekend'), 40),
    left(coalesce(nullif(p_melding, ''), 'geen melding'), 300)
  )
  ON CONFLICT (dag, site, fase, melding) DO UPDATE
    SET aantal = public.ai_controle_fouten.aantal + 1,
        laatst_op = now();

  DELETE FROM public.ai_controle_fouten
  WHERE dag < (now() AT TIME ZONE 'Europe/Amsterdam')::date - 180;
END;
$$;

REVOKE ALL ON FUNCTION public.ai_controle_fout_melden(text, text, text) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.ai_controle_fout_melden(text, text, text) FROM anon, authenticated;
GRANT EXECUTE ON FUNCTION public.ai_controle_fout_melden(text, text, text) TO service_role;

DO $$
BEGIN
  IF to_regclass('public.ai_controle_fouten') IS NULL THEN
    RAISE EXCEPTION 'Tabel ai_controle_fouten is niet aangemaakt.';
  END IF;
  IF to_regprocedure('public.ai_controle_fout_melden(text, text, text)') IS NULL THEN
    RAISE EXCEPTION 'Functie ai_controle_fout_melden is niet aangemaakt.';
  END IF;
END $$;
