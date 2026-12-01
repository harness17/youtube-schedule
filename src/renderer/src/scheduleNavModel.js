const TZ = 'Asia/Tokyo'

export function getDateKey(isoString) {
  if (!isoString) return '時刻未取得'
  const d = new Date(isoString)
  return d.toLocaleDateString('ja-JP', {
    timeZone: TZ,
    month: 'long',
    day: 'numeric',
    weekday: 'short'
  })
}

export function toAnchorId(label) {
  return 'section-' + label.replace(/\s/g, '-')
}

function isPickupItem(item, pinnedChannelIds) {
  return Boolean(item.isFavorite || item.isNotify || pinnedChannelIds.has(item.channelId))
}

export function filterPickup(items, pinnedChannelIds, pickupOnly) {
  return pickupOnly ? items.filter((item) => isPickupItem(item, pinnedChannelIds)) : items
}

// 日付ナビはヘッダー（App.jsx）側に描画するため、本文（ScheduleList）と同じ絞り込み・同じアンカー ID で項目を作る
export function getScheduleNavItems({
  live = [],
  upcoming = [],
  pinnedChannelIds = new Set(),
  pickupOnly = false
}) {
  const displayLive = filterPickup(live, pinnedChannelIds, pickupOnly)
  const displayUpcoming = filterPickup(upcoming, pinnedChannelIds, pickupOnly)
  const scheduled = displayUpcoming.filter((item) => item.scheduledStartTime)
  const hasFeed = displayUpcoming.some((item) => !item.scheduledStartTime)
  const dateLabels = [...new Set(scheduled.map((item) => getDateKey(item.scheduledStartTime)))]

  return [
    ...(displayLive.length > 0
      ? [{ label: 'ライブ配信中', id: 'section-live', isLive: true }]
      : []),
    ...dateLabels.map((label) => ({ label, id: toAnchorId(label), isLive: false })),
    ...(hasFeed ? [{ label: '時刻未取得', id: 'section-feed', isLive: false }] : [])
  ]
}
