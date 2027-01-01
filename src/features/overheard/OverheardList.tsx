import { findLesson } from '../../core/content/loadContent'
import type { Overheard } from '../../core/content/schema'
import { overheardId, type OverheardFilter } from '../../core/practice/overheard'
import { Avatar } from '../../ui/Character'
import { Choices } from '../../ui/Choices'
import { Icon } from '../../ui/icons'

const KIND_LABELS: Readonly<Record<Overheard['kind'], string>> = { 'hoi-thoai': '', 'tin-nhan': ' · Tin nhắn', loa: ' · Loa', 'nhat-ky': ' · Nhật ký của Minh' }
const FILTERS: readonly { value: OverheardFilter; label: string }[] = [
  { value: 'tat-ca', label: 'Tất cả' },
  { value: 'hoi-thoai', label: 'Hội thoại' },
  { value: 'tin-nhan', label: 'Tin nhắn' },
  { value: 'nhat-ky', label: 'Nhật ký' },
  { value: 'loa', label: 'Loa' },
]
/** Ít đoạn thì nhìn một lượt là thấy hết, chưa cần lọc. */
const MIN_FOR_FILTER = 9

export const orderOf = (item: Overheard): number => findLesson(item.lesson)?.order ?? 0

type EpisodeRowProps = { item: Overheard; isOpen: boolean; onStart: () => void }

function EpisodeRow({ item, isOpen, onStart }: EpisodeRowProps) {
  if (!isOpen) {
    return <li className="flex min-h-14 items-center rounded-2xl bg-sunken px-4 text-muted">Học xong tập {orderOf(item)} để mở đoạn này</li>
  }
  return (
    <li>
      <button
        type="button"
        onClick={onStart}
        className="flex w-full items-center gap-[min(1rem,4vw)] rounded-2xl bg-surface px-4 py-3 text-left transition-transform active:scale-[0.98]"
      >
        <span className="flex shrink-0 -space-x-4">
          {item.speakers.map(({ id, character }) => (
            <Avatar key={id} id={character} className="size-[min(3rem,11.5vw)]" />
          ))}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block text-base text-muted">{`Tập ${orderOf(item)}${KIND_LABELS[item.kind]}`}</span>
          <span className="block text-xl leading-tight font-bold">{item.title}</span>
        </span>
        <Icon name="next" className="size-[min(1.25rem,6vw)] shrink-0 text-muted" />
      </button>
    </li>
  )
}

type ListProps = {
  /** Mọi đoạn đã mở, chưa lọc. */
  open: readonly Overheard[]
  fresh: readonly Overheard[]
  done: readonly Overheard[]
  /** Đoạn kế tiếp chưa mở, để biết còn gì phía trước. */
  locked: Overheard | undefined
  filter: OverheardFilter
  onFilter: (filter: OverheardFilter) => void
  onStart: (item: Overheard) => void
}

/** Đoạn chưa nghe nằm trên, đoạn đã nghe gập lại ở cuối. */
export function OverheardList({ open, fresh, done, locked, filter, onFilter, onStart }: ListProps) {
  const rows = (items: readonly Overheard[]) =>
    items.map((item) => <EpisodeRow key={overheardId(item)} item={item} isOpen onStart={() => onStart(item)} />)
  const filters = FILTERS.filter(({ value }) => value === 'tat-ca' || open.some(({ kind }) => kind === value))
  return (
    <>
      {open.length >= MIN_FOR_FILTER && <Choices name="loai-doan" options={filters} value={filter} onChange={onFilter} className="mt-5" />}
      <ul className="mt-5 space-y-3">
        {rows(fresh)}
        {locked && <EpisodeRow item={locked} isOpen={false} onStart={() => undefined} />}
      </ul>
      {done.length > 0 && (
        <details open={fresh.length === 0} className="group mt-5">
          <summary className="flex min-h-14 cursor-pointer list-none items-center gap-3 [&::-webkit-details-marker]:hidden">
            <Icon name="check" className="size-5 text-good" />
            <span className="flex-1 text-xl font-bold">Đã nghe</span>
            <span className="text-base text-muted">{done.length} đoạn</span>
            <Icon name="next" className="size-5 text-muted transition-transform group-open:rotate-90" />
          </summary>
          <ul className="mt-2 space-y-3">{rows(done)}</ul>
        </details>
      )}
    </>
  )
}
