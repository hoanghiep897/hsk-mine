import { useEffect, useState } from 'react'
import { useServices } from '../../app/services'
import type { PlayFailure, VoiceStatus } from '../../platform/audio/types'
import { Notice } from '../../ui/Notice'

const FAILURES: Readonly<Record<Exclude<PlayFailure, 'no-voice' | 'unsupported'>, { title: string; body: string }>> = {
  blocked: { title: 'Trình duyệt chặn tự phát', body: 'Bấm nút Nghe để phát.' },
  failed: { title: 'Không phát được âm thanh', body: 'Kiểm tra âm lượng và chế độ im lặng, rồi bấm Nghe lại.' },
}

function InstallSteps() {
  return (
    <>
      <p>App chỉ đọc bằng giọng tiếng Trung phổ thông (zh-CN), không dùng giọng khác để thay. Cách cài:</p>
      <ul className="list-disc space-y-1 pl-5">
        <li>
          <b>iPhone:</b> Cài đặt, Trợ năng, Nội dung được đọc, Giọng nói, Tiếng Trung (Trung Quốc đại lục), rồi tải Tingting.
        </li>
        <li>
          <b>Android:</b> Cài đặt, tìm “Chuyển văn bản thành giọng nói”, chọn công cụ của Google, Cài đặt dữ liệu giọng
          nói, Tiếng Trung (Trung Quốc).
        </li>
        <li>
          <b>Mac:</b> Cài đặt hệ thống, Trợ năng, Nội dung được đọc, Giọng nói hệ thống, Quản lý giọng nói.
        </li>
        <li>
          <b>Windows:</b> Settings, Time &amp; language, Speech, Add voices, Chinese (Simplified, China).
        </li>
      </ul>
      <p>Cài xong thì đóng hẳn trình duyệt rồi mở lại. Tên mục có thể khác đôi chút tùy phiên bản máy.</p>
    </>
  )
}

export function MissingVoiceNotice({ status }: { status: 'missing' | 'unsupported' }) {
  const title = status === 'missing' ? 'Máy chưa có giọng tiếng Trung' : 'Trình duyệt này không đọc được văn bản'
  return (
    <Notice title={title} tone="bad">
      {status === 'missing' ? <InstallSteps /> : <p>Hãy mở app bằng Safari trên iPhone hoặc Chrome trên Android.</p>}
    </Notice>
  )
}

export function PlayFailureNotice({ failure }: { failure: PlayFailure | null }) {
  if (!failure) return null
  if (failure === 'no-voice') return <MissingVoiceNotice status="missing" />
  if (failure === 'unsupported') return <MissingVoiceNotice status="unsupported" />
  return (
    <Notice title={FAILURES[failure].title} tone="bad">
      <p>{FAILURES[failure].body}</p>
    </Notice>
  )
}

/** null trong lúc đang dò giọng. */
export function useVoiceStatus(): VoiceStatus | null {
  const { speech } = useServices()
  const [status, setStatus] = useState<VoiceStatus | null>(null)
  useEffect(() => {
    let isActive = true
    void speech.voiceStatus().then((value) => {
      if (isActive) setStatus(value)
    })
    return () => {
      isActive = false
    }
  }, [speech])
  return status
}
