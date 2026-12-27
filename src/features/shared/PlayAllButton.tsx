import type { Player } from '../../app/usePlayer'
import type { Clip } from '../../platform/audio/types'
import { Button } from '../../ui/Button'
import { useConversation } from './useConversation'

/** Nghe liền cả đoạn hội thoại, từ câu đầu tới câu cuối. Dùng chung `player` với danh sách câu để câu đang đọc được đánh dấu. */
export function PlayAllButton({ player, lines }: { player: Player; lines: readonly (Clip & { id: string })[] }) {
  const { isPlaying, playAll, halt } = useConversation(player, lines)
  return (
    <Button
      variant="secondary"
      icon={isPlaying ? 'stop' : 'play'}
      className="mt-3 w-full"
      onClick={() => (isPlaying ? halt() : void playAll())}
    >
      {isPlaying ? 'Dừng' : 'Nghe cả đoạn'}
    </Button>
  )
}
