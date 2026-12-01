import PropTypes from 'prop-types'
import { useState, useRef, useLayoutEffect } from 'react'

function scrollToSection(id) {
  const el = document.getElementById(id)
  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' })
}

export default function DateNav({ navItems, onJump = scrollToSection }) {
  const [expanded, setExpanded] = useState(false)
  const [multiRow, setMultiRow] = useState(false)
  const listRef = useRef(null)

  // 1個目のボタンより下に置かれたボタンがあれば折り返している（= 2行目以降がある）と判定する
  useLayoutEffect(() => {
    const el = listRef.current
    if (!el) return
    const check = () => {
      const buttons = el.querySelectorAll('.yt-nav-btn')
      if (buttons.length <= 1) {
        setMultiRow(false)
        return
      }
      const firstTop = buttons[0].offsetTop
      setMultiRow([...buttons].some((btn) => btn.offsetTop > firstTop + 2))
    }
    check()
    // jsdom（テスト環境）には ResizeObserver が無いため、無い環境では初回判定のみ行う
    if (typeof ResizeObserver === 'undefined') return
    const ro = new ResizeObserver(check)
    ro.observe(el)
    return () => ro.disconnect()
  }, [navItems])

  const collapsed = multiRow && !expanded

  return (
    <div className="yt-nav-shell">
      <nav ref={listRef} className={`yt-nav${collapsed ? ' yt-nav--collapsed' : ''}`}>
        {navItems.map(({ label, id, isLive }) => (
          <button
            key={id}
            onClick={() => onJump(id)}
            className={`yt-nav-btn${isLive ? ' yt-nav-btn--live' : ''}`}
          >
            {isLive ? '🔴 ' : ''}
            {label}
          </button>
        ))}
      </nav>
      {multiRow && (
        <button
          className="yt-nav-toggle"
          onClick={() => setExpanded((v) => !v)}
          title={expanded ? '折りたたむ' : 'すべて表示'}
          aria-label={expanded ? '折りたたむ' : 'すべて表示'}
        >
          {expanded ? '▲' : '▼'}
        </button>
      )}
    </div>
  )
}

DateNav.propTypes = {
  navItems: PropTypes.arrayOf(
    PropTypes.shape({
      label: PropTypes.string.isRequired,
      id: PropTypes.string.isRequired,
      isLive: PropTypes.bool
    })
  ).isRequired,
  onJump: PropTypes.func
}
