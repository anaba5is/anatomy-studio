import type { DrillState } from './drill-state.ts';
import { spotterURL } from './explorer-state.ts';
import { preserveLanguage } from './translations/language.ts';
import type { Session } from './studio.ts';

// Share the active exercise. Classroom links may contain unrelated parameters or a private fragment.
export function shareLessonURL(href: string, run: Session, drill: DrillState | null, recall: boolean, bones: boolean) {
  const { lesson, phase, index } = run;
  const url = new URL(href);
  if (lesson.id === 'missed-review' || !['https:', 'http:'].includes(url.protocol)) return null;
  const level = url.searchParams.get('level');
  const track = url.searchParams.get('track');
  url.username = url.password = url.search = url.hash = '';
  preserveLanguage(href, url);
  if (lesson.id === 'spotter') {
    return lesson.spotterKeys?.length ? spotterURL(url.href, lesson.spotterKeys, lesson.sex, recall, bones) : null;
  }
  const params = url.searchParams;
  params.set('practical', lesson.id);
  if (level === 'undergraduate' || level === 'preclinical') params.set('level', level);
  if (lesson.id === 'mixed' && lesson.modules?.length) {
    params.set('track', lesson.modules.every(lab => lab.sex === 'male') ? 'male' : 'all');
    params.set('round', String(lesson.round ?? 0));
  } else if (track === 'all' || (track === 'male' && lesson.sex === 'male')) params.set('track', track);
  if (phase === 'learn') {
    params.set('step', String(index + 1));
    if (drill) {
      params.set('practice', drill.scope ?? 'step');
      if (drill.slot && drill.slot > 1) params.set('landmark', String(drill.slot));
    }
  } else params.set('quiz', recall && lesson.id !== 'mixed' ? 'recall' : '1');
  return url.href;
}
