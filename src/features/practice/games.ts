import { calls, lessons, lineIndex, messages, missions, overheard, patterns, replies, situations } from '../../core/content/loadContent'
import type { Phrase } from '../../core/content/schema'
import { openCalls } from '../../core/practice/calls'
import { foundEnds, isMissionOpen } from '../../core/practice/missions'
import { isOverheardOpen, overheardId } from '../../core/practice/overheard'
import { isCloseListeningOpen } from '../../core/practice/closeListening'
import { countUnsaid } from '../../core/practice/patterns'
import { MIN_REPLIES, replyQuestions } from '../../core/practice/quickReply'
import { MIN_SITUATIONS, situationQuestions } from '../../core/practice/situations'
import type { Settings } from '../../core/progress/backup'
import { dayNumber } from '../../core/progress/studyDay'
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
  /** Còn gì mới để quay lại, ví dụ mấy đoạn chưa nghe. null khi đã xem hết. */
  news?: (learned: readonly Phrase[], settings: Settings) => string | null
  /** Vào chơi được dù chưa tới lúc gợi ý. */
  isPlayableEarly?: boolean
}

/** Các nhiệm vụ mà người học đã biết hết câu. */
function openMissions(learned: readonly Phrase[]) {
  const ids = new Set(learned.map(({ id }) => id))
  return missions.filter((mission) => isMissionOpen(mission, lineIndex, lessons, ids))
}
const countOf = (count: number, what: string): string | null => (count > 0 ? `${count} ${what}` : null)

export const GAMES: readonly Game[] = [
  {
    to: '/tu-xoay-xo', icon: 'path', title: 'Tự xoay xở', detail: 'Bạn chọn cách nói, chuyện rẽ theo bạn', skill: 'noi',
    isOpen: (learned) => openMissions(learned).length > 0,
    news: (learned, { endings }) => {
      const missing = openMissions(learned).map((mission) => mission.ends.length - foundEnds(mission, endings).length)
      return countOf(missing.reduce((sum, count) => sum + count, 0), 'kết cục chưa gặp')
    },
  },
  {
    to: '/cuoc-goi', icon: 'phone', title: 'Cuộc gọi tới', detail: 'Nghe máy, đáp lại, không có chữ để nhìn', skill: 'noi',
    isOpen: (learned) => openCalls(calls, lineIndex, lessons, learned).length > 0,
    news: (learned, settings) =>
      countOf(openCalls(calls, lineIndex, lessons, learned).filter(({ id }) => !settings.calls.includes(id)).length, 'cuộc chưa nghe'),
  },
  {
    to: '/tinh-huong', icon: 'talk', title: 'Bạn nói gì đây?', detail: 'Gặp tình huống, bật ra câu nói', skill: 'noi',
    isOpen: (learned) => situationQuestions(situations, lessons, learned).length >= MIN_SITUATIONS,
  },
  {
    to: '/dap-ngay', icon: 'reply', title: 'Đáp ngay', detail: 'Nghe người ta nói, đáp lại liền', skill: 'noi',
    isOpen: (learned) => replyQuestions(replies, lessons, learned).length >= MIN_REPLIES,
  },
  {
    to: '/nghe-len', icon: 'ear', title: 'Nghe lén', detail: 'Hội thoại, tin nhắn, nhật ký: đoán họ nói gì', skill: 'nghe',
    isOpen: (learned) => overheard.some((item) => isOverheardOpen(item, lessons, learned)),
    news: (learned, { heard }) =>
      countOf(
        [...overheard, ...messages].filter((item) => isOverheardOpen(item, lessons, learned) && !heard.includes(overheardId(item))).length,
        'đoạn chưa nghe',
      ),
  },
  {
    to: '/ghep-cau', icon: 'puzzle', title: 'Ghép câu mới', detail: 'Thay một từ, nói ra câu của mình', skill: 'noi',
    isOpen: (learned) => patterns.some((pattern) => learned.some((phrase) => phrase.id === pattern.phrase)),
    news: (learned, { said }) => countOf(countUnsaid(patterns, new Set(learned.map(({ id }) => id)), said), 'câu chưa thử'),
  },
  {
    to: '/gioi-thieu', icon: 'mic', title: 'Tự giới thiệu', detail: 'Ghép bài nói về chính bạn rồi tập', skill: 'noi', isPlayableEarly: true,
    // Bài nói có câu dài, người mới học vài tập nghe sẽ ngợp. Tập 7 học hỏi nghề nghiệp thì mới gợi ý.
    isOpen: (learned) => learned.some((phrase) => phrase.id === 'l07-lam-nghe-gi'),
  },
  {
    to: '/nghe-so', icon: 'number', title: 'Số, giá, ngày giờ', detail: 'Nghe rồi gõ lại, hoặc nhìn số rồi nói', skill: 'nghe', isPlayableEarly: true,
    // Học số ở tập 3 rồi mới gợi ý, dù lúc nào cũng vào chơi được.
    isOpen: (learned) => learned.some((phrase) => phrase.id === 'l03-bao-nhieu-tien'),
  },
  {
    to: '/nghe-ky', icon: 'search', title: 'Nghe kỹ từng từ', detail: 'Cả câu giống nhau, chỉ khác một từ. Từ nào?', skill: 'nghe',
    isOpen: (learned) => isCloseListeningOpen(patterns, new Set(learned.map(({ id }) => id))),
  },
  {
    to: '/thu-thach', icon: 'flame', title: 'Thử thách 60 giây', detail: 'Nghe và chọn nghĩa thật nhanh', skill: 'nghe',
    isOpen: (learned) => learned.length >= MIN_SPRINT_PHRASES,
    news: (_, { bestSprint }) => (bestSprint > 0 ? `Kỷ lục: ${bestSprint} câu. Phá được không?` : null),
  },
  {
    to: '/luyen-thanh', icon: 'tone', title: 'Thanh và âm khó', detail: 'Nghe đoán, và nói rồi xem giọng mình lên hay xuống', skill: 'nghe',
    isOpen: (learned) => learned.length > 0,
  },
]

/** Các trò chơi được, xoay vòng theo ngày: trò đầu là gợi ý hôm nay, các trò sau để chơi thêm. */
export function gamesForToday(learned: readonly Phrase[], now: Date): Game[] {
  const open = GAMES.filter((game) => game.isOpen(learned))
  const start = dayNumber(now) % Math.max(1, open.length)
  return [...open.slice(start), ...open.slice(0, start)]
}

/** Phải học xong tập mấy thì trò này mới mở. null nghĩa là vào chơi được rồi. */
export function lockedUntil({ isOpen, isPlayableEarly }: Game, learned: readonly Phrase[]): number | null {
  if (isPlayableEarly || isOpen(learned)) return null
  const learnedThrough = (order: number) => lessons.filter((lesson) => lesson.order <= order).flatMap(({ phrases }) => phrases)
  return lessons.find(({ order }) => isOpen(learnedThrough(order)))?.order ?? null
}
