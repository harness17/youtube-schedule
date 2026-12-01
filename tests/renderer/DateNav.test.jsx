import { render, screen, fireEvent } from '@testing-library/react'
import { describe, it, expect, vi, afterEach } from 'vitest'
import DateNav from '../../src/renderer/components/DateNav.jsx'

const navItems = [
  { label: 'ライブ配信中', id: 'section-live', isLive: true },
  ...Array.from({ length: 7 }, (_, i) => ({
    label: `4月${13 + i}日`,
    id: `section-4月${13 + i}日`,
    isLive: false
  }))
]

// jsdom はレイアウトしないため、perRow 個ごとに折り返した状態を offsetTop で再現する
function mockWrapAfter(perRow) {
  vi.spyOn(HTMLElement.prototype, 'offsetTop', 'get').mockImplementation(function () {
    if (!this.classList?.contains('yt-nav-btn')) return 0
    const index = [...this.parentElement.children].indexOf(this)
    return Math.floor(index / perRow) * 30
  })
}

afterEach(() => vi.restoreAllMocks())

describe('DateNav', () => {
  it('ボタンが1行に収まるときは折りたたまず、トグルも表示しない', () => {
    const { container } = render(<DateNav navItems={navItems.slice(0, 3)} />)
    expect(container.querySelector('.yt-nav--collapsed')).toBeNull()
    expect(screen.queryByLabelText('すべて表示')).not.toBeInTheDocument()
  })

  it('2行目以降があるときは1行に折りたたみ、▼トグルを表示する', () => {
    mockWrapAfter(3)
    const { container } = render(<DateNav navItems={navItems} />)
    expect(container.querySelector('.yt-nav--collapsed')).not.toBeNull()
    expect(screen.getByLabelText('すべて表示')).toHaveTextContent('▼')
  })

  it('トグルで展開と折りたたみを切り替えられる', () => {
    mockWrapAfter(3)
    const { container } = render(<DateNav navItems={navItems} />)

    fireEvent.click(screen.getByLabelText('すべて表示'))
    expect(container.querySelector('.yt-nav--collapsed')).toBeNull()
    expect(screen.getByLabelText('折りたたむ')).toHaveTextContent('▲')

    fireEvent.click(screen.getByLabelText('折りたたむ'))
    expect(container.querySelector('.yt-nav--collapsed')).not.toBeNull()
  })

  it('日付ボタンを押すと同じ ID のセクションへスクロールする', () => {
    const section = document.createElement('div')
    section.id = 'section-4月14日'
    section.scrollIntoView = vi.fn()
    document.body.appendChild(section)

    render(<DateNav navItems={navItems} />)
    fireEvent.click(screen.getByText('4月14日'))

    expect(section.scrollIntoView).toHaveBeenCalledWith({ behavior: 'smooth', block: 'start' })
    section.remove()
  })
})
