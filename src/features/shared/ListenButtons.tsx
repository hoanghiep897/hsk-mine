import type { Player } from '../../app/usePlayer'
import type { Clip } from '../../platform/audio/types'
import { Button } from '../../ui/Button'

type Props = { player: Player; name: string; clip: Clip; variant?: 'primary' | 'secondary' }

/** Cặp nút nghe thường và chậm. Bấm lại khi đang phát thì dừng. */
export function ListenButtons({ player, name, clip, variant = 'secondary' }: Props) {
  const slowName = `${name}:cham`
  const toggle = (id: string, speed: 'normal' | 'slow') =>
    player.playing === id ? player.stop() : void player.play(id, clip, speed)

  return (
    <div className="flex flex-wrap gap-3">
      <Button
        variant={variant}
        data-listen
        icon={player.playing === name ? 'stop' : 'play'}
        className="flex-1 px-3! whitespace-nowrap"
        onClick={() => toggle(name, 'normal')}
      >
        Nghe
      </Button>
      <Button
        variant="secondary"
        icon={player.playing === slowName ? 'stop' : 'play'}
        className="flex-1 px-3! whitespace-nowrap"
        onClick={() => toggle(slowName, 'slow')}
      >
        Nghe chậm
      </Button>
    </div>
  )
}

export const isClipPlaying = (player: Player, name: string) =>
  player.playing === name || player.playing === `${name}:cham`
