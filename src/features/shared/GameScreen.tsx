import type { ReactNode } from 'react'
import { ButtonLink } from '../../ui/Button'
import { Avatar, type Mood } from '../../ui/Character'
import { dropDoubleTap } from '../../ui/doubleTap'
import { TabPage } from '../../ui/Shell'

type Props = { title: string; mood: Mood; children?: ReactNode; /** Các nút bấm. */ actions: ReactNode; /** Nơi nút "Quay lại" dẫn về. */ backTo?: string }

/** Màn mở đầu và màn kết quả chung của các trò trong mục Luyện tập. */
export function GameScreen({ title, mood, children, actions, backTo = '/luyen-tap' }: Props) {
  return (
    <TabPage>
      <div className="flex min-h-[70dvh] flex-col items-center justify-center text-center sideways:flex-row sideways:gap-8">
        <Avatar id="minh" mood={mood} className="size-32 shrink-0 short:size-[72px]" />
        <div className="w-full min-w-0">
          <h1 className="mt-5 text-4xl font-bold short:mt-2 short:text-3xl sideways:mt-0">{title}</h1>
          <div className="mt-2 w-full space-y-2 text-xl short:mt-1 short:text-lg">{children}</div>
          <div data-enter onClickCapture={dropDoubleTap} className="mt-7 flex w-full flex-col gap-2 short:mt-4">
            {actions}
            <ButtonLink isExit to={backTo} variant="quiet">
              Quay lại
            </ButtonLink>
          </div>
        </div>
      </div>
    </TabPage>
  )
}

/** Lời nhận xét theo tỉ lệ đúng, dùng chung cho các trò có số câu cố định. */
export function scoreRemark(correct: number, total: number): string {
  if (correct === total) return 'Không sai câu nào!'
  if (correct >= total * 0.7) return 'Tốt lắm. Thêm một lượt nữa là quen tai.'
  return 'Chơi lại một lượt nữa, bạn sẽ thấy dễ hơn.'
}
