import { useEffect, useState } from 'react'
import { useLearner } from '../../app/learner'
import type { Player } from '../../app/usePlayer'
import { useFeedback } from '../../app/useEffects'
import { findEpisode, lessons, replies } from '../../core/content/loadContent'
import type { Utterance } from '../../core/content/schema'
import { voiceAs } from '../../core/content/voices'
import { MIN_REPLIES, replyQuestions, type ReplyQuestion } from '../../core/practice/quickReply'
import { Button, ButtonLink } from '../../ui/Button'
import { minhAt, Scene } from '../../ui/Scene'
import { CurrentBubble, PastBubble } from '../dialogue/Bubble'
import { BigListenButton } from '../shared/BigListenButton'
import { GameScreen, scoreRemark } from '../shared/GameScreen'
import { learnedPhrases } from '../shared/learned'
import { isClipPlaying } from '../shared/ListenButtons'
import { MissedPhrases } from '../shared/MissedPhrases'
import { SpeakFirstRound, type RoundPhase } from './SpeakFirstRound'

const TITLE = 'Đáp ngay'

function Exchange({ question, phase, player }: { question: ReplyQuestion; phase: RoundPhase; player: Player }) {
  const { place, partner } = findEpisode(question.lesson.id)
  const [prompt] = useState(() => voiceAs(question.prompt, partner))
  const [isShown, setIsShown] = useState(false)
  const { play } = player
  useEffect(() => void play(prompt.id, prompt), [play, prompt])

  const bubble = <PastBubble line={prompt} character={partner} isLearner={false} player={player} />
  if (phase === 'xong') {
    return (
      <div className="step-in space-y-4">
        <ul>{bubble}</ul>
        <CurrentBubble line={question.target} character={minhAt(place)} isLearner player={player} />
        <p className="text-center text-lg">Nói to câu đáp một lần nữa.</p>
      </div>
    )
  }
  return (
    <>
      {/* Lúc chọn thì nhường chỗ, nếu không máy nhỏ phải cuộn mới thấy đủ câu. */}
      {phase === 'cho-noi' && (
        <Scene
          place={place}
          partner={partner}
          minhMood="nghi"
          partnerMood={isClipPlaying(player, prompt.id) ? 'noi' : 'vui'}
          className="h-40 rounded-3xl short:h-28 sideways:hidden"
        />
      )}
      <div className="mt-4 short:mt-2">
        {isShown ? <ul>{bubble}</ul> : <BigListenButton player={player} name={prompt.id} clip={prompt} isCompact={phase === 'chon'} />}
      </div>
      {phase === 'cho-noi' && <p className="mt-5 text-center text-2xl font-bold">Nghe rồi đáp lại thật to</p>}
      {!isShown && (
        <Button variant="quiet" className="mx-auto mt-2 text-base!" onClick={() => setIsShown(true)}>
          Xem họ nói gì
        </Button>
      )}
    </>
  )
}

type Result = { total: number; missed: readonly Utterance[] }

export function ReplyPage() {
  const { cards, finishGame, reviewSoon } = useLearner()
  const playEffect = useFeedback()
  const [learned] = useState(() => learnedPhrases(cards))
  const [questions, setQuestions] = useState<readonly ReplyQuestion[] | null>(null)
  const [previous, setPrevious] = useState<readonly ReplyQuestion[]>([])
  const [result, setResult] = useState<Result | null>(null)
  const draw = () => replyQuestions(replies, lessons, learned, previous)
  const [isReady] = useState(() => draw().length >= MIN_REPLIES)

  if (questions) {
    const finish = (missed: readonly Utterance[]) => {
      playEffect('xong')
      reviewSoon(missed.map(({ id }) => id), 'noi')
      finishGame('/dap-ngay')
      setResult({ total: questions.length, missed })
      setPrevious(questions)
      setQuestions(null)
    }
    return (
      <SpeakFirstRound title={TITLE} questions={questions} onDone={finish}>
        {(question, phase, player) => <Exchange question={question} phase={phase} player={player} />}
      </SpeakFirstRound>
    )
  }
  const correct = result ? result.total - result.missed.length : 0
  return (
    <GameScreen
      title={result ? `Đúng ${correct}/${result.total}` : TITLE}
      mood={result ? 'mung' : isReady ? 'vui' : 'nghi'}
      actions={
        isReady ? (
          <Button onClick={() => setQuestions(draw())}>{result ? 'Chơi lại' : 'Bắt đầu'}</Button>
        ) : (
          <ButtonLink isExit to="/">Vào học</ButtonLink>
        )
      }
    >
      <p>
        {result
          ? scoreRemark(correct, result.total)
          : isReady
            ? 'Có người nói với bạn, không hiện chữ. Bạn nghe rồi đáp lại ngay bằng tiếng Trung.'
            : 'Học xong tập đầu tiên là chơi được.'}
      </p>
      {result && <MissedPhrases title="Nói lại" phrases={result.missed} />}
    </GameScreen>
  )
}
