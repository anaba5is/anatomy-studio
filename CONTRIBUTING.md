# Contributing to Anatomy Studio

Anatomy Studio is entirely volunteer-run. We do not monetize the project or pay for contributions.

[Report a problem or suggest a change](https://github.com/anaba5is/anatomy-studio/issues/new/choose). You can report a missing structure or a confusing lab step without writing code. In the viewer, select a structure, open its **•••** menu and choose **Report a problem** to start an issue with the details filled in.

## Translation

To report a wording problem, share the page or structure link, the language, the wording you saw and the wording you suggest. The [translation guide](docs/translating.md) explains how to edit the German, Italian, Russian and Ukrainian spreadsheets.

## Anatomy and teaching

Copy the structure or lesson link and tell us which model and side you were looking at. Describe what you saw and what you expected. A reference image or citation helps us check a label, a spatial relationship or a quiz answer.

For new models, include the source, license and any changes to the geometry. Discuss the fit with the maintainer before importing files. Record accepted sources in [Attribution](public/ATTRIBUTION.md). The code license does not cover every dataset.

Keep patient information, private records and personal progress exports out of public issues and pull requests.

## Interface changes

You can submit a small bug fix, typo correction or accessibility fix directly. For a new control or a change in how the viewer works, [open a design proposal](https://github.com/anaba5is/anatomy-studio/issues/new?template=design.md) and wait for @anaba5is to agree on the approach before building it.

Follow the [brand guide](docs/brand-identity.md). Keep the model ready to use when the page opens. Reuse the existing controls, colors and type. The structure inspector uses frosted glass so the anatomy stays visible behind it.

For visible changes, include before and after screenshots of the same task at 1280 × 720 and a narrow phone width. Show both themes and list the screen sizes. Check keyboard focus, touch controls, long labels and the way back to the previous view. Mention anything you could not test.

## Run the project

Fork the repository and work on a branch. Use Node.js 24, the version used for the automated checks.

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm run dev
```

Open [the local viewer](http://127.0.0.1:3016/) and reproduce the issue. Run the checks in a second terminal.

```sh
npm test
npm run build
node scripts/validate-security.mjs --built
node scripts/validate-discovery.mjs --exhaustive
```

Keep existing links, structure IDs and saved progress working. For lab changes, check that students can see and select every graded target in the intended model. Update the [course map](docs/course-map.md) if the curriculum changes. Leave `dist/` out of commits.

## First code change

To add a [search term](https://github.com/anaba5is/anatomy-studio/issues/4), try the missing query on both models in English. Check which models include the structure under its anatomical name.

1. Add a row to `everydayQueries` in [the discovery checks](scripts/validate-discovery.mjs). Each row gives the query and the expected top result. Add a third value if the female model differs. For example, `['quads', 'Quadriceps femoris']` checks both models. In `['tailbone', null, 'Coccyx']`, the male model should return no results.
2. Run `node scripts/validate-discovery.mjs` and check that it fails on your query. If it already passes, double-check the model and language.
3. Append the synonym in [common-names.ts](app/common-names.ts). Keep the first term in place because the viewer displays it. Run the same check again and confirm it passes.

Include the query and expected results in your pull request.

## How review works

Use an existing issue when it covers your finding. For an [anatomical review or a new dataset](docs/review-and-models.md), include enough evidence to reproduce the observation. If you would like acknowledgment in the review record, specify a public handle. GitHub lists [code contributors](https://github.com/anaba5is/anatomy-studio/graphs/contributors) separately.

The maintainer reviews scope, evidence and the automated checks before merging. A merge to main runs the production and fallback deployments. Contributors do not need deployment access. Keep feedback specific and respectful. See the [code of conduct](CODE_OF_CONDUCT.md) and [private security reporting instructions](SECURITY.md).
