import { useLearner } from '../../app/learner'

export function HanziToggle() {
  const { settings, updateSettings } = useLearner()
  return (
    <button
      type="button"
      role="switch"
      aria-checked={settings.showHanzi}
      onClick={() => updateSettings({ showHanzi: !settings.showHanzi })}
      className="flex min-h-12 items-center gap-3 text-base text-muted"
    >
      <span
        className={`flex h-7 w-12 items-center rounded-full p-1 transition-colors ${settings.showHanzi ? 'bg-brand' : 'bg-line'}`}
      >
        <span
          className={`size-5 rounded-full bg-surface transition-transform ${settings.showHanzi ? 'translate-x-5' : ''}`}
        />
      </span>
      Hiện chữ Hán
    </button>
  )
}
