import { lessons, overheard, patterns, situations } from '../../core/content/loadContent'
import type { Phrase } from '../../core/content/schema'
import { isOverheardOpen } from '../../core/practice/overheard'
import { MIN_SITUATIONS, situationQuestions } from '../../core/practice/situations'
import { MIN_SPRINT_PHRASES } from '../../core/practice/sprint'
import type { IconName } from '../../ui/icons'

export type Game = {
  to: string
  icon: IconName
  title: string
  detail: string
  skill: 'nghe' | 'noi'
  /** Đã học đủ để chơi chưa. */
  isOpen: (learned: readonly Phrase[]) => boolean
}

export const GAMES: readonly Game[] = [
  {
    to: '/tinh-huong', icon: 'talk', title: 'Bạn nói gì đây?', detail: 'Gặp tình huống, bật ra câu nói', skill: 'noi',
    isOpen: (learned) => situationQuestions(situations, learned).length >= MIN_SITUATIONS,
  },
  {
    to: '/nghe-len', icon: 'ear', title: 'Nghe lén', detail: 'Nghe cả đoạn hội thoại, đoán họ nói gì', skill: 'nghe',
    isOpen: (learned) => overheard.some((item) => isOverheardOpen(item, lessons, learned)),
  },
  {
    to: '/ghep-cau', icon: 'puzzle', title: 'Ghép câu mới', detail: 'Thay một từ, nói ra câu của mình', skill: 'noi',
    isOpen: (learned) => patterns.some((pattern) => learned.some((phrase) => phrase.id === pattern.phrase)),
  },
  {
    to: '/nghe-so', icon: 'number', title: 'Nghe số, giá, giờ', detail: 'Nghe rồi gõ lại, như khi trả tiền', skill: 'nghe',
    // Học số ở tập 3 rồi mới gợi ý, dù lúc nào cũng vào chơi được.
    isOpen: (learned) => learned.some((phrase) => phrase.id === 'l03-bao-nhieu-tien'),
  },
  {
    to: '/thu-thach', icon: 'flame', title: 'Thử thách 60 giây', detail: 'Nghe và chọn nghĩa thật nhanh', skill: 'nghe',
    isOpen: (learned) => learned.length >= MIN_SPRINT_PHRASES,
  },
]

const DAY_MS = 86_400_000

/** Các trò chơi được, xoay vòng theo ngày: trò đầu là gợi ý hôm nay, các trò sau để chơi thêm. */
export function gamesForToday(learned: readonly Phrase[], now: Date): Game[] {
  const open = GAMES.filter((game) => game.isOpen(learned))
  const day = Math.round(new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime() / DAY_MS)
  const start = day % Math.max(1, open.length)
  return [...open.slice(start), ...open.slice(0, start)]
}
