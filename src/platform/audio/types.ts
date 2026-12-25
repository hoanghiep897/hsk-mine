import type { AudioRef } from '../../core/content/schema'

export type Speed = 'normal' | 'slow'
export type Clip = { hanzi: string; audio: AudioRef }

export type PlayFailure = 'no-voice' | 'unsupported' | 'blocked' | 'failed'
export type PlayResult = { status: 'ended' } | { status: 'stopped' } | { status: 'failed'; reason: PlayFailure }

export interface AudioProvider {
  /** Phát xong mới trả về. Gọi play mới sẽ dừng lượt đang phát. */
  play(clip: Clip, speed: Speed): Promise<PlayResult>
  /** Phát một đoạn âm thanh bất kỳ, ví dụ bản người học vừa ghi. */
  playUrl(url: string): Promise<PlayResult>
  stop(): void
}

export type VoiceStatus = { status: 'ready'; name: string } | { status: 'missing' } | { status: 'unsupported' }

export interface SpeechEngine {
  speak(text: string, speed: Speed): Promise<PlayResult>
  stop(): void
  voiceStatus(): Promise<VoiceStatus>
}

export interface FilePlayer {
  play(url: string, playbackRate: number): Promise<PlayResult>
  stop(): void
}
