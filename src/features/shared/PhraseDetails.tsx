import { useLearner } from '../../app/learner'
import type { Phrase, Sandhi, Utterance } from '../../core/content/schema'
import { Pinyin } from '../../ui/Pinyin'

type Spoken = Pick<Utterance, 'hanzi' | 'pinyin' | 'meaning'> & { sandhi: readonly Sandhi[] }

/** Pinyin to nhất, rồi nghĩa, rồi chữ Hán nhỏ (có thể tắt). */
export function UtteranceView({ item, isPlaying, size }: { item: Spoken; isPlaying?: boolean; size?: 'lg' | 'md' }) {
  const { settings } = useLearner()
  return (
    <div>
      <Pinyin pinyin={item.pinyin} sandhi={item.sandhi} isPlaying={isPlaying} size={size} />
      <p className="mt-3 text-xl font-medium short:mt-1">{item.meaning}</p>
      {settings.showHanzi && (
        <p lang="zh-CN" className="mt-1 text-base text-muted short:mt-0">
          {item.hanzi}
        </p>
      )}
    </div>
  )
}

export function HanVietList({ phrase }: { phrase: Phrase }) {
  const { settings } = useLearner()
  return (
    <section>
      <h2 className="font-bold">Từ Hán Việt</h2>
      <dl className="mt-2 divide-y divide-line border-y border-line">
        {phrase.hanviet.map((part, index) => (
          <div key={index} className="flex items-baseline gap-3 py-2">
            <dt className="font-bold">
              {part.reading}
              {settings.showHanzi && (
                <span lang="zh-CN" className="ml-2 text-base font-normal text-muted">
                  {part.hanzi}
                </span>
              )}
            </dt>
            {part.hint && <dd className="text-muted">{part.hint}</dd>}
          </div>
        ))}
      </dl>
    </section>
  )
}
