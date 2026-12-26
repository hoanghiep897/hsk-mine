import { useState } from 'react'
import { Link } from 'react-router'
import { useLearner } from '../../app/learner'
import { usePlayer } from '../../app/usePlayer'
import { useSoundEffect } from '../../app/useEffects'
import { numberQuestions, sayNumber, type NumberKind, type NumberQuestion, type SpokenNumber } from '../../core/practice/numbers'
import { Button } from '../../ui/Button'
import { Icon } from '../../ui/icons'
import { TabPage } from '../../ui/Shell'
import { PlayFailureNotice } from '../shared/audioMessages'
import { isClipPlaying } from '../shared/ListenButtons'
import { GameScreen, scoreRemark } from '../shared/GameScreen'
import { MissedPhrases } from '../shared/MissedPhrases'
import { NumberRound } from './NumberRound'

const KINDS: readonly { kind: NumberKind; title: string; detail: string }[] = [
  { kind: 'so', title: 'Nghe số', detail: 'Từ 1 đến 99, và số tròn trăm' },
  { kind: 'gia', title: 'Nghe giá tiền', detail: 'Như khi đi chợ, trả tiền taxi' },
  { kind: 'gia-lon', title: 'Nghe giá khó hơn', detail: 'Ba chữ số, như 128 hay 205 tệ' },
  { kind: 'gio', title: 'Nghe giờ', detail: 'Giờ hẹn, giờ tàu chạy' },
]
const COUNTING = Array.from({ length: 10 }, (_, index) => sayNumber(index + 1))

type State =
  | { step: 'chon' }
  | { step: 'choi'; kind: NumberKind; questions: readonly NumberQuestion[] }
  | { step: 'xong'; kind: NumberKind; missed: readonly SpokenNumber[]; total: number }

function CountingTable() {
  const player = usePlayer()
  return (
    <section className="mt-8">
      <h2 className="text-xl font-bold">Đếm từ 1 đến 10</h2>
      <p className="text-base text-muted">Chạm để nghe. Các số lớn đều ghép từ đây.</p>
      <PlayFailureNotice failure={player.failure} />
      <ul className="mt-3 grid grid-cols-5 gap-2">
        {COUNTING.map((item) => (
          <li key={item.answer}>
            <button
              type="button"
              onClick={() => void player.play(item.answer, item)}
              className={`flex min-h-20 w-full flex-col items-center justify-center rounded-2xl transition-transform active:scale-95 ${isClipPlaying(player, item.answer) ? 'bg-brand text-on-brand' : 'bg-surface'}`}
            >
              <span className="text-2xl font-bold tabular-nums">{item.answer}</span>
              <span className="text-lg">{item.pinyin}</span>
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}

export function NumbersPage() {
  const { finishTask } = useLearner()
  const playEffect = useSoundEffect()
  const [state, setState] = useState<State>({ step: 'chon' })
  const start = (kind: NumberKind) => {
    scrollTo(0, 0)
    setState({ step: 'choi', kind, questions: numberQuestions(kind) })
  }
  const titleOf = (kind: NumberKind) => KINDS.find((item) => item.kind === kind)?.title ?? ''

  if (state.step === 'choi') {
    const { kind, questions } = state
    return (
      <NumberRound
        kind={kind}
        title={titleOf(kind)}
        questions={questions}
        onDone={(missed) => {
          playEffect('xong')
          finishTask('choi')
          setState({ step: 'xong', kind, missed, total: questions.length })
        }}
      />
    )
  }
  if (state.step === 'xong') {
    const correct = state.total - state.missed.length
    return (
      <GameScreen
        title={`Đúng ${correct}/${state.total}`}
        mood="mung"
        actions={
          <>
            <Button onClick={() => start(state.kind)}>Chơi lại</Button>
            <Button variant="secondary" onClick={() => setState({ step: 'chon' })}>
              Chọn kiểu khác
            </Button>
          </>
        }
      >
        <p>{scoreRemark(correct, state.total)}</p>
        <MissedPhrases title="Nghe lại" phrases={state.missed} />
      </GameScreen>
    )
  }
  return (
    <TabPage>
      <Link to="/luyen-tap" className="-ml-2 inline-flex min-h-12 items-center gap-1 text-muted">
        <Icon name="back" className="size-5" />
        Luyện tập
      </Link>
      <h1 className="text-4xl font-bold">Nghe số, giá, giờ</h1>
      <p className="mt-2 text-xl">Số được đọc ngẫu nhiên, nên lượt nào cũng mới.</p>
      <ul className="mt-5 space-y-3">
        {KINDS.map(({ kind, title, detail }) => (
          <li key={kind}>
            <button
              type="button"
              onClick={() => start(kind)}
              className="flex min-h-18 w-full items-center gap-4 rounded-2xl bg-surface px-4 py-3 text-left transition-transform active:scale-[0.98]"
            >
              <span className="flex-1">
                <span className="block text-xl font-bold">{title}</span>
                <span className="text-base text-muted">{detail}</span>
              </span>
              <Icon name="next" className="size-5 text-muted" />
            </button>
          </li>
        ))}
      </ul>
      <CountingTable />
    </TabPage>
  )
}
