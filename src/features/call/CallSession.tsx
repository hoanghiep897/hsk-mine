import { useEffect, useEffectEvent, useMemo, useState } from 'react'
import { useServices } from '../../app/services'
import { usePlayer } from '../../app/usePlayer'
import { lineIndex } from '../../core/content/loadContent'
import type { Call, Utterance } from '../../core/content/schema'
import { voiceAs } from '../../core/content/voices'
import { findLine } from '../../core/practice/missions'
import { Avatar } from '../../ui/Character'
import { Icon } from '../../ui/icons'
import { useLeave } from '../../ui/navigation'
import { PlayFailureNotice } from '../shared/audioMessages'
import { CallFrame } from './CallFrame'

/** Nghe câu mẫu xong thì chờ chừng này rồi sang lượt sau, đủ để bấm "Tôi chưa nhớ". */
const NEXT_TURN_MS = 2500

const BIG = 'flex min-h-16 w-full items-center justify-center gap-2 rounded-2xl px-5 py-2 text-xl font-bold leading-tight transition-transform active:scale-[0.98]'
const SOFT = 'min-h-14 rounded-2xl bg-white/15 px-3 py-2 text-lg font-bold leading-tight active:scale-[0.98]'

type Props = { call: Call; onDone: (missed: readonly Utterance[]) => void }

/** Đang nghe máy: người kia nói, mình đáp, nghe câu mẫu rồi tự sang lượt sau. */
export function CallSession({ call, onDone }: Props) {
  const player = usePlayer()
  const { play, stop } = player
  const { goBack } = useLeave()
  const { screen } = useServices()
  const [index, setIndex] = useState(0)
  const [isModel, setIsModel] = useState(false)
  const [isModelHeard, setIsModelHeard] = useState(false)
  const [missed, setMissed] = useState<readonly Utterance[]>([])
  const turn = call.turns[index]
  const their = useMemo(() => voiceAs(findLine(lineIndex, turn.them), call.caller.character), [turn, call])
  const mine = findLine(lineIndex, turn.say)

  useEffect(() => screen.keepOn(), [screen])
  useEffect(() => void play(their.id, their), [play, their])

  const showModel = async () => {
    setIsModel(true)
    const result = await play(mine.id, mine)
    if (result.status === 'ended') setIsModelHeard(true)
  }
  const goOn = (isRemembered: boolean) => {
    stop()
    const nowMissed = isRemembered ? missed : [...new Set([...missed, mine])]
    if (index === call.turns.length - 1) return onDone(nowMissed)
    setMissed(nowMissed)
    setIsModel(false)
    setIsModelHeard(false)
    setIndex(index + 1)
  }

  const autoNext = useEffectEvent(() => goOn(true))
  useEffect(() => {
    if (!isModelHeard) return
    const timer = setTimeout(autoNext, NEXT_TURN_MS)
    return () => clearTimeout(timer)
  }, [isModelHeard])

  const isTheirVoice = player.playing === their.id
  return (
    <CallFrame
      footer={
        <div className="flex flex-col gap-3 sideways:grid sideways:grid-cols-2">
          {isModel ? (
            <>
              <button type="button" className={SOFT} onClick={() => goOn(false)}>
                Tôi chưa nhớ
              </button>
              <button type="button" data-variant="primary" className={`${BIG} bg-white text-call`} onClick={() => goOn(true)}>
                Tôi nói đúng
              </button>
            </>
          ) : (
            <>
              <div className="grid grid-cols-2 gap-3">
                <button type="button" className={SOFT} onClick={() => void play(their.id, their)}>
                  Nghe lại
                </button>
                <button type="button" className={SOFT} onClick={() => void play(their.id, their, 'slow')}>
                  Nghe chậm
                </button>
              </div>
              <button type="button" data-variant="primary" className={`${BIG} bg-white text-call`} onClick={() => void showModel()}>
                Tôi nói rồi
              </button>
            </>
          )}
        </div>
      }
    >
      <header className="flex items-center gap-4">
        <Avatar id={call.caller.character} mood={isTheirVoice ? 'noi' : 'vui'} className="size-[min(5rem,18vw)] shrink-0 short:size-14" />
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl leading-tight font-bold">{call.caller.name}</h1>
          <p role="status" className="text-lg opacity-80">
            {isTheirVoice ? 'Đang nói…' : isModel ? 'Câu mẫu của bạn' : 'Đang chờ bạn đáp'}
          </p>
        </div>
        <button type="button" aria-label="Cúp máy" onClick={() => goBack('/')} className="grid size-[min(3.5rem,16vw)] shrink-0 place-items-center rounded-full bg-[#c9382a]">
          <Icon name="phone" className="size-1/2 rotate-[135deg]" />
        </button>
      </header>
      <div className="text-ink">
        <PlayFailureNotice failure={player.failure} />
      </div>
      <section key={`${index}-${isModel}`} className="step-in m-auto w-full py-6 short:py-3">
        {isModel ? (
          <>
            <p className="text-3xl leading-snug font-bold">{mine.pinyin}</p>
            <p className="mt-2 text-xl">{mine.meaning}</p>
          </>
        ) : (
          <>
            <p className="text-lg opacity-80">Bạn đáp:</p>
            <p className="mt-1 text-3xl leading-snug font-bold">{turn.want}</p>
          </>
        )}
      </section>
    </CallFrame>
  )
}
