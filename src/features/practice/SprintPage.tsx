import { useEffect, useState } from 'react'
import { useLearner } from '../../app/learner'
import { usePlayer } from '../../app/usePlayer'
import { useCountdown } from '../../app/useCountdown'
import { useFeedback } from '../../app/useEffects'
import type { Phrase } from '../../core/content/schema'
import { MIN_SPRINT_PHRASES, SPRINT_SECONDS, sprintQuestion } from '../../core/practice/sprint'
import { Button, ButtonLink } from '../../ui/Button'
import { ExercisePage } from '../../ui/Shell'
import { PlayFailureNotice } from '../shared/audioMessages'
import { BigListenButton } from '../shared/BigListenButton'
import { learnedPhrases } from '../shared/learned'
import { MissedPhrases } from '../shared/MissedPhrases'
import { OptionButton } from '../shared/OptionButton'
import { GameScreen } from '../shared/GameScreen'

const TITLE = 'Thử thách 60 giây'
const CLOSE_TO = '/luyen-tap'

type RoundProps = { phrases: readonly Phrase[]; onEnd: (score: number, missed: readonly Phrase[]) => void }

function Round({ phrases, onEnd }: RoundProps) {
  const player = usePlayer()
  const playEffect = useFeedback()
  const { play } = player
  const [isAsking, setIsAsking] = useState(false)
  // Máy không đọc được thì không tính giờ, vì không có gì để nghe.
  const left = useCountdown(SPRINT_SECONDS, isAsking || player.failure !== null)
  const [score, setScore] = useState(0)
  const [question, setQuestion] = useState(() => sprintQuestion(phrases, []))
  const [asked, setAsked] = useState<readonly Phrase[]>([])
  const [wrong, setWrong] = useState<readonly Phrase[]>([])
  const [missed, setMissed] = useState<readonly Phrase[]>([])

  useEffect(() => void play(question.target.id, question.target), [play, question])
  useEffect(() => {
    if (left === 0) onEnd(score, missed)
  }, [left, score, missed, onEnd])

  const choose = (option: Phrase) => {
    if (option !== question.target) {
      playEffect('sai')
      setMissed([...new Set([...missed, question.target])])
      return setWrong([...wrong, option])
    }
    playEffect('dung')
    // Chọn sai rồi mới đúng thì không được điểm.
    if (wrong.length === 0) setScore(score + 1)
    setWrong([])
    const nextAsked = [...asked, question.target]
    setAsked(nextAsked)
    setQuestion(sprintQuestion(phrases, nextAsked))
  }
  return (
    <ExercisePage
      title={`Được ${score} câu`}
      closeTo={CLOSE_TO}
      step={SPRINT_SECONDS - left}
      total={SPRINT_SECONDS}
      isCountHidden
      onAsking={setIsAsking}
      footer={
        <p role="timer" className="py-2 text-center text-3xl font-bold tabular-nums">
          {left} giây
        </p>
      }
    >
      <PlayFailureNotice failure={player.failure} />
      <div className="my-auto">
        <BigListenButton player={player} name={question.target.id} clip={question.target} />
      </div>
      <div className="space-y-3 pt-4">
        {question.options.map((option) => (
          <OptionButton
            key={`${question.target.id}:${option.id}`}
            state={wrong.includes(option) ? 'wrong' : 'open'}
            onChoose={() => choose(option)}
          >
            {option.meaning}
          </OptionButton>
        ))}
      </div>
    </ExercisePage>
  )
}

export function SprintPage() {
  const { cards, settings, updateSettings, finishGame, reviewSoon } = useLearner()
  const playEffect = useFeedback()
  const [phrases] = useState(() => learnedPhrases(cards))
  const [isPlaying, setIsPlaying] = useState(false)
  const [result, setResult] = useState<{ score: number; isRecord: boolean; missed: readonly Phrase[] } | null>(null)

  if (isPlaying) {
    return (
      <Round
        phrases={phrases}
        onEnd={(score, missed) => {
          const isRecord = score > settings.bestSprint
          setIsPlaying(false)
          setResult({ score, isRecord, missed })
          playEffect('xong')
          if (isRecord) updateSettings({ bestSprint: score })
          reviewSoon(missed.map(({ id }) => id), 'nghe')
          finishGame('/thu-thach')
        }}
      />
    )
  }
  const isReady = phrases.length >= MIN_SPRINT_PHRASES
  return (
    <GameScreen
      title={result ? `${result.score} câu đúng` : TITLE}
      mood={result ? 'mung' : isReady ? 'vui' : 'nghi'}
      actions={
        isReady ? (
          <Button onClick={() => setIsPlaying(true)}>{result ? 'Chơi lại' : 'Bắt đầu'}</Button>
        ) : (
          <ButtonLink isExit to="/">Vào học</ButtonLink>
        )
      }
    >
      {result && <p>{result.isRecord ? 'Kỷ lục mới!' : `Kỷ lục của bạn: ${settings.bestSprint} câu`}</p>}
      {!result && (
        <p>
          {isReady
            ? 'Nghe câu đã học, chọn nghĩa thật nhanh. Đúng ngay lần đầu mới được điểm.'
            : `Cần học ít nhất ${MIN_SPRINT_PHRASES} câu để chơi. Bạn đang có ${phrases.length} câu.`}
        </p>
      )}
      {!result && isReady && settings.bestSprint > 0 && <p className="text-muted">Kỷ lục: {settings.bestSprint} câu</p>}
      {result && <MissedPhrases title="Nghe lại" phrases={result.missed} isReviewedSoon />}
    </GameScreen>
  )
}
