import { usePlayer, type Player } from '../../app/usePlayer'
import { letterRules } from '../../core/content/loadContent'
import type { LetterRule } from '../../core/content/schema'
import { BackLink } from '../../ui/BackLink'
import { Icon } from '../../ui/icons'
import { TabPage } from '../../ui/Shell'
import { PlayFailureNotice } from '../shared/audioMessages'
import { PhraseRow } from '../shared/PhraseRow'

/** Gập sẵn để lướt một lượt là thấy chữ cần tìm. */
function Letter({ rule, player }: { rule: LetterRule; player: Player }) {
  return (
    <li>
      <details className="group border-b border-line">
        <summary className="flex min-h-16 cursor-pointer list-none items-center gap-3 py-2 [&::-webkit-details-marker]:hidden">
          <span className="flex-1">
            <span role="heading" aria-level={2} className="block text-xl font-bold">
              {rule.letters}
            </span>
            <span className="block">Gần giống {rule.sound}</span>
          </span>
          <Icon name="next" className="size-5 shrink-0 text-muted transition-transform group-open:rotate-90" />
        </summary>
        <div className="mb-4 rounded-2xl bg-surface px-4 py-2">
          {rule.how && <p className="py-2">{rule.how}</p>}
          <ul className="divide-y divide-line">
            {rule.examples.map((example) => (
              <PhraseRow key={example.hanzi} phrase={{ ...example, id: `${rule.id}:${example.hanzi}` }} player={player} />
            ))}
          </ul>
        </div>
      </details>
    </li>
  )
}

/** Bảng tra: chữ phiên âm trông quen nhưng không đọc như tiếng Việt. */
export function LettersPage() {
  const player = usePlayer()
  return (
    <TabPage>
      <BackLink to="/luyen-tap">Luyện tập</BackLink>
      <h1 className="mt-2 text-4xl font-bold">Cách đọc phiên âm</h1>
      <p className="mt-2 text-xl">
        Chữ trông quen nhưng đọc khác tiếng Việt. Phần so sánh chỉ là gần giống, nên hãy chạm vào từng chữ để nghe rồi nói theo.
      </p>
      <PlayFailureNotice failure={player.failure} />
      <ul className="mt-6 border-t border-line">
        {letterRules.map((rule) => (
          <Letter key={rule.id} rule={rule} player={player} />
        ))}
      </ul>
    </TabPage>
  )
}
