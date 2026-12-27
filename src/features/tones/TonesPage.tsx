import { useState } from 'react'
import { useLearner } from '../../app/learner'
import { pairSets } from '../../core/content/loadContent'
import type { DrillSound } from '../../core/content/schema'
import { BackLink } from '../../ui/BackLink'
import { Button } from '../../ui/Button'
import { TabPage } from '../../ui/Shell'
import { Icon } from '../../ui/icons'
import { MissedSounds } from './MissedSounds'
import {
  missedSounds,
  missedWords,
  SPEAK_TITLE,
  startPairs,
  startSpeaking,
  startTones,
  startWords,
  unspokenSounds,
  WORD_TITLE,
  type Missed,
  type Round,
} from './rounds'
import { ToneQuiz } from './ToneQuiz'
import { ToneSpeakQuiz } from './ToneSpeakQuiz'
import { WordToneQuiz } from './WordToneQuiz'

const tipOf = (sound: DrillSound) => pairSets.find((set) => set.sounds.includes(sound))?.tip
const groups = [...new Set(pairSets.map((set) => set.group))]

function Choice({ title, detail, onStart }: { title: string; detail: string; onStart: () => void }) {
  return (
    <li className="border-t border-line">
      <button type="button" onClick={onStart} className="flex min-h-20 w-full items-center gap-4 py-3 text-left">
        <span className="flex-1">
          <span className="block text-xl font-bold">{title}</span>
          <span className="text-base text-muted">{detail}</span>
        </span>
        <Icon name="next" className="size-5 text-muted" />
      </button>
    </li>
  )
}

function RoundResult({ round, missed, onAgain }: { round: Round; missed: Missed; onAgain: () => void }) {
  return (
    <section className="mt-4 rounded-3xl bg-surface p-4">
      <p role="status" className="text-xl font-bold">
        {round.title}: {missed.score.toLowerCase()}
      </p>
      <MissedSounds {...missed} />
      <Button className="mt-4 w-full" onClick={onAgain}>
        Luyện lại
      </Button>
    </section>
  )
}

function RunningRound({ round, onClose, onDone }: { round: Round; onClose: () => void; onDone: (missed: Missed) => void }) {
  const shared = { title: round.title, closeTo: '/luyen-tap', onClose }
  if (round.mode === 'tu') return <WordToneQuiz {...shared} questions={round.questions} onDone={(missed) => onDone(missedWords(missed))} />
  if (round.mode === 'noi') return <ToneSpeakQuiz {...shared} sounds={round.questions} onDone={(result) => onDone(unspokenSounds(result))} />
  return (
    <ToneQuiz
      {...shared}
      mode={round.mode}
      questions={round.questions}
      tipOf={round.mode === 'cap-am' ? tipOf : undefined}
      onDone={(missed) => onDone(missedSounds(missed))}
    />
  )
}

/** Luyện tự do, mở từ thanh điều hướng. */
export function TonesPage() {
  const { finishGame } = useLearner()
  const [round, setRound] = useState<Round | null>(null)
  if (round && !round.missed) {
    const finish = (missed: Missed) => {
      setRound({ ...round, missed })
      finishGame('/luyen-thanh')
      scrollTo(0, 0)
    }
    return <RunningRound round={round} onClose={() => setRound(null)} onDone={finish} />
  }
  return (
    <TabPage>
      <BackLink to="/luyen-tap">Luyện tập</BackLink>
      <h1 className="mt-2 text-4xl font-bold">Thanh và âm khó</h1>
      <p className="mt-2 text-xl">Tập nói để thấy giọng mình lên hay xuống. Hoặc nghe rồi đoán.</p>
      {round?.missed && <RoundResult round={round} missed={round.missed} onAgain={() => setRound(round.again())} />}
      <ul className="mt-6 border-b border-line">
        <Choice title="Bốn thanh" detail="Thanh 1, 2, 3, 4" onStart={() => setRound(startTones())} />
        <Choice title={SPEAK_TITLE} detail="Nói theo rồi xem giọng mình đi lên hay xuống" onStart={() => setRound(startSpeaking())} />
        <Choice title={WORD_TITLE} detail="Khó hơn: nghe cả từ, chọn thanh của hai âm" onStart={() => setRound(startWords())} />
        {groups.map((group) => (
          <Choice
            key={group}
            title={group}
            detail={pairSets.filter((set) => set.group === group).flatMap((set) => set.sounds.map((sound) => sound.pinyin)).join(', ')}
            onStart={() => setRound(startPairs(group))}
          />
        ))}
      </ul>
    </TabPage>
  )
}
