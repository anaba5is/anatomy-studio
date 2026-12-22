# Contributing to Anatomy Studio

[Report a problem or suggest a change](https://github.com/anaba5is/anatomy-studio/issues/new/choose). You can report a missing structure or a confusing lab step without writing code. In the viewer, select a structure, open its **•••** menu and choose **Report a problem** to start an issue with the details filled in.

## Anatomy and teaching

Copy the structure or lesson link and tell us which model and side you were looking at. Describe what you saw and what you expected. A reference image or citation helps us check a label, a spatial relationship or a quiz answer.

For new models, include the source, license and any changes to the geometry. Discuss the fit with the maintainer before importing files. Record accepted sources in [Attribution](public/ATTRIBUTION.md). The code license does not cover every dataset.

Keep patient information, private records and personal progress exports out of public issues and pull requests.

## Interface changes

You can submit a small bug fix, typo correction or accessibility fix directly. For a new control or a change in how the viewer works, [open a design proposal](https://github.com/anaba5is/anatomy-studio/issues/new?template=design.md) and wait for @anaba5is to agree on the approach before building it.

Follow the [brand guide](docs/brand-identity.md). Keep the model ready to use when the page opens. Reuse the existing controls, colors and type. The structure inspector uses frosted glass so the anatomy stays visible behind it.

For visible changes, include before and after screenshots of the same task at 1280 × 720 and a narrow phone width. Show both themes and list the screen sizes. Check keyboard focus, touch controls, long labels and the way back to the previous view. Mention anything you could not test.

## Run the project

Fork the repository and work on a branch. Use Node.js 24 to match CI.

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
