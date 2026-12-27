import { useState } from 'react'
import { Navigate, useParams } from 'react-router'
import { useLearner } from '../../app/learner'
import { useFeedback } from '../../app/useEffects'
import { lessons, stages } from '../../core/content/loadContent'
import type { Phrase, Stage } from '../../core/content/schema'
import { passMark, stageQuestions, type TestQuestion } from '../../core/practice/stageTest'
import { isLessonDone, stageProgress } from '../../core/progress/progress'
import { Button, ButtonLink } from '../../ui/Button'
import { GameScreen } from '../shared/GameScreen'
import { MissedPhrases } from '../shared/MissedPhrases'
import { StageTestRound } from './StageTestRound'

export function StageTestPage() {
  const { stageId } = useParams()
  const stage = stages.find(({ id }) => id === stageId)
  return stage ? <StageTest key={stage.id} stage={stage} /> : <Navigate to="/" replace />
}

type Result = { total: number; missed: readonly Phrase[] }
type ScreenProps = { stage: Stage; unfinishedCount: number; onStart: () => void; onSkip: () => void }

function SkipButton({ count, variant, onSkip }: { count: number; variant: 'primary' | 'secondary'; onSkip: () => void }) {
  return (
    <Button variant={variant} onClick={onSkip}>
      Bỏ qua {count} tập này
    </Button>
  )
}

function Intro({ stage, unfinishedCount, onStart, onSkip }: ScreenProps) {
  const { settings } = useLearner()
  // Đạt rồi mà lần trước chưa bấm bỏ qua thì không phải làm lại.
  const canSkip = unfinishedCount > 0 && settings.passedStages.includes(stage.id)
  return (
    <GameScreen
      backTo="/"
      title={`Thử sức: ${stage.title}`}
      mood="vui"
      actions={
        <>
          <Button onClick={onStart}>Bắt đầu</Button>
          {canSkip && <SkipButton count={unfinishedCount} variant="secondary" onSkip={onSkip} />}
        </>
      }
    >
      <p>Nửa nghe, nửa nói, trộn cả phần. Mỗi câu chọn một lần. Đúng tám phần mười là đạt.</p>
      {unfinishedCount > 0 && (
        <p className="text-muted">
          {canSkip ? 'Lần trước bạn đã đạt, nên bỏ qua luôn cũng được.' : 'Đạt rồi thì được bỏ qua các tập chưa học của phần này.'}
        </p>
      )}
    </GameScreen>
  )
}

function Failed({ total, missed, onStart }: Result & { onStart: () => void }) {
  return (
    <GameScreen backTo="/" title={`Đúng ${total - missed.length}/${total}`} mood="nghi" actions={<Button onClick={onStart}>Thử lại</Button>}>
      <p>Cần {passMark(total)} câu đúng. Ôn lại mấy câu dưới đây rồi thử lần nữa.</p>
      <MissedPhrases title="Xem lại" phrases={missed} />
    </GameScreen>
  )
}

function Passed({ stage, unfinishedCount, onStart, onSkip, total, missed }: ScreenProps & Result) {
  const { lessons: progress } = useLearner()
  const canSkip = unfinishedCount > 0
  const following = stages[stages.indexOf(stage) + 1]
  // Phần sau chưa học tập nào thì mời thử luôn, để người đã biết nhiều tìm được chỗ bắt đầu.
  const canGoOn = !canSkip && following !== undefined && stageProgress(following, lessons, progress).done === 0
  return (
    <GameScreen
      backTo="/"
      title={`Đạt! ${total - missed.length}/${total}`}
      mood="mung"
      actions={
        <>
          {canSkip && <SkipButton count={unfinishedCount} variant="primary" onSkip={onSkip} />}
          {canGoOn && (
            <ButtonLink isExit to={`/thu-suc/${following.id}`}>
              Thử phần sau: {following.title}
            </ButtonLink>
          )}
          {!canSkip && (
            <Button variant={canGoOn ? 'secondary' : 'primary'} onClick={onStart}>
              Làm lại
            </Button>
          )}
        </>
      }
    >
      <p>{canSkip ? 'Bạn biết phần này rồi. Bỏ qua thì các câu vẫn vào lịch ôn, rải ra nhiều ngày.' : `Bạn đã nắm chắc phần “${stage.title}”.`}</p>
      <MissedPhrases title="Xem lại" phrases={missed} />
    </GameScreen>
  )
}

function StageTest({ stage }: { stage: Stage }) {
  const { lessons: progress, settings, finishTask, reviewSoon, skipLessons, updateSettings } = useLearner()
  const playEffect = useFeedback()
  const [questions, setQuestions] = useState<readonly TestQuestion[] | null>(null)
  const [result, setResult] = useState<Result | null>(null)
  const own = lessons.filter(({ id }) => stage.lessons.some((item) => item.id === id))
  const unfinished = own.filter((lesson) => !isLessonDone(lesson, progress))
  const reviewMissed = (missed: readonly Phrase[]) => {
    const ids = missed.map(({ id }) => id)
    reviewSoon(ids, 'nghe')
    reviewSoon(ids, 'noi')
  }
  const finish = (total: number, missed: readonly Phrase[]) => {
    playEffect('xong')
    finishTask('choi')
    if (total - missed.length >= passMark(total)) updateSettings({ passedStages: [...new Set([...settings.passedStages, stage.id])] })
    reviewMissed(missed)
    setResult({ total, missed })
    setQuestions(null)
    scrollTo(0, 0)
  }
  if (questions) return <StageTestRound title={stage.title} questions={questions} onDone={(missed) => finish(questions.length, missed)} />

  const screen: ScreenProps = {
    stage,
    unfinishedCount: unfinished.length,
    onStart: () => setQuestions(stageQuestions(own)),
    onSkip: () => {
      skipLessons(unfinished)
      // Câu sai trong bài thử thì ôn ngay hôm sau, không đợi tới lượt như các câu đã biết.
      reviewMissed(result?.missed ?? [])
    },
  }
  if (!result) return <Intro {...screen} />
  const isPassed = result.total - result.missed.length >= passMark(result.total)
  return isPassed ? <Passed {...screen} {...result} /> : <Failed {...result} onStart={screen.onStart} />
}
