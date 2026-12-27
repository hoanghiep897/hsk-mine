import type { ReactNode } from 'react'
import type { Partner, Place } from '../core/content/schema'
import { CharacterArt, type CharacterId, type Mood } from './Character'

const lantern = (x: number, y: number, scale = 1) => (
  <g transform={`translate(${x} ${y}) scale(${scale})`}>
    <path d="M0 -30V-14M0 14V24" stroke="#8a2418" strokeWidth="2.5" />
    <ellipse rx="19" ry="15" fill="#d8402c" />
    <ellipse rx="9" ry="15" fill="#ee6a4a" />
    <path d="M-9 -15H9M-9 15H9" stroke="#f2b134" strokeWidth="4" strokeLinecap="round" />
  </g>
)
const windows = (x: number, y: number, columns: number, rows: number, color: string) =>
  Array.from({ length: columns * rows }, (_, index) => (
    <rect key={index} x={x + (index % columns) * 17} y={y + Math.floor(index / columns) * 20} width="9" height="11" fill={color} />
  ))

/** Phông nền 400 x 220 cho từng tập. */
const PLACES: Readonly<Record<Place, ReactNode>> = {
  'gap-mat': (
    <>
      <rect width="400" height="220" fill="#f7d9b0" />
      <rect y="176" width="400" height="44" fill="#d99c62" />
      <rect x="146" y="38" width="108" height="86" rx="6" fill="#24365f" />
      <circle cx="226" cy="62" r="11" fill="#fbe9b7" />
      <path d="M146 112L170 92L196 110L222 88L254 112V118Q254 124 248 124H152Q146 124 146 118Z" fill="#3d5488" />
      <path d="M200 38V124M146 82H254" stroke="#fff4dd" strokeWidth="5" />
      <path d="M0 8Q100 36 200 8Q300 36 400 8" fill="none" stroke="#a86a3a" strokeWidth="2" />
      {[24, 62, 100, 138, 176, 224, 262, 300, 338, 376].map((x, index) => {
        const t = (x % 200) / 200
        const y = 8 + 56 * t * (1 - t)
        return <path key={x} d={`M${x - 9} ${y}H${x + 9}L${x} ${y + 18}Z`} fill={['#d8402c', '#f2b134', '#2f8391'][index % 3]} />
      })}
    </>
  ),
  tau: (
    <>
      <rect width="400" height="220" fill="#dfe8ee" />
      <rect x="24" y="24" width="352" height="112" rx="16" fill="#9ed0ea" />
      <path d="M24 104L90 62L150 100L220 54L300 104L376 76V120Q376 136 360 136H40Q24 136 24 120Z" fill="#6da27c" />
      <path d="M24 118Q120 96 220 116T376 110V120Q376 136 360 136H40Q24 136 24 120Z" fill="#8fbf7f" />
      <circle cx="322" cy="50" r="12" fill="#fbe08a" />
      <path d="M200 24V136" stroke="#dfe8ee" strokeWidth="12" />
      <rect y="158" width="400" height="62" fill="#3c6ea8" />
      <rect y="152" width="400" height="10" fill="#2c5383" />
    </>
  ),
  'quang-truong': (
    <>
      <rect width="400" height="220" fill="#bfe3f3" />
      <circle cx="340" cy="42" r="19" fill="#fbe08a" />
      <path d="M40 60h46a11 11 0 0 0-4-21 17 17 0 0 0-32-3 13 13 0 0 0-10 24Z" fill="#fff" />
      <path d="M0 150H60V92H104V150H150V70H172V150H240V104H290V150H330V84H372V150H400V180H0Z" fill="#8fb0cb" />
      <rect x="182" y="58" width="36" height="110" fill="#c96a45" />
      <path d="M174 62L200 32L226 62Z" fill="#8f3f26" />
      <circle cx="200" cy="82" r="13" fill="#fff8e6" />
      <path d="M200 82V73M200 82L207 86" stroke="#33415f" strokeWidth="3" strokeLinecap="round" />
      <rect y="164" width="400" height="56" fill="#dcd2bd" />
    </>
  ),
  'quan-an': (
    <>
      <rect width="400" height="220" fill="#f6c98a" />
      <rect x="140" y="26" width="120" height="70" rx="4" fill="#8f3f26" />
      <path d="M158 46H242M158 61H226M158 76H236" stroke="#f9e3bd" strokeWidth="5" strokeLinecap="round" />
      {lantern(48, 44)}
      {lantern(352, 44)}
      <rect y="168" width="400" height="52" fill="#9c5a34" />
      <rect y="162" width="400" height="10" fill="#7a4224" />
      <path d="M174 150H226Q222 168 212 168H188Q178 168 174 150Z" fill="#fdfdfb" />
      <path d="M180 150Q200 132 220 150Z" fill="#f2b134" />
      <path d="M192 128q-5-7 0-13M207 128q-5-7 0-13" fill="none" stroke="#fff6e2" strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  'cho-dem': (
    <>
      <rect width="400" height="220" fill="#27305c" />
      <circle cx="352" cy="36" r="14" fill="#fbe9b7" />
      <path d="M30 60H370V82Q356 96 342 82Q328 96 313 82Q299 96 285 82Q271 96 257 82Q242 96 228 82Q214 96 200 82Q186 96 172 82Q158 96 143 82Q129 96 115 82Q101 96 87 82Q72 96 58 82Q44 96 30 82Z" fill="#d8402c" />
      <rect x="44" y="88" width="312" height="80" fill="#f0b35c" />
      {lantern(128, 122, 0.8)}
      {lantern(200, 122, 0.8)}
      {lantern(272, 122, 0.8)}
      <rect y="164" width="400" height="56" fill="#7a4224" />
    </>
  ),
  pho: (
    <>
      <rect width="400" height="220" fill="#f9c79c" />
      <rect x="0" y="54" width="74" height="126" fill="#6c6f9a" />
      <rect x="82" y="26" width="62" height="154" fill="#585c88" />
      <rect x="256" y="40" width="70" height="140" fill="#585c88" />
      <rect x="334" y="70" width="66" height="110" fill="#6c6f9a" />
      {windows(94, 40, 3, 5, '#fbe08a')}
      {windows(268, 54, 3, 5, '#fbe08a')}
      {windows(10, 68, 4, 4, '#d9b8a8')}
      {windows(346, 84, 3, 3, '#d9b8a8')}
      <rect y="170" width="400" height="50" fill="#474a66" />
      <path d="M150 178V168Q150 158 162 156L172 140H226L240 156Q254 158 254 168V178Z" fill="#f2b134" />
      <path d="M178 145H196V156H171ZM202 145H223L231 156H202Z" fill="#cfe6f2" />
      <rect x="190" y="131" width="22" height="9" rx="2" fill="#fdfdfb" />
      <circle cx="172" cy="178" r="10" fill="#1d2233" />
      <circle cx="232" cy="178" r="10" fill="#1d2233" />
    </>
  ),
  'hoi-cho': (
    <>
      <rect width="400" height="220" fill="#e3e8f2" />
      <path d="M0 0H400V26L200 44L0 26Z" fill="#c4cee0" />
      <rect x="118" y="46" width="164" height="110" fill="#fdfdfb" />
      <rect x="118" y="46" width="164" height="26" fill="#2f8391" />
      <path d="M136 92H200M136 106H188M136 120H196" stroke="#b9c4d8" strokeWidth="6" strokeLinecap="round" />
      <path d="M216 134V112H230V134ZM236 134V98H250V134ZM256 134V86H270V134Z" fill="#f2b134" />
      <rect y="162" width="400" height="58" fill="#8391ad" />
      <rect x="0" y="158" width="400" height="8" fill="#6a7893" />
    </>
  ),
  'van-phong': (
    <>
      <rect width="400" height="220" fill="#dce6ef" />
      <rect x="126" y="24" width="148" height="100" rx="5" fill="#fdfdfb" stroke="#8391ad" strokeWidth="5" />
      <circle cx="166" cy="72" r="25" fill="#d5ddea" />
      <path d="M166 72V47A25 25 0 1 1 142 64Z" fill="#1d3fa6" />
      <path d="M206 58H256M206 74H244M206 90H250" stroke="#b9c4d8" strokeWidth="6" strokeLinecap="round" />
      <path d="M34 150V96M34 112Q14 100 18 78Q36 84 34 112Q54 98 52 74Q34 82 34 112" fill="#4f8a68" stroke="#3a6b4f" strokeWidth="3" />
      <rect y="164" width="400" height="56" fill="#b98a5e" />
      <rect y="158" width="400" height="9" fill="#946a43" />
    </>
  ),
  'khach-san': (
    <>
      <rect width="400" height="220" fill="#f1dfc6" />
      <path d="M0 0H400V20H0Z" fill="#c79a62" />
      <path d="M200 20V38" stroke="#946a43" strokeWidth="4" />
      <path d="M172 58Q200 26 228 58Z" fill="#f2b134" />
      <path d="M164 66L150 150H250L236 66Z" fill="#f8ecd2" />
      <rect x="142" y="74" width="116" height="62" rx="4" fill="#8c5a3c" />
      {[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((index) => (
        <g key={index} transform={`translate(${152 + (index % 5) * 20} ${82 + Math.floor(index / 5) * 26})`}>
          <rect width="14" height="20" rx="2" fill="#6e4329" />
          {index % 3 !== 1 && <path d="M7 5V14M4 14H10" stroke="#f2b134" strokeWidth="2.5" strokeLinecap="round" />}
        </g>
      ))}
      <rect y="164" width="400" height="56" fill="#9a5f3c" />
      <rect y="156" width="400" height="10" fill="#7b4629" />
      <path d="M190 156A13 13 0 0 1 216 156Z" fill="#f2b134" />
      <circle cx="203" cy="141" r="3" fill="#c98a1c" />
    </>
  ),
  'hieu-thuoc': (
    <>
      <rect width="400" height="220" fill="#d9efe6" />
      <rect x="118" y="20" width="164" height="124" rx="5" fill="#fdfdfb" />
      <path d="M118 80H282M118 112H282" stroke="#a9cfc0" strokeWidth="5" />
      <circle cx="200" cy="47" r="20" fill="#2f8f6b" />
      <path d="M200 35V59M188 47H212" stroke="#fdfdfb" strokeWidth="7" />
      {['#e2604a', '#f2b134', '#5b8fd0', '#7cb8a4', '#b57fc0', '#e2604a'].map((color, index) => (
        <rect key={index} x={130 + index * 24} y={62 + (index % 2) * 4} width="15" height={18 - (index % 2) * 4} rx="2" fill={color} />
      )).filter((_, index) => index < 2 || index > 3)}
      {['#7cb8a4', '#5b8fd0', '#e2604a', '#f2b134', '#5b8fd0', '#b57fc0'].map((color, index) => (
        <rect key={index} x={130 + index * 24} y={91 + (index % 3) * 3} width="17" height={19 - (index % 3) * 3} rx="2" fill={color} />
      ))}
      <rect y="164" width="400" height="56" fill="#fdfdfb" />
      <rect y="156" width="400" height="10" fill="#2f8f6b" />
    </>
  ),
  'quan-ca-phe': (
    <>
      <rect width="400" height="220" fill="#e9c9a4" />
      <rect x="126" y="22" width="148" height="104" rx="8" fill="#a9d4e8" />
      <path d="M126 100Q160 78 196 98T274 90V118Q274 126 266 126H134Q126 126 126 118Z" fill="#7fae74" />
      <circle cx="246" cy="48" r="13" fill="#fbe08a" />
      <path d="M200 22V126M126 74H274" stroke="#8c5a3c" strokeWidth="6" />
      <rect x="126" y="22" width="148" height="104" rx="8" fill="none" stroke="#8c5a3c" strokeWidth="7" />
      <path d="M112 14H288L278 34Q266 42 254 34Q242 42 230 34Q218 42 206 34Q194 42 182 34Q170 42 158 34Q146 42 134 34Q126 40 120 34Z" fill="#c8553d" />
      <rect y="168" width="400" height="52" fill="#8c5a3c" />
      <rect y="160" width="400" height="10" fill="#6e4329" />
      {[182, 214].map((x) => (
        <g key={x} transform={`translate(${x} 146)`}>
          <path d="M0 0H18V8A8 8 0 0 1 10 16H8A8 8 0 0 1 0 8Z" fill="#fdfdfb" />
          <path d="M18 3H22A4 4 0 0 1 18 11" fill="none" stroke="#fdfdfb" strokeWidth="3" />
          <path d="M6 -5Q3 -10 6 -15M12 -5Q9 -10 12 -15" fill="none" stroke="#fdfdfb" strokeWidth="2.5" strokeLinecap="round" />
        </g>
      ))}
    </>
  ),
  'san-bay': (
    <>
      <rect width="400" height="220" fill="#c9e2f2" />
      <path d="M0 128H400V160H0Z" fill="#8fa3b5" />
      <path d="M0 144H400" stroke="#fdfdfb" strokeWidth="3" strokeDasharray="18 14" />
      <ellipse cx="84" cy="34" rx="30" ry="9" fill="#fdfdfb" />
      <ellipse cx="318" cy="48" rx="34" ry="9" fill="#fdfdfb" />
      <g transform="translate(200 88) rotate(-14)">
        <path d="M-62 0Q-56 -12 -30 -12H38Q60 -12 66 0Q60 10 38 10H-40Q-58 10 -62 0Z" fill="#fdfdfb" />
        <path d="M-60 -4L-74 -32H-58L-38 -10Z" fill="#e2604a" />
        <path d="M-6 2L-34 34H-18L22 4Z" fill="#d5dfef" />
        <path d="M-30 -3H36" stroke="#5b8fd0" strokeWidth="5" strokeDasharray="5 6" />
      </g>
      <path d="M100 0V160M300 0V160" stroke="#6a7893" strokeWidth="6" />
      <rect y="0" width="400" height="9" fill="#6a7893" />
      <rect y="168" width="400" height="52" fill="#5d6d8a" />
      <rect y="160" width="400" height="10" fill="#465470" />
    </>
  ),
  // Gọi điện: hai người ở hai nơi, nên khung hình chia đôi.
  'phong-ngu': (
    <>
      <rect width="400" height="220" fill="#39477a" />
      <rect x="104" y="24" width="76" height="92" rx="7" fill="#141d42" />
      <circle cx="158" cy="48" r="11" fill="#fbe9b7" />
      <path d="M104 112V88H122V74H140V96H156V82H180V112Z" fill="#2b3a6e" />
      <path d="M127 82V88M133 82V88M165 90V96" stroke="#f2b134" strokeWidth="4" />
      <rect x="104" y="24" width="76" height="92" rx="7" fill="none" stroke="#5a6aa3" strokeWidth="6" />
      <rect y="168" width="220" height="52" fill="#2b3764" />
      <path d="M216 0H400V220H176Z" fill="#f8dfb8" />
      <path d="M186 168H400V220H176Z" fill="#d99c62" />
      <rect x="226" y="28" width="58" height="44" rx="4" fill="#fdfdfb" />
      <path d="M232 66V56L246 42L258 54L268 46L278 58V66Z" fill="#7cb8a4" />
      {lantern(352, 40, 0.8)}
      <path d="M216 -4L176 224" stroke="#fdfdfb" strokeWidth="8" />
    </>
  ),
  'can-ho': (
    <>
      <rect width="400" height="220" fill="#f3e6cf" />
      <rect x="124" y="18" width="152" height="112" fill="#a9d9ee" />
      <path d="M124 130V96H146V78H166V100H188V64H210V92H232V82H254V104H276V130Z" fill="#8fb0cb" />
      <circle cx="252" cy="42" r="14" fill="#fbe08a" />
      <path d="M200 18V130" stroke="#fdfdfb" strokeWidth="7" />
      <rect x="124" y="18" width="152" height="112" fill="none" stroke="#fdfdfb" strokeWidth="9" />
      <path d="M130 172L156 220H290L252 172Z" fill="#fbe9b7" />
      <path d="M0 168H400V172H0Z" fill="#c99a68" />
      <path d="M0 172H130L156 220H0ZM252 172H400V220H290Z" fill="#ddb283" />
      <rect x="164" y="146" width="34" height="28" fill="#c18a55" />
      <path d="M164 154H198M181 146V174" stroke="#e8c79c" strokeWidth="4" />
      <rect x="204" y="154" width="26" height="20" fill="#d29b64" />
      <path d="M204 160H230" stroke="#e8c79c" strokeWidth="4" />
    </>
  ),
  'cua-nha': (
    <>
      <rect width="400" height="220" fill="#cfd9d0" />
      <rect x="142" y="16" width="116" height="152" fill="#8c3f2e" />
      <rect x="150" y="24" width="100" height="144" fill="#b5523b" />
      <rect x="162" y="38" width="32" height="48" rx="3" fill="#9c4532" />
      <rect x="206" y="38" width="32" height="48" rx="3" fill="#9c4532" />
      <rect x="162" y="100" width="32" height="54" rx="3" fill="#9c4532" />
      <rect x="206" y="100" width="32" height="54" rx="3" fill="#9c4532" />
      <circle cx="243" cy="96" r="5" fill="#f2b134" />
      <path d="M200 40L222 62L200 84L178 62Z" fill="#d8402c" stroke="#f2b134" strokeWidth="3" />
      <rect x="272" y="66" width="20" height="30" rx="4" fill="#fdfdfb" />
      <circle cx="282" cy="81" r="5" fill="#5b8fd0" />
      <rect x="98" y="58" width="34" height="22" rx="3" fill="#fdfdfb" />
      <path d="M106 65H124M106 72H118" stroke="#6a7893" strokeWidth="3" />
      <rect y="168" width="400" height="52" fill="#9aa79c" />
      <path d="M146 176H254L268 194H132Z" fill="#6f7f73" />
    </>
  ),
  'phong-khach': (
    <>
      <rect width="400" height="220" fill="#f8dfb8" />
      {lantern(112, 40, 0.8)}
      {lantern(288, 40, 0.8)}
      <rect x="148" y="18" width="104" height="74" rx="4" fill="#8f3f26" />
      <rect x="155" y="25" width="90" height="60" fill="#e9f1ee" />
      <path d="M155 85V68L178 46L196 64L216 40L245 70V85Z" fill="#7cb8a4" />
      <circle cx="226" cy="38" r="7" fill="#e2604a" />
      <ellipse cx="200" cy="176" rx="150" ry="24" fill="#8f3f26" />
      <ellipse cx="200" cy="170" rx="150" ry="24" fill="#b5593a" />
      <ellipse cx="164" cy="166" rx="24" ry="8" fill="#fdfdfb" />
      <path d="M146 164Q164 146 182 164Z" fill="#e2a04a" />
      <ellipse cx="236" cy="166" rx="24" ry="8" fill="#fdfdfb" />
      <path d="M218 164Q236 148 254 164Z" fill="#6da27c" />
      <path d="M188 150H214V158A8 8 0 0 1 206 166H196A8 8 0 0 1 188 158Z" fill="#fdfdfb" />
      <path d="M196 144Q192 138 196 132M206 144Q202 138 206 132" fill="none" stroke="#fdfdfb" strokeWidth="3" strokeLinecap="round" />
      <rect y="196" width="400" height="24" fill="#d99c62" />
    </>
  ),
  'ga-tau': (
    <>
      <rect width="400" height="220" fill="#dbe5ee" />
      <path d="M0 0H400V30Q200 62 0 30Z" fill="#8391ad" />
      <path d="M60 36V150M340 36V150M200 46V84" stroke="#a9b6cb" strokeWidth="7" />
      <rect x="152" y="58" width="96" height="30" rx="4" fill="#1d2233" />
      <path d="M162 68H198M162 78H188M210 68H238M210 78H230" stroke="#f2b134" strokeWidth="4" strokeLinecap="round" />
      <path d="M118 148V122Q118 104 140 104H400V148Z" fill="#fdfdfb" />
      <path d="M118 148V132H400V138H124Z" fill="#5b8fd0" />
      <path d="M126 122Q128 111 144 111H162V124H126Z" fill="#33415f" />
      {[176, 202, 228, 254, 280].map((x) => (
        <rect key={x} x={x} y="112" width="17" height="12" rx="3" fill="#33415f" />
      ))}
      <rect y="148" width="400" height="12" fill="#465470" />
      <rect y="160" width="400" height="60" fill="#c8cfda" />
      <path d="M0 168H400" stroke="#f2b134" strokeWidth="5" />
    </>
  ),
  'nha-xuong': (
    <>
      <rect width="400" height="220" fill="#e6ddcc" />
      <path d="M0 0H400V22H0Z" fill="#a08a6a" />
      <path d="M120 22V44M280 22V44" stroke="#7d6a4e" strokeWidth="4" />
      <path d="M102 58Q120 34 138 58ZM262 58Q280 34 298 58Z" fill="#2f8391" />
      <g transform="translate(0 -12)">
        <path d="M100 66H300M100 98H300" stroke="#8c6b45" strokeWidth="6" />
        {[108, 140, 172, 204, 236, 268].map((x, index) => (
          <g key={x}>
            <rect x={x} y={index % 2 ? 78 : 72} width="24" height={index % 2 ? 17 : 23} rx="2" fill={index % 3 ? '#d9a867' : '#e6bf83'} />
            <rect x={x} y={index % 2 ? 104 : 110} width="24" height={index % 2 ? 24 : 18} rx="2" fill={index % 3 ? '#e6bf83' : '#c99652'} />
          </g>
        ))}
        <path d="M100 131H300" stroke="#8c6b45" strokeWidth="6" />
      </g>
      <rect y="166" width="400" height="54" fill="#a9784a" />
      <rect y="158" width="400" height="10" fill="#85592f" />
      <path d="M176 140H224V160H176Z" fill="#b9c76f" />
      <path d="M172 132H228V142H172Z" fill="#8fa34a" />
      <path d="M184 142V160M196 142V160M208 142V160" stroke="#8fa34a" strokeWidth="2.5" />
    </>
  ),
  'phong-hop': (
    <>
      <rect width="400" height="220" fill="#e4e0ea" />
      <rect x="118" y="18" width="164" height="100" rx="4" fill="#bcdcec" />
      <path d="M118 118V88H140V70H162V94H184V60H208V90H232V76H254V98H282V118Z" fill="#7f97b8" />
      <path d="M172 18V118M228 18V118" stroke="#fdfdfb" strokeWidth="6" />
      <rect x="118" y="18" width="164" height="100" rx="4" fill="none" stroke="#fdfdfb" strokeWidth="8" />
      <path d="M40 156V118M40 128Q22 116 26 96Q42 102 40 128Q58 112 56 92Q40 100 40 128" fill="#4f8a68" stroke="#3a6b4f" strokeWidth="3" />
      <path d="M0 176Q200 134 400 176V220H0Z" fill="#7b5236" />
      <path d="M0 184Q200 142 400 184V220H0Z" fill="#96673f" />
      <path d="M170 172L206 168L214 188L176 192Z" fill="#fdfdfb" />
      <path d="M179 176L202 174M181 182L205 179" stroke="#8391ad" strokeWidth="2.5" strokeLinecap="round" />
      <path d="M216 178L236 166" stroke="#1d3fa6" strokeWidth="4" strokeLinecap="round" />
    </>
  ),
  'tien-loi': (
    <>
      <rect width="400" height="220" fill="#e9f3f7" />
      <rect width="400" height="26" fill="#2f8f6b" />
      <path d="M0 26H400" stroke="#f2b134" strokeWidth="7" />
      <rect x="112" y="46" width="176" height="104" rx="4" fill="#fdfdfb" />
      <path d="M112 80H288M112 114H288" stroke="#b9cfd8" strokeWidth="5" />
      {['#e2604a', '#f2b134', '#5b8fd0', '#7cb8a4', '#b57fc0', '#f2b134'].map((color, index) => (
        <rect key={index} x={122 + index * 27} y={56} width="18" height="22" rx="3" fill={color} />
      ))}
      {['#5b8fd0', '#7cb8a4', '#e2604a', '#b57fc0', '#f2b134', '#5b8fd0'].map((color, index) => (
        <path key={index} d={`M${124 + index * 27} 111V96L${128 + index * 27} 89H${134 + index * 27}L${138 + index * 27} 96V111Z`} fill={color} />
      ))}
      <rect y="164" width="400" height="56" fill="#f7e3c4" />
      <rect y="156" width="400" height="10" fill="#c98f52" />
      <path d="M176 156V122H224V156Z" fill="#33415f" />
      <rect x="182" y="128" width="36" height="20" rx="2" fill="#bfe3f3" />
    </>
  ),
  'tiem-ao': (
    <>
      <rect width="400" height="220" fill="#f6e4e1" />
      <rect y="172" width="400" height="48" fill="#cf9f7f" />
      <path d="M96 44H304" stroke="#6b5a72" strokeWidth="5" strokeLinecap="round" />
      <path d="M108 44V172M292 44V172" stroke="#6b5a72" strokeWidth="5" />
      {[['#5b8fd0', 142], ['#f2b134', 200], ['#7cb8a4', 258]].map(([color, x]) => (
        <g key={color} transform={`translate(${x} 44)`}>
          <path d="M0 0V10M-14 18L0 10L14 18" fill="none" stroke="#6b5a72" strokeWidth="3" />
          <path d="M-12 16L-28 30L-19 42L-14 38V78H14V38L19 42L28 30L12 16Q0 26 -12 16Z" fill={String(color)} />
        </g>
      ))}
      <rect x="158" y="146" width="84" height="30" rx="4" fill="#fdfdfb" />
      <path d="M158 160H242" stroke="#e2604a" strokeWidth="5" />
    </>
  ),
  'tiem-toc': (
    <>
      <rect width="400" height="220" fill="#dcebe8" />
      <rect y="172" width="400" height="48" fill="#a9b8bd" />
      <rect x="138" y="24" width="124" height="104" rx="52" fill="#fdfdfb" stroke="#c98f52" strokeWidth="7" />
      <path d="M166 96L214 46M186 106L236 56" stroke="#dbeaf0" strokeWidth="8" strokeLinecap="round" />
      <rect x="118" y="134" width="164" height="12" rx="4" fill="#c98f52" />
      <path d="M150 134V112H162V134ZM232 134V118H250V134Z" fill="#e2604a" />
      <path d="M214 134V108L219 102L224 108V134Z" fill="#5b8fd0" />
      <rect x="96" y="30" width="18" height="70" rx="9" fill="#fdfdfb" />
      <path d="M96 52L114 40M96 72L114 60M96 92L114 80" stroke="#d8402c" strokeWidth="6" />
      <path d="M96 62L114 50M96 82L114 70" stroke="#3c6ea8" strokeWidth="5" />
      <path d="M172 172V156Q172 150 178 150H222Q228 150 228 156V172Z" fill="#33415f" />
    </>
  ),
  'ngan-hang': (
    <>
      <rect width="400" height="220" fill="#e4e8f3" />
      <rect y="24" width="400" height="30" fill="#24365f" />
      <circle cx="200" cy="39" r="22" fill="#f2b134" />
      <circle cx="200" cy="39" r="22" fill="none" stroke="#c98f52" strokeWidth="4" />
      <rect x="193" y="32" width="14" height="14" fill="#24365f" />
      <rect x="104" y="72" width="192" height="80" rx="4" fill="#cfe6f0" />
      <path d="M168 72V152M232 72V152" stroke="#8fa3c4" strokeWidth="6" />
      <path d="M118 140L150 84M184 140L216 84M246 140L278 84" stroke="#e6f3f8" strokeWidth="7" strokeLinecap="round" />
      {[136, 200, 264].map((x) => (
        <path key={x} d={`M${x - 14} 152Q${x} 138 ${x + 14} 152Z`} fill="#8fa3c4" />
      ))}
      <rect y="164" width="400" height="56" fill="#8b5e3c" />
      <rect y="152" width="400" height="13" fill="#c98f52" />
    </>
  ),
  'bo-song': (
    <>
      <rect width="400" height="220" fill="#2b2f63" />
      <path d="M0 70Q200 40 400 70V130H0Z" fill="#53407c" />
      <circle cx="96" cy="34" r="11" fill="#fbe9b7" />
      <path d="M0 134V104H28V90H52V110H84V82H112V134ZM400 134V96H372V80H346V108H318V88H290V134Z" fill="#1b2048" />
      <path d="M112 134V100H138V74H160V134ZM240 134V60L254 46L268 60V134Z" fill="#232a5c" />
      <path d="M200 26V134" stroke="#c0598a" strokeWidth="6" />
      <circle cx="200" cy="62" r="11" fill="#e07aa6" />
      <circle cx="200" cy="106" r="16" fill="#e07aa6" />
      <path d="M190 134L200 104L210 134" fill="none" stroke="#c0598a" strokeWidth="5" />
      {windows(120, 106, 2, 1, '#fbe08a')}
      {windows(144, 82, 1, 2, '#fbe08a')}
      {windows(249, 70, 1, 3, '#fbe08a')}
      {windows(90, 90, 1, 2, '#f2b134')}
      {windows(352, 88, 1, 2, '#f2b134')}
      <rect y="134" width="400" height="34" fill="#34498a" />
      <path d="M186 142H214M176 150H222M190 158H210" stroke="#e07aa6" strokeWidth="3" strokeLinecap="round" />
      <path d="M246 142H266M94 146H118M300 150H330" stroke="#fbe08a" strokeWidth="3" strokeLinecap="round" />
      <rect y="176" width="400" height="44" fill="#6b5a72" />
      <path d="M0 164H400" stroke="#cfc4d6" strokeWidth="6" />
      {[20, 80, 140, 200, 260, 320, 380].map((x) => (
        <path key={x} d={`M${x} 164V184`} stroke="#cfc4d6" strokeWidth="5" />
      ))}
    </>
  ),
}

/** Những nơi Minh tới vì công việc thì mặc sơ mi. */
const WORK_PLACES: ReadonlySet<Place> = new Set(['hoi-cho', 'van-phong', 'nha-xuong', 'phong-hop'])

export const minhAt = (place: Place): CharacterId =>
  WORK_PLACES.has(place) ? 'minh-di-lam' : 'minh'

type Props = {
  place: Place
  partner: Partner
  minhMood?: Mood
  partnerMood?: Mood
  /** Ẩn nhân vật đối thoại, để dành cho màn sau. */
  isAlone?: boolean
  className?: string
}

export function Scene({ place, partner, minhMood = 'vui', partnerMood = 'vui', isAlone = false, className = '' }: Props) {
  return (
    <svg viewBox="0 0 400 220" preserveAspectRatio="xMidYMax slice" className={`block w-full ${className}`} aria-hidden="true">
      {PLACES[place]}
      <g transform="translate(18 66) scale(0.72)">
        <g className="bob">
          <CharacterArt id={minhAt(place)} mood={minhMood} />
        </g>
      </g>
      {!isAlone && (
        <g transform="translate(382 66) scale(-0.72 0.72)">
          <g className="bob bob-late">
            <CharacterArt id={partner} mood={partnerMood} />
          </g>
        </g>
      )}
    </svg>
  )
}
