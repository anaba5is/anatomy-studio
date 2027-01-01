import { useLanguage } from './translations/LanguageProvider';
import { Picker } from './Picker';
import { useState } from "react";
import models from "./sparc.json";

export function SparcView({ cardiac, right }: { cardiac: boolean; right: boolean }) {
  const { t, label: ui } = useLanguage();
  const [side, setSide] = useState<"left" | "right">(right ? "right" : "left");
  const [donor, setDonor] = useState(false);
  const [angle, setAngle] = useState(35);
  const [subject, setSubject] = useState("male");
  const options = [
    {
      key: "male",
      name: side === "left" ? "Male · f001" : "Male · f010",
      data: side === "left" ? models.f001.left : models.f010.right,
    },
    { key: "f007", name: "Male · f007", data: models.f007[side] },
    { key: "f018", name: "Female · f018", data: models.f018[side] },
    ...(side === "left" ? [{ key: "f006", name: "Female · f006", data: models.f006.left }] : []),
  ];
  const current = options.find((o) => o.key === subject) ?? options[0];
  const sample = donor ? current.data : models.M000[side];
  const { trunk, branch } = cardiac ? models.M000[side].cardiac : sample.recurrent;
  const points: Record<string, number[]> = sample.points;
  const origin = points[branch[0]];
  const radians = (angle * Math.PI) / 180;
  const radius = Math.max(
    ...[...trunk, ...branch].map((i) => Math.hypot(...points[i].map((v, j) => v - origin[j]))),
  );
  function project(i: number) {
    const [x, y, z] = points[i].map((v, j) => ((v - origin[j]) * 119) / radius);
    return [130 + x * Math.cos(radians) - y * Math.sin(radians), 130 - z];
  }
  const line = (ids: number[]) => ids.map((i) => project(i).join(",")).join(" ");
  const target = cardiac ? "Cardiac branch" : "Recurrent laryngeal nerve";
  return (
    <details className="members sparc">
      <summary>
        {t('Explore SPARC')} · {cardiac ? t('Deep cardiac branches') : t('Recurrent laryngeal nerves')}
      </summary>
      <div className="sparc-options">
        {(["left", "right"] as const).map((s) => (
          <button
            key={s}
            aria-pressed={side === s}
            onClick={() => {
              if (s === "right" && subject === "f006") setSubject("f018");
              setSide(s);
            }}
          >
            {s === "left" ? t('Left') : t('Right')}
          </button>
        ))}
      </div>
      {!cardiac && (
        <div className="sparc-options">
          <button aria-pressed={!donor} onClick={() => setDonor(false)}>
            {t('Virtual path')}
          </button>
          <button aria-pressed={donor} onClick={() => setDonor(true)}>
            {t('Donor segment')}
          </button>
        </div>
      )}
      {donor && (
        <label>
          {t('Source · {n} points', { n: branch.length })}
          <Picker
            label={t('Donor source')}
            value={current.key}
            onChange={setSubject}
            options={options.map(o => ({ value: o.key, label: o.name.split(" · ").map(s => ui(s)).join(" · ") }))}
          />
        </label>
      )}
      <svg
        viewBox="0 0 260 260"
        role="img"
        aria-label={
          t('{side} {target} and adjacent vagus trunk, {source}', {
            side: ui(side), target: t(target), source: t(donor ? 'donor segment' : 'virtual model'),
          })
        }
      >
        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          <polyline stroke="#8ac4ed" strokeWidth="5" points={line(trunk)} />
          <polyline stroke="#ffb568" strokeWidth="3" points={line(branch)} />
        </g>
        {(donor ? [branch[0]] : branch).map((i) => (
          <circle
            key={i}
            cx={project(i)[0]}
            cy={project(i)[1]}
            r={i === branch[0] ? 4 : 2.5}
            fill={i === branch[0] ? "white" : "#ffb568"}
          />
        ))}
      </svg>
      <label>
        {t('Rotate view')} · {angle}°
        <input
          type="range"
          min="0"
          max="360"
          value={angle}
          onChange={(e) => setAngle(e.currentTarget.valueAsNumber)}
        />
      </label>
      <p>
         {t(cardiac
          ? 'Blue shows the vagus trunk. Orange traces the cardiac branch from the white junction.'
          : 'Blue shows the vagus trunk. Orange traces the recurrent laryngeal nerve from the white junction.')}
      </p>
      <p>
        {donor
          ? <>{current.name.split(' · ').map(s => ui(s)).join(' · ')}. {t('This segment ends where the source labeling stops. It cannot establish the full route to the larynx.')}
            {subject === 'male' && ' ' + t('Switching sides also switches donors.')}</>
          : cardiac
            ? t('Virtual model M000. This branch leads toward the deep cardiac plexus. The network itself is omitted.')
            : t('Virtual model M000. The branch follows a literature-based route. Compare the turn on each side.')}
      </p>
      <p>
        {t('Each view fits its own source coordinates. Lines connect source points and do not show nerve thickness.')}
      </p>
      <a
        className="ref-link"
        href="https://doi.org/10.26275/tjzi-muqm"
        target="_blank"
        rel="noopener noreferrer"
      >
        Lin et al. · SPARC 426 v7 · CC BY 4.0
      </a>
    </details>
  );
}
