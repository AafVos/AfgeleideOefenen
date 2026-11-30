/**
 * Eigen test voor de SQL-tuple-parser (AFG-1004): roept `parseOefenstofMigratie`
 * rechtstreeks aan op kleine, zelfgeschreven SQL-fragmenten (nooit op de echte
 * migraties), zodat een parserbug hier opvalt en niet pas stilletjes in
 * `oefenstof.test.ts` verkeerde of overgeslagen oefenstof oplevert.
 */
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'

import { afterEach, beforeEach, describe, expect, it } from 'vitest'

import { parseOefenstofMigratie } from './oefenstof-migraties'

let map: string

beforeEach(() => {
  map = mkdtempSync(path.join(tmpdir(), 'oefenstof-migraties-test-'))
})

afterEach(() => {
  rmSync(map, { recursive: true, force: true })
})

function schrijfFragment(sql: string): string {
  const bestand = path.join(map, '0001_oefenstof_test.sql')
  writeFileSync(bestand, sql, 'utf8')
  return bestand
}

describe('parseOefenstofMigratie', () => {
  it('leest een gewone rij met een vraag en een stap', () => {
    const bestand = schrijfFragment(`
BEGIN;

INSERT INTO public.questions_new (
  topic_id, cluster_id, latex_body, answer, latex_answer,
  difficulty, is_ai_generated, order_index, answer_alternatives, answer_prefix
)
SELECT
  t.id, c.id, v.latex_body, v.answer, v.latex_answer,
  v.difficulty, false, v.order_index, v.alternatives, v.answer_prefix
FROM (VALUES
  (
    1, 2,
    $vraag$Bereken de afgeleide van $f(x) = x^{3}$.$vraag$,
    $ant$3x^2$ant$,
    $latex$3x^{2}$latex$,
    'f''(x) =',
    ARRAY['3*x^2', '3 x^2']::text[]
  )
) AS v(order_index, difficulty, latex_body, answer, latex_answer, answer_prefix, alternatives)
JOIN public.topics_new t
  ON t.slug = 'h3_test_topic'
JOIN public.topic_clusters_new c
  ON c.topic_id = t.id
 AND c.slug = 'test_cluster';

INSERT INTO public.question_steps_new (question_id, step_order, step_description)
SELECT q.id, v.step_order, v.step_description
FROM (VALUES
  (
    1, 0,
    $stap$Gebruik de machtsregel.$stap$
  )
) AS v(q_order, step_order, step_description)
JOIN public.questions_new q ON q.order_index = v.q_order
JOIN public.topics_new t ON t.slug = 'h3_test_topic'
JOIN public.topic_clusters_new c ON c.slug = 'test_cluster';

COMMIT;
`)

    const { vragen, stappen } = parseOefenstofMigratie(bestand)

    expect(vragen).toHaveLength(1)
    expect(vragen[0]).toMatchObject({
      topic: 'h3_test_topic',
      cluster: 'test_cluster',
      orderIndex: 1,
      difficulty: 2,
      latexBody: 'Bereken de afgeleide van $f(x) = x^{3}$.',
      answer: '3x^2',
      latexAnswer: '3x^{2}',
      answerPrefix: "f'(x) =",
      alternatives: ['3*x^2', '3 x^2'],
    })

    expect(stappen).toHaveLength(1)
    expect(stappen[0]).toMatchObject({
      topic: 'h3_test_topic',
      cluster: 'test_cluster',
      qOrder: 1,
      stepOrder: 0,
      stepDescription: 'Gebruik de machtsregel.',
    })
  })

  it('laat geneste haakjes en een los aanhalingsteken in de LaTeX-tekst heel', () => {
    const bestand = schrijfFragment(`
BEGIN;

INSERT INTO public.questions_new (
  topic_id, cluster_id, latex_body, answer, latex_answer,
  difficulty, is_ai_generated, order_index, answer_alternatives, answer_prefix
)
SELECT
  t.id, c.id, v.latex_body, v.answer, v.latex_answer,
  v.difficulty, false, v.order_index, v.alternatives, v.answer_prefix
FROM (VALUES
  (
    1, null,
    $vraag$Gegeven is $f(x) = (x+(2\\cdot(x-1)))$, Anna's favoriete functie. Los $f'(x) = 0$ op.$vraag$,
    $ant$x=1$ant$,
    $latex$x=1$latex$,
    null,
    ARRAY[]::text[]
  )
) AS v(order_index, difficulty, latex_body, answer, latex_answer, answer_prefix, alternatives)
JOIN public.topics_new t
  ON t.slug = 'h3_test_topic'
JOIN public.topic_clusters_new c
  ON c.topic_id = t.id
 AND c.slug = 'test_cluster';

COMMIT;
`)

    const { vragen } = parseOefenstofMigratie(bestand)

    expect(vragen).toHaveLength(1)
    expect(vragen[0].difficulty).toBeNull()
    expect(vragen[0].answerPrefix).toBeNull()
    expect(vragen[0].alternatives).toEqual([])
    expect(vragen[0].latexBody).toBe(
      "Gegeven is $f(x) = (x+(2\\cdot(x-1)))$, Anna's favoriete functie. Los $f'(x) = 0$ op.",
    )
  })

  it('leest ARRAY-alternatieven met geneste haakjes en een ontsnapt aanhalingsteken', () => {
    const bestand = schrijfFragment(`
BEGIN;

INSERT INTO public.questions_new (
  topic_id, cluster_id, latex_body, answer, latex_answer,
  difficulty, is_ai_generated, order_index, answer_alternatives, answer_prefix
)
SELECT
  t.id, c.id, v.latex_body, v.answer, v.latex_answer,
  v.difficulty, false, v.order_index, v.alternatives, v.answer_prefix
FROM (VALUES
  (
    1, 1,
    $vraag$Bereken de afgeleide van $f(x) = 2x^{2}$.$vraag$,
    $ant$4x$ant$,
    $latex$4x$latex$,
    'y =',
    ARRAY['(2(x-1))+2x', 'leerling''s antwoord', '4*(x)']::text[]
  )
) AS v(order_index, difficulty, latex_body, answer, latex_answer, answer_prefix, alternatives)
JOIN public.topics_new t
  ON t.slug = 'h3_test_topic'
JOIN public.topic_clusters_new c
  ON c.topic_id = t.id
 AND c.slug = 'test_cluster';

COMMIT;
`)

    const { vragen } = parseOefenstofMigratie(bestand)

    expect(vragen).toHaveLength(1)
    expect(vragen[0].alternatives).toEqual([
      '(2(x-1))+2x',
      "leerling's antwoord",
      '4*(x)',
    ])
  })

  it('gooit een duidelijke fout als een tuple niet bij de kolomnamen past', () => {
    const bestand = schrijfFragment(`
BEGIN;

INSERT INTO public.questions_new (
  topic_id, cluster_id, latex_body, answer, latex_answer,
  difficulty, is_ai_generated, order_index, answer_alternatives, answer_prefix
)
SELECT
  t.id, c.id, v.latex_body, v.answer, v.latex_answer,
  v.difficulty, false, v.order_index, v.alternatives, v.answer_prefix
FROM (VALUES
  (
    1, 2,
    $vraag$Bereken de afgeleide van $f(x) = x^{3}$.$vraag$,
    $ant$3x^2$ant$,
    $latex$3x^{2}$latex$,
    'y ='
  )
) AS v(order_index, difficulty, latex_body, answer, latex_answer, answer_prefix, alternatives)
JOIN public.topics_new t
  ON t.slug = 'h3_test_topic'
JOIN public.topic_clusters_new c
  ON c.topic_id = t.id
 AND c.slug = 'test_cluster';

COMMIT;
`)

    expect(() => parseOefenstofMigratie(bestand)).toThrow(/kolomnamen/)
  })

  it('gooit een duidelijke fout als de topic-join ontbreekt', () => {
    const bestand = schrijfFragment(`
BEGIN;

INSERT INTO public.questions_new (
  topic_id, cluster_id, latex_body, answer, latex_answer,
  difficulty, is_ai_generated, order_index, answer_alternatives, answer_prefix
)
SELECT
  t.id, c.id, v.latex_body, v.answer, v.latex_answer,
  v.difficulty, false, v.order_index, v.alternatives, v.answer_prefix
FROM (VALUES
  (
    1, 2,
    $vraag$Bereken de afgeleide van $f(x) = x^{3}$.$vraag$,
    $ant$3x^2$ant$,
    $latex$3x^{2}$latex$,
    'y =',
    ARRAY[]::text[]
  )
) AS v(order_index, difficulty, latex_body, answer, latex_answer, answer_prefix, alternatives)
JOIN public.topic_clusters_new c
  ON c.slug = 'test_cluster';

COMMIT;
`)

    expect(() => parseOefenstofMigratie(bestand)).toThrow(/t\.slug/)
  })
})
