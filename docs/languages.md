# Using Anatomy Studio in your language

Use the language button in the top bar to switch while inspecting a structure or taking a quiz. The viewer keeps your model, camera position, place in the lesson and scores.

## Try the viewer

Open an edition below. For local use, add the same query parameter to the development server on port 3016 or the built preview on port 4173. Keep using the same host, port and browser profile to see the same study records.

| Edition | Search for the heart | Search for the left kidney | Include both reference models |
| --- | --- | --- | --- |
| [English](https://anatomystudio.org/?lang=en) | heart | left kidney | Course → Filter → All labs |
| [Español](https://anatomystudio.org/?lang=es) | corazón | riñón izquierdo | Curso → Filtros → Todas las prácticas |
| [Português (Brasil)](https://anatomystudio.org/?lang=pt-BR) | coração | rim esquerdo | Curso → Filtrar → Todas as aulas |
| [Français](https://anatomystudio.org/?lang=fr) | cœur | rein gauche | Cours → Filtrer → Toutes les séances |
| [简体中文](https://anatomystudio.org/?lang=zh-CN) | 心脏 | 左肾 | 课程 → 筛选 → 全部实验课 |

1. Search in the selected language or English. In Spanish, try **corazon** without its accent. Isolate the heart, then change the language and check the same view. The smaller English name helps match the original source.
2. In **Course**, include both models to see 57 labs. Try a naming question in the selected language, then another in English. If the prompt asks for a side, use the patient’s side.
3. Deliberately miss one question. Open its 3D review and check that the explanation matches the highlighted anatomy. Return to the quiz, complete it and retry the missed question.
4. In the female CT skeleton, find **L6**. The labels describe the specimen. Check that they distinguish this instance from the usual lumbar count.

## Language choice and storage

An explicit `?lang=` takes precedence for that visit. The menu saves the language on this browser. With neither preference set, the app checks the browser language, then falls back to English. The Chinese edition uses Simplified characters. Traditional Chinese browser settings do not automatically select it. A shared URL carries an explicit language but never contains the learner’s answers.

The viewer downloads the chosen language and loads course and reference text when needed. A loading error gives the reader an English fallback and a localized notice. Some publication titles, source names, license identifiers and external articles remain in their original language.

## Maintaining an edition

Each translation has one registration in [editions.ts](../app/i18n/editions.ts). Its matching rules determine the supported browser and link codes. In [app/i18n](../app/i18n/), each locale has interface messages, structure names, short summaries, accepted answers, course text and reference passages. Use the original English keys and preserve all placeholders. Keep alternate search hints separate from complete answers. Update the [contributor pages](../public/contribute/) when changing their instructions or language links.

When changing an English lesson, check both its guided text and the wording returned by `reviewDemonstration`. A review can highlight only part of the lesson. Check the active model before changing a term that identifies a side, a borrowed surface or a specimen variant.

Run `node scripts/validate-languages.mjs` and `node scripts/validate-editions.mjs` for a focused check. Before release, run `npm test`, `npm run build`, `node scripts/validate-security.mjs --built` and `node scripts/validate-discovery.mjs --exhaustive`. Check the language menu with a keyboard and a touch layout. Independent clinical and native-speaker review remains open.
