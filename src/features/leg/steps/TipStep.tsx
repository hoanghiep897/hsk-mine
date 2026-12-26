import type { IntroCard } from '../../../core/content/schema'
import type { Player } from '../../../app/usePlayer'
import { Button } from '../../../ui/Button'
import { TipCard } from '../../shared/TipCard'
import { StepFooter } from '../StepFooter'

export function TipStep({ card, player, onNext }: { card: IntroCard; player: Player; onNext: () => void }) {
  return (
    <>
      <p className="mb-2 font-bold text-sun-ink">Mẹo nhỏ</p>
      <TipCard card={card} player={player} />
      <StepFooter>
        <Button className="w-full" onClick={onNext}>
          Đã hiểu
        </Button>
      </StepFooter>
    </>
  )
}
