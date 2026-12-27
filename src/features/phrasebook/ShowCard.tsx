import { useEffect, useRef } from 'react'
import type { Player } from '../../app/usePlayer'
import { Button } from '../../ui/Button'
import { useSystemBack } from '../../ui/navigation'
import { PlayFailureNotice } from '../shared/audioMessages'
import type { Entry } from './findPhrases'

/** Đưa máy cho người Trung đọc, khi nói mà họ chưa hiểu. Luôn hiện chữ Hán, kể cả khi đã tắt trong Cài đặt. */
export function ShowCard({ entry, player, onClose }: { entry: Entry; player: Player; onClose: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null)
  useEffect(() => dialog.current?.showModal(), [])
  // Máy đang ở tay người khác, vuốt back chỉ đóng thẻ chứ không rời Sổ câu.
  useSystemBack(onClose)
  return (
    <dialog
      ref={dialog}
      aria-label="Đưa máy cho người Trung xem"
      onClose={onClose}
      className="m-0 h-dvh max-h-none w-full max-w-none bg-page text-ink"
    >
      <div className="mx-auto flex min-h-full max-w-lg flex-col px-5 pt-[max(1.5rem,env(safe-area-inset-top))] pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <p className="text-center text-lg text-muted">{entry.meaning}</p>
        <p lang="zh-CN" className="my-auto py-6 text-center text-6xl leading-tight font-bold text-balance break-words">
          {entry.hanzi}
        </p>
        <PlayFailureNotice failure={player.failure} />
        <div className="mt-3 flex flex-wrap gap-3">
          <Button variant="secondary" icon="play" className="flex-1 px-3! whitespace-nowrap" onClick={() => void player.play(entry.id, entry)}>
            Phát to
          </Button>
          <Button className="flex-1" onClick={onClose}>
            Đóng
          </Button>
        </div>
      </div>
    </dialog>
  )
}
