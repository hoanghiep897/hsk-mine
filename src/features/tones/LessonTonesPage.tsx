import { useState } from 'react'
import { useLearner } from '../../app/learner'
import type { Lesson } from '../../core/content/schema'
import { lessonPath } from '../shared/lessonParts'
import { PartDone } from '../shared/PartDone'
import { MissedSounds } from './MissedSounds'
import { missedSounds, startTones } from './rounds'
import { ToneQuiz } from './ToneQuiz'

/** Phần luyện thanh trong một bài. */
export function LessonTonesPage({ lesson }: { lesson: Lesson }) {
  const { finishPart } = useLearner()
  const [round, setRound] = useState(startTones)
  if (round.missed) {
    return (
      <PartDone title={round.title} lesson={lesson} headline={round.missed.score}>
        <MissedSounds {...round.missed} />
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
        setRound({ ...round, missed: missedSounds(missed) })
        finishPart(lesson, 'thanh')
      }}
    />
  )
}
