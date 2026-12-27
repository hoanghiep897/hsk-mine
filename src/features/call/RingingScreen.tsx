import { useEffect } from 'react'
import { useFeedback } from '../../app/useEffects'
import type { Call } from '../../core/content/schema'
import { Avatar } from '../../ui/Character'
import { Icon } from '../../ui/icons'
import { CallFrame } from './CallFrame'

/** Đổ chuông vài hồi rồi thôi, để máy nằm một chỗ không kêu mãi. */
const RING_EVERY_MS = 2400
const RING_COUNT = 8

type Props = { caller: Call['caller']; onAnswer: () => void; onDecline: () => void }

export function RingingScreen({ caller, onAnswer, onDecline }: Props) {
  const playEffect = useFeedback()
  useEffect(() => {
    playEffect('chuong')
    const timers = Array.from({ length: RING_COUNT - 1 }, (_, index) => setTimeout(() => playEffect('chuong'), (index + 1) * RING_EVERY_MS))
    return () => timers.forEach(clearTimeout)
  }, [playEffect])
  return (
    <CallFrame
      footer={
        <div className="grid grid-cols-2 gap-4">
          <CallButton label="Để sau" look="bg-[#c9382a] rotate-[135deg]" onClick={onDecline} />
          <CallButton label="Nghe máy" look="bg-[#1f8a55]" onClick={onAnswer} />
        </div>
      }
    >
      <div className="m-auto py-6 text-center short:py-3 sideways:flex sideways:items-center sideways:gap-8 sideways:text-left">
        <span className="ringing mx-auto block w-fit rounded-full">
          <Avatar id={caller.character} className="size-[min(9rem,38vw)] short:size-24" />
        </span>
        <div>
          <h1 className="mt-6 text-4xl leading-tight font-bold short:mt-4 sideways:mt-0">{caller.name}</h1>
          <p className="mt-1 text-xl">đang gọi cho bạn</p>
          <p className="mx-auto mt-4 max-w-xs text-lg opacity-80 short:mt-2">Nghe, nói to câu trả lời, rồi nghe câu mẫu.</p>
        </div>
      </div>
    </CallFrame>
  )
}

function CallButton({ label, look, onClick }: { label: string; look: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="flex flex-col items-center gap-1 text-lg font-bold transition-transform active:scale-95">
      <span className={`grid size-[min(4.5rem,18vw)] place-items-center rounded-full text-white ${look}`}>
        <Icon name="phone" className="size-1/2" />
      </span>
      {label}
    </button>
  )
}
