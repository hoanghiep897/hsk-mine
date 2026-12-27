import { useState } from 'react'
import { useLearner } from '../../app/learner'
import { usePlayer } from '../../app/usePlayer'
import { useFeedback } from '../../app/useEffects'
import { numberQuestions, sayNumber, type NumberKind, type NumberQuestion, type SpokenNumber } from '../../core/practice/numbers'
import { BackLink } from '../../ui/BackLink'
import { Button } from '../../ui/Button'
import { Choices } from '../../ui/Choices'
import { Icon } from '../../ui/icons'
import { TabPage } from '../../ui/Shell'
import { PlayFailureNotice } from '../shared/audioMessages'
import { isClipPlaying } from '../shared/ListenButtons'
import { GameScreen, scoreRemark } from '../shared/GameScreen'
import { MissedPhrases } from '../shared/MissedPhrases'
import { NumberRound } from './NumberRound'
import { SayRound, type SayItem } from './SayRound'

const KINDS: readonly { kind: NumberKind; title: string; detail: string }[] = [
  { kind: 'so', title: 'số', detail: 'Từ 1 đến 99, và số tròn trăm' },
  { kind: 'gia', title: 'giá tiền', detail: 'Như khi đi chợ, trả tiền taxi' },
  { kind: 'gia-lon', title: 'giá khó hơn', detail: 'Ba chữ số, như 128 hay 205 tệ' },
  { kind: 'gio', title: 'giờ', detail: 'Giờ hẹn, giờ tàu chạy' },
  { kind: 'ngay', title: 'thứ, ngày', detail: 'Tháng nói trước, ngày nói sau' },
  { kind: 'dien-thoai', title: 'số điện thoại', detail: 'Bốn số cuối. Số 1 đọc là yāo' },
]
/** Loại số có cách nói riêng thì nhắc trước. Thứ trong tuần cũng thuộc loại "ngay", nhưng không có tháng để nhắc. */
function sayHint(kind: NumberKind, meaning: string): string {
  if (kind === 'dien-thoai') return 'Đọc từng số một. Số 1 đọc là yāo.'
  if (kind === 'ngay' && meaning.includes('tháng')) return 'Nói to bằng tiếng Trung. Tháng trước, ngày sau.'
  return 'Nói to bằng tiếng Trung.'
}
const COUNTING = Array.from({ length: 10 }, (_, index) => sayNumber(index + 1))

type Skill = 'nghe' | 'noi'
const SKILLS: readonly { value: Skill; label: string; hint: string }[] = [
  { value: 'nghe', label: 'Nghe', hint: 'Nghe đọc rồi gõ hoặc chọn số.' },
  { value: 'noi', label: 'Nói', hint: 'Nhìn số rồi tự nói, sau đó nghe câu mẫu.' },
]
const titleOf = (kind: NumberKind, skill: Skill) =>
  `${skill === 'nghe' ? 'Nghe' : 'Nói'} ${KINDS.find((item) => item.kind === kind)?.title ?? ''}`

type State =
  | { step: 'chon' }
  | { step: 'choi'; kind: NumberKind; questions: readonly NumberQuestion[] }
  | { step: 'xong'; kind: NumberKind; missed: readonly SpokenNumber[]; total: number }
  | { step: 'noi-xong'; kind: NumberKind; stumbled: readonly SayItem[]; total: number }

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

function AgainButtons({ onAgain, onPick }: { onAgain: () => void; onPick: () => void }) {
  return (
    <>
      <Button onClick={onAgain}>Chơi lại</Button>
      <Button variant="secondary" onClick={onPick}>
        Chọn kiểu khác
      </Button>
    </>
  )
}

export function NumbersPage() {
  const { finishGame } = useLearner()
  const playEffect = useFeedback()
  const [state, setState] = useState<State>({ step: 'chon' })
  const [skill, setSkill] = useState<Skill>('nghe')
  const start = (kind: NumberKind) => {
    scrollTo(0, 0)
    setState({ step: 'choi', kind, questions: numberQuestions(kind) })
  }
  const pickAnother = () => setState({ step: 'chon' })
  const finish = (result: State) => {
    playEffect('xong')
    finishGame('/nghe-so')
    setState(result)
  }

  if (state.step === 'choi') {
    const { kind, questions } = state
    if (skill === 'noi') {
      return (
        <SayRound
          title={titleOf(kind, skill)}
          items={questions.map(({ target }) => ({ id: target.id, sentence: target }))}
          onClose={pickAnother}
          onDone={(stumbled) => finish({ step: 'noi-xong', kind, stumbled, total: questions.length })}
        >
          {({ sentence }) => (
            <div className="my-auto text-center">
              <p className="text-6xl leading-tight font-bold tabular-nums short:text-5xl">{sentence.meaning}</p>
              <p className="mt-4 text-xl text-muted">{sayHint(kind, sentence.meaning)}</p>
            </div>
          )}
        </SayRound>
      )
    }
    return (
      <NumberRound
        kind={kind}
        title={titleOf(kind, skill)}
        questions={questions}
        onClose={pickAnother}
        onDone={(missed) => finish({ step: 'xong', kind, missed, total: questions.length })}
      />
    )
  }
  if (state.step === 'noi-xong') {
    return (
      <GameScreen title={`Nói được ${state.total - state.stumbled.length}/${state.total}`} mood="mung" actions={<AgainButtons onAgain={() => start(state.kind)} onPick={pickAnother} />}>
        <p>{state.stumbled.length === 0 ? 'Trả giá, hẹn giờ được rồi đấy.' : 'Lượt sau số khác, nói lại cho quen miệng.'}</p>
        <MissedPhrases title="Nói lại" phrases={state.stumbled.map(({ id, sentence }) => ({ ...sentence, id }))} />
      </GameScreen>
    )
  }
  if (state.step === 'xong') {
    const correct = state.total - state.missed.length
    return (
      <GameScreen
        title={`Đúng ${correct}/${state.total}`}
        mood="mung"
        actions={<AgainButtons onAgain={() => start(state.kind)} onPick={pickAnother} />}
      >
        <p>{scoreRemark(correct, state.total)}</p>
        <MissedPhrases title="Nghe lại" phrases={state.missed} />
      </GameScreen>
    )
  }
  return (
    <TabPage>
      <BackLink to="/luyen-tap">Luyện tập</BackLink>
      <h1 className="text-4xl font-bold">Số, giá, ngày giờ</h1>
      <p className="mt-2 text-xl">Số lấy ngẫu nhiên, nên lượt nào cũng mới.</p>
      <div className="mt-4">
        <Choices name="ky-nang" options={SKILLS} value={skill} onChange={setSkill} />
        <p className="mt-2 text-base text-muted">{SKILLS.find(({ value }) => value === skill)?.hint}</p>
      </div>
      <ul className="mt-5 space-y-3">
        {KINDS.map(({ kind, detail }) => (
          <li key={kind}>
            <button
              type="button"
              onClick={() => start(kind)}
              className="flex min-h-18 w-full items-center gap-4 rounded-2xl bg-surface px-4 py-3 text-left transition-transform active:scale-[0.98]"
            >
              <span className="flex-1">
                <span className="block text-xl font-bold">{titleOf(kind, skill)}</span>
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
