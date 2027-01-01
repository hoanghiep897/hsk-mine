import { useState } from 'react'
import { useLearner } from '../../app/learner'
import { useFeedback } from '../../app/useEffects'
import { lessons, messages, overheard } from '../../core/content/loadContent'
import type { Overheard } from '../../core/content/schema'
import { isOverheardOpen, overheardId, splitByHeard, type OverheardFilter } from '../../core/practice/overheard'
import { BackLink } from '../../ui/BackLink'
import { TabPage } from '../../ui/Shell'
import { learnedPhrases } from '../shared/learned'
import { retellKeepsake } from '../voice/keepsake'
import { Recital } from '../voice/Recital'
import { OverheardList, orderOf } from './OverheardList'
import { OverheardSession } from './OverheardSession'
import { ShadowSession } from './ShadowSession'
import { Transcript } from './Transcript'

const ALL_ITEMS: readonly Overheard[] = [...overheard, ...messages].toSorted((a, b) => orderOf(a) - orderOf(b))

type State = { step: 'chon' } | { step: 'noi'; item: Overheard } | { step: 'ke-lai'; item: Overheard; correct: number } | { step: 'nghe'; item: Overheard } | { step: 'xong'; item: Overheard; correct: number }

export function OverheardPage() {
  const { cards, settings, finishGame, updateSettings } = useLearner()
  const playEffect = useFeedback()
  const [state, setState] = useState<State>({ step: 'chon' })
  const [filter, setFilter] = useState<OverheardFilter>('tat-ca')
  const goTo = (next: State) => {
    setState(next)
    scrollTo(0, 0)
  }
  const learned = learnedPhrases(cards)
  const open = ALL_ITEMS.filter((item) => isOverheardOpen(item, lessons, learned))
  const { fresh, done } = splitByHeard(open, settings.heard, filter)
  if (state.step === 'nghe') {
    return (
      <OverheardSession
        item={state.item}
        closeTo="/luyen-tap"
        onClose={() => goTo({ step: 'chon' })}
        onDone={(correct) => {
          playEffect('xong')
          finishGame('/nghe-len')
          updateSettings({ heard: [...new Set([...settings.heard, overheardId(state.item)])] })
          goTo({ step: 'xong', item: state.item, correct })
        }}
      />
    )
  }
  if (state.step === 'xong') {
    const { item, correct } = state
    const next = fresh.find((other) => other !== item)
    return (
      <Transcript
        item={item}
        correct={correct}
        onSpeak={() => goTo({ step: 'noi', item })}
        onRetell={() => goTo({ step: 'ke-lai', item, correct })}
        onBack={() => goTo({ step: 'chon' })}
        onNext={next && (() => goTo({ step: 'nghe', item: next }))}
      />
    )
  }
  if (state.step === 'ke-lai') {
    const { item, correct } = state
    const goBack = () => goTo({ step: 'xong', item, correct })
    return <Recital title={item.title} keepsake={retellKeepsake(overheardId(item))} speech={item.lines} onClose={goBack} onDone={goBack} />
  }
  if (state.step === 'noi') {
    return <ShadowSession item={state.item} closeTo="/luyen-tap" onBack={() => goTo({ step: 'chon' })} />
  }
  return (
    <TabPage>
      <BackLink to="/luyen-tap">Luyện tập</BackLink>
      <h1 className="text-4xl font-bold">Nghe lén</h1>
      <p className="mt-2 text-xl">Nghe chuyện trò, tin nhắn, loa và nhật ký của Minh, không có chữ. Bạn đoán xem họ nói gì.</p>
      <OverheardList
        open={open}
        fresh={fresh}
        done={done}
        locked={ALL_ITEMS.find((item) => !open.includes(item))}
        filter={filter}
        onFilter={setFilter}
        onStart={(item) => goTo({ step: 'nghe', item })}
      />
    </TabPage>
  )
}
