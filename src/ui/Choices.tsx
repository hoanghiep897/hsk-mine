type ChoicesProps<T extends string> = {
  name: string
  options: readonly { value: T; label: string }[]
  value: T
  onChange: (value: T) => void
  className?: string
}

/** Hàng nút chọn một trong vài mục. */
export function Choices<T extends string>({ name, options, value: current, onChange, className = '' }: ChoicesProps<T>) {
  return (
    <div className={`flex flex-wrap gap-2 ${className}`}>
      {options.map(({ value, label }) => (
        <label
          key={value}
          className="flex min-h-14 flex-1 cursor-pointer items-center justify-center rounded-2xl bg-sunken px-2 font-bold has-checked:bg-brand has-checked:text-on-brand has-focus-visible:outline-3 has-focus-visible:outline-offset-3 has-focus-visible:outline-brand"
        >
          <input type="radio" name={name} className="sr-only" checked={current === value} onChange={() => onChange(value)} />
          {label}
        </label>
      ))}
    </div>
  )
}
