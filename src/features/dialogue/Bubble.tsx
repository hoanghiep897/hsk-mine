import { useLearner } from '../../app/learner'
import type { Player } from '../../app/usePlayer'
import type { Utterance } from '../../core/content/schema'
import { Avatar, type CharacterId } from '../../ui/Character'
import { Icon } from '../../ui/icons'
import { Pinyin } from '../../ui/Pinyin'
import { isClipPlaying, ListenButtons } from '../shared/ListenButtons'

type Props = { line: Utterance; character: CharacterId; isLearner: boolean; player: Player }

function Hanzi({ text }: { text: string }) {
  const { settings } = useLearner()
  if (!settings.showHanzi) return null
  return (
    <span lang="zh-CN" className="block text-base text-muted">
      {text}
    </span>
  )
}

/** Câu đã qua trong hội thoại, chạm để nghe lại. */
export function PastBubble({ line, character, isLearner, player }: Props) {
  return (
    <li className={`flex items-end gap-2 ${isLearner ? 'flex-row-reverse' : ''}`}>
      <Avatar id={character} mood={isClipPlaying(player, line.id) ? 'noi' : 'vui'} className="size-10" />
      <button
        type="button"
        onClick={() => void player.play(line.id, line)}
        className={`max-w-[80%] rounded-3xl px-4 py-3 text-left ${isLearner ? 'rounded-br-md bg-sunken' : 'rounded-bl-md bg-surface'}`}
      >
        <span className="flex items-start gap-2 text-lg leading-snug font-bold">
          <span className="flex-1">{line.pinyin}</span>
          <Icon name="play" className="mt-1 size-4 text-muted" />
        </span>
        <span className="block text-base">{line.meaning}</span>
        <Hanzi text={line.hanzi} />
      </button>
    </li>
  )
}

/** Câu đang nói: chữ to, miệng nhân vật cử động khi phát, có nút nghe chậm. */
export function CurrentBubble({ line, character, isLearner, player }: Props) {
  const isPlaying = isClipPlaying(player, line.id)
  return (
    <div className="step-in space-y-3">
      <div className={`flex items-start gap-3 ${isLearner ? 'flex-row-reverse' : ''}`}>
        <Avatar id={character} mood={isPlaying ? 'noi' : 'vui'} className="size-16" />
        <div className={`min-w-0 flex-1 rounded-3xl px-4 py-3 ${isLearner ? 'rounded-tr-md bg-sunken' : 'rounded-tl-md bg-surface'}`}>
          <Pinyin pinyin={line.pinyin} sandhi={line.sandhi} size="sm" isPlaying={isPlaying} />
          <p className="mt-2 text-xl leading-snug">{line.meaning}</p>
          <Hanzi text={line.hanzi} />
        </div>
      </div>
      <ListenButtons player={player} name={line.id} clip={line} />
    </div>
  )
}
