// @vitest-environment jsdom
import { screen } from '@testing-library/react'
import { expect, test } from 'vitest'
import { findPhrase } from '../core/content/loadContent'
import { wordTiles } from '../core/practice/leg'
import { createCards } from '../core/srs/scheduler'
import { EMPTY, openApp, setUpBrowser } from './testApp'

setUpBrowser()

const YESTERDAY = new Date(Date.now() - 86_400_000)
const speakCards = (...ids: string[]) => createCards(ids, YESTERDAY).filter(({ direction }) => direction === 'noi')
const hint = () => screen.queryByRole('button', { name: /Gợi ý từ đầu|Thêm một từ/ })

test('thẻ nói: bí thì mớm từng từ, chừa từ cuối, qua thẻ sau thì giấu lại', async () => {
  const phrases = ['l02-nghe-khong-hieu', 'l02-noi-lai'].map((id) => findPhrase(id)!)
  const { user } = openApp('/on-tap', { ...EMPTY, cards: speakCards(...phrases.map(({ id }) => id)) })
  const tiles = wordTiles(phrases.find(({ meaning }) => screen.queryByText(meaning))!.pinyin)
  for (let count = 1; count < tiles.length; count++) {
    await user.click(hint()!)
    expect(screen.getByText(`${tiles.slice(0, count).join(' ')} …`)).toBeTruthy()
  }
  expect(hint()).toBeNull()
  await user.click(screen.getByRole('button', { name: 'Xem đáp án' }))
  await user.click(screen.getByRole('button', { name: /^Nhớ/ }))
  expect(screen.queryByText(/…$/)).toBeNull()
  expect(hint()).not.toBeNull()
})

test('thẻ nghe không có gợi ý', () => {
  openApp('/on-tap', { ...EMPTY, cards: createCards(['l02-nghe-khong-hieu'], YESTERDAY).filter(({ direction }) => direction === 'nghe') })
  expect(hint()).toBeNull()
})
