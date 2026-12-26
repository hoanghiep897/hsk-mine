import { useState } from 'react'
import { useLearner } from '../../app/learner'
import { usePlayer } from '../../app/usePlayer'
import { useFeedback } from '../../app/useEffects'
import { findEpisode, lessons, situations } from '../../core/content/loadContent'
import type { Phrase } from '../../core/content/schema'
import { MIN_SITUATIONS, situationQuestions, type SituationQuestion } from '../../core/practice/situations'
import { Button, ButtonLink } from '../../ui/Button'
import { Scene } from '../../ui/Scene'
import { ExercisePage } from '../../ui/Shell'
import { PlayFailureNotice } from '../shared/audioMessages'
import { learnedPhrases } from '../shared/learned'
import { isClipPlaying, ListenButtons } from '../shared/ListenButtons'
import { MissedPhrases } from '../shared/MissedPhrases'
import { OptionButton } from '../shared/OptionButton'
import { UtteranceView } from '../shared/PhraseDetails'
import { GameScreen, scoreRemark } from '../shared/GameScreen'

const TITLE = 'Bạn nói gì đây?'

function episodeOf(phrase: Phrase) {
  const lesson = lessons.find((item) => item.phrases.includes(phrase))
  if (!lesson) throw new Error(`Câu "${phrase.id}" không thuộc bài nào`)
  return findEpisode(lesson.id)
}

function Round({ questions, onDone }: { questions: readonly SituationQuestion[]; onDone: (missed: readonly Phrase[]) => void }) {
  const player = usePlayer()
  const playEffect = useFeedback()
  const [index, setIndex] = useState(0)
  const [wrong, setWrong] = useState<readonly Phrase[]>([])
  /** Tự nói xong mới hiện các câu, nếu không người chơi chỉ nhìn rồi bấm. */
  const [hasSpoken, setHasSpoken] = useState(false)
  const [isAnswered, setIsAnswered] = useState(false)
  const [missed, setMissed] = useState<readonly Phrase[]>([])
  const { text, target, options } = questions[index]
  const { place, partner } = episodeOf(target)
  const isLast = index === questions.length - 1

  const choose = (option: Phrase) => {
    if (option !== target) {
      playEffect('sai')
      setMissed([...new Set([...missed, target])])
      return setWrong([...wrong, option])
    }
    playEffect('dung')
    setIsAnswered(true)
    scrollTo(0, 0)
    void player.play(target.id, target)
  }
  const next = () => {
    player.stop()
    if (isLast) return onDone(missed)
    setWrong([])
    setHasSpoken(false)
    setIsAnswered(false)
    setIndex(index + 1)
    scrollTo(0, 0)
  }
  return (
    <ExercisePage
      title={TITLE}
      closeTo="/luyen-tap"
      step={index}
      total={questions.length}
      tone={isAnswered ? 'good' : undefined}
      footer={
        isAnswered ? (
          <Button className="w-full" onClick={next}>
            {isLast ? 'Xem kết quả' : 'Tiếp'}
          </Button>
        ) : hasSpoken ? (
          <p className="py-2 text-center text-muted">Chọn câu khớp với câu bạn vừa nói</p>
        ) : (
          <Button className="w-full" onClick={() => setHasSpoken(true)}>
            Tôi nói rồi
          </Button>
        )
      }
    >
      <PlayFailureNotice failure={player.failure} />
      <Scene
        place={place}
        partner={partner}
        minhMood={isAnswered ? 'vui' : 'nghi'}
        className={`h-28 rounded-3xl ${hasSpoken ? 'max-[360px]:hidden short:hidden' : ''}`}
      />
      <p className="mt-3 text-2xl leading-snug font-bold">{text}</p>
      {isAnswered ? (
        <div className="step-in mt-6 space-y-5">
          <UtteranceView item={target} size="md" isPlaying={isClipPlaying(player, target.id)} />
          <ListenButtons player={player} name={target.id} clip={target} />
          <p className="text-lg">Nói to câu này một lần nữa.</p>
        </div>
      ) : !hasSpoken ? (
        <p className="mt-4 text-xl text-muted">Nói to câu tiếng Trung bạn nghĩ tới. Không nhớ cũng cứ bấm để xem các lựa chọn.</p>
      ) : (
        <div className="step-in mt-auto space-y-3 pt-4">
          {wrong.length > 0 && (
            <p role="status" className="text-bad">
              Câu vừa chọn nghĩa là: {wrong.at(-1)?.meaning}
            </p>
          )}
          {options.map((option) => (
            <OptionButton key={option.id} state={wrong.includes(option) ? 'wrong' : 'open'} onChoose={() => choose(option)}>
              {option.pinyin}
            </OptionButton>
          ))}
        </div>
      )}
    </ExercisePage>
  )
}

type Result = { correct: number; total: number; missed: readonly Phrase[] }

export function SituationPage() {
  const { cards, finishTask } = useLearner()
  const playEffect = useFeedback()
  const [learned] = useState(() => learnedPhrases(cards))
  const [questions, setQuestions] = useState<readonly SituationQuestion[] | null>(null)
  const [result, setResult] = useState<Result | null>(null)
  const isReady = situationQuestions(situations, learned).length >= MIN_SITUATIONS

  if (questions) {
    return (
      <Round
        questions={questions}
        onDone={(missed) => {
          playEffect('xong')
          finishTask('choi')
          setResult({ correct: questions.length - missed.length, total: questions.length, missed })
          setQuestions(null)
        }}
      />
    )
  }
  const start = () => setQuestions(situationQuestions(situations, learned))
  return (
    <GameScreen
      title={result ? `Đúng ${result.correct}/${result.total}` : TITLE}
      mood={result ? 'mung' : isReady ? 'vui' : 'nghi'}
      actions={isReady ? <Button onClick={start}>{result ? 'Chơi lại' : 'Bắt đầu'}</Button> : <ButtonLink isExit to="/">Vào học</ButtonLink>}
    >
      <p>
        {result
          ? scoreRemark(result.correct, result.total)
          : isReady
            ? 'App kể một tình huống. Bạn nói ngay câu tiếng Trung hợp nhất.'
            : 'Học thêm một chặng nữa là đủ câu để chơi.'}
      </p>
      {result && <MissedPhrases title="Nói lại" phrases={result.missed} />}
    </GameScreen>
  )
}
