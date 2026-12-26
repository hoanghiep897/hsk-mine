import type { ReactNode } from 'react'
import type { Lesson } from '../../core/content/schema'
import { ButtonLink } from '../../ui/Button'
import { ExercisePage } from '../../ui/Shell'
import { lessonPath } from './lessonParts'

type Props = { title: string; lesson: Lesson; headline: string; children?: ReactNode }

/** Màn hình kết thúc một phần luyện thêm. */
export function PartDone({ title, lesson, headline, children }: Props) {
  return (
    <ExercisePage
      title={title}
      closeTo={lessonPath(lesson.id)}
      step={1}
      total={1}
      footer={
        <ButtonLink isExit to={lessonPath(lesson.id)} className="w-full">
          Xong
        </ButtonLink>
      }
    >
      <h2 className="text-4xl font-bold">{headline}</h2>
      <div className="mt-6">{children}</div>
    </ExercisePage>
  )
}
