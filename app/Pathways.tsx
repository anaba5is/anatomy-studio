import { useReferenceText } from './translations/useReferenceText';
import { displayName } from './discovery';
import { useLanguage } from './translations/LanguageProvider';
import { Picker } from './Picker';
import { ChevronDown } from "lucide-react";
import { useMemo, useState } from "react";
import type { Atlas, Concept } from "./anatomy";
import { pathwaysFor, routeIds } from "./pathways-data";
import "./pathways.css";

type Props = {
  atlas: Atlas;
  concept: Concept;
  onShow: (ids: string[], highlight: string[]) => void;
  onRestore: () => void;
};

export function Pathways({ atlas, concept, onShow, onRestore }: Props) {
  const { t, label: ui, anatomy, locale } = useLanguage();
  const sideLabel = (s: string) => locale === 'en' ? s : t(s === 'Left' ? 'Left side' : 'Right side');
  const refText = useReferenceText();
  const routeName = (name: string) => name.split(' · ').map(s =>
    s === 'Left' || s === 'Right' ? sideLabel(s) : refText(s)
  ).join(' · ');
  const stageText = (text: string) => {
    const count = /^(\d+) matching parts$/.exec(text);
    return count ? t('{n} matching parts', { n: Number(count[1]) }) : anatomy(displayName(text)) ?? refText(text);
  };
  const routes = useMemo(() => pathwaysFor(atlas, concept), [atlas, concept]);
  const [choice, setChoice] = useState(0);
  const [index, setIndex] = useState<number | null>(null);
  const [revealed, setRevealed] = useState(false);
  const route = routes[choice] ?? routes[0];
  if (!route) return null;
  const stage = index === null ? undefined : route.stages[index];
  const restore = () => {
    if (index !== null) onRestore();
    setIndex(null);
    setRevealed(false);
  };
  const show = (step: number, option = choice) => {
    const target = routes[option];
    if (!target?.stages[step]) return;
    setChoice(option);
    setIndex(step);
    setRevealed(false);
    onShow(routeIds(target), target.stages[step].ids);
  };
  const compareOnly = routes.length === 1 && route.kind === "Compare";
  return (
    <details
      className="pathways"
      onToggle={(e) => {
        if (!e.currentTarget.open) restore();
      }}
    >
      <summary>
        {compareOnly ? t('Compare left and right') : t('Explore connections')}
        {routes.length > 1 && <span>{t('{n} views', { n: routes.length })}</span>}
        <ChevronDown aria-hidden="true" />
      </summary>
      {routes.length > 1 && (
        <Picker
          label={t('Anatomy view')}
          value={String(choice)}
          onChange={value => show(0, Number(value))}
          options={routes.map((route, i) => ({ value: String(i), label: ui(route.kind) + " · " + routeName(route.name) }))}
        />
      )}
      {routes.length === 1 && !compareOnly && (
        <strong>
          {ui(route.kind)} · {routeName(route.name)}
        </strong>
      )}
      <p className="pathways-note">
        {route.kind === "Attachments"
          ? t('Select a stage to highlight the whole attachment bone or muscle. Exact footprints are not mapped.')
          : route.kind === "Compare"
            ? t('Select a side to highlight it in the pair. Mirrored anatomy may repeat the same shape.')
            : route.kind === "Nerve"
              ? t('Select a stage to follow the nerve and its targets. Small connecting branches may be absent.')
              : t('Select a stage to trace the direction of blood flow through these vessels.')}
      </p>
      <div className="pathways-steps">
        {route.stages.map((s, i) => (
          <button
            type="button"
            key={s.name}
            aria-pressed={index === i && !revealed}
            onClick={() => show(i)}
          >
            <span>{i + 1}</span>
            {route.kind === 'Compare' ? sideLabel(s.name) : refText(s.name)}
          </button>
        ))}
      </div>
      <div aria-live="polite">
        {stage && !revealed && <p>{stageText(stage.text)}</p>}
        {route.lesion && (
          <div className="pathways-lesion">
            <strong>{t('Localize the lesion')}</strong>
            <p>{refText(route.lesion.question)}</p>
            {revealed && <p>{refText(route.lesion.result)}</p>}
            <button
              type="button"
              aria-expanded={revealed}
              onClick={() => {
                if (revealed) {
                  show(0);
                  return;
                }
                setRevealed(true);
                setIndex(0);
                onShow(routeIds(route), route.lesion!.ids);
              }}
            >
              {revealed ? t('Return to route') : t('Reveal muscle targets')}
            </button>
          </div>
        )}
      </div>
      {index !== null && (
        <button className="pathways-return" type="button" onClick={restore}>
          {t('Show all')}
        </button>
      )}
      {route.source && (
        <a
          className="ref-link"
          href={"https://teachmeanatomy.info/" + route.source}
          target="_blank"
          rel="noopener noreferrer"
        >
          TeachMeAnatomy
        </a>
      )}
    </details>
  );
}
