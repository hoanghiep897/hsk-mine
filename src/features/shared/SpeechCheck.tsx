import { useEffect, useRef, useState } from 'react'
import { useServices } from '../../app/services'
import { compareHeard, type Comparison } from '../../core/speech/compare'
import type { ListenFailure, Listening } from '../../platform/recognition/recognizer'
import { Button } from '../../ui/Button'
import { Notice } from '../../ui/Notice'
import { useScrollIntoView } from './useScrollIntoView'

const LISTEN_MESSAGES: Readonly<Record<ListenFailure, string>> = {
  unsupported: 'Trình duyệt này không nhận được giọng nói tiếng Trung.',
  insecure: 'Cần mở app qua HTTPS để dùng phần này.',
  denied: 'App chưa được phép dùng micro hoặc nhận giọng nói.',
  'no-speech': 'Máy không nghe thấy gì. Nói to hơn, gần micro hơn.',
  network: 'Phần này cần có mạng.',
  failed: 'Máy chưa nghe được. Hãy thử lại.',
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
  /** Câu cần nói. */
  hanzi: string
  isDisabled: boolean
  isListening: boolean
  onListeningChange: (isListening: boolean) => void
}

/** Nhờ máy nghe thử xem có nhận ra chữ không. Không phải điểm phát âm. */
export function SpeechCheck({ hanzi, isDisabled, isListening, onListeningChange }: Props) {
  const { recognizer } = useServices()
  const [heard, setHeard] = useState<Comparison | null>(null)
  const [failure, setFailure] = useState<ListenFailure | null>(null)
  const active = useRef<Listening | null>(null)
  useEffect(() => () => active.current?.stop(), [])

  if (!recognizer.isSupported()) {
    return <p className="text-base text-muted">Trình duyệt này không có phần nhận giọng nói. Ghi âm vẫn dùng bình thường.</p>
  }
  const check = async () => {
    onListeningChange(true)
    setHeard(null)
    setFailure(null)
    const listening = recognizer.listen()
    active.current = listening
    const result = await listening.result
    active.current = null
    onListeningChange(false)
    if (result.ok) setHeard(compareHeard(hanzi, result.alternatives))
    else setFailure(result.reason)
  }
  return (
    <>
      <div>
        <Button variant="quiet" className="w-full" disabled={isDisabled || isListening} onClick={() => void check()}>
          {isListening ? 'Đang nghe, bạn nói đi…' : 'Thử xem máy có nghe ra không'}
        </Button>
        <p className="text-center text-sm text-muted">
          Cần mạng. Trình duyệt có thể gửi giọng nói tới máy chủ của Google hoặc Apple.
        </p>
      </div>
      {failure && <Notice title={LISTEN_MESSAGES[failure]} />}
      {heard && <HeardResult result={heard} />}
    </>
  )
}
