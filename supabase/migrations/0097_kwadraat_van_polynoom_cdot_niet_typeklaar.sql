-- Vervolg op 0084/0085: nog negen vragen met een letterlijke \cdot in het
-- `answer`-veld (niet in latex_answer -- daar mag LaTeX gewoon blijven staan).
-- normalizeAnswer (src/lib/practice/engine.ts) zet \cdot alleen om naar een
-- vermenigvuldiging als er een cijfer vlak vóór èn vlak ná staat; bij een
-- letter of een spatie ervoor/erna blijft de letterlijke tekenreeks "\cdot"
-- staan en typt geen leerling dat.
--
-- h2_productregel/kwadraat_van_polynoom #1-5: answer_alternatives was leeg,
-- dus naast de kale tekstvergelijking was er niets dat een andere
-- schrijfwijze opving. Zelfde opzet als #7/#8 (0047/0085): canoniek antwoord
-- met * in plaats van \cdot, plus de samengevoegde coëfficiënt en de
-- volledig uitgewerkte vorm als alternatief.
--
-- Nageteld (f eerst als product van twee gelijke factoren schrijven, dan de
-- productregel toepassen):
--   #1: f(x) = (2x-5)^2 = (2x-5)(2x-5), f'(x) = 2 \cdot 2(2x-5) = 4(2x-5) = 8x-20
--   #2: f(x) = (3x+1)^2,                f'(x) = 2 \cdot 3(3x+1) = 6(3x+1) = 18x+6
--   #3: f(x) = (3x^3-1)^2,  [3x^3-1]'=9x^2, f'(x) = 2 \cdot 9x^2(3x^3-1) = 18x^2(3x^3-1) = 54x^5-18x^2
--   #4: f(x) = (3x^2-4)^2,  [3x^2-4]'=6x,   f'(x) = 2 \cdot 6x(3x^2-4) = 12x(3x^2-4) = 36x^3-48x
--   #5: m(q) = 1-(3q^2-2)^2, [3q^2-2]'=6q, m'(q) = -2 \cdot 6q(3q^2-2) = -12q(3q^2-2) = -36q^3+24q
--   #7: f(x) = (4x-3)^2,    [4x-3]'=4,      f'(x) = 2 \cdot 4(4x-3) = 8(4x-3) = 32x-24
--       (alternatieven '8(4x - 3)' en '32x - 24' stonden al goed; alleen
--        het answer-veld zelf is hier nog kapot)
--
-- h2_quotientregel/polynoom_breuk #3-4: zelfde soort \cdot, ditmaal tussen
-- een macht en een cijfer in de teller van een quotiëntregel-antwoord.
-- answer_alternatives was leeg; erbij komt de vereenvoudigde teller.
--   #3: f(x) = x^3/(2x^2+1), f'(x) = (3x^2(2x^2+1) - x^3 \cdot 4x)/(2x^2+1)^2
--       teller uitgewerkt: 6x^4+3x^2-4x^4 = 2x^4+3x^2
--   #4: f(x) = x^4/(x^2+1),  f'(x) = (4x^3(x^2+1) - x^4 \cdot 2x)/(x^2+1)^2
--       teller uitgewerkt: 4x^5+4x^3-2x^5 = 2x^5+4x^3
--
-- h9_logaritmes/basis_gx_glog #5: g(x) = 3^(2x-1), g'(x) = 2 \cdot 3^(2x-1)ln(3).
-- Hier kan de \cdot niet zomaar weg: zonder scheidingsteken zou "2 3" na het
-- weghalen van spaties (normalizeAnswer) het getal "23" worden. Hij wordt een
-- gewone *, net als bij de andere negen vragen hierboven.
--
-- Update via topic-slug + cluster-slug + order_index + het oude `answer`,
-- niet via een productie-UUID: lokaal, in CI en op productie hetzelfde
-- resultaat, en herhaalbaar (een tweede keer draaien matcht niets meer).

BEGIN;

UPDATE public.questions_new AS q
SET
  answer = v.nieuw_antwoord,
  answer_alternatives = (
    SELECT COALESCE(array_agg(vorm ORDER BY volgorde), '{}'::text[])
    FROM (
      SELECT vorm, min(volgorde) AS volgorde
      FROM unnest(COALESCE(q.answer_alternatives, '{}'::text[]) || v.extra)
        WITH ORDINALITY AS u(vorm, volgorde)
      WHERE vorm <> ''
      GROUP BY vorm
    ) AS uniek
  )
FROM (
  VALUES
    (
      'h2_productregel', 'kwadraat_van_polynoom', 1,
      $o$2 \cdot 2(2x - 5)$o$,
      $n$2*2(2x - 5)$n$,
      ARRAY[$a1$4(2x - 5)$a1$, $a2$8x - 20$a2$]::text[]
    ),
    (
      'h2_productregel', 'kwadraat_van_polynoom', 2,
      $o$2 \cdot 3(3x + 1)$o$,
      $n$2*3(3x + 1)$n$,
      ARRAY[$a1$6(3x + 1)$a1$, $a2$18x + 6$a2$]::text[]
    ),
    (
      'h2_productregel', 'kwadraat_van_polynoom', 3,
      $o$2 \cdot 9x^2(3x^3 - 1)$o$,
      $n$2*9x^2(3x^3 - 1)$n$,
      ARRAY[$a1$18x^2(3x^3 - 1)$a1$, $a2$54x^5 - 18x^2$a2$]::text[]
    ),
    (
      'h2_productregel', 'kwadraat_van_polynoom', 4,
      $o$2 \cdot 6x(3x^2 - 4)$o$,
      $n$2*6x(3x^2 - 4)$n$,
      ARRAY[$a1$12x(3x^2 - 4)$a1$, $a2$36x^3 - 48x$a2$]::text[]
    ),
    (
      'h2_productregel', 'kwadraat_van_polynoom', 5,
      $o$-2 \cdot 6q(3q^2 - 2)$o$,
      $n$-2*6q(3q^2 - 2)$n$,
      ARRAY[$a1$-12q(3q^2 - 2)$a1$, $a2$-36q^3 + 24q$a2$]::text[]
    ),
    (
      'h2_productregel', 'kwadraat_van_polynoom', 7,
      $o$2 \cdot 4(4x - 3)$o$,
      $n$2*4(4x - 3)$n$,
      ARRAY[]::text[]
    ),
    (
      'h2_quotientregel', 'polynoom_breuk', 3,
      $o$(3x^2(2x^2 + 1) - x^3 \cdot 4x)/(2x^2 + 1)^2$o$,
      $n$(3x^2(2x^2 + 1) - x^3*4x)/(2x^2 + 1)^2$n$,
      ARRAY[$a1$(2x^4 + 3x^2)/(2x^2 + 1)^2$a1$]::text[]
    ),
    (
      'h2_quotientregel', 'polynoom_breuk', 4,
      $o$(4x^3(x^2 + 1) - x^4 \cdot 2x)/(x^2 + 1)^2$o$,
      $n$(4x^3(x^2 + 1) - x^4*2x)/(x^2 + 1)^2$n$,
      ARRAY[$a1$(2x^5 + 4x^3)/(x^2 + 1)^2$a1$]::text[]
    ),
    (
      'h9_logaritmes', 'basis_gx_glog', 5,
      $o$2 \cdot  3^(2x-1) ln(3)$o$,
      $n$2*3^(2x-1) ln(3)$n$,
      ARRAY[]::text[]
    )
) AS v(topic_slug, cluster_slug, volgorde, oud_antwoord, nieuw_antwoord, extra)
WHERE q.topic_id = (SELECT id FROM public.topics_new WHERE slug = v.topic_slug)
  AND q.cluster_id = (
    SELECT tc.id
    FROM public.topic_clusters_new AS tc
    JOIN public.topics_new AS t ON t.id = tc.topic_id
    WHERE t.slug = v.topic_slug AND tc.slug = v.cluster_slug
  )
  AND q.order_index = v.volgorde
  AND q.answer = v.oud_antwoord;

DO $mig$
DECLARE
  n int;
BEGIN
  SELECT count(*) INTO n
  FROM public.questions_new AS q
  JOIN public.topics_new AS t ON t.id = q.topic_id
  JOIN public.topic_clusters_new AS c ON c.id = q.cluster_id
  WHERE (t.slug, c.slug, q.order_index) IN (
    ('h2_productregel', 'kwadraat_van_polynoom', 1),
    ('h2_productregel', 'kwadraat_van_polynoom', 2),
    ('h2_productregel', 'kwadraat_van_polynoom', 3),
    ('h2_productregel', 'kwadraat_van_polynoom', 4),
    ('h2_productregel', 'kwadraat_van_polynoom', 5),
    ('h2_productregel', 'kwadraat_van_polynoom', 7),
    ('h2_quotientregel', 'polynoom_breuk', 3),
    ('h2_quotientregel', 'polynoom_breuk', 4),
    ('h9_logaritmes', 'basis_gx_glog', 5)
  )
  AND (
    strpos(q.answer, chr(92)) > 0
    OR strpos(array_to_string(q.answer_alternatives, ''), chr(92)) > 0
  );

  IF n <> 0 THEN
    RAISE EXCEPTION 'Er staat nog % vraag/vragen met een \cdot in answer/answer_alternatives', n;
  END IF;

  SELECT count(*) INTO n
  FROM public.questions_new AS q
  JOIN public.topics_new AS t ON t.id = q.topic_id
  JOIN public.topic_clusters_new AS c ON c.id = q.cluster_id
  WHERE t.slug = 'h2_productregel' AND c.slug = 'kwadraat_van_polynoom'
    AND q.order_index = 1
    AND q.answer = '2*2(2x - 5)'
    AND q.answer_alternatives @> ARRAY['4(2x - 5)', '8x - 20']::text[];

  IF n <> 1 THEN
    RAISE EXCEPTION 'kwadraat_van_polynoom #1 is niet (goed) bijgewerkt (n=%)', n;
  END IF;

  SELECT count(*) INTO n
  FROM public.questions_new AS q
  JOIN public.topics_new AS t ON t.id = q.topic_id
  JOIN public.topic_clusters_new AS c ON c.id = q.cluster_id
  WHERE t.slug = 'h2_quotientregel' AND c.slug = 'polynoom_breuk'
    AND q.order_index = 3
    AND q.answer = '(3x^2(2x^2 + 1) - x^3*4x)/(2x^2 + 1)^2'
    AND q.answer_alternatives @> ARRAY['(2x^4 + 3x^2)/(2x^2 + 1)^2']::text[];

  IF n <> 1 THEN
    RAISE EXCEPTION 'polynoom_breuk #3 is niet (goed) bijgewerkt (n=%)', n;
  END IF;

  SELECT count(*) INTO n
  FROM public.questions_new AS q
  JOIN public.topics_new AS t ON t.id = q.topic_id
  JOIN public.topic_clusters_new AS c ON c.id = q.cluster_id
  WHERE t.slug = 'h9_logaritmes' AND c.slug = 'basis_gx_glog'
    AND q.order_index = 5
    AND q.answer = '2*3^(2x-1) ln(3)';

  IF n <> 1 THEN
    RAISE EXCEPTION 'basis_gx_glog #5 is niet (goed) bijgewerkt (n=%)', n;
  END IF;
END $mig$;

COMMIT;
