const fullDate = new Intl.DateTimeFormat('he', { day: 'numeric', month: 'long', year: 'numeric' })

/** Hebrew has its own words for one and two (שעה, שעתיים), so the text is built here. */
function count(amount: number, one: string, two: string, many: string) {
  if (amount === 1) return one
  if (amount === 2) return two
  return `${amount} ${many}`
}

/** "לפני 12 דקות" for the last week, a date after that. */
export function formatTime(date: Date, now = Date.now()) {
  const minutes = Math.floor(Math.max(0, now - date.getTime()) / 60_000)
  const hours = Math.floor(minutes / 60)
  const days = Math.floor(hours / 24)
  if (minutes < 1) return 'עכשיו'
  if (minutes < 60) return `לפני ${count(minutes, 'דקה', 'שתי דקות', 'דקות')}`
  if (hours < 24) return `לפני ${count(hours, 'שעה', 'שעתיים', 'שעות')}`
  if (days === 1) return 'אתמול'
  if (days < 7) return `לפני ${count(days, 'יום', 'יומיים', 'ימים')}`
  return fullDate.format(date)
}

export function TimeAgo({ date }: { date: Date }) {
  return <time dateTime={date.toISOString()} className="text-sm text-muted">{formatTime(date)}</time>
}
