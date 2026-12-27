import { useState } from 'react'
import { useLearner } from '../../app/learner'
import { useFeedback } from '../../app/useEffects'
import { lessons, lineIndex, missions } from '../../core/content/loadContent'
import type { Mission } from '../../core/content/schema'
import { endingKey, foundEnds, isMissionOpen, neededEpisode } from '../../core/practice/missions'
import { Avatar } from '../../ui/Character'
import { Icon } from '../../ui/icons'
import { BackLink } from '../../ui/BackLink'
import { TabPage } from '../../ui/Shell'
import { MissionEndScreen } from './MissionEndScreen'
import { MissionSession, type MissionResult } from './MissionSession'

type State = { step: 'chon' } | { step: 'choi'; mission: Mission } | { step: 'xong'; mission: Mission; result: MissionResult }

function MissionRow({ mission, found, onStart }: { mission: Mission; found: number; onStart: () => void }) {
  const total = mission.ends.length
  return (
    <li>
      <button
        type="button"
        onClick={onStart}
        className="flex w-full items-center gap-[min(1rem,4vw)] rounded-2xl bg-surface px-4 py-3 text-left transition-transform active:scale-[0.98]"
      >
        <Avatar id={mission.partner} className="size-[min(3.5rem,14vw)] shrink-0" />
        <span className="min-w-0 flex-1">
          <span className="block text-xl leading-tight font-bold">{mission.title}</span>
          <span className="mt-1 block text-base leading-snug text-muted">{mission.goal}</span>
          {found > 0 && (
            <span className={`mt-1 block text-base font-bold ${found === total ? 'text-good' : 'text-brand'}`}>
              Đã gặp {found}/{total} kết cục
            </span>
          )}
        </span>
        <Icon name="next" className="size-[min(1.25rem,6vw)] shrink-0 text-muted" />
      </button>
    </li>
  )
}

/** Tự xoay xở: hội thoại rẽ theo lựa chọn của người học. */
export function MissionsPage() {
  const { cards, settings, finishGame, reviewSoon, updateSettings } = useLearner()
  const playEffect = useFeedback()
  const [state, setState] = useState<State>({ step: 'chon' })
  const goTo = (next: State) => {
    setState(next)
    scrollTo(0, 0)
  }
  if (state.step === 'choi') {
    const { mission } = state
    const finish = (result: MissionResult) => {
      playEffect('xong')
      finishGame('/tu-xoay-xo')
      reviewSoon(result.missed.map(({ id }) => id), 'noi')
      updateSettings({ endings: [...new Set([...settings.endings, endingKey(mission, result.end)])] })
      goTo({ step: 'xong', mission, result })
    }
    return <MissionSession mission={mission} onClose={() => goTo({ step: 'chon' })} onDone={finish} />
  }
  if (state.step === 'xong') {
    const { mission, result } = state
    return (
      <MissionEndScreen
        mission={mission}
        result={result}
        onReplay={() => goTo({ step: 'choi', mission })}
        onBack={() => goTo({ step: 'chon' })}
      />
    )
  }
  const learnedIds = new Set(cards.map((card) => card.phraseId))
  const open = missions.filter((mission) => isMissionOpen(mission, lineIndex, lessons, learnedIds))
  const foundIn = (mission: Mission) => foundEnds(mission, settings.endings).length
  // Chuyện chưa chơi nằm trên, chuyện mới mở trước. Chỉ hé một chuyện chưa mở để biết còn gì phía trước.
  const sorted = open.toReversed().toSorted((a, b) => Number(foundIn(a) > 0) - Number(foundIn(b) > 0))
  const locked = missions.find((mission) => !open.includes(mission))
  return (
    <TabPage>
      <BackLink to="/luyen-tap">Luyện tập</BackLink>
      <h1 className="text-4xl font-bold">Tự xoay xở</h1>
      <p className="mt-2 text-xl">Bạn quyết định nói gì, câu chuyện rẽ theo bạn. Mỗi chuyện có vài kết cục.</p>
      <ul className="mt-5 space-y-3">
        {locked && (
          <li className="flex min-h-14 items-center rounded-2xl bg-sunken px-4 py-2 text-muted">
            Học xong tập {neededEpisode(locked, lineIndex)} để mở “{locked.title}”
          </li>
        )}
        {sorted.map((mission) => (
          <MissionRow key={mission.id} mission={mission} found={foundIn(mission)} onStart={() => goTo({ step: 'choi', mission })} />
        ))}
      </ul>
    </TabPage>
  )
}
