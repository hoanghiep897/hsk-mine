import type { Player } from '../../app/usePlayer'
import type { Clip } from '../../platform/audio/types'
import { Icon } from '../../ui/icons'
import { Button } from '../../ui/Button'

type Props = {
  player: Player
  name: string
  clip: Clip
  /** Thu nhỏ sau khi trả lời, nhường chỗ cho đáp án. */
  isCompact?: boolean
}

/** Nút nghe lớn cho câu hỏi chỉ có âm thanh. */
export function BigListenButton({ player, name, clip, isCompact = false }: Props) {
  const slowName = `${name}:cham`
  return (
    <div className="flex items-center justify-center gap-2">
      <button
        type="button"
        data-listen
        onClick={() => void player.play(name, clip)}
        className={`relative grid place-items-center rounded-full bg-brand text-on-brand transition-transform active:scale-95 ${isCompact ? 'size-14' : 'size-20 short:size-16'}`}
        aria-label="Nghe lại"
      >
        <Icon name="play" className={isCompact ? 'size-7' : 'size-10'} />
      </button>
      <Button variant="quiet" onClick={() => void player.play(slowName, clip, 'slow')}>
        Nghe chậm
      </Button>
    </div>
  )
}
