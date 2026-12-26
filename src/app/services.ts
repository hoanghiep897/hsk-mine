import { createContext, useContext } from 'react'
import { createAudioProvider } from '../platform/audio/audioProvider'
import { createFilePlayer } from '../platform/audio/filePlayer'
import { createSpeechEngine } from '../platform/audio/speechEngine'
import type { AudioProvider, SpeechEngine } from '../platform/audio/types'
import { createFileSaver, type FileSaver } from '../platform/files/fileSaver'
import { createInstaller, type Installer } from '../platform/install/installer'
import { createRecognizer, type Recognizer } from '../platform/recognition/recognizer'
import { createScreenAwake, type ScreenAwake } from '../platform/screen/wakeLock'
import { createSoundEffects, type SoundEffects } from '../platform/sfx/sfx'
import { createRecorder, type Recorder } from '../platform/recorder/recorder'

/** Mọi thứ phụ thuộc thiết bị. Bản Capacitor chỉ cần thay chỗ này. */
export type Services = {
  audio: AudioProvider
  speech: Pick<SpeechEngine, 'voiceStatus'>
  recorder: Recorder
  recognizer: Recognizer
  effects: SoundEffects
  screen: ScreenAwake
  install: Installer
  files: FileSaver
}

export function createWebServices(): Services {
  const speech = createSpeechEngine()
  return {
    speech,
    audio: createAudioProvider(createFilePlayer(), speech, import.meta.env.BASE_URL),
    recorder: createRecorder(),
    recognizer: createRecognizer(),
    effects: createSoundEffects(),
    screen: createScreenAwake(),
    install: createInstaller(),
    files: createFileSaver(),
  }
}

export const ServicesContext = createContext<Services | null>(null)

export function useServices(): Services {
  const services = useContext(ServicesContext)
  if (!services) throw new Error('Thiếu ServicesContext')
  return services
}
