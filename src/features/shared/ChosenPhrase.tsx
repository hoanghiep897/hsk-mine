import type { Player } from '../../app/usePlayer'
import type { Phrase } from '../../core/content/schema'
import { PhraseRow } from './PhraseRow'

/** Câu người học đã chọn nhầm, để nghe cạnh câu đúng mà nhận ra khác nhau chỗ nào. */
export function ChosenPhrase({ phrase, player }: { phrase: Phrase; player: Player }) {
  return (
    <section className="rounded-2xl bg-surface px-4 pt-3">
      <h3 className="text-base text-muted">Câu bạn chọn nghe thế này:</h3>
      <ul>
        <PhraseRow phrase={phrase} player={player} />
      </ul>
    </section>
  )
}
