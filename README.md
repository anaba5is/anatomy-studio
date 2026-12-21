# Anatomy Studio

A free, open-source 3D human anatomy atlas and preclinical gross anatomy course for the browser.

**[Open Anatomy Studio](https://anatomystudio.org/)** · [Course](https://anatomystudio.org/?course=1) · [Compare models](https://anatomystudio.org/?compare=1)

[![Anatomy Studio with the anatomical systems pulled apart in 3D](docs/viewer-preview.jpg)](https://anatomystudio.org/?body=male&layout=explode)

## Explore and study

Explore the [male](https://anatomystudio.org/?body=male) and [female](https://anatomystudio.org/?body=female) models, separate anatomical systems and move individual structures. The viewer includes layered dissection, three-dimensional slicing and axial CT images of the trunk.

The course includes 57 labs and 285 questions, with guided dissection and spaced review. Study progress is stored in the browser. If you used the [GitHub Pages fallback](https://anaba5is.github.io/anatomy-studio/), use **Backup** in Course there and **Restore** on the new domain to transfer your progress.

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

For educational use. Model sources include BodyParts3D and the Human Reference Atlas. Some structures are reconstructed or fitted from different donors. See [model sources, licenses and limitations](public/ATTRIBUTION.md).

Code under [MIT](LICENSE), based on [Human Atlas](https://github.com/slorksmo/Human-Atlas).
