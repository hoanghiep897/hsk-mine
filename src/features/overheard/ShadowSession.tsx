import { useCallback, useEffect, useRef, useState } from 'react'
import { useServices } from '../../app/services'
import { usePlayer } from '../../app/usePlayer'
import type { Overheard } from '../../core/content/schema'
import { speakingTime } from '../../core/practice/shadow'
import { Button } from '../../ui/Button'
import { Avatar } from '../../ui/Character'
import { ExercisePage } from '../../ui/Shell'
import { PlayFailureNotice } from '../shared/audioMessages'
import { UtteranceView } from '../shared/PhraseDetails'

type Phase = { name: 'nghe' } | { name: 'noi'; milliseconds: number } | { name: 'dung' } | { name: 'xong' }
const wait = (milliseconds: number) => new Promise((resolve) => setTimeout(resolve, milliseconds))

const HEADINGS: Readonly<Record<Phase['name'], string>> = {
  nghe: 'Nghe…',
  noi: 'Bạn nói theo',
  dung: 'Đang dừng',
  xong: 'Bạn nói hết cả đoạn rồi!',
}

/** Nói đuổi: nghe một câu, nói lại ngay trong khoảng lặng, rồi app tự sang câu sau. Không chấm điểm. */
export function ShadowSession({ item, closeTo, onBack }: { item: Overheard; closeTo: string; onBack: () => void }) {
  const player = usePlayer()
  const { play, stop } = player
  const { screen } = useServices()
  const { lines } = item
  const [index, setIndex] = useState(0)
  const [phase, setPhase] = useState<Phase>({ name: 'nghe' })
  const run = useRef(0)

  const start = useCallback(
    async (from: number) => {
      run.current += 1
      const mine = run.current
      for (const [at, line] of [...lines.entries()].slice(from)) {
        setIndex(at)
        setPhase({ name: 'nghe' })
        const startedAt = Date.now()
        const result = await play(line.id, line)
        if (run.current !== mine) return
        if (result.status !== 'ended') return setPhase({ name: 'dung' })
        const milliseconds = speakingTime(Date.now() - startedAt)
        setPhase({ name: 'noi', milliseconds })
        await wait(milliseconds)
        if (run.current !== mine) return
      }
      setPhase({ name: 'xong' })
    },
    [lines, play],
  )
  const pause = () => {
    run.current += 1
    stop()
    setPhase({ name: 'dung' })
  }
  useEffect(() => {
    void start(0)
    return () => void (run.current += 1)
  }, [start])
  const isRunning = phase.name === 'nghe' || phase.name === 'noi'
  useEffect(() => (isRunning ? screen.keepOn() : undefined), [isRunning, screen])

  const line = lines[index]
  const speaker = item.speakers.find(({ id }) => id === line.speaker) ?? item.speakers[0]
  const isDone = phase.name === 'xong'
  return (
    <ExercisePage
      title="Nói đuổi"
      closeTo={closeTo}
      onClose={onBack}
      step={isDone ? lines.length : index}
      total={lines.length}
      footer={
        <div className="flex gap-3">
          {isDone ? (
            <>
              <Button variant="secondary" className="flex-1" onClick={() => void start(0)}>
                Nói lại
              </Button>
              <Button className="flex-1" onClick={onBack}>
                Xong
              </Button>
            </>
          ) : (
            <>
              <Button className="flex-1" icon={isRunning ? 'stop' : 'play'} onClick={() => (isRunning ? pause() : void start(index))}>
                {isRunning ? 'Tạm dừng' : 'Nói tiếp'}
              </Button>
              <Button variant="secondary" onClick={() => void start(index)}>
                Lại câu này
              </Button>
            </>
          )}
        </div>
      }
    >
      <PlayFailureNotice failure={player.failure} />
      <div className="flex items-center gap-4">
        <Avatar id={speaker.character} mood={phase.name === 'nghe' ? 'noi' : 'vui'} className="size-20 shrink-0" />
        <div className="min-w-0 flex-1">
          <h2 className="text-2xl leading-tight font-bold">{HEADINGS[phase.name]}</h2>
          {/* Thanh chạy báo còn bao lâu để nói. */}
          <div aria-hidden className="mt-2 h-2 overflow-hidden rounded-full bg-sunken">
            {phase.name === 'noi' && (
              <div key={index} className="turn-bar h-full rounded-full bg-sun" style={{ animationDuration: `${phase.milliseconds}ms` }} />
            )}
          </div>
        </div>
      </div>
      {isDone ? (
        <p className="mt-6 text-xl">Nói lại vài lượt, tới khi theo kịp mà không cần nhìn chữ.</p>
      ) : (
        <div key={line.id} className="step-in my-auto py-6">
          <UtteranceView item={line} isPlaying={phase.name === 'nghe'} size="md" />
        </div>
      )}
    </ExercisePage>
  )
}
