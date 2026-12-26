import { useEffect, useState } from 'react'
import { useLearner } from '../../app/learner'
import { usePlayer, type Player } from '../../app/usePlayer'
import { useFeedback } from '../../app/useEffects'
import { findPhrase, patterns } from '../../core/content/loadContent'
import { patternQuestions, type PatternQuestion } from '../../core/practice/patterns'
import { Button, ButtonLink } from '../../ui/Button'
import { Icon } from '../../ui/icons'
import { Pinyin } from '../../ui/Pinyin'
import { ExercisePage } from '../../ui/Shell'
import { PlayFailureNotice } from '../shared/audioMessages'
import { GameScreen } from '../shared/GameScreen'
import { learnedPhrases } from '../shared/learned'
import { isClipPlaying, ListenButtons } from '../shared/ListenButtons'
import { UtteranceView } from '../shared/PhraseDetails'
import { RecordPanel } from '../shared/RecordPanel'

const TITLE = 'Ghép câu mới'

function Front({ question, player }: { question: PatternQuestion; player: Player }) {
  const { word, sentence, phraseId } = question
  const known = findPhrase(phraseId)
  return (
    <>
      <p className="text-muted">Câu bạn đã biết</p>
      <p className="mt-1 text-xl font-medium">{known?.pinyin}</p>
      <p className="text-muted">{known?.meaning}</p>
      <button
        type="button"
        aria-label={`Nghe từ ${word.pinyin}, nghĩa là ${word.meaning}`}
        onClick={() => void player.play(question.id, word)}
        className="mt-4 flex w-full items-center gap-4 rounded-3xl bg-surface p-4 text-left transition-transform active:scale-[0.98]"
      >
        <span className="grid size-12 shrink-0 place-items-center rounded-full bg-brand text-on-brand">
          <Icon name="play" />
        </span>
        <span className="min-w-0">
          <Pinyin pinyin={word.pinyin} sandhi={word.sandhi} size="md" isPlaying={isClipPlaying(player, question.id)} />
          <span className="mt-1 block text-lg">{word.meaning}</span>
        </span>
      </button>
      <div className="mt-auto pt-6">
        <p className="text-muted">Thay từ mới vào rồi nói to:</p>
        <p className="mt-1 text-3xl leading-tight font-bold">{sentence.meaning}</p>
      </div>
    </>
  )
}

function Back({ question, player }: { question: PatternQuestion; player: Player }) {
  const name = `${question.id}:cau`
  return (
    <div className="step-in space-y-6">
      <UtteranceView item={question.sentence} isPlaying={isClipPlaying(player, name)} />
      <ListenButtons player={player} name={name} clip={question.sentence} />
      <RecordPanel player={player} name={name} clip={question.sentence} isBrief />
    </div>
  )
}

function Round({ questions, onDone }: { questions: readonly PatternQuestion[]; onDone: (fluent: number) => void }) {
  const player = usePlayer()
  const { play } = player
  const [queue, setQueue] = useState(questions)
  const [index, setIndex] = useState(0)
  const [fluent, setFluent] = useState(0)
  const [isRevealed, setIsRevealed] = useState(false)
  const question = queue[index]

  useEffect(() => void play(question.id, question.word), [play, question])

  const reveal = () => {
    setIsRevealed(true)
    scrollTo(0, 0)
    void play(`${question.id}:cau`, question.sentence)
  }
  const answer = (isFluent: boolean) => {
    player.stop()
    // Câu nói chưa trơn được gặp lại đúng một lần ở cuối lượt.
    const isRetry = index >= questions.length
    const next = isFluent || isRetry ? queue : [...queue, question]
    const total = fluent + (isFluent && !isRetry ? 1 : 0)
    if (index === next.length - 1) return onDone(total)
    setFluent(total)
    setQueue(next)
    setIndex(index + 1)
    setIsRevealed(false)
    scrollTo(0, 0)
  }
  return (
    <ExercisePage
      title={TITLE}
      closeTo="/luyen-tap"
      step={index}
      total={queue.length}
      footer={
        isRevealed ? (
          <div className="grid grid-cols-2 gap-3">
            <Button variant="secondary" onClick={() => answer(false)}>
              Chưa trơn
            </Button>
            <Button onClick={() => answer(true)}>Nói được</Button>
          </div>
        ) : (
          <Button className="w-full" onClick={reveal}>
            Xem câu mẫu
          </Button>
        )
      }
    >
      <PlayFailureNotice failure={player.failure} />
      {isRevealed ? (
        <Back key={index} question={question} player={player} />
      ) : (
        <Front question={question} player={player} />
      )}
    </ExercisePage>
  )
}

type Result = { fluent: number; total: number }

export function PatternPage() {
  const { cards, finishTask } = useLearner()
  const playEffect = useFeedback()
  const [learnedIds] = useState(() => new Set(learnedPhrases(cards).map((phrase) => phrase.id)))
  const [questions, setQuestions] = useState<readonly PatternQuestion[] | null>(null)
  const [result, setResult] = useState<Result | null>(null)
  const isReady = patterns.some((pattern) => learnedIds.has(pattern.phrase))

  if (questions) {
    return (
      <Round
        questions={questions}
        onDone={(fluent) => {
          playEffect('xong')
          finishTask('choi')
          setResult({ fluent, total: questions.length })
          setQuestions(null)
        }}
      />
    )
  }
  const start = () => {
    scrollTo(0, 0)
    setQuestions(patternQuestions(patterns, learnedIds))
  }
  return (
    <GameScreen
      title={result ? `Nói được ${result.fluent}/${result.total} câu mới` : TITLE}
      mood={result ? 'mung' : isReady ? 'vui' : 'nghi'}
      actions={isReady ? <Button onClick={start}>{result ? 'Thêm lượt nữa' : 'Bắt đầu'}</Button> : <ButtonLink isExit to="/">Vào học</ButtonLink>}
    >
      <p>
        {result
          ? 'Toàn câu bạn tự ghép, không phải học thuộc.'
          : isReady
            ? 'Lấy câu đã học, thay một từ mới, thành câu của bạn.'
            : 'Học xong tập 1 là có câu để ghép.'}
      </p>
    </GameScreen>
  )
}
