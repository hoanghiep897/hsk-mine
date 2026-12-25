import { useState } from 'react'
import { useLearner } from '../../app/learner'
import { usePlayer } from '../../app/usePlayer'
import type { Lesson } from '../../core/content/schema'
import { Button } from '../../ui/Button'
import { ExercisePage } from '../../ui/Shell'
import { PlayFailureNotice } from '../shared/audioMessages'
import { lessonPath } from '../shared/lessonParts'
import { isClipPlaying, ListenButtons } from '../shared/ListenButtons'
import { PartDone } from '../shared/PartDone'
import { UtteranceView } from '../shared/PhraseDetails'
import { RecordPanel } from '../shared/RecordPanel'

const TITLE = 'Luyện nói'

export function SpeakingPage({ lesson }: { lesson: Lesson }) {
  const { finishPart } = useLearner()
  const player = usePlayer()
  const [index, setIndex] = useState(0)
  const phrase = lesson.phrases.at(index)

  if (!phrase) {
    return <PartDone title={TITLE} lesson={lesson} headline={`Đã nói ${lesson.phrases.length} câu`} />
  }

  const next = () => {
    player.stop()
    setIndex(index + 1)
    scrollTo(0, 0)
    if (index === lesson.phrases.length - 1) finishPart(lesson, 'noi')
  }

  return (
    <ExercisePage
      title={TITLE}
      closeTo={lessonPath(lesson.id)}
      step={index}
      total={lesson.phrases.length}
      footer={
        <Button variant="secondary" className="w-full" onClick={next}>
          {index === lesson.phrases.length - 1 ? 'Nói xong' : 'Câu tiếp'}
        </Button>
      }
    >
      <PlayFailureNotice failure={player.failure} />
      <UtteranceView item={phrase} isPlaying={isClipPlaying(player, phrase.id)} />
      <div className="mt-auto space-y-3 pt-6">
        <ListenButtons player={player} name={phrase.id} clip={phrase} />
        <RecordPanel key={phrase.id} player={player} name={phrase.id} clip={phrase} />
      </div>
    </ExercisePage>
  )
}
