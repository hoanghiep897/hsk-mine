import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { useLearner } from '../../app/learner'
import { dueCards, nextReviewAt, REVIEW_ROUND } from '../../core/srs/scheduler'
import { whenLabel } from '../../core/progress/whenLabel'
import { ButtonLink } from '../../ui/Button'
import { Icon, type IconName } from '../../ui/icons'
import { TabPage } from '../../ui/Shell'
import { learnedPhrases } from '../shared/learned'
import { GAMES, lockedUntil, type Game } from './games'

type RowProps = { to: string; icon: IconName; title: string; detail: string; news?: string | null; isLocked?: boolean }

function PracticeRow({ to, icon, title, detail, news, isLocked = false }: RowProps) {
  return (
    <li>
      <Link to={to} className={`flex min-h-20 items-center gap-4 rounded-2xl px-4 py-3 transition-transform active:scale-[0.98] ${isLocked ? 'bg-sunken' : 'bg-surface'}`}>
        <span className={`grid size-[min(3rem,16vw)] shrink-0 place-items-center rounded-full bg-sunken ${isLocked ? 'text-muted' : 'text-brand'}`}>
          <Icon name={icon} />
        </span>
        <span className="flex-1">
          <span className={`block text-xl font-bold ${isLocked ? 'text-muted' : ''}`}>{title}</span>
          <span className="block text-base text-muted">{detail}</span>
          {news && <span className="block text-base font-medium text-brand">{news}</span>}
        </span>
        <Icon name="next" className="size-5 text-muted" />
      </Link>
    </li>
  )
}

function GameGroup({ title, skill, children }: { title: string; skill: Game['skill']; children?: ReactNode }) {
  const { cards, settings } = useLearner()
  const learned = learnedPhrases(cards)
  const rows = GAMES.filter((game) => game.skill === skill).map((game) => ({ game, opensAt: lockedUntil(game, learned) }))
  return (
    <section className="mt-6">
      <h2 className="text-xl font-bold">{title}</h2>
      <ul className="mt-3 space-y-3">
        {rows.filter(({ opensAt }) => opensAt === null).map(({ game: { to, icon, title: name, detail, news } }) => (
          <PracticeRow key={to} to={to} icon={icon} title={name} detail={detail} news={news?.(learned, settings)} />
        ))}
        {children}
        {rows.filter(({ opensAt }) => opensAt !== null).map(({ game: { to, icon, title: name }, opensAt }) => (
          <PracticeRow key={to} to={to} icon={icon} title={name} detail={`Mở khi học xong tập ${opensAt}`} isLocked />
        ))}
      </ul>
    </section>
  )
}

export function PracticePage() {
  const { cards } = useLearner()
  const due = dueCards(cards, new Date()).length
  const upcoming = nextReviewAt(cards)
  return (
    <TabPage>
      <h1 className="text-4xl font-bold">Luyện tập</h1>
      <section className="mt-5 rounded-3xl bg-brand p-5 text-on-brand">
        <h2 className="text-2xl font-bold">{due > 0 ? `${due} thẻ cần ôn` : 'Chưa có thẻ cần ôn'}</h2>
        <p className="mt-1">{reviewDetail(cards.length, due, upcoming)}</p>
        {due > 0 && (
          <ButtonLink to="/on-tap" className="mt-4 w-full bg-on-brand! text-brand!">
            Ôn ngay
          </ButtonLink>
        )}
      </section>
      <GameGroup title="Luyện nói" skill="noi" />
      <GameGroup title="Luyện nghe" skill="nghe">
        <PracticeRow to="/nghe-lien-tuc" icon="play" title="Nghe liên tục" detail="Rảnh tay nghe hoặc tập nói, không cần nhìn màn hình" />
      </GameGroup>
      <section className="mt-6">
        <h2 className="text-xl font-bold">Tra cứu</h2>
        <ul className="mt-3">
          <PracticeRow to="/phien-am" icon="letters" title="Cách đọc phiên âm" detail="q, c, zh, x… đọc thế nào cho khỏi sai" />
        </ul>
      </section>
    </TabPage>
  )
}

function reviewDetail(total: number, due: number, upcoming: Date | undefined): string {
  if (due > REVIEW_ROUND) return `Mỗi lượt chỉ ${REVIEW_ROUND} thẻ, vài phút là xong. Cứ ôn dần.`
  if (due > 0) return 'Mỗi thẻ mất vài giây. Ôn đúng lúc thì nhớ lâu.'
  if (total === 0 || !upcoming) return 'Học xong chặng đầu tiên thì thẻ sẽ xuất hiện ở đây.'
  return `Thẻ tiếp theo tới hạn ${whenLabel(upcoming, new Date())}.`
}
