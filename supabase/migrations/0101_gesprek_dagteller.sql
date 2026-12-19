-- =============================================================================
-- De onzichtbare dagrem op het gesprek bij een fout antwoord (AFG-1175).
--
-- Twee kolommen bij `profiles`:
--
--   gesprek_dag     de dag waarop er geteld wordt (Nederlandse tijd).
--   gesprek_aantal  hoeveel berichten die leerling die dag gestuurd heeft.
--
-- Waarom dit van de server moet zijn: de rem is er tegen misbruik, en een
-- teller die de leerling zelf kan terugzetten remt niets. Dezelfde aanpak als
-- de tellers van de herinneringsmail (migratie 0082): een trigger zet ze terug
-- bij elke update die niet van de service-rol komt.
--
-- Let op wat dit NIET doet: het gesprek zelf wordt nergens bewaard (het
-- akkoord van Aaf bij AFG-1157, privacy-optie "niet bewaren"). Er staan hier
-- dus geen berichten, geen vragen en geen antwoorden — alleen een aantal.
--
-- Twee keer draaien verandert niets en voegt niets dubbel toe.
-- =============================================================================

ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS gesprek_dag    date,
  ADD COLUMN IF NOT EXISTS gesprek_aantal integer NOT NULL DEFAULT 0;

COMMENT ON COLUMN public.profiles.gesprek_dag IS
  'De dag waarop gesprek_aantal telt, in Nederlandse tijd. Van de server.';
COMMENT ON COLUMN public.profiles.gesprek_aantal IS
  'Aantal chatberichten van deze leerling op gesprek_dag. Van de server; nooit het gesprek zelf.';

-- ── De tellers blijven van de server ────────────────────────────────────────
CREATE OR REPLACE FUNCTION public.gesprek_telling_blijft_van_de_server()
RETURNS trigger
LANGUAGE plpgsql
SET search_path = public
AS $$
BEGIN
  IF current_user NOT IN ('service_role', 'postgres', 'supabase_admin') THEN
    NEW.gesprek_dag    := OLD.gesprek_dag;
    NEW.gesprek_aantal := OLD.gesprek_aantal;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS profiles_gesprek_telling_van_de_server ON public.profiles;

CREATE TRIGGER profiles_gesprek_telling_van_de_server
  BEFORE UPDATE OF gesprek_dag, gesprek_aantal
  ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.gesprek_telling_blijft_van_de_server();

-- ── Eén bericht meetellen ───────────────────────────────────────────────────
-- Geeft terug of dit bericht nog mag, en de stand daarna. In één functie, met
-- `FOR UPDATE`, zodat twee tabbladen tegelijk niet allebei langs de grens
-- glippen.
--
-- `current_date` op de server is UTC; een leerling die om half twaalf 's
-- avonds nog oefent, zou dan al in "morgen" zitten. Daarom expliciet de
-- Nederlandse kalenderdag.
CREATE OR REPLACE FUNCTION public.gesprek_bericht_tellen(
  p_gebruiker uuid,
  p_grens     integer
)
RETURNS TABLE (mag boolean, aantal integer)
LANGUAGE plpgsql
SET search_path = public
AS $$
DECLARE
  v_vandaag date := (now() AT TIME ZONE 'Europe/Amsterdam')::date;
  v_dag     date;
  v_aantal  integer;
BEGIN
  SELECT p.gesprek_dag, p.gesprek_aantal
    INTO v_dag, v_aantal
    FROM public.profiles p
   WHERE p.id = p_gebruiker
     FOR UPDATE;

  IF NOT FOUND THEN
    RETURN QUERY SELECT false, 0;
    RETURN;
  END IF;

  IF v_dag IS DISTINCT FROM v_vandaag THEN
    v_aantal := 0;
  END IF;

  IF v_aantal >= p_grens THEN
    RETURN QUERY SELECT false, v_aantal;
    RETURN;
  END IF;

  v_aantal := v_aantal + 1;

  UPDATE public.profiles
     SET gesprek_dag = v_vandaag, gesprek_aantal = v_aantal
   WHERE id = p_gebruiker;

  RETURN QUERY SELECT true, v_aantal;
END;
$$;

-- Alleen de site zelf telt mee. Een ingelogde leerling kan deze functie niet
-- aanroepen, en heeft hem ook niet nodig.
REVOKE ALL ON FUNCTION public.gesprek_bericht_tellen(uuid, integer) FROM PUBLIC;
REVOKE ALL ON FUNCTION public.gesprek_bericht_tellen(uuid, integer) FROM anon;
REVOKE ALL ON FUNCTION public.gesprek_bericht_tellen(uuid, integer) FROM authenticated;
GRANT EXECUTE ON FUNCTION public.gesprek_bericht_tellen(uuid, integer) TO service_role;
