import { useLearner } from '../../app/learner'
import { useServices } from '../../app/services'
import type { Pace, Settings } from '../../core/progress/backup'
import { TabPage } from '../../ui/Shell'
import { Choices } from '../../ui/Choices'
import { Switch } from '../../ui/Switch'
import { MissingVoiceNotice, useVoiceStatus } from '../shared/audioMessages'
import { HanziToggle } from '../shared/HanziToggle'
import { InstallGuide, useInstallWay } from '../shared/InstallGuide'
import { SoundCheck } from '../shared/SoundCheck'
import { BackupSection } from './BackupSection'
import { ReminderSection } from './ReminderSection'

const THEMES: readonly { value: Settings['theme']; label: string }[] = [
  { value: 'auto', label: 'Theo máy' },
  { value: 'light', label: 'Sáng' },
  { value: 'dark', label: 'Tối' },
]
const GOALS = [
  { value: '0', label: 'Không' },
  { value: '15', label: '15' },
  { value: '30', label: '30' },
  { value: '45', label: '45' },
] as const
const PACES: readonly { value: Pace; label: string }[] = [
  { value: 'cham', label: 'Chậm rãi' },
  { value: 'vua', label: 'Vừa' },
  { value: 'nhanh', label: 'Nhanh' },
]

function PaceChoice() {
  const { settings, updateSettings } = useLearner()
  return (
    <fieldset>
      <legend>Tốc độ khi bấm “Nghe”</legend>
      <Choices className="mt-3" name="pace" options={PACES} value={settings.pace} onChange={(pace) => updateSettings({ pace })} />
    </fieldset>
  )
}

function GoalChoice() {
  const { settings, updateSettings } = useLearner()
  return (
    <fieldset>
      <legend className="text-xl font-bold">Mục tiêu mỗi ngày</legend>
      <p className="mt-1">Số phút muốn học. Trang chủ sẽ đếm cho bạn.</p>
      <Choices className="mt-3" name="goal" options={GOALS} value={settings.goal} onChange={(goal) => updateSettings({ goal })} />
    </fieldset>
  )
}

function VoiceSection() {
  const voice = useVoiceStatus()
  return (
    <section className="space-y-3">
      <h2 className="text-xl font-bold">Giọng đọc</h2>
      <PaceChoice />
      {voice === null && <p>Đang tìm giọng tiếng Trung trên máy…</p>}
      {voice?.status === 'ready' && (
        <>
          <p>Đang dùng giọng máy: {voice.name}. Giọng máy có thể đọc âm rời chưa chuẩn thanh.</p>
          <SoundCheck />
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
          <Choices className="mt-3" name="theme" options={THEMES} value={settings.theme} onChange={(theme) => updateSettings({ theme })} />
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
        <GoalChoice />
        <VoiceSection />
        <ReminderSection />
        <InstallSection />
        <BackupSection />
      </div>
    </TabPage>
  )
}
