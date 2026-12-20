import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useApi } from '../api'
import { formatDate, formatInr } from '../format'
import { Icon } from './Icon'
import { ErrorNote, Loading } from './ui'

/** Moves focus to the name when it appears, so screen readers announce it. */
const focusOnMount = (element: HTMLElement | null) => element?.focus()

/** Stays closed until pressed, so nobody learns your match by glancing at your screen. */
export function RevealCard({ groupId }: { groupId: string }) {
  const api = useApi()
  const [open, setOpen] = useState(false)
  const assignment = useQuery({ queryKey: ['assignment', groupId], queryFn: () => api.getAssignment(groupId) })

  if (assignment.isPending) return <section className="card"><Loading>Getting your match…</Loading></section>
  if (assignment.error) return <ErrorNote error={assignment.error} />
  if (!open) {
    return (
      <section className="reveal reveal-closed">
        <span className="reveal-mark"><Icon name="gift" size={30} /></span>
        <h2>Your match is ready</h2>
        <p>Only you can see this. Check nobody’s looking over your shoulder.</p>
        <button type="button" className="light" onClick={() => setOpen(true)}>Reveal my match</button>
      </section>
    )
  }
  const { receiverDisplayName, receiverWishlist, budgetInr, exchangeDate } = assignment.data
  return (
    <section className="reveal reveal-open" aria-label="Your match">
      <p className="reveal-lead">You’re gifting</p>
      <h2 className="reveal-name" tabIndex={-1} ref={focusOnMount}>{receiverDisplayName}</h2>
      <div className="reveal-wishlist">
        <h3>Their wishlist</h3>
        <p>{receiverWishlist || 'Nothing here yet. They can still add to it, so check back.'}</p>
      </div>
      <div className="reveal-foot">
        <span><Icon name="wallet" />Up to {formatInr(budgetInr)}</span>
        <span><Icon name="calendar" />{formatDate(exchangeDate)}</span>
        <button type="button" onClick={() => setOpen(false)}><Icon name="eyeOff" />Hide</button>
      </div>
    </section>
  )
}
