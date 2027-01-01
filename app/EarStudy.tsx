import { useLanguage } from './translations/LanguageProvider';
import { useMemo, useState } from "react";
import { Close, Modal } from "./controls";
import { assembleEar } from "./male-ear";
import { earViews } from "./ear-views";
import AnatomyScene from "./scene";
import { initial } from "./studio";
import type { Atlas, SceneState } from "./anatomy";
import "./ear-study.css";

const ear = assembleEar<Atlas>({
  sex: "male",
  version: "Z-Anatomy ear",
  triangles: 0,
  parts: [],
  concepts: [],
  chunks: [],
});
const stepFor = (id: string) =>
  Math.max(
    0,
    earViews.findIndex(([key]) => id === "ZA:ear-" + key + "-" + id.slice(-1)),
  );

export default function EarStudy({ start, onClose }: { start: string; onClose: () => void }) {
  const { t, label: ui } = useLanguage();
  const [side, setSide] = useState(start.endsWith("-r") ? "r" : "l");
  const [step, setStep] = useState(stepFor(start));
  const [isolate, setIsolate] = useState(false);
  const [reset, setReset] = useState(0);
  const [loaded, setLoaded] = useState(0);
  const [error, setError] = useState("");
  const [key, label, description] = earViews[step];
  const state = useMemo<SceneState>(() => {
    const only = ear.concepts.find((c) => c.id === "ZA:ear-" + side)!.elements;
    const selected = ["ZA:ear-" + key + "-" + side];
    return {
      ...initial("male"),
      only,
      selected,
      isolate,
      reset,
      view: "front",
      angle: side === "l" ? 25 : -25,
      focus: isolate ? selected : undefined,
    };
  }, [side, key, isolate, reset]);

  return (
    <Modal kind="ear-study" label={t('Middle and inner ear')} onClose={onClose}>
      <header>
        <h2>{t('Middle and inner ear')}</h2>
        <Close label={t('Close ear study')} onClick={onClose} />
      </header>
      <div className="ear-toolbar">
        <div role="group" aria-label={t('Ear side')}>
          {["l", "r"].map((s) => (
            <button key={s} aria-pressed={side === s} onClick={() => setSide(s)}>
              {s === "l" ? t('Left') : t('Right')}
            </button>
          ))}
        </div>
        <button aria-pressed={isolate} onClick={() => setIsolate(!isolate)}>
          {isolate ? t('Show all') : t('Isolate')}
        </button>
        <button onClick={() => setReset((r) => r + 1)}>{t('Refocus')}</button>
      </div>
      <div className="ear-model">
        <AnatomyScene
          atlas={ear}
          state={state}
          onSelect={(id) => setStep(stepFor(id))}
          onProgress={setLoaded}
          onError={setError}
        />
        {(error || loaded < 100) && <span role="status">{ui(error) || t('Loading ear…')}</span>}
      </div>
      <section className="ear-guide">
        <div role="group" aria-label={t('Ear structures')}>
          {earViews.map(([id, title], i) => (
            <button key={id} aria-pressed={step === i} onClick={() => setStep(i)}>
              {ui(title)}
            </button>
          ))}
        </div>
        <div aria-live="polite">
          <h3>{ui(label)}</h3>
          <p>{ui(description)}</p>
        </div>
        <small>
          {t('Isolated Z-Anatomy meshes · CC BY-SA 4.0. The reference skull omits the ear cavities.')}{" "}
          <a
            href={
              "https://teachmeanatomy.info/head/organs/ear/" +
              (step < 4 ? "middle" : "inner") +
              "-ear/"
            }
            target="_blank"
            rel="noopener noreferrer"
          >
            TeachMeAnatomy
          </a>
        </small>
      </section>
    </Modal>
  );
}
