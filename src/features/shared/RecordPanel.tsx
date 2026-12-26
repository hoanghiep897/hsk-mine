import { useEffect, useRef, useState } from 'react'
import { useServices } from '../../app/services'
import type { Player } from '../../app/usePlayer'
import { compareHeard, type Comparison } from '../../core/speech/compare'
import type { Clip } from '../../platform/audio/types'
import type { DeviceKind } from '../../platform/device'
import type { ListenFailure, Listening } from '../../platform/recognition/recognizer'
import type { MicFailure, Recording } from '../../platform/recorder/recorder'
import { Button } from '../../ui/Button'
import { Notice } from '../../ui/Notice'

const MIC_MESSAGES: Readonly<Record<MicFailure, { title: string; body: string }>> = {
  denied: { title: 'App chưa được dùng micro', body: 'Bấm biểu tượng cạnh thanh địa chỉ, cho phép Micro rồi tải lại trang.' },
  'no-mic': { title: 'Không tìm thấy micro', body: 'Cắm hoặc bật micro rồi thử lại.' },
  busy: { title: 'Micro đang bận', body: 'Tắt cuộc gọi hoặc ứng dụng khác đang dùng micro rồi thử lại.' },
  insecure: { title: 'Cần mở app qua HTTPS', body: 'Trình duyệt chỉ cho ghi âm khi địa chỉ bắt đầu bằng https://.' },
  unsupported: {
    title: 'Trình duyệt này không ghi âm được',
    body: 'Hãy mở bằng Safari trên iPhone hoặc Chrome trên Android, không mở trong Zalo hay Facebook.',
  },
  failed: { title: 'Không ghi âm được', body: 'Thử lại một lần nữa. Nếu vẫn lỗi, hãy tải lại trang.' },
}
/** Trên điện thoại, chỗ bật lại micro nằm trong cài đặt của máy. */
const ALLOW_MIC: Partial<Record<DeviceKind, string>> = {
  iphone: 'Vào Cài đặt của iPhone, tìm Safari, chọn Micro, Cho phép. Rồi đóng hẳn app và mở lại.',
  android:
    'Trong Chrome: bấm biểu tượng bên trái địa chỉ trang, chọn Quyền, bật Micro rồi tải lại. Đã cài app: giữ biểu tượng app, chọn Thông tin ứng dụng, Quyền, Micro.',
}

const LISTEN_MESSAGES: Readonly<Record<ListenFailure, string>> = {
  unsupported: 'Trình duyệt này không nhận được giọng nói tiếng Trung.',
  insecure: 'Cần mở app qua HTTPS để dùng phần này.',
  denied: 'App chưa được phép dùng micro hoặc nhận giọng nói.',
  'no-speech': 'Máy không nghe thấy gì. Nói to hơn, gần micro hơn.',
  network: 'Phần này cần có mạng.',
  failed: 'Máy chưa nghe được. Hãy thử lại.',
}
const PRACTICE_ANYWAY = 'Bạn vẫn luyện được: nghe mẫu rồi nói to theo.'

/** Thử lại cũng không được, nên bản gọn chỉ nhắc một dòng. */
const MIC_IS_OUT: readonly MicFailure[] = ['insecure', 'unsupported', 'no-mic']

type Phase = 'idle' | 'opening' | 'recording' | 'listening'

function recordLabel(phase: Phase, hasRecording: boolean): string {
  if (phase === 'opening') return 'Đang mở micro, hãy bấm Cho phép'
  if (phase === 'recording') return 'Đang ghi, bấm để dừng'
  return hasRecording ? 'Ghi lại' : 'Bấm để ghi âm'
}

/** Phần mới hiện ra nằm dưới nút bấm, có thể bị thanh dưới cùng che mất. */
function useScrollIntoView(trigger: unknown) {
  const box = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (trigger) box.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' })
  }, [trigger])
  return box
}

function HeardResult({ result }: { result: Comparison }) {
  const box = useScrollIntoView(result)
  return (
    <div ref={box} role="status" className="scroll-mb-28 rounded-2xl bg-surface p-4">
      <p className="font-bold">{result.isExact ? 'Máy nghe ra đúng câu' : 'Máy nghe ra câu khác'}</p>
      {!result.isExact && (
        <>
          <p lang="zh-CN" className="mt-1 text-xl">
            {result.heard || '(không rõ)'}
          </p>
          <p className="mt-2 text-base text-muted">Câu mẫu, chữ gạch chân là chữ máy chưa nghe ra:</p>
          <p lang="zh-CN" className="text-xl">
            {result.chars.map(({ char, isHeard }, index) => (
              <span key={index} className={isHeard ? '' : 'text-bad underline decoration-2 underline-offset-4'}>
                {char}
              </span>
            ))}
          </p>
        </>
      )}
      <p className="mt-2 text-base text-muted">
        Đây không phải điểm phát âm. Máy đoán chữ theo ngữ cảnh nên không biết bạn đọc đúng thanh điệu hay chưa, và có
        thể ghi chữ khác cùng âm. Hãy tự nghe lại so với mẫu.
      </p>
    </div>
  )
}

type Props = {
  player: Player
  name: string
  clip: Clip
  /** Bản gọn trong chặng: ghi xong tự phát mẫu rồi tới giọng mình, không có phần nhận giọng nói. */
  isBrief?: boolean
}

/** Ghi âm, nghe lại, so với mẫu. Đặt key theo câu để mỗi câu bắt đầu mới. */
export function RecordPanel({ player, name, clip, isBrief = false }: Props) {
  const { recorder, recognizer, device } = useServices()
  const [phase, setPhase] = useState<Phase>('idle')
  const [ownUrl, setOwnUrl] = useState<string | null>(null)
  const [micFailure, setMicFailure] = useState<MicFailure | null>(() => recorder.unavailableReason())
  const [isTooShort, setIsTooShort] = useState(false)
  const [heard, setHeard] = useState<Comparison | null>(null)
  const [listenFailure, setListenFailure] = useState<ListenFailure | null>(null)
  const failureBox = useScrollIntoView(phase === 'idle' && micFailure)
  const ownButtons = useScrollIntoView(ownUrl)
  const active = useRef<Recording | Listening | null>(null)
  const isMounted = useRef(true)

  useEffect(() => {
    isMounted.current = true
    return () => {
      isMounted.current = false
      active.current?.stop()
    }
  }, [])
  useEffect(() => () => void (ownUrl && URL.revokeObjectURL(ownUrl)), [ownUrl])

  const startRecording = async () => {
    player.stop()
    setIsTooShort(false)
    setPhase('opening')
    const started = await recorder.start()
    if (!started.ok) {
      setMicFailure(started.reason)
      setPhase('idle')
      return
    }
    // Người học có thể đã rời màn hình trong lúc hộp thoại xin quyền đang mở.
    if (!isMounted.current) {
      started.recording.stop()
      return
    }
    setMicFailure(null)
    active.current = started.recording
    setPhase('recording')
    try {
      const blob = await started.recording.result
      if (!isMounted.current) return
      // Chạm đúp thì vừa ghi đã dừng, chưa có tiếng nào.
      if (blob.size === 0) return setIsTooShort(true)
      const url = URL.createObjectURL(blob)
      setOwnUrl(url)
      if (isBrief) void playCompare(url)
    } catch (cause) {
      console.error(cause)
      setMicFailure('failed')
    } finally {
      active.current = null
      setPhase('idle')
    }
  }

  const checkSpeech = async () => {
    player.stop()
    setHeard(null)
    setListenFailure(null)
    setPhase('listening')
    const listening = recognizer.listen()
    active.current = listening
    const result = await listening.result
    active.current = null
    setPhase('idle')
    if (result.ok) setHeard(compareHeard(clip.hanzi, result.alternatives))
    else setListenFailure(result.reason)
  }

  const playCompare = async (url: string) => {
    const model = await player.play(`${name}:so-sanh`, clip)
    if (model.status === 'ended' && isMounted.current) await player.playUrl(`${name}:so-sanh`, url)
  }

  if (isBrief && micFailure && MIC_IS_OUT.includes(micFailure)) {
    return <p className="text-center text-base text-muted">{MIC_MESSAGES[micFailure].title}. Bạn cứ nghe rồi nói to theo.</p>
  }

  const isRecording = phase === 'recording'
  const isBusy = phase === 'opening' || phase === 'listening'

  return (
    <div className="space-y-3">
      <Button
        icon={isRecording ? 'stop' : 'mic'}
        className={`${isBrief ? 'min-h-16' : 'min-h-20'} w-full text-xl ${isRecording ? 'bg-bad! text-page!' : ''}`}
        disabled={isBusy}
        onClick={() => (isRecording ? active.current?.stop() : void startRecording())}
      >
        {recordLabel(phase, ownUrl !== null)}
      </Button>
      {micFailure && (
        <div ref={failureBox} className="scroll-mb-28">
          <Notice title={MIC_MESSAGES[micFailure].title} tone="bad">
            <p>{(micFailure === 'denied' && ALLOW_MIC[device]) || MIC_MESSAGES[micFailure].body}</p>
            <p>{PRACTICE_ANYWAY}</p>
          </Notice>
        </div>
      )}
      {isTooShort && <Notice title="Ghi ngắn quá"><p>Bấm một lần, nói cả câu, rồi bấm lần nữa để dừng.</p></Notice>}
      {ownUrl && (
        <div ref={ownButtons} className="flex scroll-mb-28 flex-wrap gap-3">
          <Button
            variant="secondary"
            icon="play"
            className="flex-1 px-3! whitespace-nowrap"
            disabled={phase !== 'idle'}
            onClick={() => void player.playUrl(`${name}:toi`, ownUrl)}
          >
            Giọng tôi
          </Button>
          <Button
            variant="secondary"
            icon="play"
            className="flex-1 px-3! whitespace-nowrap"
            disabled={phase !== 'idle'}
            onClick={() => void playCompare(ownUrl)}
          >
            Mẫu rồi tôi
          </Button>
        </div>
      )}
      {isBrief ? null : recognizer.isSupported() ? (
        <div>
          <Button variant="quiet" className="w-full" disabled={phase !== 'idle'} onClick={() => void checkSpeech()}>
            {phase === 'listening' ? 'Đang nghe, bạn nói đi…' : 'Thử xem máy có nghe ra không'}
          </Button>
          <p className="text-center text-sm text-muted">
            Cần mạng. Trình duyệt có thể gửi giọng nói tới máy chủ của Google hoặc Apple.
          </p>
        </div>
      ) : (
        <p className="text-base text-muted">Trình duyệt này không có phần nhận giọng nói. Ghi âm vẫn dùng bình thường.</p>
      )}
      {listenFailure && <Notice title={LISTEN_MESSAGES[listenFailure]} />}
      {heard && <HeardResult result={heard} />}
    </div>
  )
}
