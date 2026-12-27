import { usePlayer } from '../../app/usePlayer'
import { PlayFailureNotice } from './audioMessages'
import { PhraseRow, type RowPhrase } from './PhraseRow'

type Props = {
  title: string
  phrases: readonly RowPhrase[]
  /** Các câu này vừa được dời vào lượt ôn sáng mai. */
  isReviewedSoon?: boolean
}

/** Nghe lại các câu vừa quên hoặc chọn sai, lúc còn nhớ là mình sai. */
export function MissedPhrases({ title, phrases, isReviewedSoon = false }: Props) {
  const player = usePlayer()
  if (phrases.length === 0) return null
  return (
    <section className="mt-6 text-left text-lg">
      <h2 className="text-xl font-bold">
        {title} {phrases.length} câu
      </h2>
      {isReviewedSoon && <p className="text-base text-muted">Ngày mai ôn thẻ sẽ gặp lại.</p>}
      <PlayFailureNotice failure={player.failure} />
      <ul className="divide-y divide-line">
        {phrases.map((phrase) => (
          <PhraseRow key={phrase.id} phrase={phrase} player={player} />
        ))}
      </ul>
    </section>
  )
}
