-- AFG-1088: zes answer_alternatives sitebreed met een sluit-haakje te
-- weinig, waarschijnlijk door Gemini toegevoegd via checkWrongAnswerNew
-- (src/lib/ai/check-answer-new.ts) voordat die een haakjes-controle had.
--
-- In elk van de zes gevallen is de vorm wiskundig gelijk aan de bestaande
-- `answer` zodra je het ontbrekende sluit-haakje aan het eind toevoegt (zelf
-- nagerekend), dus we herstellen in plaats van verwijderen.
--
-- Herhaalbaar: elke UPDATE matcht op de huidige (nog kapotte) array, dus een
-- tweede keer draaien vindt niets meer en verandert niets.

BEGIN;

UPDATE public.questions_new AS q
SET answer_alternatives = ARRAY['2,5(2x^4+x^2)^(-0,5)*(8x^3+2x)', '(40x^(3)+10x)/(2sqrt(2x^(4)+x^(2)))']
FROM public.topics_new AS t
JOIN public.topic_clusters_new AS c ON c.topic_id = t.id
WHERE t.slug = 'h6_kettingregel'
  AND c.slug = 'wortel_polynoom'
  AND q.topic_id = t.id
  AND q.cluster_id = c.id
  AND q.order_index = 6
  AND q.answer_alternatives = ARRAY['2,5(2x^4+x^2)^(-0,5)*(8x^3+2x)', '(40x^(3)+10x)/(2sqrt(2x^(4)+x^(2))'];

UPDATE public.questions_new AS q
SET answer_alternatives = ARRAY['2(4x+1)^-0.5', '2/(sqrt(4x+1))', '(4)/(2sqrt(4x+1))']
FROM public.topics_new AS t
JOIN public.topic_clusters_new AS c ON c.topic_id = t.id
WHERE t.slug = 'h6_kettingregel'
  AND c.slug = 'wortel_lineair'
  AND q.topic_id = t.id
  AND q.cluster_id = c.id
  AND q.order_index = 1
  AND q.answer_alternatives = ARRAY['2(4x+1)^-0.5', '2/(sqrt(4x+1)', '(4)/(2sqrt(4x+1))'];

UPDATE public.questions_new AS q
SET answer_alternatives = ARRAY['((2x(3x-2)^(2)-6(x^(2)+1)(3x-2))/((3x-2)^(4)))']
FROM public.topics_new AS t
JOIN public.topic_clusters_new AS c ON c.topic_id = t.id
WHERE t.slug = 'h6_combinaties'
  AND c.slug = 'ketting_plus_quotient'
  AND q.topic_id = t.id
  AND q.cluster_id = c.id
  AND q.order_index = 6
  AND q.answer_alternatives = ARRAY['((2x(3x-2)^(2)-6(x^(2)+1)(3x-2))/((3x-2)^(4))'];

UPDATE public.questions_new AS q
SET answer_alternatives = ARRAY['2x/(x^(2)+1)']
FROM public.topics_new AS t
JOIN public.topic_clusters_new AS c ON c.topic_id = t.id
WHERE t.slug = 'h9_logaritmes'
  AND c.slug = 'ln_ketting'
  AND q.topic_id = t.id
  AND q.cluster_id = c.id
  AND q.order_index = 2
  AND q.answer_alternatives = ARRAY['2x/(x^(2)+1'];

UPDATE public.questions_new AS q
SET answer_alternatives = ARRAY['(2x)/(ln(3)(x^2+1))']
FROM public.topics_new AS t
JOIN public.topic_clusters_new AS c ON c.topic_id = t.id
WHERE t.slug = 'h9_logaritmes'
  AND c.slug = 'basis_gx_glog'
  AND q.topic_id = t.id
  AND q.cluster_id = c.id
  AND q.order_index = 6
  AND q.answer_alternatives = ARRAY['(2x)/(ln(3)(x^2+1)'];

UPDATE public.questions_new AS q
SET answer_alternatives = ARRAY['1/xln3', '1/xln(3)', '1/(ln(3)x)', '(1)/(X*ln(3))']
FROM public.topics_new AS t
JOIN public.topic_clusters_new AS c ON c.topic_id = t.id
WHERE t.slug = 'h9_logaritmes'
  AND c.slug = 'basis_gx_glog'
  AND q.topic_id = t.id
  AND q.cluster_id = c.id
  AND q.order_index = 4
  AND q.answer_alternatives = ARRAY['1/xln3', '1/xln(3)', '1/(ln(3)x)', '(1)/(X*ln(3)'];

DO $$
DECLARE
  n int;
BEGIN
  SELECT count(*) INTO n
  FROM public.questions_new AS q
  CROSS JOIN LATERAL unnest(q.answer_alternatives) AS alt
  WHERE length(alt) - length(replace(alt, '(', '')) <> length(alt) - length(replace(alt, ')', ''));

  IF n <> 0 THEN
    RAISE EXCEPTION 'Er staan nog % answer_alternatives met een ongelijk aantal haakjes', n;
  END IF;
END $$;

COMMIT;
