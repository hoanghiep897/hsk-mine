import { useState } from 'react'
import type { Phrase } from '../../../core/content/schema'
import { shuffle } from '../../../core/practice/quiz'
import { useFeedback } from '../../../app/useEffects'
import { Button } from '../../../ui/Button'
import { StepFooter } from '../StepFooter'
import type { StepProps } from '../types'

type Side = 'trung' | 'viet'
type Pick = { side: Side; phrase: Phrase }

const TILE =
  'flex min-h-20 short:min-h-16 w-full items-center justify-center rounded-2xl border-2 px-2 py-2 text-center leading-tight font-bold transition-transform active:scale-95'

function lookOf(isMatched: boolean, isPicked: boolean): string {
  if (isMatched) return 'border-good bg-good-bg opacity-50'
  return isPicked ? 'border-brand bg-sunken' : 'border-line bg-surface'
}

/** Nối câu tiếng Trung với nghĩa. Chạm vào câu tiếng Trung thì nghe. */
export function MatchStep({ step, player, onNext }: Omit<StepProps<'ghep'>, 'onResult'>) {
  const playEffect = useFeedback()
  const [columns] = useState(() => ({ trung: shuffle(step.phrases), viet: shuffle(step.phrases) }))
  const [picked, setPicked] = useState<Pick | null>(null)
  const [matched, setMatched] = useState<readonly string[]>([])
  const [mistake, setMistake] = useState<{ ids: readonly string[]; count: number }>({ ids: [], count: 0 })
  const isDone = matched.length === step.phrases.length

  const choose = (side: Side, phrase: Phrase) => {
    if (side === 'trung') void player.play(phrase.id, phrase)
    if (!picked || picked.side === side) return setPicked({ side, phrase })
    setPicked(null)
    if (picked.phrase === phrase) {
      playEffect('dung')
      return setMatched([...matched, phrase.id])
    }
    playEffect('sai')
    setMistake({ ids: [`${side}:${phrase.id}`, `${picked.side}:${picked.phrase.id}`], count: mistake.count + 1 })
  }
  const tile = (side: Side, phrase: Phrase) => {
    const isWrong = mistake.ids.includes(`${side}:${phrase.id}`)
    return (
      // Đổi key để rung lại mỗi lần sai.
      <li key={`${phrase.id}:${isWrong ? mistake.count : 0}`} className={isWrong ? 'shake' : ''}>
        <button
          type="button"
          disabled={matched.includes(phrase.id)}
          aria-pressed={picked?.side === side && picked.phrase === phrase}
          onClick={() => choose(side, phrase)}
          className={`${TILE} ${lookOf(matched.includes(phrase.id), picked?.side === side && picked.phrase === phrase)}`}
        >
          {side === 'trung' ? phrase.pinyin : phrase.meaning}
        </button>
      </li>
    )
  }
  return (
    <>
      <p className="text-xl font-bold">Nối câu với nghĩa</p>
      <p className="mt-1 text-muted">Chạm hai ô khớp nhau.</p>
      <div className="my-auto grid grid-cols-2 gap-3 pt-5">
        <ul className="space-y-3 short:space-y-2">{columns.trung.map((phrase) => tile('trung', phrase))}</ul>
        <ul className="space-y-3 short:space-y-2">{columns.viet.map((phrase) => tile('viet', phrase))}</ul>
      </div>
      <StepFooter tone={isDone ? 'good' : undefined}>
        {isDone && <p role="status" className="mb-3 text-xl font-bold text-good">Nối đủ {step.phrases.length} cặp!</p>}
        <Button className="w-full" disabled={!isDone} onClick={onNext}>
          {isDone ? 'Tiếp' : `Còn ${step.phrases.length - matched.length} cặp`}
        </Button>
      </StepFooter>
    </>
  )
}
