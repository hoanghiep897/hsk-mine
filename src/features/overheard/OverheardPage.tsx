import { useState } from 'react'
import { Link } from 'react-router'
import { useLearner } from '../../app/learner'
import { usePlayer } from '../../app/usePlayer'
import { useSoundEffect } from '../../app/useEffects'
import { findLesson, lessons, overheard } from '../../core/content/loadContent'
import type { Overheard } from '../../core/content/schema'
import { isOverheardOpen } from '../../core/practice/overheard'
import { Button } from '../../ui/Button'
import { Avatar } from '../../ui/Character'
import { Icon } from '../../ui/icons'
import { ExercisePage, TabPage } from '../../ui/Shell'
import { PlayFailureNotice } from '../shared/audioMessages'
import { scoreRemark } from '../shared/GameScreen'
import { learnedPhrases } from '../shared/learned'
import { PhraseRow } from '../shared/PhraseRow'
import { PlayAllButton } from '../shared/PlayAllButton'
import { OverheardSession } from './OverheardSession'
import { ShadowSession } from './ShadowSession'

type State = { step: 'chon' } | { step: 'noi'; item: Overheard } | { step: 'nghe'; item: Overheard } | { step: 'xong'; item: Overheard; correct: number }

type TranscriptProps = { item: Overheard; correct: number; onSpeak: () => void; onBack: () => void }

function Transcript({ item, correct, onSpeak, onBack }: TranscriptProps) {
  const player = usePlayer()
  const nameOf = (id: string) => item.speakers.find((speaker) => speaker.id === id)?.name
  return (
    <ExercisePage
      title="Nghe lén"
      closeTo="/luyen-tap"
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
      <h3 className="mt-6 text-xl font-bold">Họ đã nói</h3>
      <PlayAllButton player={player} lines={item.lines} />
      <PlayFailureNotice failure={player.failure} />
      <ol className="mt-3">
        {item.lines.map((line) => (
          <li key={line.id} className="border-t border-line pt-3">
            <span className="text-base text-muted">{nameOf(line.speaker)}</span>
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
  const order = findLesson(item.lesson)?.order
  if (!isOpen) {
    return <li className="flex min-h-14 items-center rounded-2xl bg-sunken px-4 text-muted">Học xong tập {order} để mở đoạn này</li>
  }
  return (
    <li>
      <button
        type="button"
        onClick={onStart}
        className="flex w-full items-center gap-4 rounded-2xl bg-surface px-4 py-3 max-[360px]:gap-3 text-left transition-transform active:scale-[0.98]"
      >
        <span className="flex shrink-0 -space-x-4">
          {item.speakers.map(({ id, character }) => (
            <Avatar key={id} id={character} className="size-12 max-[360px]:size-10" />
          ))}
        </span>
        <span className="flex-1">
          <span className="flex items-center gap-2 text-base whitespace-nowrap text-muted">
            Tập {order}
            {isHeard && (
              <span className="flex items-center gap-1 font-bold text-good">
                <Icon name="check" className="size-4" />
                Đã nghe
              </span>
            )}
          </span>
          <span className="block text-xl leading-tight font-bold">{item.title}</span>
        </span>
        <Icon name="next" className="size-5 text-muted" />
      </button>
    </li>
  )
}

export function OverheardPage() {
  const { cards, settings, finishTask, updateSettings } = useLearner()
  const playEffect = useSoundEffect()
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
        onDone={(correct) => {
          playEffect('xong')
          finishTask('choi')
          updateSettings({ heard: [...new Set([...settings.heard, state.item.lesson])] })
          goTo({ step: 'xong', item: state.item, correct })
        }}
      />
    )
  }
  if (state.step === 'xong') {
    const { item, correct } = state
    return <Transcript item={item} correct={correct} onSpeak={() => goTo({ step: 'noi', item })} onBack={() => goTo({ step: 'chon' })} />
  }
  if (state.step === 'noi') {
    return <ShadowSession item={state.item} closeTo="/luyen-tap" onBack={() => goTo({ step: 'chon' })} />
  }
  const learned = learnedPhrases(cards)
  const open = overheard.filter((item) => isOverheardOpen(item, lessons, learned))
  // Đoạn mới mở nằm trên cùng. Chỉ hé một đoạn chưa mở để biết còn gì phía trước.
  const locked = overheard.filter((item) => !open.includes(item)).slice(0, 1)
  return (
    <TabPage>
      <Link to="/luyen-tap" className="-ml-2 inline-flex min-h-12 items-center gap-1 text-muted">
        <Icon name="back" className="size-5" />
        Luyện tập
      </Link>
      <h1 className="text-4xl font-bold">Nghe lén</h1>
      <p className="mt-2 text-xl">Hai người nói chuyện, không có chữ. Bạn đoán xem họ nói gì.</p>
      <ul className="mt-5 space-y-3">
        {[...locked, ...open.toReversed()].map((item) => (
          <EpisodeRow key={item.lesson} item={item} isOpen={open.includes(item)} isHeard={settings.heard.includes(item.lesson)} onStart={() => goTo({ step: 'nghe', item })} />
        ))}
      </ul>
    </TabPage>
  )
}
