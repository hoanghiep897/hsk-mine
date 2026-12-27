import { usePlayer } from '../../app/usePlayer'
import { lineIndex } from '../../core/content/loadContent'
import type { Call, Utterance } from '../../core/content/schema'
import { voiceAs } from '../../core/content/voices'
import { findLine } from '../../core/practice/missions'
import { Button, ButtonLink } from '../../ui/Button'
import { Avatar } from '../../ui/Character'
import { TabPage } from '../../ui/Shell'
import { PastBubble } from '../dialogue/Bubble'
import { MissedPhrases } from '../shared/MissedPhrases'

type Props = { call: Call; missed: readonly Utterance[]; onReplay: () => void; /** Còn cuộc chưa nghe thì có thêm nút này. */ onNext?: () => void }

/** Cúp máy rồi mới cho xem chữ, để kiểm tra mình nghe đúng chưa. */
export function CallEndScreen({ call: { caller, turns, after }, missed, onReplay, onNext }: Props) {
  const player = usePlayer()
  return (
    <TabPage>
      <Avatar id={caller.character} mood="mung" className="mx-auto size-28" />
      <h1 className="mt-4 text-center text-3xl font-bold">Đã cúp máy</h1>
      <p className="mt-2 text-center text-xl leading-snug">{after}</p>
      <div data-enter className="mt-6 flex flex-col gap-2">
        {onNext && <Button onClick={onNext}>Nghe cuộc gọi khác</Button>}
        <Button variant={onNext ? 'secondary' : 'primary'} onClick={onReplay}>
          Gọi lại cuộc này
        </Button>
        <ButtonLink isExit to="/" variant="quiet">
          Về trang chủ
        </ButtonLink>
      </div>
      <MissedPhrases title="Nói lại" phrases={missed} isReviewedSoon />
      <h2 className="mt-8 text-xl font-bold">Hai người đã nói gì</h2>
      <ul className="mt-3 space-y-3">
        {turns.flatMap(({ them, say }, index) => [
          <PastBubble key={`${index}-ho`} line={voiceAs(findLine(lineIndex, them), caller.character)} character={caller.character} isLearner={false} player={player} />,
          <PastBubble key={`${index}-minh`} line={findLine(lineIndex, say)} character="minh" isLearner player={player} />,
        ])}
      </ul>
    </TabPage>
  )
}
