import { usePlayer } from '../../app/usePlayer'
import type { Phrase } from '../../core/content/schema'
import { PlayFailureNotice } from './audioMessages'
import { PhraseRow } from './PhraseRow'

/** Nghe lại các câu vừa quên hoặc chọn sai, lúc còn nhớ là mình sai. */
export function MissedPhrases({ title, phrases }: { title: string; phrases: readonly Phrase[] }) {
  const player = usePlayer()
  if (phrases.length === 0) return null
  return (
    <section className="mt-6 text-left text-lg">
      <h2 className="text-xl font-bold">
        {title} {phrases.length} câu
      </h2>
      <PlayFailureNotice failure={player.failure} />
      <ul className="divide-y divide-line">
        {phrases.map((phrase) => (
          <PhraseRow key={phrase.id} phrase={phrase} player={player} />
        ))}
      </ul>
    </section>
  )
}
