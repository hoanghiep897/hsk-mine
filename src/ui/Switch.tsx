type Props = { label: string; isOn: boolean; onToggle: () => void }

export function Switch({ label, isOn, onToggle }: Props) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={isOn}
      onClick={onToggle}
      className="flex min-h-12 items-center gap-3 text-left text-base text-muted"
    >
      <span className={`flex h-7 w-12 shrink-0 items-center rounded-full p-1 transition-colors ${isOn ? 'bg-brand' : 'bg-line'}`}>
        <span className={`size-5 rounded-full bg-surface transition-transform ${isOn ? 'translate-x-5' : ''}`} />
      </span>
      {label}
    </button>
  )
}
