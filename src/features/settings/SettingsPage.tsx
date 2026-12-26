import { useLearner } from '../../app/learner'
import { useServices } from '../../app/services'
import { usePlayer } from '../../app/usePlayer'
import type { Settings } from '../../core/progress/backup'
import { Button } from '../../ui/Button'
import { TabPage } from '../../ui/Shell'
import { Switch } from '../../ui/Switch'
import { MissingVoiceNotice, PlayFailureNotice, useVoiceStatus } from '../shared/audioMessages'
import { HanziToggle } from '../shared/HanziToggle'
import { InstallGuide, useInstallWay } from '../shared/InstallGuide'
import { BackupSection } from './BackupSection'

const THEMES: readonly { value: Settings['theme']; label: string }[] = [
  { value: 'auto', label: 'Theo máy' },
  { value: 'light', label: 'Sáng' },
  { value: 'dark', label: 'Tối' },
]
const TEST_CLIP = { hanzi: '你好，很高兴认识你。', audio: { normal: null, slow: null } }

function VoiceSection() {
  const voice = useVoiceStatus()
  const player = usePlayer()
  return (
    <section className="space-y-3">
      <h2 className="text-xl font-bold">Giọng đọc</h2>
      {voice === null && <p>Đang tìm giọng tiếng Trung trên máy…</p>}
      {voice?.status === 'ready' && (
        <>
          <p>Đang dùng giọng máy: {voice.name}. Giọng máy có thể đọc âm rời chưa chuẩn thanh.</p>
          <Button variant="secondary" icon="play" className="w-full" onClick={() => void player.play('thu', TEST_CLIP)}>
            Nghe thử
          </Button>
          <PlayFailureNotice failure={player.failure} />
        </>
      )}
      {(voice?.status === 'missing' || voice?.status === 'unsupported') && <MissingVoiceNotice status={voice.status} />}
    </section>
  )
}

function InstallSection() {
  const way = useInstallWay()
  if (way === 'da-cai') return null
  return (
    <section className="space-y-3">
      <h2 className="text-xl font-bold">Cài app vào máy</h2>
      <InstallGuide way={way} />
    </section>
  )
}

export function SettingsPage() {
  const { settings, updateSettings, saveError } = useLearner()
  const { haptics } = useServices()
  return (
    <TabPage>
      <h1 className="text-4xl font-bold">Cài đặt</h1>
      {saveError && <p role="alert" className="mt-3 text-bad">{saveError}</p>}
      <div className="mt-6 space-y-9">
        <fieldset>
          <legend className="text-xl font-bold">Giao diện</legend>
          <div className="mt-3 flex gap-2">
            {THEMES.map(({ value, label }) => (
              <label
                key={value}
                className="flex min-h-14 flex-1 cursor-pointer items-center justify-center rounded-2xl bg-sunken px-2 font-bold has-checked:bg-brand has-checked:text-on-brand has-focus-visible:outline-3 has-focus-visible:outline-offset-3 has-focus-visible:outline-brand"
              >
                <input
                  type="radio"
                  name="theme"
                  className="sr-only"
                  checked={settings.theme === value}
                  onChange={() => updateSettings({ theme: value })}
                />
                {label}
              </label>
            ))}
          </div>
          <div className="mt-3">
            <HanziToggle />
            <Switch
              label="Âm báo đúng, sai"
              isOn={settings.sounds}
              onToggle={() => updateSettings({ sounds: !settings.sounds })}
            />
            {haptics.isSupported() && (
              <Switch
                label="Rung khi trả lời"
                isOn={settings.vibration}
                onToggle={() => updateSettings({ vibration: !settings.vibration })}
              />
            )}
          </div>
        </fieldset>
        <VoiceSection />
        <InstallSection />
        <BackupSection />
      </div>
    </TabPage>
  )
}
