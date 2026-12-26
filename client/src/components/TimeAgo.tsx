import { formatTime } from '../formatTime'

export function TimeAgo({ date }: { date: Date }) {
  return <time dateTime={date.toISOString()} className="text-sm text-muted">{formatTime(date)}</time>
}
