import type { ReactNode } from 'react'
import type { Partner } from '../core/content/schema'

/** minh-di-lam: Minh mặc sơ mi trong các tập về công việc. */
export type CharacterId = Partner | 'minh' | 'minh-di-lam'
export type Mood = 'vui' | 'nghi' | 'noi' | 'mung'

const HAIR = '#231f2e'
const GREY = '#8d8f9c'
const SHIRT = '#fdfdfb'

type Look = {
  skin: string
  outfit: string
  /** Vẽ sau đầu. */
  back?: ReactNode
  /** Vẽ trên mặt: tóc mái, mũ, kính, ria. */
  front: ReactNode
  /** Vẽ trên áo. */
  detail?: ReactNode
  brow?: string
}

const SHORT_HAIR = 'M52 92C46 46 76 30 104 32C140 32 156 58 149 94C145 82 141 74 135 69C118 74 88 74 72 62C62 70 56 80 52 92Z'

const LOOKS: Readonly<Record<CharacterId, Look>> = {
  minh: {
    skin: '#f0c49c',
    outfit: '#f2b134',
    front: <path d={SHORT_HAIR} fill={HAIR} />,
    detail: (
      <>
        <path d="M74 158Q100 186 126 158L132 166Q100 204 68 166Z" fill="#d8942a" />
        <path d="M88 184V206M112 184V206" stroke="#fdf3da" strokeWidth="4" strokeLinecap="round" />
      </>
    ),
  },
  'minh-di-lam': {
    skin: '#f0c49c',
    outfit: SHIRT,
    front: <path d={SHORT_HAIR} fill={HAIR} />,
    detail: (
      <>
        <path d="M78 156L92 182L100 168L108 182L122 156L114 151L100 164L86 151Z" fill="#d5dfef" />
        <path d="M100 172V220" stroke="#d5dfef" strokeWidth="3" />
        <path d="M128 190H148V206H128Z" fill="#f2b134" />
      </>
    ),
  },
  lan: {
    skin: '#f8d5b8',
    outfit: '#e2604a',
    back: <path d="M44 100C38 44 68 26 100 26S162 44 156 100C158 128 160 146 150 158H50C40 146 42 128 44 100Z" fill={HAIR} />,
    front: (
      <>
        <path d="M54 88C54 50 74 38 100 38S146 50 146 88C142 72 132 64 122 56C108 70 78 74 54 88Z" fill={HAIR} />
        <circle cx="140" cy="66" r="7" fill="#f2b134" />
      </>
    ),
    detail: <path d="M76 158Q100 184 124 158L118 154Q100 172 82 154Z" fill={SHIRT} />,
  },
  khach: {
    skin: '#f0c8a4',
    outfit: '#4f8a68',
    brow: GREY,
    back: <circle cx="100" cy="30" r="19" fill={GREY} />,
    front: (
      <>
        <path d="M52 94C48 52 72 36 100 36S152 52 148 94C142 74 128 60 100 60S58 74 52 94Z" fill={GREY} />
        <g fill="none" stroke="#5c4a3d" strokeWidth="3">
          <circle cx="81" cy="95" r="13" />
          <circle cx="119" cy="95" r="13" />
          <path d="M94 95H106" />
        </g>
      </>
    ),
    detail: <path d="M80 156L100 190L120 156L112 152L100 170L88 152Z" fill={SHIRT} />,
  },
  'phuc-vu': {
    skin: '#f3cba6',
    outfit: SHIRT,
    back: <path d="M140 60C172 62 172 104 158 126C152 108 148 92 138 82Z" fill={HAIR} />,
    front: (
      <>
        <path d="M53 88C50 50 74 36 100 36S150 50 147 88C138 70 124 62 100 62S62 70 53 88Z" fill={HAIR} />
        <path d="M50 58C58 30 80 22 100 22S142 30 150 58Q100 38 50 58Z" fill="#b5382a" />
      </>
    ),
    detail: (
      <>
        <path d="M66 172H134V220H66Z" fill="#b5382a" />
        <path d="M70 172L80 154M130 172L120 154" stroke="#b5382a" strokeWidth="7" />
      </>
    ),
  },
  'nguoi-ban': {
    skin: '#dfa878',
    outfit: '#2f8391',
    front: (
      <>
        <path d="M50 74C48 38 74 24 100 24S152 38 150 74Q100 58 50 74Z" fill="#c9632f" />
        <path d="M48 76Q100 56 152 76V64Q100 44 48 64Z" fill="#a84c20" />
        <circle cx="100" cy="22" r="9" fill="#f4e3c4" />
        <path d="M82 112Q91 104 100 110Q109 104 118 112Q109 117 100 114Q91 117 82 112Z" fill={HAIR} />
      </>
    ),
    detail: <path d="M100 160V220M72 162L100 190L128 162" stroke="#1f6470" strokeWidth="5" fill="none" />,
  },
  'tai-xe': {
    skin: '#e6b588',
    outfit: '#8fb4d9',
    front: (
      <>
        <path d="M54 82L58 66H142L146 82C146 74 142 66 136 62H64C58 66 54 74 54 82Z" fill={HAIR} />
        <path d="M50 64C52 34 74 26 100 26S148 34 150 64Z" fill="#33415f" />
        <path d="M52 62H148Q152 70 142 72Q100 62 58 72Q48 70 52 62Z" fill="#1f2a42" />
      </>
    ),
    detail: <path d="M76 158L92 184L100 168L108 184L124 158L114 152L100 164L86 152Z" fill={SHIRT} />,
  },
  vuong: {
    skin: '#efc6a0',
    outfit: '#2b3654',
    front: (
      <>
        <path d="M52 92C46 48 76 32 104 34C142 36 154 62 148 92C146 78 142 70 136 64C112 62 92 60 78 52C66 62 56 76 52 92Z" fill="#4a4652" />
        <g fill="none" stroke="#1d2233" strokeWidth="3">
          <rect x="67" y="85" width="27" height="20" rx="6" />
          <rect x="106" y="85" width="27" height="20" rx="6" />
          <path d="M94 93H106" />
        </g>
      </>
    ),
    detail: (
      <>
        <path d="M78 156L100 216L122 156L112 150H88Z" fill={SHIRT} />
        <path d="M94 160H106L103 170L109 200L100 212L91 200L97 170Z" fill="#b5382a" />
      </>
    ),
  },
  'le-tan': {
    skin: '#f6cfae',
    outfit: '#7a2f45',
    back: <circle cx="100" cy="28" r="17" fill="#3a2620" />,
    front: <path d="M53 90C49 50 72 34 100 34S151 50 147 90C143 72 132 60 112 54C92 66 68 68 53 90Z" fill="#3a2620" />,
    detail: (
      <>
        <path d="M78 156L100 196L122 156L112 151L100 168L88 151Z" fill={SHIRT} />
        <path d="M84 166Q100 178 116 166L112 182Q100 176 88 182Z" fill="#f2b134" />
        <path d="M126 188H150V198H126Z" fill="#f2b134" />
      </>
    ),
  },
  'duoc-si': {
    skin: '#eec39a',
    outfit: SHIRT,
    front: (
      <>
        <path d="M53 90C49 48 74 34 100 34S151 48 147 90C144 76 138 68 130 62C110 70 88 58 76 60C64 66 57 76 53 90Z" fill="#54382a" />
        <g fill="none" stroke="#3b5f78" strokeWidth="3">
          <circle cx="81" cy="96" r="13" />
          <circle cx="119" cy="96" r="13" />
          <path d="M94 96H106" />
        </g>
      </>
    ),
    detail: (
      <>
        <path d="M80 156L100 200L120 156L112 151L100 164L88 151Z" fill="#7cb8a4" />
        <path d="M134 184V204M124 194H144" stroke="#2f8f6b" strokeWidth="7" />
      </>
    ),
  },
  'nhan-vien': {
    skin: '#f3c9a4',
    outfit: '#23507a',
    back: <path d="M52 92C44 132 54 150 66 154H134C146 150 156 132 148 92Z" fill={HAIR} />,
    front: (
      <>
        <path d="M53 90C50 52 74 40 100 40S150 52 147 90C138 72 122 66 100 66S62 72 53 90Z" fill={HAIR} />
        <path d="M62 50Q100 18 140 46L132 56Q100 40 66 60Z" fill="#23507a" />
        <path d="M118 36L130 34L128 45Z" fill="#f2b134" />
      </>
    ),
    detail: (
      <>
        <path d="M80 156L100 182L120 156L112 151L100 164L88 151Z" fill={SHIRT} />
        <path d="M82 160Q100 176 118 160L124 172L104 178L108 200L92 194L96 178L78 170Z" fill="#e2604a" />
      </>
    ),
  },
  tran: {
    skin: '#f1c7a1',
    outfit: '#3f7d74',
    back: <path d="M48 96C40 46 70 28 100 28S160 46 152 96C154 112 150 122 144 126H56C50 122 46 112 48 96Z" fill="#4b2f27" />,
    front: (
      <>
        <path d="M53 92C50 52 74 38 100 38S150 52 147 92C142 74 134 64 124 58C100 66 72 66 53 92Z" fill="#4b2f27" />
        <circle cx="53" cy="110" r="4.5" fill="#fdfdfb" />
        <circle cx="147" cy="110" r="4.5" fill="#fdfdfb" />
      </>
    ),
    detail: (
      <>
        <path d="M78 156L100 204L122 156L112 151L100 168L88 151Z" fill={SHIRT} />
        <path d="M78 156L70 176L88 186L100 214L112 186L130 176L122 156L100 204Z" fill="#2f625b" />
        <rect x="126" y="188" width="26" height="12" rx="2" fill={SHIRT} />
      </>
    ),
  },
}

const MOUTHS: Readonly<Record<Mood, ReactNode>> = {
  vui: <path d="M86 117Q100 130 114 117" fill="none" stroke="#7a2e22" strokeWidth="4" strokeLinecap="round" />,
  nghi: <path d="M90 122Q100 118 110 122" fill="none" stroke="#7a2e22" strokeWidth="4" strokeLinecap="round" />,
  noi: <ellipse className="mouth-talk" cx="100" cy="121" rx="10" ry="8" fill="#7a2e22" />,
  mung: <path d="M83 114H117Q114 136 100 136T83 114Z" fill="#7a2e22" />,
}
const BROW_LIFT: Readonly<Record<Mood, number>> = { vui: 0, nghi: -5, noi: -1, mung: -4 }

/** Nhân vật vẽ nửa người, dùng trong khung cảnh hoặc cắt tròn làm ảnh đại diện. */
export function CharacterArt({ id, mood = 'vui' }: { id: CharacterId; mood?: Mood }) {
  const look = LOOKS[id]
  const lift = BROW_LIFT[mood]
  return (
    <g>
      {look.back}
      <path d="M84 128H116V166H84Z" fill={look.skin} />
      <path d="M84 138Q100 152 116 138V146Q100 160 84 146Z" fill="#000" opacity="0.12" />
      <path d="M20 220C20 176 48 162 82 156Q100 172 118 156C152 162 180 176 180 220Z" fill={look.outfit} />
      {look.detail}
      <circle cx="53" cy="96" r="10" fill={look.skin} />
      <circle cx="147" cy="96" r="10" fill={look.skin} />
      <path d="M54 84C54 56 74 42 100 42S146 56 146 84C146 120 126 142 100 142S54 120 54 84Z" fill={look.skin} />
      <circle cx="70" cy="112" r="8" fill="#e8705a" opacity="0.28" />
      <circle cx="130" cy="112" r="8" fill="#e8705a" opacity="0.28" />
      {mood === 'mung' ? (
        <path d="M74 98Q81 88 88 98M112 98Q119 88 126 98" fill="none" stroke={HAIR} strokeWidth="4" strokeLinecap="round" />
      ) : (
        <g className="blink" fill={HAIR}>
          <ellipse cx="81" cy="96" rx="5" ry="6.5" />
          <ellipse cx="119" cy="96" rx="5" ry="6.5" />
        </g>
      )}
      <path
        d={`M72 ${82 + lift}Q81 ${76 + lift} 89 ${81 + lift}M111 ${mood === 'nghi' ? 84 : 81 + lift}Q119 ${mood === 'nghi' ? 80 : 76 + lift} 128 ${mood === 'nghi' ? 85 : 82 + lift}`}
        fill="none"
        stroke={look.brow ?? HAIR}
        strokeWidth="4"
        strokeLinecap="round"
      />
      {MOUTHS[mood]}
      {look.front}
    </g>
  )
}

const DISC: Readonly<Record<CharacterId, string>> = {
  minh: '#bcd3f7',
  'minh-di-lam': '#bcd3f7',
  lan: '#f9dcc4',
  khach: '#dcebd9',
  'phuc-vu': '#f6d9a8',
  'nguoi-ban': '#f8dfae',
  'tai-xe': '#d7e0f3',
  vuong: '#d9dfea',
  'le-tan': '#f3dcc0',
  'duoc-si': '#cfe8de',
  'nhan-vien': '#cfe0f0',
  tran: '#e3e6cf',
}

export function Avatar({ id, mood, className = 'size-14' }: { id: CharacterId; mood?: Mood; className?: string }) {
  return (
    <svg viewBox="22 8 156 156" className={`shrink-0 rounded-full ${className}`} aria-hidden="true">
      <rect x="0" y="0" width="200" height="220" fill={DISC[id]} />
      <CharacterArt id={id} mood={mood} />
    </svg>
  )
}
