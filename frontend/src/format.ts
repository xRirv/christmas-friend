import type { Group } from './types'

export const formatInr = (amount: number) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(amount)

export const formatDate = (isoDate: string) =>
  new Intl.DateTimeFormat('en-IN', { weekday: 'short', day: 'numeric', month: 'long', timeZone: 'UTC' }).format(
    new Date(`${isoDate}T00:00:00Z`),
  )

/** Today in India as yyyy-mm-dd, matching the server's rule. */
export const todayInIndia = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date())

export const inviteMessage = (group: Pick<Group, 'name' | 'joinCode' | 'budgetInr' | 'exchangeDate'>) =>
  `Join our Christmas Friend gift exchange "${group.name}"!\n` +
  `Budget: ${formatInr(group.budgetInr)}. Exchange: ${formatDate(group.exchangeDate)}.\n` +
  `Code: ${group.joinCode}\n${window.location.origin}/join?code=${group.joinCode}`

/** The date split for a calendar tile, e.g. { day: '24', month: 'Dec' }. */
export function dateParts(isoDate: string) {
  const date = new Date(`${isoDate}T00:00:00Z`)
  const part = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat('en-IN', { ...options, timeZone: 'UTC' }).format(date)
  return { day: part({ day: 'numeric' }), month: part({ month: 'short' }) }
}

export function countdown(isoDate: string): string {
  const days = Math.round((Date.parse(isoDate) - Date.parse(todayInIndia())) / 86_400_000)
  if (days < 0) return 'Exchange complete'
  if (days === 0) return 'Today'
  return days === 1 ? 'Tomorrow' : `In ${days} days`
}
