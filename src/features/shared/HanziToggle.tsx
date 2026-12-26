import { useLearner } from '../../app/learner'
import { Switch } from '../../ui/Switch'

export function HanziToggle() {
  const { settings, updateSettings } = useLearner()
  return (
    <Switch
      label="Hiện chữ Hán"
      isOn={settings.showHanzi}
      onToggle={() => updateSettings({ showHanzi: !settings.showHanzi })}
    />
  )
}
