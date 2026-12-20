# Contributing to Anatomy Studio

Students, instructors, artists and developers are welcome. You can help by describing a single moment in a lab where the model, label or question led you astray.

[Report a problem or propose a change](https://github.com/anaba5is/anatomy-studio/issues/new/choose)

## Choose a starting point

- **Anatomy or teaching correction** — Include the view link, model, side and structure. Explain what you expected and cite a source when possible. A diagram, fitted surface and native structure can represent different levels of evidence. Preserve that distinction in labels and assessments.
- **Small fix** — Send a focused pull request directly for a typo, broken link, reproducible bug or accessibility fix that preserves the existing interaction.
- **New interface or changed interaction** — Open a design proposal first. Describe the learner’s task and show why the existing controls fall short. Wait for @anaba5is to agree on the direction before implementing it. The maintainer makes the final design decision.
- **New geometry or media** — Discuss the source, reuse terms, registration and known limitations before importing files. Update [attribution](public/ATTRIBUTION.md) for accepted assets. The code license does not cover all datasets.

Use public examples. Keep patient information, private records and personal progress exports out of issues and pull requests.

## Design review

Read the [brand guide](docs/brand-identity.md). Keep the model visible from the first frame. Reuse existing theme variables, compact controls and solid reading panels. For example, if a learner misses Ghost mode, first try improving the existing control’s label or shortcut hint. A new floating toolbar needs a design proposal.

For visible changes, show the same task before and after at 1280 × 720 and a narrow phone width, in light and dark themes. Include the viewport sizes. Check focus order, touch access, long labels and the way back to the previous view. Mention any checks you could not perform.

## Test a change

Fork the repository and work on a branch. Use Node.js 24 as in CI.

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm run dev
```

Open http://127.0.0.1:3016/ and reproduce the task. In a second terminal run the checks used by CI.

```sh
npm test
npm run build
node scripts/validate-discovery.mjs --exhaustive
```

Keep shared URLs, structure IDs and saved lesson progress compatible. For a lab change, verify that each graded target is visible and selectable in the intended model. Update the [course map](docs/course-map.md) if the curriculum changes. Leave generated dist files out of commits.
