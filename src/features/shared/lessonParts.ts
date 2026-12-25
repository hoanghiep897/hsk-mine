import { doneParts, partsOf, type LessonPart, type LessonProgress } from '../../core/progress/progress'
import type { Lesson } from '../../core/content/schema'

export const PART_INFO: Readonly<Record<LessonPart, { title: string; detail: string }>> = {
  hoc: { title: 'Học câu mới', detail: 'Nghe, xem pinyin và nghĩa' },
  thanh: { title: 'Luyện thanh', detail: 'Nghe rồi chọn thanh' },
  nghe: { title: 'Luyện nghe', detail: 'Nghe câu, chọn nghĩa' },
  noi: { title: 'Luyện nói', detail: 'Nói theo, ghi âm, so với mẫu' },
  'hoi-thoai': { title: 'Hội thoại', detail: 'Đóng vai trong tình huống thật' },
}

export const lessonPath = (lessonId: string) => `/bai/${lessonId}`
export const partPath = (lessonId: string, part: LessonPart) => `${lessonPath(lessonId)}/${part}`

export function nextPart(lesson: Lesson, progress: readonly LessonProgress[]): LessonPart | undefined {
  const done = doneParts(progress, lesson.id)
  return partsOf(lesson).find((part) => !done.includes(part))
}
