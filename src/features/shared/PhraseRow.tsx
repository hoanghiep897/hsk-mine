import type { Player } from '../../app/usePlayer'
import { useLearner } from '../../app/learner'
import type { Utterance } from '../../core/content/schema'
import { Icon } from '../../ui/icons'
import { isClipPlaying } from './ListenButtons'

/** Một dòng câu, chạm để nghe. */
export function PhraseRow({ phrase, player }: { phrase: Utterance; player: Player }) {
  const { settings } = useLearner()
  const isPlaying = isClipPlaying(player, phrase.id)
  return (
    <li>
      <button
        type="button"
        onClick={() => (isPlaying ? player.stop() : void player.play(phrase.id, phrase))}
        className="flex min-h-16 w-full items-center gap-4 py-3 text-left"
      >
        <span className="flex-1">
          <span className="block text-xl font-bold">{phrase.pinyin}</span>
          <span className="block">{phrase.meaning}</span>
          {settings.showHanzi && (
            <span lang="zh-CN" className="block text-base text-muted">
              {phrase.hanzi}
            </span>
          )}
        </span>
        <span className="grid size-12 place-items-center rounded-full bg-sunken text-brand">
          <Icon name={isPlaying ? 'stop' : 'play'} />
        </span>
      </button>
    </li>
  )
}
