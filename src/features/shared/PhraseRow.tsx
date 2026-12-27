import type { ReactNode } from 'react'
import type { Player } from '../../app/usePlayer'
import { useLearner } from '../../app/learner'
import type { Utterance } from '../../core/content/schema'
import { Icon } from '../../ui/icons'
import { isClipPlaying } from './ListenButtons'

export type RowPhrase = Pick<Utterance, 'id' | 'hanzi' | 'pinyin' | 'meaning' | 'audio'>

type Props = {
  phrase: RowPhrase
  player: Player
  onPress?: () => void
  /** Phần mở thêm dưới câu. */
  children?: ReactNode
}

/** Một dòng câu, chạm để nghe. */
export function PhraseRow({ phrase, player, onPress, children }: Props) {
  const { settings } = useLearner()
  const isPlaying = isClipPlaying(player, phrase.id)
  const toggle = () => {
    onPress?.()
    if (isPlaying) player.stop()
    else void player.play(phrase.id, phrase)
  }
  return (
    <li>
      <button type="button" onClick={toggle} className="flex min-h-16 w-full items-center gap-4 py-3 text-left">
        <span className="flex-1">
          <span className="block text-xl font-bold">{phrase.pinyin}</span>
          <span className="block">{phrase.meaning}</span>
          {settings.showHanzi && (
            <span lang="zh-CN" className="block text-base text-muted">
              {phrase.hanzi}
            </span>
          )}
        </span>
        <span className="grid size-[min(3rem,16vw)] shrink-0 place-items-center rounded-full bg-sunken text-brand">
          <Icon name={isPlaying ? 'stop' : 'play'} />
        </span>
      </button>
      {children}
    </li>
  )
}
