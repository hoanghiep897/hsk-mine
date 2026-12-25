import type { ReactNode } from 'react'
import { useLearner } from '../../app/learner'
import type { Lesson } from '../../core/content/schema'
import { ButtonLink } from '../../ui/Button'
import { ExercisePage } from '../../ui/Shell'
import { lessonPath, nextPart, PART_INFO, partPath } from './lessonParts'

type Props = { title: string; lesson?: Lesson; headline: string; children?: ReactNode }

/** Màn hình kết thúc một phần luyện, dẫn thẳng tới phần kế tiếp. */
export function PartDone({ title, lesson, headline, children }: Props) {
  const { lessons } = useLearner()
  const next = lesson && nextPart(lesson, lessons)
  const closeTo = lesson ? lessonPath(lesson.id) : '/'
  return (
    <ExercisePage
      title={title}
      closeTo={closeTo}
      step={1}
      total={1}
      footer={
        lesson && next ? (
          <ButtonLink to={partPath(lesson.id, next)} className="w-full">
            Tiếp: {PART_INFO[next].title}
          </ButtonLink>
        ) : (
          <ButtonLink to="/" className="w-full">
            Về trang chủ
          </ButtonLink>
        )
      }
    >
      <h2 className="text-4xl font-bold">{headline}</h2>
      {lesson && !next && <p className="mt-3 text-xl">Bạn đã xong cả bài “{lesson.title}”.</p>}
      <div className="mt-6">{children}</div>
    </ExercisePage>
  )
}
