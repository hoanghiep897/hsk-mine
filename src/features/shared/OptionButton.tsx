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

/** Nhãn nằm đè lên viền. Để trong dòng thì câu dài bị xuống hàng, các nút khác xê dịch ngay lúc đang bấm nhanh. */
const TAG = 'absolute -top-3 right-3 flex items-center gap-1 rounded-full border-2 px-2 text-sm font-bold'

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
        <span className={`${TAG} border-good bg-good-bg text-good`}>
          <Icon name="check" className="size-4" />
          Đúng
        </span>
      )}
      {state === 'wrong' && <span className={`${TAG} border-bad bg-bad-bg text-bad`}>Bạn chọn</span>}
    </button>
  )
}
