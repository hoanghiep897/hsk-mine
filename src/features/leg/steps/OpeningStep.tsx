import type { Episode } from '../../../core/content/schema'
import { Button } from '../../../ui/Button'
import { Scene } from '../../../ui/Scene'
import { StepFooter } from '../StepFooter'

export function OpeningStep({ episode, legIndex, onNext }: { episode: Episode; legIndex: number; onNext: () => void }) {
  const leg = episode.legs[legIndex]
  return (
    <>
      <Scene
        place={episode.place}
        partner={episode.partner}
        minhMood="nghi"
        className="aspect-[400/220] rounded-3xl"
      />
      <h2 className="mt-5 text-3xl font-bold">{leg.title}</h2>
      <p className="mt-3 text-xl leading-relaxed">{leg.opening}</p>
      <StepFooter>
        <Button className="w-full" onClick={onNext}>
          Bắt đầu
        </Button>
      </StepFooter>
    </>
  )
}
