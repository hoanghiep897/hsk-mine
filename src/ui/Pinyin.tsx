import { Fragment, useMemo, type CSSProperties } from 'react'
import { stripTone, toSyllables, type Syllable, type Tone } from '../core/content/pinyin'
import type { Sandhi } from '../core/content/schema'

const CONTOURS: Readonly<Record<Tone, string>> = {
  1: 'M5 4H35',
  2: 'M5 15L35 3',
  3: 'M5 9Q14 18 20 17T35 9',
  4: 'M5 3L35 17',
  5: 'M19 10H21',
}
const TEXT_COLORS: Readonly<Record<Tone, string>> = {
  1: 'text-tone-1',
  2: 'text-tone-2',
  3: 'text-tone-3',
  4: 'text-tone-4',
  5: 'text-tone-5',
}
export const TONE_NAMES: Readonly<Record<Tone, string>> = {
  1: 'Thanh 1',
  2: 'Thanh 2',
  3: 'Thanh 3',
  4: 'Thanh 4',
  5: 'Thanh nhẹ',
}

export function ToneContour({ tone, className = '' }: { tone: Tone; className?: string }) {
  return (
    <svg viewBox="0 0 40 20" className={`${TEXT_COLORS[tone]} ${className}`} fill="none" aria-hidden="true">
      <path d={CONTOURS[tone]} pathLength={1} stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" />
    </svg>
  )
}

function SyllableView({ syllable, index }: { syllable: Syllable; index: number }) {
  return (
    <span className="inline-flex flex-col items-center" style={{ '--i': index } as CSSProperties}>
      <ToneContour tone={syllable.spokenTone} className="h-[0.42em] w-0 min-w-[min(100%,0.84em)]" />
      <span className={TEXT_COLORS[syllable.tone]}>{syllable.text}</span>
    </span>
  )
}

function groupWords(syllables: readonly Syllable[]): { syllable: Syllable; index: number }[][] {
  return syllables.reduce<{ syllable: Syllable; index: number }[][]>((words, syllable, index) => {
    const item = { syllable, index }
    if (syllable.startsWord) return [...words, [item]]
    return [...words.slice(0, -1), [...(words.at(-1) ?? []), item]]
  }, [])
}

/** Âm tiết giữa từ bắt đầu bằng nguyên âm thì chính tả pinyin cần dấu ' phía trước. */
const VOWEL_START = /^[aeo]/

const FONT_SIZES = { lg: 'text-5xl max-[360px]:text-4xl short:text-4xl', md: 'text-3xl', sm: 'text-2xl' } as const
export type PinyinSize = keyof typeof FONT_SIZES

type Props = {
  pinyin: string
  sandhi: readonly Sandhi[]
  /** Vẽ lại đường thanh khi đang phát âm thanh. */
  isPlaying?: boolean
  size?: PinyinSize
  /** Ẩn dòng chú thích biến điệu. */
  isNoteHidden?: boolean
}

/** Pinyin ghi thanh gốc. Đường nét phía trên vẽ thanh đọc thật. */
export function Pinyin({ pinyin, sandhi, isPlaying = false, size = 'lg', isNoteHidden = false }: Props) {
  const syllables = useMemo(() => toSyllables(pinyin, sandhi), [pinyin, sandhi])
  const changed = syllables.filter((syllable) => syllable.hasSandhi)
  const fontSize = FONT_SIZES[size]

  return (
    <div>
      <p
        lang="zh-Latn-pinyin"
        className={`${fontSize} flex flex-wrap gap-x-[0.28em] gap-y-2 font-bold leading-[1.05] ${isPlaying ? 'tone-draw' : ''}`}
      >
        {groupWords(syllables).map((word) => (
          <span key={word[0].index} className="inline-flex max-w-full flex-wrap">
            {word.map(({ syllable, index }, position) => (
              <Fragment key={index}>
                {position > 0 && VOWEL_START.test(stripTone(syllable.text)) && <span className="self-end">&apos;</span>}
                <SyllableView syllable={syllable} index={index} />
              </Fragment>
            ))}
            <span className="self-end">{word.at(-1)?.syllable.punctuation}</span>
          </span>
        ))}
      </p>
      {changed.length > 0 && !isNoteHidden && (
        <p className="mt-2 text-base text-muted">
          Biến điệu:{' '}
          {changed.map((syllable) => `${syllable.text} đọc thành ${syllable.spoken}`.toLowerCase()).join(', ')}
        </p>
      )}
    </div>
  )
}
