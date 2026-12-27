import { useEffect, useState } from 'react'
import { useLearner } from '../../app/learner'
import type { Player } from '../../app/usePlayer'
import { useFeedback } from '../../app/useEffects'
import { findPhrase, patterns } from '../../core/content/loadContent'
import { fitsPattern, patternQuestions, withRoundSaid, type PatternQuestion } from '../../core/practice/patterns'
import { Button, ButtonLink } from '../../ui/Button'
import { Icon } from '../../ui/icons'
import { Pinyin } from '../../ui/Pinyin'
import { GameScreen } from '../shared/GameScreen'
import { learnedPhrases } from '../shared/learned'
import { isClipPlaying } from '../shared/ListenButtons'
import { MissedPhrases } from '../shared/MissedPhrases'
import { PhraseRow } from '../shared/PhraseRow'
import { SayRound } from './SayRound'

const TITLE = 'Ghép câu mới'

function Front({ question, player }: { question: PatternQuestion; player: Player }) {
  const { word, sentence, phraseId, pattern, example } = question
  const { play } = player
  const known = findPhrase(phraseId)
  useEffect(() => void play(question.id, question.word), [play, question])
  return (
    <>
      {/* Câu cần nói đứng đầu, để máy nhỏ hay chữ phóng to cũng không phải cuộn mới thấy. */}
      <p className="text-muted">Nói câu này bằng tiếng Trung:</p>
      <p className="mt-1 text-3xl leading-tight font-bold">{sentence.meaning}</p>
      <p className="mt-6 text-muted">Từ mới, thay vào câu gốc:</p>
      <button
        type="button"
        aria-label={`Nghe từ ${word.pinyin}, nghĩa là ${word.meaning}`}
        onClick={() => void player.play(question.id, word)}
        className="mt-2 flex w-full items-center gap-4 rounded-3xl bg-surface p-4 text-left transition-transform active:scale-[0.98]"
      >
        <span className="grid size-12 shrink-0 place-items-center rounded-full bg-brand text-on-brand">
          <Icon name="play" />
        </span>
        <span className="min-w-0">
          <Pinyin pinyin={word.pinyin} sandhi={word.sandhi} size="md" isPlaying={isClipPlaying(player, question.id)} />
          <span className="mt-1 block text-lg">{word.meaning}</span>
        </span>
      </button>
      {known && fitsPattern(pattern, known.hanzi) ? (
        <>
          <p className="mt-6 text-muted">Câu gốc bạn đã biết</p>
          <p className="mt-1 text-xl font-medium">{known.pinyin}</p>
          <p className="text-muted">{known.meaning}</p>
        </>
      ) : (
        <>
          <p className="mt-6 text-muted">Câu gốc, bấm để nghe</p>
          <ul>
            <PhraseRow phrase={{ ...example, id: `mau:${question.id}` }} player={player} />
          </ul>
        </>
      )}
    </>
  )
}

type Result = { stumbled: readonly PatternQuestion[]; total: number }

export function PatternPage() {
  const { cards, settings, finishGame, updateSettings } = useLearner()
  const playEffect = useFeedback()
  const [learnedIds] = useState(() => new Set(learnedPhrases(cards).map((phrase) => phrase.id)))
  const [questions, setQuestions] = useState<readonly PatternQuestion[] | null>(null)
  const [previous, setPrevious] = useState<readonly PatternQuestion[]>([])
  const [result, setResult] = useState<Result | null>(null)
  const isReady = patterns.some((pattern) => learnedIds.has(pattern.phrase))

  if (questions) {
    return (
      <SayRound
        title={TITLE}
        items={questions}
        onDone={(stumbled) => {
          playEffect('xong')
          finishGame('/ghep-cau')
          updateSettings({ said: withRoundSaid(settings.said, questions, stumbled) })
          setResult({ stumbled, total: questions.length })
          setPrevious(questions)
          setQuestions(null)
        }}
      >
        {(question, player) => <Front question={question} player={player} />}
      </SayRound>
    )
  }
  const start = () => {
    scrollTo(0, 0)
    setQuestions(patternQuestions(patterns, learnedIds, { said: settings.said, previous }))
  }
  return (
    <GameScreen
      title={result ? `Nói được ${result.total - result.stumbled.length}/${result.total} câu mới` : TITLE}
      mood={result ? 'mung' : isReady ? 'vui' : 'nghi'}
      actions={isReady ? <Button onClick={start}>{result ? 'Thêm lượt nữa' : 'Bắt đầu'}</Button> : <ButtonLink isExit to="/">Vào học</ButtonLink>}
    >
      <p>
        {result
          ? result.stumbled.length > 0 ? 'Câu còn vấp sẽ gặp lại ở lượt sau.' : 'Toàn câu bạn tự ghép, không phải học thuộc.'
          : isReady
            ? 'Lấy câu đã học, thay một từ mới, thành câu của bạn.'
            : 'Học xong tập 1 là có câu để ghép.'}
      </p>
      {result && <MissedPhrases title="Nói lại" phrases={result.stumbled.map(({ id, sentence }) => ({ ...sentence, id }))} />}
    </GameScreen>
  )
}
