import { useEffect, useMemo, useRef, useState } from 'react'
import { useLearner } from '../../app/learner'
import { usePlayer, type Player } from '../../app/usePlayer'
import { lineIndex } from '../../core/content/loadContent'
import type { Mission, MissionChoice, MissionEnd, MissionStep, Utterance } from '../../core/content/schema'
import { voiceAs } from '../../core/content/voices'
import { findEnd, findLine, findStep, isExplored, stepsToEnd } from '../../core/practice/missions'
import { Button } from '../../ui/Button'
import { Icon } from '../../ui/icons'
import { minhAt, Scene } from '../../ui/Scene'
import { ExercisePage } from '../../ui/Shell'
import { CurrentBubble, PastBubble } from '../dialogue/Bubble'
import { PlayFailureNotice } from '../shared/audioMessages'
import { BigListenButton } from '../shared/BigListenButton'
import { OptionButton } from '../shared/OptionButton'
import { StartHint } from '../shared/StartHint'

/** Kết quả một lần chơi. */
export type MissionResult = { end: MissionEnd; missed: readonly Utterance[] }

type Turn = { step: MissionStep; choice: MissionChoice }
/** chon: nghe rồi quyết định. noi: tự nói. mau: nghe câu mẫu, tự chấm. */
type Phase = { name: 'chon' } | { name: 'noi' | 'mau'; choice: MissionChoice }
const CHOOSING: Phase = { name: 'chon' }

type Props = { mission: Mission; onClose: () => void; onDone: (result: MissionResult) => void }

const theirLine = (id: string, { partner }: Mission) => voiceAs(findLine(lineIndex, id), partner)

function PastTurn({ turn: { step, choice }, isRepeat, mission, player }: { turn: Turn; isRepeat: boolean; mission: Mission; player: Player }) {
  return (
    <>
      {step.note && !isRepeat && <li className="text-lg text-muted">{step.note}</li>}
      {step.them && <PastBubble line={theirLine(step.them, mission)} character={mission.partner} isLearner={false} player={player} />}
      <PastBubble line={findLine(lineIndex, choice.say)} character={minhAt(mission.place)} isLearner player={player} />
    </>
  )
}

type TheirProps = { line: Utterance; mission: Mission; player: Player; isShown: boolean; /** Vừa được nhờ nói lại thì nói chậm. */ isSlow: boolean }

/** Câu người kia vừa nói: chỉ có tiếng, bí quá mới xem chữ. */
function TheirTurn({ line, mission, player, isShown, isSlow }: TheirProps) {
  const [isOpened, setIsOpened] = useState(false)
  const { play } = player
  useEffect(() => void play(line.id, line, isSlow ? 'slow' : 'normal'), [play, line, isSlow])
  if (isShown || isOpened) {
    return (
      <ul>
        <PastBubble line={line} character={mission.partner} isLearner={false} player={player} />
      </ul>
    )
  }
  return (
    <div className="text-center">
      <p className="mb-3 text-muted">{mission.name} nói:</p>
      <BigListenButton player={player} name={line.id} clip={line} />
      <Button variant="quiet" className="mx-auto mt-2 text-base!" onClick={() => setIsOpened(true)}>
        Xem họ nói gì
      </Button>
    </div>
  )
}

/** Hội thoại rẽ nhánh. Không có lựa chọn sai, mỗi cách nói dẫn tới một diễn biến khác. */
export function MissionSession({ mission, onClose, onDone }: Props) {
  const { settings } = useLearner()
  const player = usePlayer()
  const [turns, setTurns] = useState<readonly Turn[]>([])
  const [step, setStep] = useState<MissionStep>(mission.steps[0])
  const [phase, setPhase] = useState<Phase>(CHOOSING)
  const [missed, setMissed] = useState<readonly Utterance[]>([])
  // Giữ nguyên một đối tượng cho mỗi lượt, nếu không thì vẽ lại là phát lại.
  const their = useMemo(() => (step.them ? theirLine(step.them, mission) : null), [step, mission])
  const current = useRef<HTMLDivElement>(null)
  const isRepeat = turns.some((turn) => turn.step === step)

  useEffect(() => {
    if (turns.length > 0) current.current?.scrollIntoView({ block: 'start', behavior: 'smooth' })
  }, [turns, phase])

  const showModel = (choice: MissionChoice) => {
    setPhase({ name: 'mau', choice })
    void player.play(choice.say, findLine(lineIndex, choice.say))
  }
  const goOn = (choice: MissionChoice, isRemembered: boolean) => {
    player.stop()
    const line = findLine(lineIndex, choice.say)
    const nowMissed = isRemembered ? missed : [...new Set([...missed, line])]
    const end = findEnd(mission, choice.to)
    if (end) return onDone({ end, missed: nowMissed })
    const next = findStep(mission, choice.to)
    if (!next) throw new Error(`Nhiệm vụ "${mission.id}" không có lượt "${choice.to}"`)
    setMissed(nowMissed)
    setTurns([...turns, { step, choice }])
    setStep(next)
    setPhase(CHOOSING)
  }

  return (
    <ExercisePage
      title={mission.title}
      closeTo="/tu-xoay-xo"
      onClose={onClose}
      step={turns.length}
      total={turns.length + stepsToEnd(mission, step.id)}
      isCountHidden
      confirmExit={turns.length > 0 ? 'Chuyện chưa tới hồi kết. Lần sau vào sẽ kể lại từ đầu.' : undefined}
      footer={phase.name !== 'chon' && <Footer name={phase.name} choice={phase.choice} onModel={showModel} onAnswer={goOn} />}
    >
      <PlayFailureNotice failure={player.failure} />
      <ul className="space-y-3">
        {turns.map((turn, index) => (
          <PastTurn
            key={index}
            turn={turn}
            isRepeat={turns.slice(0, index).some((past) => past.step === turn.step)}
            mission={mission}
            player={player}
          />
        ))}
      </ul>
      <div ref={current} key={turns.length} className="step-in flex flex-1 scroll-mt-4 flex-col pt-3">
        {turns.length === 0 && phase.name === 'chon' && (
          <div className="mb-5 empty:hidden">
            <Scene place={mission.place} partner={mission.partner} minhMood="nghi" className="h-28 rounded-3xl [@media(max-height:760px)]:hidden sideways:hidden" />
            {/* Lời dẫn đã kể đủ, và ý chính vừa đọc ở danh sách: nhường chỗ cho các lựa chọn. */}
            {!step.note && <p className="mt-3 text-xl leading-snug short:mt-0">{mission.goal}</p>}
          </div>
        )}
        {step.note && !isRepeat && <p className="mb-4 text-xl leading-snug">{step.note}</p>}
        {their && <TheirTurn line={their} mission={mission} player={player} isShown={phase.name !== 'chon'} isSlow={turns.at(-1)?.step === step} />}
        {phase.name === 'chon' && (
          <div className="mt-auto pt-5">
            <p className="mb-3 text-xl font-bold">Bạn làm gì?</p>
            <div className="grid gap-3 sideways:grid-cols-3">
              {step.choices.map((choice) => (
                <OptionButton key={choice.say} state="open" onChoose={() => setPhase({ name: 'noi', choice })}>
                  {choice.want}
                  {isExplored(mission, choice.to, settings.endings) && (
                    <span className="flex items-center gap-1 text-base font-normal text-muted">
                      <Icon name="check" className="size-4 text-good" />
                      Hướng này đã xem hết
                    </span>
                  )}
                </OptionButton>
              ))}
            </div>
          </div>
        )}
        {phase.name === 'noi' && (
          <section className="step-in mt-6">
            <p className="text-muted">Nói to bằng tiếng Trung:</p>
            <p className="mt-1 text-2xl leading-tight font-bold">{findLine(lineIndex, phase.choice.say).meaning}</p>
            <StartHint pinyin={findLine(lineIndex, phase.choice.say).pinyin} />
            {step.choices.length > 1 && (
              <Button variant="quiet" className="px-0! text-base!" onClick={() => setPhase(CHOOSING)}>
                Chọn cách khác
              </Button>
            )}
          </section>
        )}
        {phase.name === 'mau' && (
          <section className="mt-6">
            <CurrentBubble line={findLine(lineIndex, phase.choice.say)} character={minhAt(mission.place)} isLearner player={player} />
          </section>
        )}
      </div>
    </ExercisePage>
  )
}

type FooterProps = { name: 'noi' | 'mau'; choice: MissionChoice; onModel: (choice: MissionChoice) => void; onAnswer: (choice: MissionChoice, isRemembered: boolean) => void }

function Footer({ name, choice, onModel, onAnswer }: FooterProps) {
  if (name === 'noi') {
    return (
      <Button className="w-full" onClick={() => onModel(choice)}>
        Tôi nói rồi
      </Button>
    )
  }
  return (
    <div className="grid grid-cols-2 gap-3">
      <Button variant="secondary" className="px-3!" onClick={() => onAnswer(choice, false)}>
        Tôi chưa nhớ
      </Button>
      <Button className="px-3!" onClick={() => onAnswer(choice, true)}>
        Tôi nói đúng
      </Button>
    </div>
  )
}
