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
import { StartHint } from '../shared/StartHint'

const TITLE = 'Luyện nói'

export function SpeakingPage({ lesson }: { lesson: Lesson }) {
  const { finishPart } = useLearner()
  const player = usePlayer()
  const [index, setIndex] = useState(0)
  /** Lượt giấu câu mẫu: chỉ thấy nghĩa, tự nhớ rồi nói. */
  const [isFromMemory, setIsFromMemory] = useState(false)
  const [isRevealed, setIsRevealed] = useState(false)
  const phrase = lesson.phrases.at(index)
  const isShown = !isFromMemory || isRevealed

  if (!phrase) {
    const sayFromMemory = () => {
      setIsFromMemory(true)
      setIndex(0)
      scrollTo(0, 0)
    }
    return (
      <PartDone title={TITLE} lesson={lesson} headline={`Đã nói ${lesson.phrases.length} câu`}>
        <p className="mb-5 text-xl">{isFromMemory ? 'Mai thử lại lần nữa xem còn nhớ mấy câu.' : 'Giờ thử nhìn nghĩa rồi tự nói, không xem câu mẫu.'}</p>
        <Button variant="secondary" className="w-full" onClick={sayFromMemory}>
          {isFromMemory ? 'Nói lại từ trí nhớ' : 'Nói từ trí nhớ'}
        </Button>
      </PartDone>
    )
  }

  const next = () => {
    player.stop()
    setIsRevealed(false)
    setIndex(index + 1)
    scrollTo(0, 0)
    if (index === lesson.phrases.length - 1) finishPart(lesson, 'noi')
  }
  const reveal = () => {
    setIsRevealed(true)
    void player.play(phrase.id, phrase)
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
      {/* Xoay ngang thì chia hai cột, nếu không nút ghi âm nằm dưới thanh đáy. */}
      <div className="flex flex-1 flex-col sideways:flex-row sideways:gap-6">
        <div className="min-w-0 flex-none sideways:flex-1">
          {isShown ? (
            <UtteranceView item={phrase} isPlaying={isClipPlaying(player, phrase.id)} />
          ) : (
            <div key={phrase.id}>
              <p className="text-4xl leading-tight font-bold">{phrase.meaning}</p>
              <StartHint pinyin={phrase.pinyin} />
            </div>
          )}
        </div>
        <div className="mt-auto space-y-3 pt-6 sideways:mt-0 sideways:flex-1 sideways:pt-0">
          {isShown ? (
            <ListenButtons player={player} name={phrase.id} clip={phrase} />
          ) : (
            <Button variant="secondary" className="w-full" onClick={reveal}>
              Xem câu mẫu
            </Button>
          )}
          <RecordPanel key={phrase.id} player={player} name={phrase.id} clip={phrase} />
        </div>
      </div>
    </ExercisePage>
  )
}
