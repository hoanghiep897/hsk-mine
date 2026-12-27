import type { AudioRef } from '../../core/content/schema'

export type Speed = 'normal' | 'slow'
/** pitch: giọng máy cao hay thấp hơn thường, 1 là thường. */
export type Clip = { hanzi: string; audio: AudioRef; pitch?: number }
/** pace: nhân thêm vào tốc độ "Nghe" thường, theo lựa chọn trong Cài đặt. Nghe chậm không đổi. */
export type Voicing = { pitch?: number; pace?: number }

export type PlayFailure = 'no-voice' | 'unsupported' | 'blocked' | 'failed'
export type PlayResult = { status: 'ended' } | { status: 'stopped' } | { status: 'failed'; reason: PlayFailure }

export interface AudioProvider {
  /** Phát xong mới trả về. Gọi play mới sẽ dừng lượt đang phát. */
  play(clip: Clip, speed: Speed, pace?: number): Promise<PlayResult>
  /** Đọc nghĩa tiếng Việt bằng giọng vi-VN của máy. Chỉ dành cho lời Việt, không bao giờ đọc câu tiếng Trung. */
  playMeaning(text: string): Promise<PlayResult>
  /** Phát một đoạn âm thanh bất kỳ, ví dụ bản người học vừa ghi. */
  playUrl(url: string): Promise<PlayResult>
  stop(): void
}

export type VoiceStatus = { status: 'ready'; name: string } | { status: 'missing' } | { status: 'unsupported' }

export interface SpeechEngine {
  speak(text: string, speed: Speed, voicing?: Voicing): Promise<PlayResult>
  /** Đọc lời tiếng Việt. Máy không có giọng Việt thì trả về no-voice ngay. */
  speakVietnamese(text: string): Promise<PlayResult>
  hasVietnamese(): boolean
  stop(): void
  voiceStatus(): Promise<VoiceStatus>
}

export interface FilePlayer {
  play(url: string, playbackRate: number): Promise<PlayResult>
  stop(): void
}
