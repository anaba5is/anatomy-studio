import { useCourseText } from './translations/useCourseText';
import { useLanguage } from './translations/LanguageProvider';
import { ChevronRight } from "lucide-react";
import { PRACTICALS, type Practical } from "./practicals";
import { relatedStudy } from "./related-study";
import type { Sex } from "./anatomy";

export default function RelatedStudy({
  sex,
  ids,
  open,
  quiz,
}: {
  sex: Sex;
  ids: string[];
  quiz: (lesson: Practical) => void;
  open: (lesson: Practical, step: number) => void;
}) {
  const { t } = useLanguage();
  const { course } = useCourseText();
  const links = relatedStudy(PRACTICALS, sex, ids);
  if (!links.length) return null;
  const target = links.find(({ lesson }) =>
    lesson.questions.some(q => q.correctIds?.some(id => ids.includes(id)))
  )?.lesson;
  return (
    <section className="related-study" aria-label={t('Related labs')}>
      <h3>{t('Study in a lab')}</h3>
      {links.map(({ lesson, index }) => (
        <button key={lesson.id} type="button" onClick={() => open(lesson, index)}>
          <img src={"./plates/" + lesson.id + ".webp"} alt="" loading="lazy" />
          <span>
            <small>
              {course(lesson.title)} · {t('Step')} {index + 1}
            </small>
            {course(lesson.steps[index].title)}
          </span>
          <ChevronRight aria-hidden="true" />
        </button>
      ))}
      {target && (
        <button type="button" className="lab-quiz" onClick={() => quiz(target)}>
          {t('Scored quiz')} · {course(target.title)}
        </button>
      )}
    </section>
  );
}
