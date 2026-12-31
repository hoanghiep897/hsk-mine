import { useEffect, useState } from 'react'
import { useLearner } from '../../app/learner'
import { useFeedback } from '../../app/useEffects'
import { usePlayer } from '../../app/usePlayer'
import { lessons, patterns } from '../../core/content/loadContent'
import { closeQuestions, isCloseListeningOpen, type CloseQuestion } from '../../core/practice/closeListening'
import type { PatternQuestion } from '../../core/practice/patterns'
import { Button, ButtonLink } from '../../ui/Button'
import { ExercisePage } from '../../ui/Shell'
import { PlayFailureNotice } from '../shared/audioMessages'
import { BigListenButton } from '../shared/BigListenButton'
import { ChosenPhrase } from '../shared/ChosenPhrase'
import { GameScreen, scoreRemark } from '../shared/GameScreen'
import { learnedPhrases } from '../shared/learned'
import { isClipPlaying } from '../shared/ListenButtons'
import { MissedPhrases } from '../shared/MissedPhrases'
import { OptionButton } from '../shared/OptionButton'
import { UtteranceView } from '../shared/PhraseDetails'

const TITLE = 'Nghe kỹ từng từ'
const CLOSE_TO = '/luyen-tap'
/** Tập mà học xong là đủ khung câu để chơi. */
const OPENS_AFTER = lessons.find(({ order }) =>
  isCloseListeningOpen(patterns, new Set(lessons.filter((lesson) => lesson.order <= order).flatMap(({ phrases }) => phrases.map(({ id }) => id)))),
)?.order

type RoundProps = { questions: readonly CloseQuestion[]; onDone: (missed: readonly PatternQuestion[]) => void }

function Round({ questions, onDone }: RoundProps) {
  const player = usePlayer()
  const { play } = player
  const playEffect = useFeedback()
  const [index, setIndex] = useState(0)
  const [chosen, setChosen] = useState<PatternQuestion | null>(null)
  const [missed, setMissed] = useState<readonly PatternQuestion[]>([])
  const { prompt, target, options } = questions[index]
  const isCorrect = chosen === target
  const isLast = index === questions.length - 1

  useEffect(() => void play(target.id, target.sentence), [play, target])

  const choose = (option: PatternQuestion) => {
    const isRight = option === target
    setChosen(option)
    playEffect(isRight ? 'dung' : 'sai')
    if (isRight) return
    setMissed([...missed, target])
    void play(target.id, target.sentence)
  }
  const next = () => {
    if (isLast) return onDone(missed)
    setChosen(null)
    setIndex(index + 1)
  }
  const listen = <BigListenButton player={player} name={target.id} clip={target.sentence} isCompact={chosen !== null} />

  if (chosen) {
    return (
      <ExercisePage
        title={TITLE}
        closeTo={CLOSE_TO}
        step={index + 1}
        total={questions.length}
        isCountHidden
        tone={isCorrect ? 'good' : 'bad'}
        footer={
          <div role="status">
            <p className={`mb-2 text-xl font-bold ${isCorrect ? 'text-good' : 'text-bad'}`}>{isCorrect ? 'Đúng rồi!' : 'Chưa đúng'}</p>
            <Button className="w-full" onClick={next}>
              {isLast ? 'Xem kết quả' : 'Tiếp'}
            </Button>
          </div>
        }
      >
        <div className="step-in space-y-6">
          <UtteranceView item={target.sentence} size="md" isPlaying={isClipPlaying(player, target.id)} />
          {listen}
          {!isCorrect && <ChosenPhrase phrase={{ ...chosen.sentence, id: `chon:${chosen.id}` }} player={player} />}
        </div>
      </ExercisePage>
    )
  }
  return (
    <ExercisePage title={TITLE} closeTo={CLOSE_TO} step={index} total={questions.length} footer={null}>
      <PlayFailureNotice failure={player.failure} />
      <p className="text-muted">Nghe rồi chọn từ còn thiếu:</p>
      <p className="mt-1 text-3xl leading-tight font-bold">{prompt}</p>
      <div className="my-auto py-5">{listen}</div>
      <div className="space-y-3">
        {options.map((option) => (
          <OptionButton key={option.id} state="open" onChoose={() => choose(option)}>
            <span data-word={option.word.hanzi} className="block font-bold">
              {option.word.pinyin}
            </span>
            <span className="block text-lg text-muted">{option.word.meaning}</span>
          </OptionButton>
        ))}
      </div>
    </ExercisePage>
  )
}

type Result = { total: number; missed: readonly PatternQuestion[] }

export function CloseListeningPage() {
  const { cards, finishGame } = useLearner()
  const playEffect = useFeedback()
  const [learnedIds] = useState(() => new Set(learnedPhrases(cards).map(({ id }) => id)))
  const [questions, setQuestions] = useState<readonly CloseQuestion[] | null>(null)
  const [previous, setPrevious] = useState<readonly CloseQuestion[]>([])
  const [result, setResult] = useState<Result | null>(null)
  const isReady = isCloseListeningOpen(patterns, learnedIds)

  if (questions) {
    return (
      <Round
        questions={questions}
        onDone={(missed) => {
          playEffect('xong')
          finishGame('/nghe-ky')
          setResult({ total: questions.length, missed })
          setPrevious(questions)
          setQuestions(null)
        }}
      />
    )
  }
  const correct = result ? result.total - result.missed.length : 0
  return (
    <GameScreen
      title={result ? `Đúng ${correct}/${result.total}` : TITLE}
      mood={result ? 'mung' : isReady ? 'vui' : 'nghi'}
      actions={
        isReady ? (
          <Button onClick={() => setQuestions(closeQuestions(patterns, learnedIds, { previous }))}>{result ? 'Chơi lại' : 'Bắt đầu'}</Button>
        ) : (
          <ButtonLink isExit to="/">Vào học</ButtonLink>
        )
      }
    >
      <p>
        {result
          ? scoreRemark(correct, result.total)
          : isReady
            ? 'Ba câu giống hệt nhau, chỉ khác một từ. Bạn nghe xem là từ nào.'
            : `Học xong tập ${OPENS_AFTER} là chơi được.`}
      </p>
      {result && <MissedPhrases title="Nghe lại" phrases={result.missed.map(({ id, sentence }) => ({ ...sentence, id }))} />}
    </GameScreen>
  )
}
