import type { Episode } from '../../../core/content/schema'
import { Button } from '../../../ui/Button'
import { Scene } from '../../../ui/Scene'
import { SoundCheck } from '../../shared/SoundCheck'
import { StepFooter } from '../StepFooter'

type Props = {
  episode: Episode
  legIndex: number
  /** Lần đầu dùng app: thử tiếng trước, vì cả bài đều phải nghe. */
  isFirstTime: boolean
  onNext: () => void
}

export function OpeningStep({ episode, legIndex, isFirstTime, onNext }: Props) {
  const leg = episode.legs[legIndex]
  return (
    <>
      <Scene
        place={episode.place}
        partner={episode.partner}
        minhMood="nghi"
        className={`rounded-3xl sideways:hidden ${isFirstTime ? 'h-28 short:h-24' : 'aspect-[400/220]'}`}
      />
      <h2 className="mt-5 text-3xl font-bold">{leg.title}</h2>
      <p className="mt-3 text-xl leading-relaxed">{leg.opening}</p>
      {isFirstTime && (
        <div className="mt-auto pt-4 short:pt-2">
          <SoundCheck label="Bật tiếng, nghe thử" />
        </div>
      )}
      <StepFooter>
        <Button className="w-full" onClick={onNext}>
          Bắt đầu
        </Button>
      </StepFooter>
    </>
  )
}
