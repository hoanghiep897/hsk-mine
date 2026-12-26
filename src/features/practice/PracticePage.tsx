import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { useLearner } from '../../app/learner'
import { dueCards, REVIEW_ROUND } from '../../core/srs/scheduler'
import { ButtonLink } from '../../ui/Button'
import { Icon, type IconName } from '../../ui/icons'
import { TabPage } from '../../ui/Shell'
import { GAMES, type Game } from './games'

function PracticeRow({ to, icon, title, detail }: { to: string; icon: IconName; title: string; detail: ReactNode }) {
  return (
    <li>
      <Link to={to} className="flex min-h-20 items-center gap-4 rounded-2xl bg-surface px-4 py-3 transition-transform active:scale-[0.98]">
        <span className="grid size-12 place-items-center rounded-full bg-sunken text-brand">
          <Icon name={icon} />
        </span>
        <span className="flex-1">
          <span className="block text-xl font-bold">{title}</span>
          <span className="text-base text-muted">{detail}</span>
        </span>
        <Icon name="next" className="size-5 text-muted" />
      </Link>
    </li>
  )
}

function GameGroup({ title, skill, children }: { title: string; skill: Game['skill']; children?: ReactNode }) {
  const { settings } = useLearner()
  return (
    <section className="mt-6">
      <h2 className="text-xl font-bold">{title}</h2>
      <ul className="mt-3 space-y-3">
        {GAMES.filter((game) => game.skill === skill).map(({ to, icon, title: name, detail }) => (
          <PracticeRow key={to} to={to} icon={icon} title={name} detail={to === '/thu-thach' ? sprintDetail(settings.bestSprint, detail) : detail} />
        ))}
        {children}
      </ul>
    </section>
  )
}

export function PracticePage() {
  const { cards } = useLearner()
  const due = dueCards(cards, new Date()).length
  const upcoming = cards.map((card) => card.due).toSorted()[0]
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
        <PracticeRow to="/nghe-lien-tuc" icon="play" title="Nghe liên tục" detail="App tự đọc các câu đã học, rảnh tay mà nghe" />
        <PracticeRow to="/luyen-thanh" icon="tone" title="Luyện thanh và âm khó" detail="Bốn thanh, z / zh, c / ch, s / sh, j / q / x" />
      </GameGroup>
    </TabPage>
  )
}

const sprintDetail = (best: number, detail: string) => (best > 0 ? `Kỷ lục: ${best} câu. Phá được không?` : detail)

function reviewDetail(total: number, due: number, upcoming: string | undefined): string {
  if (due > REVIEW_ROUND) return `Mỗi lượt chỉ ${REVIEW_ROUND} thẻ, vài phút là xong. Cứ ôn dần.`
  if (due > 0) return 'Mỗi thẻ mất vài giây. Ôn đúng lúc thì nhớ lâu.'
  if (total === 0 || !upcoming) return 'Học xong chặng đầu tiên thì thẻ sẽ xuất hiện ở đây.'
  const when = new Date(upcoming).toLocaleString('vi-VN', { weekday: 'long', hour: '2-digit', minute: '2-digit' })
  return `Thẻ tiếp theo tới hạn: ${when}.`
}
