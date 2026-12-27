/** 16 kHz là đủ để đo cao độ giọng nói, và nhẹ cho máy yếu. */
export const VOICE_SAMPLE_RATE = 16_000

export interface VoiceDecoder {
  /** Đổi bản ghi thành sóng âm để đo ngay trên máy. null khi máy không đọc được bản ghi. */
  decode(recording: Blob): Promise<Float32Array | null>
}

export function createVoiceDecoder(): VoiceDecoder {
  return {
    async decode(recording) {
      if (typeof OfflineAudioContext === 'undefined') return null
      try {
        const context = new OfflineAudioContext(1, 1, VOICE_SAMPLE_RATE)
        const audio = await context.decodeAudioData(await recording.arrayBuffer())
        return audio.getChannelData(0)
      } catch (cause) {
        console.warn('Không đọc được bản ghi để đo giọng', cause)
        return null
      }
    },
  }
}
