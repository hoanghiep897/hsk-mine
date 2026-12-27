import type { ReactNode } from 'react'
import { dropDoubleTap } from '../../ui/doubleTap'
import { Icon } from '../../ui/icons'

export type OptionState = 'open' | 'correct' | 'wrong' | 'other'

const LOOKS: Readonly<Record<OptionState, string>> = {
  open: 'border-line bg-surface',
  correct: 'border-good bg-good-bg',
  wrong: 'border-bad bg-bad-bg',
  other: 'border-line bg-surface opacity-60',
}

export function optionState<T>(option: T, target: T, chosen: T | null): OptionState {
  if (chosen === null) return 'open'
  if (option === target) return 'correct'
  return option === chosen ? 'wrong' : 'other'
}

type Props = { state: OptionState; onChoose: () => void; children: ReactNode }

export function OptionButton({ state, onChoose, children }: Props) {
  return (
    <button
      type="button"
      data-choice
      disabled={state !== 'open'}
      onClickCapture={dropDoubleTap}
      onClick={onChoose}
      className={`relative flex min-h-16 short:min-h-13 w-full items-center gap-3 rounded-2xl border-2 px-4 py-2 short:py-1 text-left text-xl font-medium ${LOOKS[state]}`}
    >
      <span className="flex-1">{children}</span>
      {state === 'correct' && (
        <span className="flex items-center gap-1 text-base font-bold text-good">
          <Icon name="check" className="size-5" />
          Đúng
        </span>
      )}
      {state === 'wrong' && <span className="text-base font-bold text-bad">Bạn chọn</span>}
    </button>
  )
}
