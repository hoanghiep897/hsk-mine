import { useContext, useMemo, useState } from 'react'
import { useParams } from 'react-router'
import { useLearner } from '../../app/learner'
import { usePlayer, type Player } from '../../app/usePlayer'
import { useFeedback } from '../../app/useEffects'
import { findEpisode, toneSets } from '../../core/content/loadContent'
import { LEG_COUNT, type Episode, type Lesson } from '../../core/content/schema'
import { buildLeg, legPhrases, retryStep, type Step } from '../../core/practice/leg'
import { ButtonLink } from '../../ui/Button'
import { ExercisePage, TabPage } from '../../ui/Shell'
import { PlayFailureNotice } from '../shared/audioMessages'
import { learnedPhrases } from '../shared/learned'
import { lessonPath } from '../shared/lessonParts'
import { legKey, LegDraftsContext, type Item, type LegDraft } from './drafts'
import { LegDone } from './LegDone'
import { FooterContext, type FooterTone } from './StepFooter'
import { GuessStep } from './steps/GuessStep'
import { ListenStep } from './steps/ListenStep'
import { MatchStep } from './steps/MatchStep'
import { OpeningStep } from './steps/OpeningStep'
import { OrderStep } from './steps/OrderStep'
import { SpeakStep } from './steps/SpeakStep'
import { TipStep } from './steps/TipStep'
import { ToneStep } from './steps/ToneStep'

type ViewProps = {
  step: Step
  episode: Episode
  legIndex: number
  isFirstTime: boolean
  isReplay: boolean
  player: Player
  onResult: (isCorrect: boolean) => void
  onNext: () => void
  onSkipSpeaking: () => void
}

function StepView({ step, episode, legIndex, isFirstTime, isReplay, onSkipSpeaking, onResult, ...shared }: ViewProps) {
  switch (step.kind) {
    case 'mo-dau':
      return <OpeningStep episode={episode} legIndex={legIndex} isFirstTime={isFirstTime} onNext={shared.onNext} />
    case 'meo':
      return <TipStep card={step.card} {...shared} />
    case 'doan':
      return <GuessStep step={step} isReplay={isReplay} {...shared} />
    case 'nghe':
      return <ListenStep step={step} onResult={onResult} {...shared} />
    case 'xep':
      return <OrderStep step={step} onResult={onResult} {...shared} />
    case 'thanh':
      return <ToneStep step={step} onResult={onResult} {...shared} />
    case 'ghep':
      return <MatchStep step={step} {...shared} />
    case 'noi':
      return <SpeakStep step={step} onSkipAll={onSkipSpeaking} {...shared} />
  }
}

const missedPhrase = (step: Step) => (step.kind === 'nghe' || step.kind === 'xep' ? [step.phrase.id] : [])

function LegSession({ lesson, legIndex }: { lesson: Lesson; legIndex: number }) {
  const { cards, finishLeg } = useLearner()
  const player = usePlayer()
  const playEffect = useFeedback()
  const episode = findEpisode(lesson.id)
  const leg = episode.legs[legIndex]
  const drafts = useContext(LegDraftsContext)
  const draftKey = legKey(lesson.id, legIndex)
  const [state, setState] = useState<LegDraft>(() => {
    const known = learnedPhrases(cards).filter((phrase) => !leg.phrases.includes(phrase.id))
    const steps = buildLeg({ lesson, leg, known, toneSets })
    return drafts.find(draftKey) ?? { queue: steps.map((step) => ({ step, isRetry: false })), index: 0, missed: [], missCount: 0 }
  })
  const { queue, index, missed, missCount } = state
  // Tính một lần lúc vào chặng: học xong thì các câu này đều đã có thẻ.
  const [isReplay] = useState(() => leg.phrases.every((id) => cards.some(({ phraseId }) => phraseId === id)))
  const [footer, setFooter] = useState<HTMLElement | null>(null)
  const [tone, setTone] = useState<FooterTone>()
  const slot = useMemo(() => ({ element: footer, setTone }), [footer])
  const item = queue.at(index)

  if (!item) {
    return (
      <LegDone lesson={lesson} episode={episode} legIndex={legIndex} phrases={legPhrases(lesson, leg)} missCount={missCount} isReplay={isReplay} />
    )
  }

  const goTo = (target: number, items: readonly Item[]) => {
    player.stop()
    const next: LegDraft = { ...state, queue: items, index: target }
    setState(next)
    scrollTo(0, 0)
    if (target < items.length) return drafts.save(draftKey, next)
    drafts.remove(draftKey)
    finishLeg(lesson, legIndex, leg.phrases, missed)
  }
  const handleResult = (isCorrect: boolean) => {
    playEffect(isCorrect ? 'dung' : 'sai')
    if (isCorrect || item.isRetry) return
    const again = retryStep(item.step)
    setState({
      ...state,
      queue: again ? [...queue, { step: again, isRetry: true }] : queue,
      missed: [...missed, ...missedPhrase(item.step)],
      missCount: missCount + 1,
    })
  }
  const skipSpeaking = () => {
    const rest = queue.slice(index + 1).filter(({ step }) => step.kind !== 'noi')
    goTo(index + 1, [...queue.slice(0, index + 1), ...rest])
  }

  return (
    <ExercisePage
      title={leg.title}
      closeTo={lessonPath(lesson.id)}
      step={index}
      total={queue.length}
      isCountHidden
      tone={tone}
      confirmExit={index > 0 ? 'Bạn quay lại lúc nào cũng được, app sẽ học tiếp từ đúng chỗ này.' : undefined}
      footer={<div ref={setFooter} data-footer-slot />}
    >
      <PlayFailureNotice failure={player.failure} />
      <FooterContext value={slot}>
        <div key={index} className="step-in flex flex-1 flex-col">
          {item.isRetry && <p className="mb-1 font-bold text-sun-ink">Gặp lại câu lúc nãy</p>}
          <StepView
            step={item.step}
            episode={episode}
            legIndex={legIndex}
            isFirstTime={cards.length === 0}
            isReplay={isReplay}
            player={player}
            onResult={handleResult}
            onNext={() => goTo(index + 1, queue)}
            onSkipSpeaking={skipSpeaking}
          />
        </div>
      </FooterContext>
    </ExercisePage>
  )
}

export function LegPage({ lesson }: { lesson: Lesson }) {
  const number = Number(useParams().leg)
  if (Number.isInteger(number) && number >= 1 && number <= LEG_COUNT) {
    return <LegSession key={number} lesson={lesson} legIndex={number - 1} />
  }
  return (
    <TabPage>
      <h1 className="text-3xl font-bold">Không có chặng này</h1>
      <p className="my-4">Địa chỉ có thể bị sai.</p>
      <ButtonLink isExit to={lessonPath(lesson.id)}>Về tập truyện</ButtonLink>
    </TabPage>
  )
}
