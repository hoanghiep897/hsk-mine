import type { Player } from '../../app/usePlayer'
import type { Step } from '../../core/practice/leg'

export type StepOf<K extends Step['kind']> = Extract<Step, { kind: K }>

export type StepProps<K extends Step['kind']> = {
  step: StepOf<K>
  player: Player
  /** Báo ngay khi có kết quả, để phát âm báo và ghi câu sai. */
  onResult: (isCorrect: boolean) => void
  onNext: () => void
}
