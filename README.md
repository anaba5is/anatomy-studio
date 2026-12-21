# Anatomy Studio

A free, open-source 3D anatomy atlas for the browser. I started this project to help with my anatomy coursework.

**[Open Anatomy Studio](https://anaba5is.github.io/anatomy-studio/)** · [Course](https://anaba5is.github.io/anatomy-studio/?course=1) · [Compare models](https://anaba5is.github.io/anatomy-studio/?compare=1)

[![Anatomy Studio with the anatomical systems pulled apart in 3D](docs/viewer-preview.jpg)](https://anaba5is.github.io/anatomy-studio/?body=male&layout=explode)

## Explore and study

Pull anatomical systems apart, move individual organs and pin labels on the model. Explore the [male](https://anaba5is.github.io/anatomy-studio/?body=male) and [female](https://anaba5is.github.io/anatomy-studio/?body=female) references, compare them side by side, or study cross-sections alongside axial CT images of the trunk.

The preclinical gross anatomy course includes 57 labs and 285 questions, with guided dissection and spaced review. [Try a naming quiz](https://anaba5is.github.io/anatomy-studio/?practical=bronchial-tree&quiz=recall) or [practice anatomical landmarks](https://anaba5is.github.io/anatomy-studio/?practical=bronchial-tree&practice=block). Study progress stays in your browser.

[Viewer guide](docs/viewer-guide.md) · [Course map](docs/course-map.md)

## Run locally

Use Node.js 24. Models are included.

```sh
npm ci
npm run dev
```

Open [localhost:3016](http://127.0.0.1:3016/).

For offline study, run `npm ci` while connected, then `npm run build`. Keep the project folder and its dependencies. Start `npm run preview` and open [localhost:4173](http://127.0.0.1:4173/). Use the same address each time to keep your local progress.

## Contributing

Feedback from students, educators and anatomists is welcome. I would especially appreciate help improving the anatomical coverage of the female model.

[Open issues](https://github.com/anaba5is/anatomy-studio/issues) · [Contribution guide](CONTRIBUTING.md)

## Sources

For educational use. Anatomy is drawn from BodyParts3D, the Human Reference Atlas and other datasets. Some structures are reconstructed or fitted from different donors. See [model sources, licenses and limitations](public/ATTRIBUTION.md).

Code under [MIT](LICENSE), based on [Human Atlas](https://github.com/slorksmo/Human-Atlas).
