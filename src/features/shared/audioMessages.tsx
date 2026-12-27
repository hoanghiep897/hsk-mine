import { useEffect, useState } from 'react'
import { useServices } from '../../app/services'
import type { PlayFailure, VoiceStatus } from '../../platform/audio/types'
import type { DeviceKind } from '../../platform/device'
import { Notice } from '../../ui/Notice'

const FAILURES: Readonly<Record<Exclude<PlayFailure, 'no-voice' | 'unsupported'>, { title: string; body: string }>> = {
  blocked: { title: 'Bấm nút Nghe để bắt đầu', body: 'Điện thoại chỉ cho phát tiếng sau khi bạn chạm vào màn hình.' },
  failed: { title: 'Không phát được âm thanh', body: 'Kiểm tra âm lượng và chế độ im lặng, rồi bấm Nghe lại.' },
}

const VOICE_STEPS: Readonly<Record<Exclude<DeviceKind, 'khac'>, { name: string; steps: string }>> = {
  iphone: {
    name: 'iPhone, iPad',
    steps: 'Cài đặt, Trợ năng, Nội dung được đọc, Giọng nói, Tiếng Trung (Trung Quốc đại lục), rồi tải Tingting.',
  },
  android: {
    name: 'Android',
    steps:
      'Cài đặt, tìm “Chuyển văn bản thành giọng nói”, chọn công cụ của Google, Cài đặt dữ liệu giọng nói, Tiếng Trung (Trung Quốc).',
  },
  mac: { name: 'Mac', steps: 'Cài đặt hệ thống, Trợ năng, Nội dung được đọc, Giọng nói hệ thống, Quản lý giọng nói.' },
  windows: { name: 'Windows', steps: 'Settings, Time & language, Speech, Add voices, Chinese (Simplified, China).' },
}

/** Chỉ hiện cách làm của máy đang dùng. Không nhận ra máy thì hiện hết. */
function InstallSteps() {
  const { device } = useServices()
  const known = device === 'khac' ? Object.values(VOICE_STEPS) : [VOICE_STEPS[device]]
  return (
    <>
      <ul className="space-y-1">
        {known.map(({ name, steps }) => (
          <li key={name}>
            <b>{name}:</b> {steps}
          </li>
        ))}
      </ul>
      <p>Cài xong thì đóng hẳn app rồi mở lại. Tên mục có thể khác đôi chút tùy phiên bản máy.</p>
      <p>App chỉ đọc bằng giọng tiếng Trung phổ thông (zh-CN), không dùng giọng khác để thay.</p>
    </>
  )
}

type MissingVoiceProps = { status: 'missing' | 'unsupported'; /** Trong bài học: gập cách cài lại để không che câu hỏi. */ isFolded?: boolean }

export function MissingVoiceNotice({ status, isFolded = false }: MissingVoiceProps) {
  const title = status === 'missing' ? 'Máy chưa có giọng tiếng Trung' : 'Trình duyệt này không đọc được văn bản'
  if (status === 'unsupported') {
    return (
      <Notice title={title} tone="bad">
        <p>Hãy mở app bằng Safari trên iPhone hoặc Chrome trên Android.</p>
      </Notice>
    )
  }
  if (!isFolded) {
    return (
      <Notice title={title} tone="bad">
        <InstallSteps />
      </Notice>
    )
  }
  return (
    <details role="alert" className="mb-3 rounded-2xl bg-bad-bg px-4">
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between gap-3 font-bold [&::-webkit-details-marker]:hidden">
        {title}
        <span className="shrink-0 text-brand">Cách cài</span>
      </summary>
      <div className="space-y-2 pb-4 text-base">
        <InstallSteps />
      </div>
    </details>
  )
}

export function PlayFailureNotice({ failure }: { failure: PlayFailure | null }) {
  if (!failure) return null
  if (failure === 'no-voice') return <MissingVoiceNotice status="missing" isFolded />
  if (failure === 'unsupported') return <MissingVoiceNotice status="unsupported" />
  return (
    <div className="mb-3">
      <Notice title={FAILURES[failure].title} tone={failure === 'blocked' ? 'info' : 'bad'}>
        <p>{FAILURES[failure].body}</p>
      </Notice>
    </div>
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
