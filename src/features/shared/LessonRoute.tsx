import type { ComponentType } from 'react'
import { useParams } from 'react-router'
import { findLesson } from '../../core/content/loadContent'
import type { Lesson } from '../../core/content/schema'
import { ButtonLink } from '../../ui/Button'
import { TabPage } from '../../ui/Shell'

/** Lấy bài từ địa chỉ trang. Bài không tồn tại thì báo rõ. */
export function LessonRoute({ page: Page }: { page: ComponentType<{ lesson: Lesson }> }) {
  const lesson = findLesson(useParams().lessonId)
  if (lesson) return <Page key={lesson.id} lesson={lesson} />
  return (
    <TabPage>
      <h1 className="text-3xl font-bold">Không tìm thấy bài này</h1>
      <p className="my-4">Bài có thể chưa ra mắt hoặc địa chỉ bị sai.</p>
      <ButtonLink isExit to="/">Về trang chủ</ButtonLink>
    </TabPage>
  )
}
