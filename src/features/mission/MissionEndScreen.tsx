import { useEffect } from 'react'
import { usePlayer } from '../../app/usePlayer'
import { lineIndex } from '../../core/content/loadContent'
import type { Mission } from '../../core/content/schema'
import { voiceAs } from '../../core/content/voices'
import { findLine } from '../../core/practice/missions'
import { Button } from '../../ui/Button'
import { Scene } from '../../ui/Scene'
import { TabPage } from '../../ui/Shell'
import { PastBubble } from '../dialogue/Bubble'
import { MissedPhrases } from '../shared/MissedPhrases'
import { EndingList } from './EndingList'
import type { MissionResult } from './MissionSession'

type Props = { mission: Mission; result: MissionResult; onReplay: () => void; onBack: () => void }

export function MissionEndScreen({ mission, result: { end, missed }, onReplay, onBack }: Props) {
  const player = usePlayer()
  const { play } = player
  const last = end.them ? findLine(lineIndex, end.them) : null
  const lastLine = last && voiceAs(last, mission.partner)
  useEffect(() => {
    if (last) void play(last.id, voiceAs(last, mission.partner))
  }, [last, mission.partner, play])
  return (
    <TabPage>
      <Scene
        place={mission.place}
        partner={mission.partner}
        minhMood={end.isGood ? 'mung' : 'nghi'}
        partnerMood={end.isGood ? 'mung' : 'vui'}
        className="aspect-[400/220] rounded-3xl short:aspect-[400/160] sideways:hidden"
      />
      <h1 className="mt-5 text-3xl font-bold">{end.title}</h1>
      {lastLine && (
        <ul className="mt-4">
          <PastBubble line={lastLine} character={mission.partner} isLearner={false} player={player} />
        </ul>
      )}
      <p className="mt-3 text-xl leading-relaxed">{end.text}</p>
      <div data-enter className="mt-6 flex flex-col gap-2">
        <Button onClick={onReplay}>{end.isGood ? 'Chơi lại, rẽ hướng khác' : 'Thử lại cách khác'}</Button>
        <Button variant="quiet" onClick={onBack}>
          Chọn chuyện khác
        </Button>
      </div>
      <EndingList mission={mission} />
      <MissedPhrases title="Nói lại" phrases={missed} isReviewedSoon />
    </TabPage>
  )
}
