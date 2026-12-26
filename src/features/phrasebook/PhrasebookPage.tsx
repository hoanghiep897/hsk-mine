import { useState } from 'react'
import { useLearner } from '../../app/learner'
import { usePlayer } from '../../app/usePlayer'
import { lessons } from '../../core/content/loadContent'
import { matchesSearch } from '../../core/content/search'
import { ButtonLink } from '../../ui/Button'
import { Icon } from '../../ui/icons'
import { TabPage } from '../../ui/Shell'
import { PlayFailureNotice } from '../shared/audioMessages'
import { FORGOTTEN_ONLY } from '../practice/NonstopPage'
import { forgottenPhrases, learnedPhrases, TOTAL_PHRASES } from '../shared/learned'
import { PhraseRow } from '../shared/PhraseRow'

/** Nhiều hơn thế này thì danh sách dài quá, phần còn lại vẫn có trong lượt nghe. */
const FORGOTTEN_SHOWN = 5

/** Tra nhanh khi cần nói ngay: tìm bằng tiếng Việt không dấu cũng được. Có cả câu chưa học. */
export function PhrasebookPage() {
  const { cards } = useLearner()
  const player = usePlayer()
  const [query, setQuery] = useState('')
  const learnedCount = learnedPhrases(cards).length
  const forgotten = forgottenPhrases(cards)
  const groups = lessons
    .map((lesson) => ({
      lesson,
      phrases: lesson.phrases.filter((phrase) => matchesSearch(query, [phrase.meaning, phrase.pinyin, phrase.hanzi])),
    }))
    .filter(({ phrases }) => phrases.length > 0)
  return (
    <TabPage>
      <h1 className="text-4xl font-bold">Sổ câu</h1>
      <p className="mt-1">
        Đã học {learnedCount}/{TOTAL_PHRASES} câu. Cần câu nào thì tìm rồi chạm để nghe.
      </p>
      <label className="sticky top-0 z-10 -mx-5 mt-4 block bg-page px-5 py-2">
        <span className="sr-only">Tìm câu</span>
        <span className="flex min-h-14 items-center gap-3 rounded-2xl border-2 border-line bg-surface px-4 focus-within:border-brand">
          <Icon name="search" className="size-6 text-muted" />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Ví dụ: bao nhieu tien"
            className="min-w-0 flex-1 bg-transparent text-xl outline-none placeholder:text-muted"
          />
        </span>
      </label>
      <PlayFailureNotice failure={player.failure} />
      {query === '' && forgotten.length > 0 && (
        <section className="mt-4 rounded-3xl bg-surface p-5">
          <h2 className="text-xl font-bold">Câu hay quên</h2>
          <ul className="mt-1 divide-y divide-line">
            {forgotten.slice(0, FORGOTTEN_SHOWN).map((phrase) => (
              <PhraseRow key={phrase.id} phrase={phrase} player={player} />
            ))}
          </ul>
          <ButtonLink to={FORGOTTEN_ONLY} variant="secondary" icon="play" className="mt-2 w-full">
            Nghe {forgotten.length} câu này liên tục
          </ButtonLink>
        </section>
      )}
      {groups.map(({ lesson, phrases }) => (
        <section key={lesson.id} className="mt-5">
          <h2 className="text-xl font-bold">{lesson.title}</h2>
          <ul className="mt-1 divide-y divide-line border-y border-line">
            {phrases.map((phrase) => (
              <PhraseRow key={phrase.id} phrase={phrase} player={player} />
            ))}
          </ul>
        </section>
      ))}
      {groups.length === 0 && <p className="mt-6 text-xl">Không có câu nào khớp. Thử một từ ngắn hơn.</p>}
    </TabPage>
  )
}
