import { useCallback, useLayoutEffect, useRef } from 'react';
import { Box, EyeOff, Layers3, LocateFixed, Undo2 } from 'lucide-react';
import type { Concept, SceneState } from './anatomy';
import { held } from './dissection';
import { useLanguage } from './translations/LanguageProvider';

export function DetailActions({
  scene,
  concept,
  focus,
  anchor,
  restorePart,
  isolate,
  ghost,
  hide,
}: {
  scene: SceneState;
  concept: Concept;
  focus: () => void;
  anchor: () => void;
  restorePart: () => void;
  isolate: () => void;
  ghost?: () => void;
  hide: () => void;
}) {
  const { t } = useLanguage();
  const fadePrimary = !!ghost && !scene.isolate;
  const isolateButton = useRef<HTMLButtonElement>(null);
  const fadeButton = useRef<HTMLButtonElement>(null);
  const returnFocus = useRef(false);
  // Capture focus before React removes an action that changes rows.
  const trackIsolation = useCallback((node: HTMLButtonElement | null) => {
    if (!node && isolateButton.current && isolateButton.current === document.activeElement) returnFocus.current = true;
    isolateButton.current = node;
  }, []);
  const trackFade = useCallback((node: HTMLButtonElement | null) => {
    if (!node && fadeButton.current && fadeButton.current === document.activeElement) returnFocus.current = true;
    fadeButton.current = node;
  }, []);
  useLayoutEffect(() => {
    if (returnFocus.current) isolateButton.current?.focus({ preventScroll: true });
    returnFocus.current = false;
  }, [fadePrimary]);
  const isolationAction = (
    <button ref={trackIsolation} className={fadePrimary ? 'outline' : 'primary'}
      onClick={isolate}
      title={scene.isolate ? t('Bring the other structures back (I)') : t('Hide everything else (I)')}>
      {scene.isolate ? <Undo2 aria-hidden="true" /> : <Box aria-hidden="true" />}
      {scene.isolate ? t('Show all') : t('See it alone')}
    </button>
  );
  return (
    <div className="detail-actions">
      {scene.dissection && !scene.isolate && (
        <div className="actions-row dissection-actions">
          <button className="outline" onClick={anchor} aria-pressed={held(scene)}>
            {held(scene) ? t('Release anchor') : t('Hold in place')}
          </button>
          {concept.elements.some((el) => !!scene.offsets?.[el]) && (
            <button className="outline" onClick={restorePart}>
              <Undo2 />
              {t('Put back')}
            </button>
          )}
        </div>
      )}
      {fadePrimary ? (
        <button ref={trackFade} className="primary" onClick={ghost} data-active={!!scene.ghost}
          title={scene.ghost ? t('Show the other structures in full (G)') : t('Fade surrounding anatomy (G)')}>
          <Layers3 aria-hidden="true" />
          {scene.ghost ? t('Show all') : t('Fade the rest')}
        </button>
      ) : isolationAction}
      <div className="actions-row">
        <button className="outline" onClick={focus} title={t('Center the view on this structure (F)')}>
          <LocateFixed aria-hidden="true" />
          {scene.explode === 1 && !scene.isolate ? t('Find in body') : t('Zoom to it')}
        </button>
        {fadePrimary && isolationAction}
        <button className="outline" onClick={hide} title={t('Hide this structure (H)')}>
          <EyeOff aria-hidden="true" />
          {t('Hide')}
        </button>
      </div>
    </div>
  );
}
