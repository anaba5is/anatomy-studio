import { useLanguage } from "./i18n/LanguageProvider";
import { useCallback, useLayoutEffect, useMemo, useRef, useState } from "react";
import type { Concept } from "./anatomy";
import { displayName } from "./discovery";
import { layoutLabels, type LabelPoint as Point } from "./label-layout";
import type { Insets as Frame } from "./scene-math";
import "./structure-labels.css";

type Label = { id: string; name: string };

export function useStructureLabels(selection: Concept | null, visible: string[], enabled: boolean) {
  const [pins, setPins] = useState<Label[]>([]);
  const render = useRef<(points: Point[]) => void>(() => {});
  const onLabelPositions = useCallback((points: Point[]) => render.current(points), []);
  const labelIds = useMemo(() => (enabled ? pins.map((pin) => pin.id) : []), [pins, enabled]);
  const remove = (id: string) => setPins((old) => old.filter((pin) => pin.id !== id));
  const anchor = selection?.elements.find((id) => visible.includes(id));
  const active = pins.find((pin) => pin.id === anchor);
  return {
    labelIds,
    onLabelPositions,
    clear: () => setPins([]),
    control:
      enabled && selection && anchor
        ? {
            active: !!active,
            toggle: () =>
              active
                ? remove(anchor)
                : setPins((old) => [...old, { id: anchor, name: displayName(selection.name) }]),
          }
        : undefined,
    overlay: (frame: Frame) =>
      enabled &&
      pins.length > 0 && (
        <StructureLabels frame={frame} pins={pins} render={render} remove={remove} />
      ),
  };
}

// Keep camera movement local to this overlay. Updating the viewer on every frame
// would also recompute the inspector, layer lists and scene props.
function StructureLabels({
  frame,
  pins,
  render,
  remove,
}: {
  frame: Frame;
  pins: Label[];
  render: React.RefObject<(points: Point[]) => void>;
  remove: (id: string) => void;
}) {
  const { t, anatomy } = useLanguage();
  const [points, setPoints] = useState<Point[]>([]);
  useLayoutEffect(() => {
    render.current = setPoints;
    return () => {
      render.current = () => {};
    };
  }, [render]);
  const labels = layoutLabels(points, frame, window.innerWidth, window.innerHeight).flatMap(
    (position) => {
      const pin = pins.find((item) => item.id === position.point.id);
      return pin ? [{ ...pin, ...position }] : [];
    },
  );
  return (
    <div className="anatomy-labels">
      <svg width="100%" height="100%" aria-hidden="true">
        {labels.map(({ id, point, x, y }) => (
          <g key={id}>
            <line x1={point.x} y1={point.y} x2={x} y2={y} />
            <circle cx={point.x} cy={point.y} r="3" />
          </g>
        ))}
      </svg>
      {labels.map(({ id, name, x, y, side, maxWidth }) => (
        <button
          key={id}
          title={(anatomy(name) ?? name) + " · " + t("Remove label")}
          aria-label={t("Remove label for {name}", { name: anatomy(name) ?? name })}
          style={{
            left: x,
            top: y,
            maxWidth,
            transform: side ? "translateY(-50%)" : "translate(-100%, -50%)",
          }}
          onClick={() => remove(id)}
        >
          {anatomy(name) ?? name}
        </button>
      ))}
    </div>
  );
}
