# Translate Anatomy Studio

You can improve German, Italian, Russian or Ukrainian using a spreadsheet program. This guide also covers setting up files for a new language.

## Fix a translation

1. Open the [translations folder](../translations/) and choose your language.
2. Choose the file for the text you want to change. The table below explains what each file contains.
3. Edit the second column. Keep the English text in the first column exactly as it appears so the atlas can match it to your translation.
4. Save as a CSV (comma-separated values) file with UTF-8 encoding to preserve accents and other characters. Open a pull request to submit the edit for review. You can edit smaller files directly in GitHub.

| File | What it holds |
| --- | --- |
| `viewer.csv` | Buttons, menus and notices |
| `names.csv` | Names of structures |
| `summaries.csv` | One-line descriptions |
| `course.csv` | Labs, questions and readings |
| `reference.csv` | Reference notes and clinical passages |
| `answers.csv` | More spellings that a quiz should accept |
| `search.csv` | Short forms that only the search box should accept |

The same English word can need two translations. "Back" is a button in one file and a part of the body in another, so each file stands alone.

## Translation rules

- Keep any text in braces, such as `{n}`, exactly as written. The atlas replaces it with a value when displaying the translation.
- Use a vertical bar to separate alternatives in `names.csv`, `answers.csv` and `search.csv`. For example, enter `Schlüsselbein | Klavikula` in `names.csv` to show `Schlüsselbein` on the atlas and make both names searchable. A quiz can also accept these names if the structure has no separate entry in `answers.csv`. Use `search.csv` for terms that should work only in search.
- Keep the anatomical side. If the English text specifies right or left, your translation should specify the same side.
- Flag any terms you are unsure about in the pull request so a reviewer can check them.

## Check your work

Install [Node.js](https://nodejs.org) 24, then run these commands from the project folder.

```sh
node scripts/translations.mjs status   # what is left in each language
node scripts/translations.mjs          # check every file and prepare the site
npm run dev                            # open http://127.0.0.1:3016/?lang=de
```

The checks identify the affected file. They give a row number for an invalid row and show the first affected English phrase when translations are missing or no longer used.

## Start a language

Run `node scripts/translations.mjs new pl` to create files for Polish. Each file contains the English text and an empty translation column. Start with `viewer.csv` and `names.csv`. To add the language to the menu, complete the required translations and register the language in [the language settings](../app/translations/editions.ts).

## Comparing two versions of a file

To review edits in the [translations folder](../translations/), compare the original file with your edited copy. The command matches rows by their English text and leaves both files intact. This command reproduces the [sample report](https://github.com/anaba5is/anatomy-studio/issues/26#issuecomment-8098415589) shown below.

```sh
node scripts/compare-translations.mjs scripts/fixtures/old.csv scripts/fixtures/new.csv
```

```text
added     new.csv#1              "Find"     → "Finden"
removed   old.csv#2              "Search"   → "Suchen"
changed   old.csv#3 → new.csv#2  "Compare"    "Vergleich" → "Vergleichen"
```

The report omits rows that only move, such as "Explore". It lists additions and removals separately. Row numbering starts at 1 because the files have no column headings. A line break within a cell still belongs to the same row.

If the same English text appears in more than one row, the report flags those rows first and leaves them out of the list of changed translations. For example, it might report `new.csv: duplicate English key "Find" in records 1 and 3`.

To compare with your last commit, save that version of the file outside the project folder before running the comparison.

```sh
git show HEAD:translations/de/viewer.csv > ../viewer.committed.csv
node scripts/compare-translations.mjs ../viewer.committed.csv translations/de/viewer.csv
```

The command exits with 0 after a report, and with 1 if it cannot read or parse a file. The report is empty when the files match and neither one has duplicate English text.

## When the English text changes

`node scripts/translations.mjs update` refreshes the five required spreadsheets. It moves their unused translations to `retired.csv`, so you can copy from them. Review the optional `answers.csv` and `search.csv` sheets separately.

Spanish, French, Brazilian Portuguese and Simplified Chinese are maintained in the [translation source files](../app/translations/). See the [language guide](languages.md).

German, Italian, Russian and Ukrainian began with [@yakiiivcom's contribution](https://github.com/anaba5is/anatomy-studio/pull/25). No clinician or independent native speaker has reviewed the full text of any edition yet.
