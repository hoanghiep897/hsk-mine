import { useState } from 'react'
import { useLearner } from '../../app/learner'
import { usePlayer } from '../../app/usePlayer'
import { pairSets, toneSets } from '../../core/content/loadContent'
import type { DrillSound, Lesson, PairSet } from '../../core/content/schema'
import { buildSetQuestions, type Question } from '../../core/practice/quiz'
import { BackLink } from '../../ui/BackLink'
import { Button } from '../../ui/Button'
import { TabPage } from '../../ui/Shell'
import { Icon } from '../../ui/icons'
import { PlayFailureNotice } from '../shared/audioMessages'
import { lessonPath } from '../shared/lessonParts'
import { PartDone } from '../shared/PartDone'
import { ToneQuiz, type ToneQuizMode } from './ToneQuiz'

const QUESTION_COUNT = 10

type Round = { again: () => Round; mode: ToneQuizMode; title: string; questions: readonly Question<DrillSound>[]; missed: readonly DrillSound[] | null }

const startTones = (): Round => ({
  again: startTones,
  mode: 'thanh',
  title: 'Nghe và chọn thanh',
  questions: buildSetQuestions(toneSets, QUESTION_COUNT),
  missed: null,
})
const startPairs = (group: PairSet['group']): Round => ({
  again: () => startPairs(group),
  mode: 'cap-am',
  title: `Phân biệt ${group}`,
  questions: buildSetQuestions(pairSets.filter((set) => set.group === group), QUESTION_COUNT),
  missed: null,
})
const tipOf = (sound: DrillSound) => pairSets.find((set) => set.sounds.includes(sound))?.tip
const groups = [...new Set(pairSets.map((set) => set.group))]

type DoneRound = Round & { missed: readonly DrillSound[] }
const isDone = (round: Round): round is DoneRound => round.missed !== null

const scoreText = ({ missed, questions }: DoneRound) => `Đúng ${questions.length - missed.length}/${questions.length}`

/** Các âm vừa nghe nhầm, chạm để nghe lại. */
function MissedSounds({ missed }: { missed: readonly DrillSound[] }) {
  const player = usePlayer()
  if (missed.length === 0) return null
  return (
    <div className="mt-4">
      <h2 className="text-lg font-bold">Nghe lại âm đã nhầm</h2>
      <PlayFailureNotice failure={player.failure} />
      <div className="mt-2 flex flex-wrap gap-2">
        {[...new Set(missed)].map((sound) => (
          <Button key={sound.id} variant="secondary" icon="play" onClick={() => void player.play(sound.id, sound)}>
            {sound.pinyin}
          </Button>
        ))}
      </div>
    </div>
  )
}

/** Phần luyện thanh trong một bài. */
export function LessonTonesPage({ lesson }: { lesson: Lesson }) {
  const { finishPart } = useLearner()
  const [round, setRound] = useState(startTones)
  if (isDone(round)) {
    return (
      <PartDone title={round.title} lesson={lesson} headline={scoreText(round)}>
        <MissedSounds missed={round.missed} />
      </PartDone>
    )
  }
  return (
    <ToneQuiz
      mode={round.mode}
      title={round.title}
      closeTo={lessonPath(lesson.id)}
      questions={round.questions}
      onDone={(missed) => {
        setRound({ ...round, missed })
        finishPart(lesson, 'thanh')
      }}
    />
  )
}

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

/** Luyện tự do, mở từ thanh điều hướng. */
export function TonesPage() {
  const { finishTask } = useLearner()
  const [round, setRound] = useState<Round | null>(null)
  if (round && !isDone(round)) {
    return (
      <ToneQuiz
        mode={round.mode}
        title={round.title}
        closeTo="/luyen-tap"
        onClose={() => setRound(null)}
        questions={round.questions}
        tipOf={round.mode === 'cap-am' ? tipOf : undefined}
        onDone={(missed) => {
          setRound({ ...round, missed })
          finishTask('choi')
          scrollTo(0, 0)
        }}
      />
    )
  }
  return (
    <TabPage>
      <BackLink to="/luyen-tap">Luyện tập</BackLink>
      <h1 className="mt-2 text-4xl font-bold">Luyện thanh</h1>
      <p className="mt-2 text-xl">Nghe một âm rồi chọn đúng âm vừa nghe.</p>
      {round && (
        <section className="mt-4 rounded-3xl bg-surface p-4">
          <p role="status" className="text-xl font-bold">
            {round.title}: {scoreText(round).toLowerCase()}
          </p>
          <MissedSounds missed={round.missed} />
          <Button className="mt-4 w-full" onClick={() => setRound(round.again())}>
            Luyện lại
          </Button>
        </section>
      )}
      <ul className="mt-6 border-b border-line">
        <Choice title="Bốn thanh" detail="Thanh 1, 2, 3, 4" onStart={() => setRound(startTones())} />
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
