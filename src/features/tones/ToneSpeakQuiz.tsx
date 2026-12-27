import { useEffect, useState } from 'react'
import { usePlayer } from '../../app/usePlayer'
import { useServices } from '../../app/services'
import { toneOf } from '../../core/content/pinyin'
import type { DrillSound } from '../../core/content/schema'
import { pitchCurve } from '../../core/speech/pitch'
import { toneShape } from '../../core/speech/toneShape'
import { VOICE_SAMPLE_RATE } from '../../platform/recorder/decodeVoice'
import { Button } from '../../ui/Button'
import { Pinyin } from '../../ui/Pinyin'
import { ExercisePage } from '../../ui/Shell'
import { PlayFailureNotice } from '../shared/audioMessages'
import { ListenButtons } from '../shared/ListenButtons'
import { RecordPanel } from '../shared/RecordPanel'
import { VoiceCurve, type SpokenTone, type VoiceReading } from './VoiceCurve'

/** Chỉ tính những âm máy đo được, vì có người không cho dùng micro mà chỉ nói theo. */
export type SpeakResult = { measured: number; missed: readonly DrillSound[] }

type Props = {
  title: string
  closeTo: string
  onClose: () => void
  sounds: readonly DrillSound[]
  onDone: (result: SpeakResult) => void
}

/** Kết quả đo gắn với âm đã ghi, để đo xong muộn thì không hiện nhầm sang âm kế. */
type Measured = { sound: DrillSound; reading: VoiceReading | null }

const withReading = ({ measured, missed }: SpeakResult, sound: DrillSound, { shape }: VoiceReading): SpeakResult => ({
  measured: measured + 1,
  missed: shape.isExpected ? missed : [...missed, sound],
})

/** Nghe một âm, nói theo, rồi nhìn giọng mình đi lên hay xuống. */
export function ToneSpeakQuiz({ title, closeTo, onClose, sounds, onDone }: Props) {
  const player = usePlayer()
  const { voice } = useServices()
  const { play } = player
  const [index, setIndex] = useState(0)
  const [measured, setMeasured] = useState<Measured | null>(null)
  const [result, setResult] = useState<SpeakResult>({ measured: 0, missed: [] })
  const sound = sounds[index]
  const tone = toneOf(sound.pinyin) as SpokenTone
  /** undefined: chưa ghi. null: ghi rồi nhưng máy không nghe rõ. */
  const reading = measured?.sound === sound ? measured.reading : undefined

  useEffect(() => void play(sound.id, sound), [play, sound])

  const measure = async (recording: Blob) => {
    const samples = await voice.decode(recording)
    const curve = samples ? pitchCurve(samples, VOICE_SAMPLE_RATE) : []
    const shape = toneShape(curve, tone)
    setMeasured({ sound, reading: shape && { curve, shape } })
  }
  const next = () => {
    player.stop()
    const latest = reading ? withReading(result, sound, reading) : result
    if (index === sounds.length - 1) return onDone(latest)
    setResult(latest)
    setIndex(index + 1)
    scrollTo(0, 0)
  }
  return (
    <ExercisePage
      title={title}
      closeTo={closeTo}
      onClose={onClose}
      step={index}
      total={sounds.length}
      footer={
        <Button className="w-full" variant={reading ? 'primary' : 'secondary'} onClick={next}>
          {reading === undefined ? 'Bỏ qua âm này' : 'Tiếp'}
        </Button>
      }
    >
      <PlayFailureNotice failure={player.failure} />
      <div className="mb-4 flex items-end justify-between gap-3 short:mb-2">
        <Pinyin pinyin={sound.pinyin} sandhi={[]} isPlaying={player.playing === sound.id} />
        <p className="text-xl">{sound.meaning}</p>
      </div>
      <div className="space-y-4 short:space-y-3">
        {/* Ghi rồi thì đã có nút "Mẫu rồi tôi", nhường chỗ cho đường giọng. */}
        {!reading && <ListenButtons player={player} name={sound.id} clip={sound} />}
        <RecordPanel key={sound.id} player={player} name={sound.id} clip={sound} isBrief onRecorded={(recording) => void measure(recording)} />
        {reading !== undefined && <VoiceCurve reading={reading} tone={tone} />}
      </div>
    </ExercisePage>
  )
}
