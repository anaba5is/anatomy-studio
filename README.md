# Anatomy Studio

A free, open-source 3D human anatomy atlas and preclinical gross anatomy course for the browser.

**[Open Anatomy Studio](https://anatomystudio.org/)** · [Course](https://anatomystudio.org/?course=1) · [Compare models](https://anatomystudio.org/?compare=1)

[English](https://anatomystudio.org/?lang=en) · [Español](https://anatomystudio.org/?lang=es) · [Português (Brasil)](https://anatomystudio.org/?lang=pt-BR) · [Français](https://anatomystudio.org/?lang=fr) · [简体中文](https://anatomystudio.org/?lang=zh-CN)

[![The male model in Anatomy Studio, separated into arteries, veins, skeleton with organs, nerves and muscles, with the list of systems on the left](docs/viewer-preview.jpg)](https://anatomystudio.org/?body=male&layout=explode)

## [Help improve Anatomy Studio](https://anatomystudio.org/contribute/)

| Start with one task | What to share |
| --- | --- |
| [Try the viewer on your phone](https://github.com/anaba5is/anatomy-studio/issues/2) | Which control did you try first when switching models? |
| [Review the female calf muscles](https://github.com/anaba5is/anatomy-studio/issues/6) | Check one attachment on both sides and include a reference. |
| [Find a female diaphragm dataset](https://github.com/anaba5is/anatomy-studio/issues/5) | Link the original dataset and its reuse terms. |
| [Improve search](https://github.com/anaba5is/anatomy-studio/issues/4) | Report a missed everyday term or add a tested synonym. |

[All tasks](https://github.com/anaba5is/anatomy-studio/issues) · [Contribution guide](CONTRIBUTING.md) · [Roadmap](docs/roadmap.md) · [Contributors](https://github.com/anaba5is/anatomy-studio/graphs/contributors)

## Explore and study

Explore the [male](https://anatomystudio.org/?body=male) and [female](https://anatomystudio.org/?body=female) models, separate anatomical systems and move individual structures. Search accepts anatomical names and many everyday ones, such as “kneecap”.

The viewer includes layered dissection and a movable cut through the body in three directions. Cuts through the trunk are paired with axial CT for the male model, and with CT and photographs of one donated body for the female model. Labels on the female images are drafts that an anatomist has not reviewed.

The course includes 57 labs and 285 questions, with guided dissection and spaced review. It opens with the 50 labs that use the male model. Choose **All labs** in the filter to add the seven female labs. Study progress is stored in the browser. Unfinished quizzes can resume locally and are stored separately from the downloadable progress backup. If you used the [GitHub Pages fallback](https://anaba5is.github.io/anatomy-studio/), open Course there and choose **Back up progress**, then **Download**. On anatomystudio.org, open the same menu and choose **Restore**.

[Naming quiz](https://anatomystudio.org/?practical=bronchial-tree&quiz=recall) · [Landmark practice](https://anatomystudio.org/?practical=bronchial-tree&practice=block) · [Viewer guide](docs/viewer-guide.md) · [Course map](docs/course-map.md)

## Run locally

Use Node.js 24. Models are included.

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm run dev
```

Open [localhost:3016](http://127.0.0.1:3016/).

Use **Language** in the top bar to switch without losing your place. The [language guide](docs/languages.md) includes search examples, course filters and review checks.

For offline study, run `npm ci` while connected, then `npm run build`. Keep the project folder and its dependencies. Use `npm run preview` and [localhost:4173](http://127.0.0.1:4173/) for subsequent sessions.

## Sources

For educational use. The course has not been reviewed by faculty. Model sources include BodyParts3D and the Human Reference Atlas. Some structures are reconstructed or fitted from different donors. See [model sources, licenses and limitations](public/ATTRIBUTION.md).

Code under [MIT](LICENSE), based on [Human Atlas](https://github.com/slorksmo/Human-Atlas).
