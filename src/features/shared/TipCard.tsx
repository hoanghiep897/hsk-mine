import type { Player } from '../../app/usePlayer'
import type { IntroCard } from '../../core/content/schema'
import { Icon } from '../../ui/icons'
import { Pinyin } from '../../ui/Pinyin'
import { isClipPlaying } from './ListenButtons'

/** Mẹo phát âm hoặc ngữ pháp. Chạm vào ví dụ để nghe. */
export function TipCard({ card, player }: { card: IntroCard; player: Player }) {
  return (
    <div>
      <h2 className="text-3xl font-bold">{card.title}</h2>
      <p className="mt-3 text-xl leading-relaxed">{card.body}</p>
      <p className="mt-6 text-base text-muted">Chạm để nghe</p>
      <ul className="mt-2 space-y-2">
        {card.examples.map((example) => (
          <li key={example.hanzi}>
            <button
              type="button"
              onClick={() => void player.play(example.hanzi, example)}
              className="flex min-h-20 w-full items-center gap-4 rounded-2xl bg-surface px-4 py-3 text-left transition-transform active:scale-[0.98]"
            >
              <Icon name="play" className="size-7 text-brand" />
              {/* Không đủ chỗ thì nghĩa xuống dòng dưới, để pinyin không bị bẻ giữa từ. */}
              <span className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-4 gap-y-1">
                <Pinyin
                  pinyin={example.pinyin}
                  sandhi={example.sandhi}
                  size="md"
                  isPlaying={isClipPlaying(player, example.hanzi)}
                />
                <span>{example.meaning}</span>
              </span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
