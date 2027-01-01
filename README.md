# Anatomy Studio

A free, open-source 3D anatomy atlas and course that runs in your browser. Pull the body apart, follow a cross section alongside CT, and quiz yourself on what you see. No account needed.

**[Open the atlas](https://anatomystudio.org/)** · [Start the course](https://anatomystudio.org/?course=1) · [Compare the models](https://anatomystudio.org/?compare=1)

https://github.com/user-attachments/assets/763b56ea-34c4-497a-a9cd-21bf177cc98d

[Try the exploded view](https://anatomystudio.org/?body=male&layout=explode)

## Study in your language

[English](https://anatomystudio.org/?lang=en) · [Español](https://anatomystudio.org/?lang=es) · [Português (Brasil)](https://anatomystudio.org/?lang=pt-BR) · [Français](https://anatomystudio.org/?lang=fr) · [简体中文](https://anatomystudio.org/?lang=zh-CN) · [Deutsch](https://anatomystudio.org/?lang=de) · [Italiano](https://anatomystudio.org/?lang=it) · [Русский](https://anatomystudio.org/?lang=ru) · [Українська](https://anatomystudio.org/?lang=uk)

All nine languages are available for the viewer, search, reference notes, preclinical lessons and quizzes. [@yakiiivcom](https://github.com/yakiiivcom) contributed the German, Italian, Russian and Ukrainian translations. The [translation guide](docs/translating.md) shows how to correct text in those four languages using a spreadsheet. Use the language menu to switch while looking at a structure or working through a quiz. Your view and study progress stay in place. [Language guide](docs/languages.md)

[![The French atlas with the language menu open](docs/media/language-menu.jpg)](https://anatomystudio.org/?lang=fr)

## Explore and practice

- **Dissect in 3D.** Explore the [male](https://anatomystudio.org/?body=male) and [female](https://anatomystudio.org/?body=female) reference models. Separate entire systems, isolate a structure, or move it to see what lies behind it. Search also accepts everyday terms such as “kneecap.”
- **Follow a cross section.** Move a cut through the model in any of the three anatomical planes. The male trunk pairs with axial CT. The female head and trunk pair with CT and photographs of one donated body, with draft labels. [Viewer guide](docs/viewer-guide.md)
- **Practice recall.** Course has two levels. **Undergraduate** is for people new to anatomy: short labs, with names to place on the model. **Preclinical** goes deeper, with guided dissection, naming quizzes and spaced review. Undergraduate is in English for now. No instructor has reviewed either level yet. [Course map](docs/course-map.md)

[![A Spanish naming quiz shows a highlighted structure in the chest and an answer field](docs/media/spanish-naming-quiz.jpg)](https://anatomystudio.org/?lang=es&practical=thoracic-map&quiz=recall)

[Naming quiz](https://anatomystudio.org/?practical=bronchial-tree&quiz=recall) · [Landmark practice](https://anatomystudio.org/?practical=bronchial-tree&practice=block)

Study progress is saved in your browser. Unfinished quizzes can resume on the same site and are stored separately from progress backups. To move completed progress from the [GitHub Pages fallback](https://anaba5is.github.io/anatomy-studio/), open Course there, then **More options → Back up progress**. In Course on anatomystudio.org, choose **More options → Restore**.

## Contribute

Anatomy Studio is entirely volunteer-run. We do not monetize the project or pay for contributions.

You can help without writing code. Open the [female model](https://anatomystudio.org/?body=female), search for **Right clavicle** and select it. Expand **Fitted anatomy** and follow **Sources and licenses** to **Female skeletal completion** in [Attribution](public/ATTRIBUTION.md#female-skeletal-completion-bonehub-and-hra). [Reply in #27](https://github.com/anaba5is/anatomy-studio/issues/27) with the source and license you found or the first step that was unclear.

This checks the model’s source. [Independent anatomical review](docs/review-and-models.md#record-the-outcome) requires a qualified reviewer to sign off on the specific anatomy examined.

| Start here | What to share |
| --- | --- |
| [Try the viewer on your phone](https://github.com/anaba5is/anatomy-studio/issues/2) | Which control did you try first when switching models? |
| [Review the female calf muscles](https://github.com/anaba5is/anatomy-studio/issues/6) | Check one attachment on both sides and include a reference. |
| [Find a female diaphragm dataset](https://github.com/anaba5is/anatomy-studio/issues/5) | Link the original dataset and its reuse terms. |
| [Try a quiz using only the keyboard](https://github.com/anaba5is/anatomy-studio/issues/3) | In **Preclinical**, open **Trachea and bronchial branching**, switch quiz modes and copy the link. Does it open in the same mode in a new tab? |
| [Help translate the atlas](https://github.com/anaba5is/anatomy-studio/issues/23) | Suggest a language you would like to help add. |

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

Questions or concerns about the project or its sources? [Let us know](https://github.com/anaba5is/anatomy-studio/issues/new?template=concern.md).

Code under [MIT](LICENSE), based on [Human Atlas](https://github.com/slorksmo/Human-Atlas).
