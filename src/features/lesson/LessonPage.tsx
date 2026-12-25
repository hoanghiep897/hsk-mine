import { Link } from 'react-router'
import { useLearner } from '../../app/learner'
import type { Lesson } from '../../core/content/schema'
import { doneParts, partsOf } from '../../core/progress/progress'
import { Icon } from '../../ui/icons'
import { TabPage } from '../../ui/Shell'
import { PART_INFO, partPath } from '../shared/lessonParts'

export function LessonPage({ lesson }: { lesson: Lesson }) {
  const { lessons } = useLearner()
  const done = doneParts(lessons, lesson.id)
  return (
    <TabPage>
      <Link to="/" className="-ml-2 inline-flex min-h-12 items-center gap-1 text-muted">
        <Icon name="back" className="size-5" />
        Trang chủ
      </Link>
      <h1 className="mt-2 text-4xl font-bold">{lesson.title}</h1>
      <p className="mt-2 text-xl">{lesson.goal}</p>
      <p className="mt-1 text-muted">{lesson.phrases.length} câu và một đoạn hội thoại</p>
      <ol className="mt-6 border-b border-line">
        {partsOf(lesson).map((part) => (
          <li key={part} className="border-t border-line">
            <Link to={partPath(lesson.id, part)} className="flex min-h-20 items-center gap-4 py-3">
              <span className="flex-1">
                <span className="block text-xl font-bold">{PART_INFO[part].title}</span>
                <span className="text-base text-muted">{PART_INFO[part].detail}</span>
              </span>
              {done.includes(part) ? (
                <span className="flex items-center gap-1 font-bold text-good">
                  <Icon name="check" className="size-5" />
                  Xong
                </span>
              ) : (
                <Icon name="next" className="size-5 text-muted" />
              )}
            </Link>
          </li>
        ))}
      </ol>
    </TabPage>
  )
}
