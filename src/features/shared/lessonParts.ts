import type { Episode } from '../../core/content/schema'
import { LEG_PARTS, type ExtraPart, type LegPart, type PathPart } from '../../core/progress/progress'

export const EXTRA_INFO: Readonly<Record<ExtraPart, { title: string; detail: string }>> = {
  hoc: { title: 'Xem lại từng câu', detail: 'Pinyin, nghĩa, từ Hán Việt' },
  thanh: { title: 'Luyện thanh', detail: 'Nghe rồi chọn thanh' },
  nghe: { title: 'Luyện nghe cả bài', detail: 'Nghe câu, chọn nghĩa' },
  noi: { title: 'Luyện nói cả bài', detail: 'Ghi âm, so với mẫu' },
}

const isLeg = (part: PathPart): part is LegPart => part !== 'hoi-thoai'

export const lessonPath = (lessonId: string) => `/bai/${lessonId}`
export const extraPath = (lessonId: string, part: ExtraPart) => `${lessonPath(lessonId)}/${part}`
export const pathPartPath = (lessonId: string, part: PathPart) =>
  isLeg(part) ? `${lessonPath(lessonId)}/chang/${LEG_PARTS.indexOf(part) + 1}` : `${lessonPath(lessonId)}/${part}`

export function pathPartTitle(episode: Episode, part: PathPart): string {
  return isLeg(part) ? episode.legs[LEG_PARTS.indexOf(part)].title : 'Đóng vai Minh'
}
