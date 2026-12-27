import type { Player } from '../../app/usePlayer'
import type { DialogueLine, Lesson } from '../../core/content/schema'
import type { VoiceClip } from '../../platform/storage/voiceDiary'

/** Câu để dành của mỗi tập: câu dài nhất mà người học nói trong hội thoại, vì câu dài mới thấy rõ tiến bộ. */
export function keepsakeLine({ dialogue }: Lesson): DialogueLine {
  const own = dialogue.lines.filter(({ role }) => role === dialogue.learnerRole)
  return own.reduce((longest, line) => (line.hanzi.length > longest.hanzi.length ? line : longest))
}

export const dateLabel = (date: Date) => date.toLocaleDateString('vi-VN', { day: 'numeric', month: 'numeric', year: 'numeric' })

/** Phát một bản ghi đã cất. Địa chỉ tạm chỉ sống trong lúc phát, để không giữ bản ghi trong bộ nhớ. */
export async function playKept(player: Player, name: string, { recording }: VoiceClip): Promise<void> {
  const url = URL.createObjectURL(recording)
  try {
    await player.playUrl(name, url)
  } finally {
    URL.revokeObjectURL(url)
  }
}

/** Mã giữ giọng của bài tự giới thiệu. Trùng dạng với mã bài nhưng không có bài nào tên như vậy. */
export const SPEECH_KEEPSAKE = 'tu-gioi-thieu'

const RETELL_PREFIX = 'ke-lai/'
/** Mã giữ giọng khi kể lại một đoạn nhật ký. */
export const retellKeepsake = (clipId: string) => `${RETELL_PREFIX}${clipId}`
/** Mã đoạn nhật ký của bản ghi này, null nếu là bản ghi loại khác. */
export const retoldClip = (keepsake: string) => (keepsake.startsWith(RETELL_PREFIX) ? keepsake.slice(RETELL_PREFIX.length) : null)
