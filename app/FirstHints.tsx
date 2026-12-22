import { useEffect, useRef, useState, type RefObject } from 'react';
import { X } from 'lucide-react';
import { HINTS, currentHint, followHints, hintText, type HintProgress, type HintState } from './first-hints';
import './first-hints.css';

type Direction = [number, number, number];
export type TurnListener = (...to: Direction) => void;
const controlNames = /(Show all|Systems|Layers|Heart)/;

export function FirstHints({
  progress,
  state,
  hidden,
  touch,
  turn,
  facing,
  onProgress,
  onStart,
  onFinish,
  onDismiss,
}: {
  progress: HintProgress;
  state: Omit<HintState, 'turns'>;
  hidden: boolean;
  touch: boolean;
  /** Receives the camera direction as the view moves. */
  turn: RefObject<TurnListener | null>;
  /** The latest camera direction, from before the hints were on screen. */
  facing: RefObject<Direction | null>;
  onProgress: (next: HintProgress) => void;
  /** The visitor has started using the viewer. */
  onStart: () => void;
  onFinish: () => void;
  onDismiss: () => void;
}) {
  const [turns, setTurns] = useState(progress.last?.turns ?? 0);
  const [typing, setTyping] = useState(false);
  const full = { ...state, turns };
  const next = followHints(progress, full);
  const id = currentHint(next, full);

  const latest = useRef({ onProgress, onStart, onFinish });
  useEffect(() => {
    latest.current = { onProgress, onStart, onFinish };
  });
  useEffect(() => {
    if (next === progress) return;
    if (next.done.length === HINTS.length) latest.current.onFinish();
    else latest.current.onProgress(next);
  }, [next, progress]);

  // Count only movement the visitor causes, not reframing by the viewer.
  useEffect(() => {
    let from = facing.current;
    let total = 0;
    let until = 0;
    let started = false;
    const act = (event: Event) => {
      const target = event.target instanceof Element ? event.target : null;
      if (event.type !== 'pointermove' && !started) {
        started = true;
        latest.current.onStart();
      }
      if (event instanceof KeyboardEvent) {
        if (event.key === 'Tab' || event.key.startsWith('Arrow')) setTyping(true);
      } else if (event.type === 'pointerdown') setTyping(false);
      const turning = event instanceof KeyboardEvent ? event.key.startsWith('Arrow')
        : event.type === 'click' ? target?.closest('.view-float')
          : event instanceof PointerEvent && event.buttons > 0 && target?.closest('.scene');
      if (turning) until = performance.now() + 4000;
    };
    turn.current = (x, y, z) => {
      const moved = from ? Math.acos(Math.min(1, Math.max(-1, from[0] * x + from[1] * y + from[2] * z))) : 0;
      from = [x, y, z];
      if (performance.now() >= until) return;
      total += moved;
      if (total > 0.15) {
        total = 0;
        setTurns((n) => n + 1);
      }
    };
    const events = ['pointerdown', 'pointermove', 'keydown', 'click'] as const;
    events.forEach((name) => window.addEventListener(name, act, { capture: true, passive: true }));
    return () => {
      turn.current = null;
      events.forEach((name) => window.removeEventListener(name, act, true));
    };
  }, [turn, facing]);

  if (hidden || !id) return null;
  const { act, keys } = hintText(id, state.listOpen);
  const step = Math.min(next.done.length + 1, HINTS.length);
  const line = typing && keys ? keys : act;
  const other = touch || !keys ? '' : typing ? act : keys;
  return (
    <div className="explore-hint first-hint float">
      <span className="hint-steps" aria-hidden="true">
        {HINTS.map((hint, i) => <i key={hint} data-on={i < step || undefined} />)}
      </span>
      <span role="status" aria-atomic="true">
        <span className="hint-spoken">Hint {step} of {HINTS.length}. </span>
        <span className="hint-line" key={line}>
          {line.split(controlNames).map((text, i) => i % 2 ? <strong key={i}>{text}</strong> : text)}
        </span>
        {other && <span className="hint-spoken">. {other}.</span>}
      </span>
      <button
        type="button"
        className="hint-close"
        aria-label="Hide hints"
        title="Hide hints"
        onClick={(event) => {
          // From the keyboard, continue at the control that brings the hints back.
          if (event.detail === 0)
            document.querySelector<HTMLElement>('.tools [aria-label="Controls and guide"]')?.focus();
          onDismiss();
        }}
      >
        <X />
      </button>
    </div>
  );
}
