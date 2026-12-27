import { useState } from 'react'
import { useLearner } from '../../app/learner'
import { usePlayer, type Player } from '../../app/usePlayer'
import { Button, ButtonLink } from '../../ui/Button'
import { Icon } from '../../ui/icons'
import { TabPage } from '../../ui/Shell'
import { PlayFailureNotice } from '../shared/audioMessages'
import { FORGOTTEN_ONLY } from '../practice/NonstopPage'
import { forgottenPhrases, learnedPhrases, TOTAL_PHRASES } from '../shared/learned'
import { PhraseRow } from '../shared/PhraseRow'
import { countEntries, findPhrases, firstEntries, entriesById, type Entry, type EntryGroup, nearPhrases } from './findPhrases'
import { ShowCard } from './ShowCard'

/** Tìm ra nhiều hơn mức này thì gõ thêm chữ nhanh hơn là lướt. */
const MAX_FOUND = 30
/** Nhiều hơn thế này thì danh sách dài quá, phần còn lại vẫn có trong lượt nghe. */
const FORGOTTEN_SHOWN = 5

function PinButton({ entry }: { entry: Entry }) {
  const { settings, updateSettings } = useLearner()
  const others = settings.pinned.filter((id) => id !== entry.id)
  const isPinned = others.length < settings.pinned.length
  return (
    <Button variant="quiet" icon="star" className="w-full" onClick={() => updateSettings({ pinned: isPinned ? others : [entry.id, ...others] })}>
      {isPinned ? 'Bỏ ghim' : 'Ghim lên đầu sổ'}
    </Button>
  )
}

/** Chạm một câu thì nghe, và mở thêm nút nghe chậm, đưa máy cho người khác xem, ghim. */
function EntryList({ entries, player, className }: { entries: readonly Entry[]; player: Player; className: string }) {
  const [openId, setOpenId] = useState<string | null>(null)
  const [shown, setShown] = useState<Entry | null>(null)
  return (
    <>
      <ul className={`divide-y divide-line ${className}`}>
        {entries.map((entry) => (
          <PhraseRow key={entry.id} phrase={entry} player={player} onPress={() => setOpenId(entry.id)}>
            {openId === entry.id && (
              <div className="step-in pb-3">
                <div className="flex gap-3">
                  <Button variant="secondary" className="flex-1 px-3!" onClick={() => void player.play(`${entry.id}:cham`, entry, 'slow')}>
                    Nghe chậm
                  </Button>
                  <Button variant="secondary" className="flex-1 px-3!" onClick={() => setShown(entry)}>
                    Đưa họ xem
                  </Button>
                </div>
                <PinButton entry={entry} />
              </div>
            )}
          </PhraseRow>
        ))}
      </ul>
      {shown && <ShowCard entry={shown} player={player} onClose={() => setShown(null)} />}
    </>
  )
}

/** Đang tìm thì hiện hết. Chưa tìm thì gập theo chủ đề, để kéo tới đúng chỗ cần mà không phải lướt cả sổ. */
function PhraseGroup({ group: { title, entries }, player, isFolded }: { group: EntryGroup; player: Player; isFolded: boolean }) {
  if (!isFolded) {
    return (
      <section className="mt-5">
        <h2 className="text-xl font-bold">{title}</h2>
        <EntryList entries={entries} player={player} className="mt-1 border-y border-line" />
      </section>
    )
  }
  return (
    <details className="group border-b border-line">
      <summary className="flex min-h-16 cursor-pointer list-none items-center gap-3 [&::-webkit-details-marker]:hidden">
        <span role="heading" aria-level={2} className="flex-1 text-xl font-bold">
          {title}
        </span>
        <span className="text-base text-muted">{entries.length} câu</span>
        <Icon name="next" className="size-5 text-muted transition-transform group-open:rotate-90" />
      </summary>
      <EntryList entries={entries} player={player} className="border-t border-line" />
    </details>
  )
}

function NoMatch({ query, player }: { query: string; player: Player }) {
  const near = nearPhrases(query)
  if (near.length === 0) return <p className="mt-6 text-xl">Không có câu nào khớp. Thử một từ khác.</p>
  return (
    <>
      <p className="mt-6 text-xl">Không có câu nào khớp.</p>
      <PhraseGroup group={{ title: 'Gần giống', entries: near }} player={player} isFolded={false} />
    </>
  )
}

/** Tra nhanh khi cần nói ngay: tìm bằng tiếng Việt không dấu cũng được. Có cả câu chưa học. */
export function PhrasebookPage() {
  const { cards, settings } = useLearner()
  const player = usePlayer()
  const [query, setQuery] = useState('')
  const learnedCount = learnedPhrases(cards).length
  const forgotten = forgottenPhrases(cards)
  const isSearching = query.trim() !== ''
  const found = findPhrases(query)
  const groups = isSearching ? firstEntries(found, MAX_FOUND) : found
  const hiddenCount = countEntries(found) - countEntries(groups)
  const pinned = isSearching ? [] : entriesById(settings.pinned)
  return (
    <TabPage>
      <h1 className="text-4xl font-bold">Sổ câu</h1>
      <p className="mt-1">
        Đã học {learnedCount}/{TOTAL_PHRASES} câu. Tìm câu cần nói, hoặc mở một chủ đề.
      </p>
      <label className="sticky top-[env(safe-area-inset-top)] z-10 -mx-5 mt-4 block bg-page px-5 py-2">
        <span className="sr-only">Tìm câu</span>
        <span className="flex min-h-14 items-center gap-3 rounded-2xl border-2 border-line bg-surface px-4 focus-within:border-brand">
          <Icon name="search" className="size-6 text-muted" />
          <input
            type="search"
            enterKeyHint="search"
            onKeyDown={(event) => event.key === 'Enter' && event.currentTarget.blur()}
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Ví dụ: bao nhieu tien"
            className="min-w-0 flex-1 bg-transparent text-xl outline-none placeholder:text-muted"
          />
        </span>
      </label>
      <PlayFailureNotice failure={player.failure} />
      {pinned.length > 0 && (
        <section className="mt-4 rounded-3xl bg-surface p-5">
          <h2 className="text-xl font-bold">Câu đã ghim</h2>
          <EntryList entries={pinned} player={player} className="mt-1" />
        </section>
      )}
      {!isSearching && forgotten.length > 0 && (
        <section className="mt-4 rounded-3xl bg-surface p-5">
          <h2 className="text-xl font-bold">Câu hay quên</h2>
          <EntryList entries={forgotten.slice(0, FORGOTTEN_SHOWN)} player={player} className="mt-1" />
          <ButtonLink to={FORGOTTEN_ONLY} variant="secondary" icon="play" className="mt-2 w-full">
            Nghe {forgotten.length} câu này liên tục
          </ButtonLink>
        </section>
      )}
      {groups.map((group) => (
        <PhraseGroup key={group.title} group={group} player={player} isFolded={!isSearching} />
      ))}
      {hiddenCount > 0 && <p className="mt-4 text-muted">Còn {hiddenCount} câu nữa. Gõ thêm chữ để thấy đúng câu cần.</p>}
      {groups.length === 0 && <NoMatch query={query} player={player} />}
    </TabPage>
  )
}
