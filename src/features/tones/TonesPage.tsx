import { useState } from 'react'
import { Link } from 'react-router'
import { useLearner } from '../../app/learner'
import { pairSets, toneSets } from '../../core/content/loadContent'
import type { DrillSound, Lesson, PairSet } from '../../core/content/schema'
import { buildSetQuestions, type Question } from '../../core/practice/quiz'
import { TabPage } from '../../ui/Shell'
import { Icon } from '../../ui/icons'
import { lessonPath } from '../shared/lessonParts'
import { PartDone } from '../shared/PartDone'
import { ToneQuiz, type ToneQuizMode } from './ToneQuiz'

const QUESTION_COUNT = 10

type Round = { mode: ToneQuizMode; title: string; questions: readonly Question<DrillSound>[]; correct: number | null }

const startTones = (): Round => ({
  mode: 'thanh',
  title: 'Nghe và chọn thanh',
  questions: buildSetQuestions(toneSets, QUESTION_COUNT),
  correct: null,
})
const startPairs = (group: PairSet['group']): Round => ({
  mode: 'cap-am',
  title: `Phân biệt ${group}`,
  questions: buildSetQuestions(pairSets.filter((set) => set.group === group), QUESTION_COUNT),
  correct: null,
})
const tipOf = (sound: DrillSound) => pairSets.find((set) => set.sounds.includes(sound))?.tip
const groups = [...new Set(pairSets.map((set) => set.group))]

function scoreText(round: Round) {
  return `Đúng ${round.correct}/${round.questions.length}`
}

/** Phần luyện thanh trong một bài. */
export function LessonTonesPage({ lesson }: { lesson: Lesson }) {
  const { finishPart } = useLearner()
  const [round, setRound] = useState(startTones)
  if (round.correct !== null) return <PartDone title={round.title} lesson={lesson} headline={scoreText(round)} />
  return (
    <ToneQuiz
      mode={round.mode}
      title={round.title}
      closeTo={lessonPath(lesson.id)}
      questions={round.questions}
      onDone={(correct) => {
        setRound({ ...round, correct })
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
  if (round && round.correct === null) {
    return (
      <ToneQuiz
        mode={round.mode}
        title={round.title}
        closeTo="/luyen-tap"
        questions={round.questions}
        tipOf={round.mode === 'cap-am' ? tipOf : undefined}
        onDone={(correct) => {
          setRound({ ...round, correct })
          finishTask('choi')
        }}
      />
    )
  }
  return (
    <TabPage>
      <Link to="/luyen-tap" className="-ml-2 inline-flex min-h-12 items-center gap-1 text-muted">
        <Icon name="back" className="size-5" />
        Luyện tập
      </Link>
      <h1 className="mt-2 text-4xl font-bold">Luyện thanh</h1>
      <p className="mt-2 text-xl">Nghe một âm rồi chọn đúng âm vừa nghe.</p>
      {round && (
        <p role="status" className="mt-4 rounded-2xl bg-good-bg p-4 text-xl font-bold">
          {round.title}: {scoreText(round).toLowerCase()}
        </p>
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
