# Using Anatomy Studio in your language

Use the language button in the top bar to switch while inspecting a structure or taking a quiz. The viewer keeps your model, camera position, place in the lesson and scores.

## Try the viewer

Open the atlas in one of the languages below. If you run the atlas on your computer, add the same `?lang=` setting to your local address. Use the same site and browser profile to see your saved study records. For a local copy, use the same hostname and port number.

| Edition | Search for the heart | Search for the left kidney | Include both reference models |
| --- | --- | --- | --- |
| [English](https://anatomystudio.org/?lang=en) | heart | left kidney | Course → Filter → All labs |
| [Español](https://anatomystudio.org/?lang=es) | corazón | riñón izquierdo | Curso → Filtros → Todas las prácticas |
| [Português (Brasil)](https://anatomystudio.org/?lang=pt-BR) | coração | rim esquerdo | Curso → Filtrar → Todas as aulas |
| [Français](https://anatomystudio.org/?lang=fr) | cœur | rein gauche | Cours → Filtrer → Toutes les séances |
| [简体中文](https://anatomystudio.org/?lang=zh-CN) | 心脏 | 左肾 | 课程 → 筛选 → 全部实验课 |
| [Deutsch](https://anatomystudio.org/?lang=de) | Herz | linke Niere | Kurs → Filter → Alle Übungen |
| [Italiano](https://anatomystudio.org/?lang=it) | cuore | rene sinistro | Corso → Filtro → Tutti i laboratori |
| [Русский](https://anatomystudio.org/?lang=ru) | сердце | левая почка | Курс → Фильтр → Все уроки |
| [Українська](https://anatomystudio.org/?lang=uk) | серце | ліва нирка | Курс → Фільтр → Усі практикуми |

1. Search in the selected language or English. In Spanish, try **corazon** without its accent. Isolate the heart, then change the language and check the same view. The smaller English name helps match the original source.
2. In **Course**, include both models to see every lab. Try a naming question in the selected language, then another in English. If the prompt asks for a side, use the patient’s side.
3. Deliberately miss one question. Open its 3D review and check that the explanation matches the highlighted anatomy. Return to the quiz, complete it and retry the missed question.
4. In the female CT skeleton, find **L6**. The labels describe the specimen. Check that they distinguish this instance from the usual lumbar count.

## Language choice and storage

A link with a supported `?lang=` setting opens the atlas in that language. Otherwise, the atlas uses your last choice from the language menu. On your first visit without a language in the link, the atlas uses your browser’s language if supported and English otherwise. The Chinese edition uses Simplified characters. Traditional Chinese browser settings do not automatically select it. A shared link keeps a supported `?lang=` setting from the current address. Your answers stay in your browser.

The atlas loads course and reference text in your chosen language as you open it. If that text fails to load, the atlas shows it in English with a notice in your chosen language. Some publication titles, source names, license identifiers and external articles remain in their original language.

## Maintaining an edition

German, Italian, Russian and Ukrainian use spreadsheets. Follow the [translation guide](translating.md) to edit them. The [language settings](../app/translations/editions.ts) list each language and which browser settings and link codes select it. The [translation source files](../app/translations/) cover buttons and messages, structure names, short summaries, accepted answers, course text and reference notes. Keep the original English text and any placeholders, such as `{n}`, intact. Keep search suggestions separate from accepted quiz answers. Update the [contributor pages](../public/contribute/) when changing their instructions or language links.

When changing an English lesson, check both its guided text and the wording returned by `reviewDemonstration`. A review can highlight only part of the lesson. Check the active model before changing a term that identifies a side, a borrowed surface or a specimen variant.

Run `node scripts/validate-languages.mjs` and `node scripts/validate-editions.mjs` for a focused check. Before release, run `npm test`, `npm run build`, `node scripts/validate-security.mjs --built` and `node scripts/validate-discovery.mjs --exhaustive`. Check the language menu with a keyboard and a touch layout. Independent clinical and native-speaker review remains open.
