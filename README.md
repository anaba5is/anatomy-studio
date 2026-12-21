# Anatomy Studio

[Explore in 3D](https://anaba5is.github.io/anatomy-studio/) · [Start a lab](https://anaba5is.github.io/anatomy-studio/?practical=bronchial-tree&practice=block) · [Compare models](https://anaba5is.github.io/anatomy-studio/?compare=1)

[Open the female model](https://anaba5is.github.io/anatomy-studio/?body=female) or [try a naming quiz](https://anaba5is.github.io/anatomy-studio/?course=1&lab=bronchial-tree). In the lab, select **Name highlighted structures · Scored quiz**.

A free, open-source anatomy atlas for the browser. Pull systems apart, move organs by hand and pin labels as you explore. Practice identifying structures from different angles.

[Open the thorax](https://anaba5is.github.io/anatomy-studio/?body=male&region=thorax&layout=explode), select a structure and press **G** to fade its surroundings. Press **G** again to bring them back.

[Viewer guide](docs/viewer-guide.md) · [Course map](docs/course-map.md) · [Contributing](CONTRIBUTING.md) · [Report an issue](https://github.com/anaba5is/anatomy-studio/issues/new/choose)

## Run locally

Use Node.js 24. Models are included.

```sh
npm ci
npm run dev
```

Open [localhost:3016](http://127.0.0.1:3016/). Study progress stays in your browser.

For offline study, run `npm ci` while connected, then `npm run build`. Keep the project folder and its dependencies. Start `npm run preview` and open [localhost:4173](http://127.0.0.1:4173/). Use the same address each time to keep your local progress.

## Sources

For education only. Some structures are reconstructed or fitted from different donors. [Model sources, licenses and limitations](public/ATTRIBUTION.md)

Code under [MIT](LICENSE), based on [Human Atlas](https://github.com/slorksmo/Human-Atlas).
