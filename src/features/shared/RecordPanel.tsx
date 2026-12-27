import { useEffect, useRef, useState } from 'react'
import type { Player } from '../../app/usePlayer'
import type { Clip } from '../../platform/audio/types'
import { Button } from '../../ui/Button'
import { dropDoubleTap } from '../../ui/doubleTap'
import { Notice } from '../../ui/Notice'
import { LevelBars, showLevel } from './LevelBars'
import { isMicOut, MicFailureNotice } from './MicFailureNotice'
import { SpeechCheck } from './SpeechCheck'
import { useIsMounted } from './useIsMounted'
import { useRecording, type RecordPhase } from './useRecording'
import { useScrollIntoView } from './useScrollIntoView'

function recordLabel(phase: RecordPhase, hasRecording: boolean, canAutoStop: boolean): string {
  if (phase === 'opening') return 'Đang mở micro, hãy bấm Cho phép'
  if (phase === 'recording') return canAutoStop ? 'Nói xong tự dừng' : 'Đang ghi, bấm để dừng'
  return hasRecording ? 'Ghi lại' : 'Bấm để ghi âm'
}

type Props = {
  player: Player
  name: string
  clip: Clip
  /** Bản gọn trong chặng: ghi xong tự phát mẫu rồi tới giọng mình, không có phần nhận giọng nói. */
  isBrief?: boolean
  /** Ghi cả bài nói: không tự dừng, ghi xong chỉ phát lại giọng mình vì không có một câu mẫu để so. */
  isWholeSpeech?: boolean
  /** Báo lúc bắt đầu và lúc thôi ghi. Cần một hàm không đổi qua các lần vẽ. */
  onActiveChange?: (isActive: boolean) => void
  /** Nhận bản vừa ghi, ví dụ để vẽ đường cao thấp của giọng. */
  onRecorded?: (recording: Blob) => void
}

/** Ghi âm, nghe lại, so với mẫu. Đặt key theo câu để mỗi câu bắt đầu mới. */
export function RecordPanel({ player, name, clip, isBrief = false, isWholeSpeech = false, onActiveChange, onRecorded }: Props) {
  const isMounted = useIsMounted()
  const levels = useRef<HTMLSpanElement>(null)
  const [isListening, setIsListening] = useState(false)

  const playOwn = (url: string) => player.playUrl(`${name}:toi`, url)
  const playCompare = async (url: string) => {
    const model = await player.play(`${name}:so-sanh`, clip)
    if (model.status === 'ended' && isMounted.current) await player.playUrl(`${name}:so-sanh`, url)
  }
  const { phase, url, failure, isTooShort, canAutoStop, start, stop } = useRecording({
    length: isWholeSpeech ? 'bai' : 'cau',
    onStart: player.stop,
    onLevel: (level) => showLevel(levels.current, level),
    onDone: (recording, recorded) => {
      onRecorded?.(recording)
      if (isWholeSpeech) void playOwn(recorded)
      else if (isBrief) void playCompare(recorded)
    },
  })
  const isActive = phase !== 'idle'
  const isRecording = phase === 'recording'
  const isBusy = isActive || isListening
  const ownButtons = useScrollIntoView(url)
  useEffect(() => onActiveChange?.(isActive), [isActive, onActiveChange])

  if (isBrief && failure && isMicOut(failure)) return <MicFailureNotice failure={failure} isBrief />
  return (
    <div className="space-y-3">
      <Button
        icon={isRecording ? 'stop' : 'mic'}
        className={`${isBrief ? 'min-h-16 short:min-h-14' : 'min-h-20'} w-full text-xl ${isRecording ? 'bg-bad! text-page!' : ''}`}
        disabled={phase === 'opening' || isListening}
        onClickCapture={dropDoubleTap}
        onClick={() => (isRecording ? stop() : void start())}
      >
        {isRecording && canAutoStop && <LevelBars ref={levels} />}
        {recordLabel(phase, url !== null, canAutoStop)}
      </Button>
      {failure && !isActive && <MicFailureNotice failure={failure} isBrief={isBrief} />}
      {isTooShort && <Notice title="Ghi ngắn quá"><p>Bấm một lần, nói {isWholeSpeech ? 'cả bài' : 'cả câu'}, rồi bấm lần nữa để dừng.</p></Notice>}
      {url && (
        <div ref={ownButtons} className="flex scroll-mb-28 flex-wrap gap-3">
          <Button variant="secondary" icon="play" className="flex-1 px-3! whitespace-nowrap" disabled={isBusy} onClick={() => void playOwn(url)}>
            Giọng tôi
          </Button>
          {!isWholeSpeech && (
            <Button variant="secondary" icon="play" className="flex-1 px-3! whitespace-nowrap" disabled={isBusy} onClick={() => void playCompare(url)}>
              Mẫu rồi tôi
            </Button>
          )}
        </div>
      )}
      {!isBrief && (
        <SpeechCheck
          hanzi={clip.hanzi}
          isDisabled={isActive}
          isListening={isListening}
          onListeningChange={(isOn) => {
            if (isOn) player.stop()
            setIsListening(isOn)
          }}
        />
      )}
    </div>
  )
}
