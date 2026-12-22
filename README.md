# Anatomy Studio

A free, open-source 3D human anatomy atlas and preclinical gross anatomy course for the browser.

**[Open Anatomy Studio](https://anatomystudio.org/)** · [Course](https://anatomystudio.org/?course=1) · [Compare models](https://anatomystudio.org/?compare=1)

[![The male model in Anatomy Studio, separated into arteries, veins, skeleton with organs, nerves and muscles, with the list of systems on the left](docs/viewer-preview.jpg)](https://anatomystudio.org/?body=male&layout=explode)

## Explore and study

Explore the [male](https://anatomystudio.org/?body=male) and [female](https://anatomystudio.org/?body=female) models, separate anatomical systems and move individual structures. Search accepts anatomical names and many everyday ones, such as “kneecap”.

The viewer includes layered dissection and a movable cut through the body in three directions. Cuts through the trunk are paired with axial CT for the male model, and with CT and photographs of one donated body for the female model. Labels on the female images are drafts that an anatomist has not reviewed.

The course includes 57 labs and 285 questions, with guided dissection and spaced review. It opens with the 50 labs that use the male model. Choose **All labs** in the filter to add the seven female labs. Study progress is stored in the browser. Unfinished quizzes can resume locally and are stored separately from the downloadable progress backup. If you used the [GitHub Pages fallback](https://anaba5is.github.io/anatomy-studio/), open Course there and choose **Back up progress**, then **Download**. On anatomystudio.org, open the same menu and choose **Restore**.

[Naming quiz](https://anatomystudio.org/?practical=bronchial-tree&quiz=recall) · [Landmark practice](https://anatomystudio.org/?practical=bronchial-tree&practice=block) · [Viewer guide](docs/viewer-guide.md) · [Course map](docs/course-map.md)

## Run locally

Use Node.js 24. Models are included.

```sh
npm ci
npm run dev
```

Open [localhost:3016](http://127.0.0.1:3016/).

For offline study, run `npm ci` while connected, then `npm run build`. Keep the project folder and its dependencies. Use `npm run preview` and [localhost:4173](http://127.0.0.1:4173/) for subsequent sessions.

## Contributing

Anatomical review and usability feedback are welcome. Improving the anatomical coverage of the female model is a current priority.

[Open issues](https://github.com/anaba5is/anatomy-studio/issues) · [Contribution guide](CONTRIBUTING.md)

## Sources

For educational use. The course has not been reviewed by faculty. Model sources include BodyParts3D and the Human Reference Atlas. Some structures are reconstructed or fitted from different donors. See [model sources, licenses and limitations](public/ATTRIBUTION.md).

Code under [MIT](LICENSE), based on [Human Atlas](https://github.com/slorksmo/Human-Atlas).
