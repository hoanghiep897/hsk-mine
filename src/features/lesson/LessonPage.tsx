import { Link } from 'react-router'
import { useLearner } from '../../app/learner'
import { findEpisode } from '../../core/content/loadContent'
import type { Episode, Lesson } from '../../core/content/schema'
import { doneParts, extraParts, nextPathPart, PATH_PARTS, type PathPart } from '../../core/progress/progress'
import { BackLink } from '../../ui/BackLink'
import { Avatar } from '../../ui/Character'
import { Icon } from '../../ui/icons'
import { Scene } from '../../ui/Scene'
import { TabPage } from '../../ui/Shell'
import { EXTRA_INFO, extraPath, pathPartPath, pathPartTitle } from '../shared/lessonParts'

type NodeState = 'xong' | 'tiep' | 'sau'

function nodeDetail(episode: Episode, part: PathPart, lesson: Lesson, isDone: boolean): string {
  if (part === 'hoi-thoai') return lesson.dialogue.title
  return `${episode.legs[PATH_PARTS.indexOf(part)].phrases.length} ${isDone ? 'câu đã học' : 'câu mới'}`
}

function PathNode({ lesson, episode, part, state }: { lesson: Lesson; episode: Episode; part: PathPart; state: NodeState }) {
  const isNext = state === 'tiep'
  return (
    <li className="relative pb-3 pl-[min(4rem,20vw)] last:pb-0 not-last:before:absolute not-last:before:top-12 not-last:before:bottom-0 not-last:before:left-[min(1.4rem,7vw)] not-last:before:w-1 not-last:before:rounded-full not-last:before:bg-line">
      <span
        className={`absolute top-3 left-0 grid size-[min(3rem,15vw)] place-items-center rounded-full text-lg font-bold ${
          state === 'xong' ? 'bg-good-bg text-good' : isNext ? 'bg-brand text-on-brand' : 'bg-sunken text-muted'
        }`}
      >
        {state === 'xong' ? <Icon name="check" /> : part === 'hoi-thoai' ? <Avatar id={episode.partner} className="size-full" /> : PATH_PARTS.indexOf(part) + 1}
      </span>
      <Link
        to={pathPartPath(lesson.id, part)}
        className={`flex min-h-18 items-center gap-[min(0.75rem,3vw)] rounded-2xl px-[min(1rem,5vw)] py-3 transition-transform active:scale-[0.98] ${isNext ? 'bg-brand text-on-brand' : 'bg-surface'}`}
      >
        {/* Phóng chữ to thì "Học lại" xuống dòng dưới, còn hình và lề không to theo để chừa chỗ cho chữ. */}
        <span className="flex min-w-0 flex-1 flex-wrap items-center gap-x-3">
          <span className="grow basis-20">
            <span className="block text-xl leading-tight font-bold">{pathPartTitle(episode, part)}</span>
            <span className={`text-base ${isNext ? '' : 'text-muted'}`}>{nodeDetail(episode, part, lesson, state === 'xong')}</span>
          </span>
          <span className="text-base font-bold whitespace-nowrap">{state === 'xong' ? 'Học lại' : isNext ? 'Học' : ''}</span>
        </span>
        <Icon name="next" className="size-[min(1.25rem,5vw)] shrink-0" />
      </Link>
    </li>
  )
}

export function LessonPage({ lesson }: { lesson: Lesson }) {
  const { lessons } = useLearner()
  const episode = findEpisode(lesson.id)
  const done = doneParts(lessons, lesson.id)
  const next = nextPathPart(lesson.id, lessons)
  const stateOf = (part: PathPart): NodeState => (done.includes(part) ? 'xong' : part === next ? 'tiep' : 'sau')
  return (
    <TabPage>
      <BackLink to="/">Trang chủ</BackLink>
      <Scene place={episode.place} partner={episode.partner} className="aspect-[400/220] rounded-3xl sideways:hidden" />
      <p className="mt-4 text-muted">
        Tập {lesson.order}: {lesson.title}
      </p>
      <h1 className="text-4xl font-bold">{episode.title}</h1>
      <p className="mt-2 text-xl">{lesson.goal}</p>
      <ol className="mt-6">
        {PATH_PARTS.map((part) => (
          <PathNode key={part} lesson={lesson} episode={episode} part={part} state={stateOf(part)} />
        ))}
      </ol>
      <h2 className="mt-8 text-xl font-bold">Luyện thêm</h2>
      <p className="text-base text-muted">Không bắt buộc. Dành cho lúc bạn muốn tập kỹ hơn.</p>
      <ul className="mt-3 border-b border-line">
        {extraParts(lesson).map((part) => (
          <li key={part} className="border-t border-line">
            <Link to={extraPath(lesson.id, part)} className="flex min-h-16 items-center gap-4 py-2">
              <span className="flex-1">
                <span className="block text-lg font-bold">{EXTRA_INFO[part].title}</span>
                <span className="text-base text-muted">{EXTRA_INFO[part].detail}</span>
              </span>
              <Icon name="next" className="size-5 text-muted" />
            </Link>
          </li>
        ))}
      </ul>
    </TabPage>
  )
}
