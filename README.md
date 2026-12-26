# Anatomy Studio

A free, open-source 3D human anatomy atlas and preclinical gross anatomy course for the browser. Pull apart anatomical systems, follow a cross section alongside CT, and quiz yourself on the structures you see.

**[Open the atlas](https://anatomystudio.org/)** · [Start the course](https://anatomystudio.org/?course=1) · [Compare the models](https://anatomystudio.org/?compare=1)

https://github.com/user-attachments/assets/763b56ea-34c4-497a-a9cd-21bf177cc98d

[Try the exploded view](https://anatomystudio.org/?body=male&layout=explode)

## Study in five languages

[English](https://anatomystudio.org/?lang=en) · [Español](https://anatomystudio.org/?lang=es) · [Português (Brasil)](https://anatomystudio.org/?lang=pt-BR) · [Français](https://anatomystudio.org/?lang=fr) · [简体中文](https://anatomystudio.org/?lang=zh-CN)

The December 25 release brings all five editions to the viewer, structure search, reference notes, lessons, and quizzes. Use the language menu to switch while looking at a structure or working through a quiz. Your view and study progress stay in place. [Language guide](docs/languages.md)

[![The French atlas with all five editions listed in the language menu](docs/media/language-menu.jpg)](https://anatomystudio.org/?lang=fr)

## Explore and practice

- **Dissect in 3D.** Explore the [male](https://anatomystudio.org/?body=male) and [female](https://anatomystudio.org/?body=female) reference models. Separate entire systems, isolate a structure, or move it to see what lies behind it. Search also accepts everyday terms such as “kneecap.”
- **Follow a cross section.** Move a cut through the model in any of the three anatomical planes. The male trunk pairs with axial CT. The female trunk pairs with CT and photographs of one donated body, with draft labels. [Viewer guide](docs/viewer-guide.md)
- **Practice recall.** The course has 57 labs and 285 questions, with guided dissection, naming quizzes, and spaced review. Course opens with 50 labs using the male model. Choose **All labs** to include the seven female labs. [Course map](docs/course-map.md)

[![A Spanish naming quiz shows a highlighted structure in the chest and an answer field](docs/media/spanish-naming-quiz.jpg)](https://anatomystudio.org/?lang=es&practical=thoracic-map&quiz=recall)

[Naming quiz](https://anatomystudio.org/?practical=bronchial-tree&quiz=recall) · [Landmark practice](https://anatomystudio.org/?practical=bronchial-tree&practice=block)

Study progress is saved in your browser. Unfinished quizzes can resume on the same site and are stored separately from progress backups. To move completed progress from the [GitHub Pages fallback](https://anaba5is.github.io/anatomy-studio/), open Course there and choose **Back up progress** and **Download**. Then choose **Restore** in Course on anatomystudio.org.

## Contribute

Try the atlas and tell us where you get stuck. Help us review a structure, find a reusable anatomy dataset, or improve a translation. You can start with a single example or a small pull request.

| Start here | What to share |
| --- | --- |
| [Try the viewer on your phone](https://github.com/anaba5is/anatomy-studio/issues/2) | Which control did you try first when switching models? |
| [Review the female calf muscles](https://github.com/anaba5is/anatomy-studio/issues/6) | Check one attachment on both sides and include a reference. |
| [Find a female diaphragm dataset](https://github.com/anaba5is/anatomy-studio/issues/5) | Link the original dataset and its reuse terms. |
| [Help with localization](https://github.com/anaba5is/anatomy-studio/issues/23) | Discuss a language you would like to help add. |

[All tasks](https://github.com/anaba5is/anatomy-studio/issues) · [Contribution guide](CONTRIBUTING.md) · [Roadmap](docs/roadmap.md) · [Contributors](https://github.com/anaba5is/anatomy-studio/graphs/contributors)

## Run locally

Use Node.js 24. Models are included.

```sh
npm ci --ignore-scripts --no-audit --no-fund
npm run dev
```

Open [localhost:3016](http://127.0.0.1:3016/).

For offline study, install dependencies and run `npm run build` while connected. Keep the project folder and its dependencies. Open subsequent sessions with `npm run preview` at [localhost:4173](http://127.0.0.1:4173/).

## Sources and review

For educational use. The course has not been reviewed by faculty. The translated editions are open for independent clinical and native-speaker review. Some structures are reconstructed or fitted from different donors.

The demo and screenshots depict the Anatomy Studio adaptations. The 3D views include BodyParts3D and Z-Anatomy geometry. The demo uses thoracic CT from 3D Slicer SampleData and abdominal CT from TotalSegmentator CT Lite. See the [model and imaging credits](public/ATTRIBUTION.md) for sources, reuse terms, and limitations.

Code under [MIT](LICENSE), based on [Human Atlas](https://github.com/slorksmo/Human-Atlas).
