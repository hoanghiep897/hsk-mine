import { useState } from 'react'
import { useLearner } from '../../app/learner'
import type { Player } from '../../app/usePlayer'
import { useFeedback } from '../../app/useEffects'
import { findEpisode, lessons, situations } from '../../core/content/loadContent'
import type { Phrase } from '../../core/content/schema'
import { MIN_SITUATIONS, situationQuestions, type SituationQuestion } from '../../core/practice/situations'
import { Button, ButtonLink } from '../../ui/Button'
import { Scene } from '../../ui/Scene'
import { learnedPhrases } from '../shared/learned'
import { isClipPlaying, ListenButtons } from '../shared/ListenButtons'
import { MissedPhrases } from '../shared/MissedPhrases'
import { UtteranceView } from '../shared/PhraseDetails'
import { GameScreen, scoreRemark } from '../shared/GameScreen'
import { SpeakFirstRound, type RoundPhase } from './SpeakFirstRound'

const TITLE = 'Bạn nói gì đây?'

function episodeOf(phrase: Phrase) {
  const lesson = lessons.find((item) => item.phrases.includes(phrase))
  if (!lesson) throw new Error(`Câu "${phrase.id}" không thuộc bài nào`)
  return findEpisode(lesson.id)
}

function Challenge({ question, phase, player }: { question: SituationQuestion; phase: RoundPhase; player: Player }) {
  const { text, target } = question
  const { place, partner } = episodeOf(target)
  return (
    <>
      <Scene
        place={place}
        partner={partner}
        minhMood={phase === 'xong' ? 'vui' : 'nghi'}
        className={`h-28 rounded-3xl ${phase === 'cho-noi' ? '' : 'max-[360px]:hidden short:hidden'}`}
      />
      <p className="mt-3 text-2xl leading-snug font-bold">{text}</p>
      {phase === 'cho-noi' && (
        <p className="mt-4 text-xl text-muted">Nói to câu tiếng Trung bạn nghĩ tới. Không nhớ cũng cứ bấm để xem các lựa chọn.</p>
      )}
      {phase === 'xong' && (
        <div className="step-in mt-6 space-y-5">
          <UtteranceView item={target} size="md" isPlaying={isClipPlaying(player, target.id)} />
          <ListenButtons player={player} name={target.id} clip={target} />
          <p className="text-lg">Nói to câu này một lần nữa.</p>
        </div>
      )}
    </>
  )
}

type Result = { correct: number; total: number; missed: readonly Phrase[] }

export function SituationPage() {
  const { cards, finishGame, reviewSoon } = useLearner()
  const playEffect = useFeedback()
  const [learned] = useState(() => learnedPhrases(cards))
  const [questions, setQuestions] = useState<readonly SituationQuestion[] | null>(null)
  const [previous, setPrevious] = useState<readonly SituationQuestion[]>([])
  const [result, setResult] = useState<Result | null>(null)
  const isReady = situationQuestions(situations, lessons, learned).length >= MIN_SITUATIONS

  if (questions) {
    return (
      <SpeakFirstRound
        title={TITLE}
        questions={questions}
        onDone={(missed) => {
          playEffect('xong')
          reviewSoon(missed.map(({ id }) => id), 'noi')
          finishGame('/tinh-huong')
          setResult({ correct: questions.length - missed.length, total: questions.length, missed })
          setPrevious(questions)
          setQuestions(null)
        }}
      >
        {(question, phase, player) => <Challenge question={question} phase={phase} player={player} />}
      </SpeakFirstRound>
    )
  }
  const start = () => setQuestions(situationQuestions(situations, lessons, learned, previous))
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
      {result && <MissedPhrases title="Nói lại" phrases={result.missed} isReviewedSoon />}
    </GameScreen>
  )
}
