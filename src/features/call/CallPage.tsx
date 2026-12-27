import { useState } from 'react'
import { useLearner } from '../../app/learner'
import { useFeedback } from '../../app/useEffects'
import { calls, lessons, lineIndex } from '../../core/content/loadContent'
import type { Call, Utterance } from '../../core/content/schema'
import { nextCall, openCalls } from '../../core/practice/calls'
import { neededOrder } from '../../core/practice/missions'
import { dayKey } from '../../core/progress/studyDay'
import { ButtonLink } from '../../ui/Button'
import { useLeave } from '../../ui/navigation'
import { GameScreen } from '../shared/GameScreen'
import { learnedPhrases } from '../shared/learned'
import { CallEndScreen } from './CallEndScreen'
import { CallSession } from './CallSession'
import { RingingScreen } from './RingingScreen'

type State = { step: 'reo' } | { step: 'noi' } | { step: 'xong'; missed: readonly Utterance[] }

const FIRST_EPISODE = Math.min(...calls.map(({ turns }) => neededOrder(turns.flatMap(({ them, say }) => [them, say]), lineIndex)))

/** Cuộc gọi tới: đổ chuông, nghe máy, đáp từng câu mà không có chữ để nhìn. */
export function CallPage() {
  const { cards, settings, finishGame, reviewSoon, updateSettings } = useLearner()
  const playEffect = useFeedback()
  const { goBack } = useLeave()
  const pick = (answered: readonly string[]) => nextCall(openCalls(calls, lineIndex, lessons, learnedPhrases(cards)), answered, new Date())
  // Giữ nguyên một cuộc gọi cho tới khi cúp máy, dù danh sách đã nghe thay đổi.
  const [call, setCall] = useState<Call | undefined>(() => pick(settings.calls))
  const [state, setState] = useState<State>({ step: 'reo' })

  if (!call) {
    return (
      <GameScreen title="Cuộc gọi tới" mood="nghi" actions={<ButtonLink isExit to="/">Vào học</ButtonLink>}>
        <p>Học xong tập {FIRST_EPISODE} là bắt đầu có người gọi cho bạn.</p>
      </GameScreen>
    )
  }
  const today = dayKey(new Date())
  if (state.step === 'reo') {
    const decline = () => {
      updateSettings({ lastCallDay: today })
      goBack('/')
    }
    return <RingingScreen caller={call.caller} onAnswer={() => setState({ step: 'noi' })} onDecline={decline} />
  }
  if (state.step === 'noi') {
    const hangUp = (missed: readonly Utterance[]) => {
      playEffect('xong')
      finishGame('/cuoc-goi')
      reviewSoon(missed.map(({ id }) => id), 'noi')
      updateSettings({ calls: [...new Set([...settings.calls, call.id])], lastCallDay: today })
      setState({ step: 'xong', missed })
      scrollTo(0, 0)
    }
    return <CallSession call={call} onDone={hangUp} />
  }
  const following = pick(settings.calls)
  const start = (next: Call) => {
    setCall(next)
    setState({ step: 'reo' })
    scrollTo(0, 0)
  }
  const hasNew = following !== undefined && !settings.calls.includes(following.id)
  return <CallEndScreen call={call} missed={state.missed} onReplay={() => start(call)} onNext={hasNew ? () => start(following) : undefined} />
}
