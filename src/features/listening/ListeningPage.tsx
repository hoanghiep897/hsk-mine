import { useEffect, useState } from 'react'
import { useLearner } from '../../app/learner'
import { usePlayer } from '../../app/usePlayer'
import { useSoundEffect } from '../../app/useEffects'
import type { Lesson, Phrase } from '../../core/content/schema'
import { buildQuestions } from '../../core/practice/quiz'
import { Button } from '../../ui/Button'
import { ExercisePage } from '../../ui/Shell'
import { PlayFailureNotice } from '../shared/audioMessages'
import { BigListenButton } from '../shared/BigListenButton'
import { lessonPath } from '../shared/lessonParts'
import { isClipPlaying, ListenButtons } from '../shared/ListenButtons'
import { OptionButton, optionState } from '../shared/OptionButton'
import { PartDone } from '../shared/PartDone'
import { UtteranceView } from '../shared/PhraseDetails'

const OPTION_COUNT = 4
const TITLE = 'Luyện nghe'

function MissedList({ missed }: { missed: readonly Phrase[] }) {
  const player = usePlayer()
  if (missed.length === 0) return <p className="text-xl">Bạn nghe ra tất cả các câu.</p>
  return (
    <section>
      <h3 className="text-xl font-bold">Nghe lại các câu sai</h3>
      <PlayFailureNotice failure={player.failure} />
      <ul>
        {missed.map((phrase) => (
          <li key={phrase.id} className="space-y-3 border-b border-line py-5">
            <UtteranceView item={phrase} size="md" isPlaying={isClipPlaying(player, phrase.id)} />
            <ListenButtons player={player} name={phrase.id} clip={phrase} />
          </li>
        ))}
      </ul>
    </section>
  )
}

export function ListeningPage({ lesson }: { lesson: Lesson }) {
  const { finishPart } = useLearner()
  const player = usePlayer()
  const playEffect = useSoundEffect()
  const { play } = player
  const [questions] = useState(() => buildQuestions(lesson.phrases, OPTION_COUNT))
  const [index, setIndex] = useState(0)
  const [chosen, setChosen] = useState<Phrase | null>(null)
  const [missed, setMissed] = useState<readonly Phrase[]>([])
  const question = questions.at(index)

  useEffect(() => {
    if (question) void play(question.target.id, question.target)
  }, [play, question])

  if (!question) {
    return (
      <PartDone title={TITLE} lesson={lesson} headline={`Đúng ${questions.length - missed.length}/${questions.length}`}>
        <MissedList missed={missed} />
      </PartDone>
    )
  }

  const { target, options } = question
  const choose = (option: Phrase) => {
    setChosen(option)
    playEffect(option === target ? 'dung' : 'sai')
    scrollTo(0, 0)
    if (option !== target) setMissed([...missed, target])
  }
  const next = () => {
    setChosen(null)
    setIndex(index + 1)
    scrollTo(0, 0)
    if (index === questions.length - 1) finishPart(lesson, 'nghe')
  }

  return (
    <ExercisePage
      title={TITLE}
      closeTo={lessonPath(lesson.id)}
      step={index}
      total={questions.length}
      footer={
        <Button className="w-full" disabled={!chosen} onClick={next}>
          {chosen ? 'Tiếp' : 'Nghe rồi chọn nghĩa'}
        </Button>
      }
    >
      <PlayFailureNotice failure={player.failure} />
      <div className={chosen ? 'mb-4' : 'my-4'}>
        <BigListenButton player={player} name={target.id} clip={target} isCompact={chosen !== null} />
      </div>
      {chosen && (
        <div className="mb-5">
          <UtteranceView item={target} size="md" isPlaying={isClipPlaying(player, target.id)} />
        </div>
      )}
      <div className="mt-auto space-y-3">
        {options.map((option) => (
          <OptionButton key={option.id} state={optionState(option, target, chosen)} onChoose={() => choose(option)}>
            {option.meaning}
          </OptionButton>
        ))}
      </div>
    </ExercisePage>
  )
}
