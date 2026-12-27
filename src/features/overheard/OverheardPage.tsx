import { useState } from 'react'
import { useLearner } from '../../app/learner'
import { usePlayer } from '../../app/usePlayer'
import { useFeedback } from '../../app/useEffects'
import { findLesson, lessons, messages, overheard } from '../../core/content/loadContent'
import type { Overheard } from '../../core/content/schema'
import { isOverheardOpen, overheardId } from '../../core/practice/overheard'
import { BackLink } from '../../ui/BackLink'
import { Button } from '../../ui/Button'
import { Avatar } from '../../ui/Character'
import { Icon } from '../../ui/icons'
import { ExercisePage, TabPage } from '../../ui/Shell'
import { PlayFailureNotice } from '../shared/audioMessages'
import { scoreRemark } from '../shared/GameScreen'
import { learnedPhrases } from '../shared/learned'
import { PhraseRow } from '../shared/PhraseRow'
import { PlayAllButton } from '../shared/PlayAllButton'
import { retellKeepsake } from '../voice/keepsake'
import { Recital } from '../voice/Recital'
import { OverheardSession } from './OverheardSession'
import { ShadowSession } from './ShadowSession'

const orderOf = (item: Overheard) => findLesson(item.lesson)?.order ?? 0
const ALL_ITEMS: readonly Overheard[] = [...overheard, ...messages].toSorted((a, b) => orderOf(a) - orderOf(b))
const KIND_LABELS: Readonly<Record<Overheard['kind'], string>> = { 'hoi-thoai': '', 'tin-nhan': ' · Tin nhắn', loa: ' · Loa', 'nhat-ky': ' · Nhật ký của Minh' }

type State = { step: 'chon' } | { step: 'noi'; item: Overheard } | { step: 'ke-lai'; item: Overheard; correct: number } | { step: 'nghe'; item: Overheard } | { step: 'xong'; item: Overheard; correct: number }

type TranscriptProps = { item: Overheard; correct: number; onSpeak: () => void; onRetell: () => void; onBack: () => void }

function Transcript({ item, correct, onSpeak, onRetell, onBack }: TranscriptProps) {
  const player = usePlayer()
  const nameOf = (id: string) => item.speakers.find((speaker) => speaker.id === id)?.name
  return (
    <ExercisePage
      title="Nghe lén"
      closeTo="/luyen-tap"
      onClose={onBack}
      step={1}
      total={1}
      isCountHidden
      footer={
        <div className="flex gap-3">
          <Button className="flex-1" icon="mic" onClick={onSpeak}>
            Nói đuổi
          </Button>
          <Button variant="secondary" className="flex-1" onClick={onBack}>
            Đoạn khác
          </Button>
        </div>
      }
    >
      <h2 className="text-4xl font-bold">
        Đúng {correct}/{item.questions.length}
      </h2>
      <p className="mt-1 text-xl">{scoreRemark(correct, item.questions.length)}</p>
      <h3 className="mt-6 text-xl font-bold">{item.kind === 'nhat-ky' ? 'Minh đã kể' : 'Họ đã nói'}</h3>
      <PlayAllButton player={player} lines={item.lines} />
      {item.kind === 'nhat-ky' && (
        <Button variant="secondary" icon="mic" className="mt-3 w-full" onClick={onRetell}>
          Kể lại, chỉ nhìn ý
        </Button>
      )}
      <PlayFailureNotice failure={player.failure} />
      <ol className="mt-3">
        {item.lines.map((line) => (
          <li key={line.id} className="border-t border-line pt-3">
            {/* Chỉ một người nói thì không cần nhắc tên ở từng câu. */}
            {item.speakers.length > 1 && <span className="text-base text-muted">{nameOf(line.speaker)}</span>}
            <ul className="-mt-3">
              <PhraseRow phrase={line} player={player} />
            </ul>
          </li>
        ))}
      </ol>
    </ExercisePage>
  )
}

type EpisodeRowProps = { item: Overheard; isOpen: boolean; isHeard: boolean; onStart: () => void }

function EpisodeRow({ item, isOpen, isHeard, onStart }: EpisodeRowProps) {
  const order = orderOf(item)
  if (!isOpen) {
    return <li className="flex min-h-14 items-center rounded-2xl bg-sunken px-4 text-muted">Học xong tập {order} để mở đoạn này</li>
  }
  return (
    <li>
      <button
        type="button"
        onClick={onStart}
        className="flex w-full items-center gap-[min(1rem,4vw)] rounded-2xl bg-surface px-4 py-3 text-left transition-transform active:scale-[0.98]"
      >
        <span className="flex shrink-0 -space-x-4">
          {item.speakers.map(({ id, character }) => (
            <Avatar key={id} id={character} className="size-[min(3rem,11.5vw)]" />
          ))}
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-x-2 text-base text-muted">
            {`Tập ${order}${KIND_LABELS[item.kind]}`}
            {isHeard && (
              <span className="flex items-center gap-1 font-bold text-good">
                <Icon name="check" className="size-4" />
                Đã nghe
              </span>
            )}
          </span>
          <span className="block text-xl leading-tight font-bold">{item.title}</span>
        </span>
        <Icon name="next" className="size-[min(1.25rem,6vw)] shrink-0 text-muted" />
      </button>
    </li>
  )
}

export function OverheardPage() {
  const { cards, settings, finishGame, updateSettings } = useLearner()
  const playEffect = useFeedback()
  const [state, setState] = useState<State>({ step: 'chon' })
  const goTo = (next: State) => {
    setState(next)
    scrollTo(0, 0)
  }
  if (state.step === 'nghe') {
    return (
      <OverheardSession
        item={state.item}
        closeTo="/luyen-tap"
        onClose={() => goTo({ step: 'chon' })}
        onDone={(correct) => {
          playEffect('xong')
          finishGame('/nghe-len')
          updateSettings({ heard: [...new Set([...settings.heard, overheardId(state.item)])] })
          goTo({ step: 'xong', item: state.item, correct })
        }}
      />
    )
  }
  if (state.step === 'xong') {
    const { item, correct } = state
    return <Transcript item={item} correct={correct} onSpeak={() => goTo({ step: 'noi', item })} onRetell={() => goTo({ step: 'ke-lai', item, correct })} onBack={() => goTo({ step: 'chon' })} />
  }
  if (state.step === 'ke-lai') {
    const { item, correct } = state
    const goBack = () => goTo({ step: 'xong', item, correct })
    return <Recital title={item.title} keepsake={retellKeepsake(overheardId(item))} speech={item.lines} onClose={goBack} onDone={goBack} />
  }
  if (state.step === 'noi') {
    return <ShadowSession item={state.item} closeTo="/luyen-tap" onBack={() => goTo({ step: 'chon' })} />
  }
  const learned = learnedPhrases(cards)
  const open = ALL_ITEMS.filter((item) => isOverheardOpen(item, lessons, learned))
  const isHeard = (item: Overheard) => settings.heard.includes(overheardId(item))
  // Đoạn chưa nghe nằm trên, đoạn mới mở trước. Chỉ hé một đoạn chưa mở để biết còn gì phía trước.
  const locked = ALL_ITEMS.filter((item) => !open.includes(item)).slice(0, 1)
  return (
    <TabPage>
      <BackLink to="/luyen-tap">Luyện tập</BackLink>
      <h1 className="text-4xl font-bold">Nghe lén</h1>
      <p className="mt-2 text-xl">Nghe chuyện trò, tin nhắn, loa và nhật ký của Minh, không có chữ. Bạn đoán xem họ nói gì.</p>
      <ul className="mt-5 space-y-3">
        {[...locked, ...open.toReversed().toSorted((a, b) => Number(isHeard(a)) - Number(isHeard(b)))].map((item) => (
          <EpisodeRow key={overheardId(item)} item={item} isOpen={open.includes(item)} isHeard={isHeard(item)} onStart={() => goTo({ step: 'nghe', item })} />
        ))}
      </ul>
    </TabPage>
  )
}
