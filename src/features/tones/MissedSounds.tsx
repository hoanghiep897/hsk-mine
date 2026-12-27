import { usePlayer } from '../../app/usePlayer'
import { worstToneMix } from '../../core/practice/toneMix'
import { Button } from '../../ui/Button'
import { PlayFailureNotice } from '../shared/audioMessages'
import type { Missed } from './rounds'

/** Các âm vừa nghe nhầm, chạm để nghe lại. Hay nhầm hai thanh nào thì nói rõ cách phân biệt. */
export function MissedSounds({ heading, sounds, mixes }: Missed) {
  const player = usePlayer()
  const mix = worstToneMix(mixes)
  if (sounds.length === 0) return null
  return (
    <div className="mt-4">
      {mix && (
        <div className="mb-4">
          <h2 className="text-lg font-bold">Hay nhầm thanh {mix.tones.join(' với thanh ')}</h2>
          <p className="mt-1">{mix.hint}</p>
        </div>
      )}
      <h2 className="text-lg font-bold">{heading}</h2>
      <PlayFailureNotice failure={player.failure} />
      <div className="mt-2 flex flex-wrap gap-2">
        {sounds.map(({ pinyin, clip }) => (
          <Button key={clip.hanzi} variant="secondary" icon="play" onClick={() => void player.play(clip.hanzi, clip)}>
            {pinyin}
          </Button>
        ))}
      </div>
    </div>
  )
}
