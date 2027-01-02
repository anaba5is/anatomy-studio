# Spanish edition

Open the [viewer](https://anatomystudio.org/?lang=es), [full course](https://anatomystudio.org/?lang=es&course=1&track=all&block=foundations) or [naming quiz](https://anatomystudio.org/?lang=es&practical=thoracic-map&quiz=recall) in Spanish. When running locally (`npm run dev`), use `http://127.0.0.1:3016/?lang=es` (or port `4173` for `npm run preview`).

Use the language button in the top bar to switch to Spanish. A valid `?lang=es` or `?lang=en` takes precedence for that visit. Using the button saves the choice in this browser. Without a choice, the viewer checks the browser language and falls back to English. To see your saved progress, use the same site and browser profile. For a local copy, use the same hostname and port number. See the [language guide](languages.md) for the available editions.

## Para revisar la versión en español

1. Busca **corazón** o **corazon**. Selecciona la estructura y pulsa **Aislar**. Cambia de idioma sin cerrar la ficha. El modelo debe conservar la selección y la orientación.
2. Busca **LCA**. Comprueba que aparezcan los ligamentos cruzados anteriores de las dos rodillas. En inglés, esta sigla también se usa para la arteria coronaria izquierda. Fíjate en el nombre completo y en el lado antes de elegir.
3. En **Curso**, abre **Filtros** y elige **Todas las prácticas** para ver las prácticas de ambos modelos. De forma predeterminada se muestran las del modelo masculino. En las preguntas de identificación puedes escribir en español o en inglés. Se aceptan respuestas sin tildes. Cuando se pida el lado, indica el del paciente.
4. Compara las prácticas de circulación coronaria. El modelo masculino muestra dominancia derecha y el femenino, izquierda. Es una diferencia entre los dos corazones representados. El sexo por sí solo no determina la dominancia.
5. En el esqueleto de la TC, busca **L6**. La numeración de esta donante difiere de la disposición habitual de cinco vértebras lumbares.

Las lecturas externas conservan sus fuentes originales y muchas están en inglés. El atlas es un recurso educativo. Tanto las traducciones como el contenido clínico están pendientes de revisión independiente.

## Maintaining the text

Use clear Latin American Spanish, addressing the learner as *tú*. Retain medical terms alongside a short explanation when needed. Describe the patient’s anatomical side independently of screen orientation. Distinguish a measured surface, an estimated course and a diagram. Keep publication titles, credits, identifiers and license names traceable to their sources.

| [Translation source files](../app/translations/) | What to edit |
| --- | --- |
| `es.ts` | Interface text, dynamic labels, source captions and variable names in braces |
| `terms-es.ts` | Display names and equivalents for bilingual search |
| `answers-es.ts` | Accepted identification answers and separate search suggestions |
| `summaries-es.ts` | Short introductions to common structures |
| `course-es.ts` | Readings, instructions, prompts, choices and feedback |
| `public/data/reference-es.json` | Inspector cards, general descriptions, specimen notes, pathways and landmark cases |

The English source is the key for each passage. If a source changes, revise the Spanish entry with it. Do not change a structure ID, assessment key, choice order or saved progress to translate display text. Keep regional search hints out of accepted answers. The [contributor page](../public/contribute/es/index.html) is a separate static file.

Run `node scripts/validate-languages.mjs` for a coverage check. It compares Spanish results with the original selection IDs and geometry, checks course choices, and checks current medical and specimen records. It cannot establish clinical accuracy. Before release, run `npm test`, `npm run build`, `node scripts/validate-security.mjs --built` and `node scripts/validate-discovery.mjs --exhaustive`. Check keyboard and touch controls in both themes and submit at least one incorrect answer before opening **Repasar en 3D**.

## Clinical review notes

Key clinical notes were reconciled between the English and Spanish editions using primary sources, while independent clinical and native-speaker review remains open.

| Topic | Review focus |
| --- | --- |
| Pleural fluid | Distinguish the position of the intercostal bundle from selection of a procedure site. [British Thoracic Society](https://thorax.bmj.com/content/78/Suppl_3/s43) |
| Prostate | Keep prostatic fluid distinct from whole semen. The Spanish draft leaves out the disputed pH adjective. [Human fluid measurements](https://pubmed.ncbi.nlm.nih.gov/6816744/) |
| Portal hypertension | Distinguish the hepatic venous pressure gradient from absolute portal pressure and bleeding risk. [Baveno VII](https://pmc.ncbi.nlm.nih.gov/articles/PMC11090185/) and [clinical review](https://pmc.ncbi.nlm.nih.gov/articles/PMC9205794/) |
| Lymph nodes | Do not assign a stage on node size alone. Classification depends on the tumor site. [NCI lung cancer PDQ](https://www.cancer.gov/types/lung/hp/non-small-cell-lung-treatment-pdq) and [SEER prostate classification](https://staging.seer.cancer.gov/tnm/input/2.1/prostate/clin_m/) |
| Mammary ducts | Distinguish classical drawings of milk reservoirs from findings in the lactating breast. [Ultrasound study](https://pubmed.ncbi.nlm.nih.gov/15960763/) |
| Aortic disease | Distinguish uncomplicated and complicated acute type B dissection. [ACC/AHA summary](https://www.acc.org/latest-in-cardiology/ten-points-to-remember/2022/11/01/12/21/2022-guideline-on-aortic-disease-2-gl-ad) |
| Fetal circulation | Distinguish gas exchange, nutrient transport and transfer of maternal antibodies. [Placental nutrient transport](https://pmc.ncbi.nlm.nih.gov/articles/PMC5682011/) and [IgG transfer](https://pmc.ncbi.nlm.nih.gov/articles/PMC11495133/) |
