// @vitest-environment jsdom
import { cleanup, createEvent, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import { dropDoubleTap } from './doubleTap'

afterEach(cleanup)

function setUp() {
  const onTap = vi.fn()
  render(
    <div onClickCapture={dropDoubleTap}>
      <button onClick={onTap}>Tiếp</button>
    </div>,
  )
  const button = screen.getByRole('button')
  const tap = (at: number, x: number, y: number) => {
    const event = createEvent.click(button, { clientX: x, clientY: y })
    Object.defineProperty(event, 'timeStamp', { value: at })
    fireEvent(button, event)
  }
  return { onTap, tap }
}

test('chạm đúp cùng một chỗ chỉ tính một lần', () => {
  const { onTap, tap } = setUp()
  tap(1000, 200, 700)
  tap(1150, 203, 702)
  expect(onTap).toHaveBeenCalledTimes(1)
})

test('chạm chậm, chạm chỗ khác, hoặc bấm bằng bàn phím thì vẫn tính', () => {
  const { onTap, tap } = setUp()
  tap(5000, 200, 700)
  tap(5500, 200, 700)
  tap(5600, 60, 700)
  tap(5610, 0, 0)
  tap(5620, 0, 0)
  expect(onTap).toHaveBeenCalledTimes(5)
})
