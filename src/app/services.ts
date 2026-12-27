import { createContext, useContext } from 'react'
import { createAudioProvider } from '../platform/audio/audioProvider'
import { createFilePlayer } from '../platform/audio/filePlayer'
import { createSpeechEngine } from '../platform/audio/speechEngine'
import type { AudioProvider, SpeechEngine } from '../platform/audio/types'
import { deviceKind, type DeviceKind } from '../platform/device'
import { createFileSaver, type FileSaver } from '../platform/files/fileSaver'
import { createHaptics, type Haptics } from '../platform/haptics/haptics'
import { createInstaller, type Installer } from '../platform/install/installer'
import { createRecognizer, type Recognizer } from '../platform/recognition/recognizer'
import { createScreenAwake, type ScreenAwake } from '../platform/screen/wakeLock'
import { createSoundEffects, type SoundEffects } from '../platform/sfx/sfx'
import { createVoiceDecoder, type VoiceDecoder } from '../platform/recorder/decodeVoice'
import { createRecorder, type Recorder } from '../platform/recorder/recorder'
import { createVoiceDiary, type VoiceDiary } from '../platform/storage/voiceDiary'
import { createStudyClock, withStudyClock, type StudyClock } from '../platform/study/studyClock'

/** Mọi thứ phụ thuộc thiết bị. Bản Capacitor chỉ cần thay chỗ này. */
export type Services = {
  audio: AudioProvider
  speech: Pick<SpeechEngine, 'voiceStatus' | 'hasVietnamese'>
  recorder: Recorder
  voice: VoiceDecoder
  recognizer: Recognizer
  effects: SoundEffects
  haptics: Haptics
  screen: ScreenAwake
  device: DeviceKind
  install: Installer
  files: FileSaver
  diary: VoiceDiary
  clock: Pick<StudyClock, 'read'>
}

export function createWebServices(): Services {
  const speech = createSpeechEngine()
  const clock = createStudyClock()
  return {
    speech,
    audio: withStudyClock(createAudioProvider(createFilePlayer(), speech, import.meta.env.BASE_URL), clock),
    recorder: createRecorder(),
    voice: createVoiceDecoder(),
    recognizer: createRecognizer(),
    effects: createSoundEffects(),
    haptics: createHaptics(),
    screen: createScreenAwake(),
    device: deviceKind(),
    install: createInstaller(),
    files: createFileSaver(),
    diary: createVoiceDiary(),
    clock,
  }
}

export const ServicesContext = createContext<Services | null>(null)

export function useServices(): Services {
  const services = useContext(ServicesContext)
  if (!services) throw new Error('Thiếu ServicesContext')
  return services
}
