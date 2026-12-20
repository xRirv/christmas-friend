import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useApi } from '../api'
import { formatDate, formatInr } from '../format'
import { ErrorNote, Loading } from './ui'

/** Moves focus to the name when it appears, so screen readers announce it. */
const focusOnMount = (element: HTMLElement | null) => element?.focus()

/** Stays closed until pressed, so nobody learns your match by glancing at your screen. */
export function RevealCard({ groupId }: { groupId: string }) {
  const api = useApi()
  const [open, setOpen] = useState(false)
  const assignment = useQuery({ queryKey: ['assignment', groupId], queryFn: () => api.getAssignment(groupId) })

  if (assignment.isPending) return <Loading>Getting your match…</Loading>
  if (assignment.error) return <ErrorNote error={assignment.error} />
  if (!open) {
    return (
      <section className="reveal">
        <h2>You’re gifting</h2>
        <span className="reveal-cover" aria-hidden="true" />
        <p>Only you can uncover this name. Make sure nobody’s looking at your screen.</p>
        <button type="button" className="light" onClick={() => setOpen(true)}>Reveal my match</button>
      </section>
    )
  }
  const { receiverDisplayName, receiverWishlist, budgetInr, exchangeDate } = assignment.data
  return (
    <section className="reveal" aria-label="Your match">
      <p className="reveal-lead">You’re gifting</p>
      <h2 className="reveal-name" tabIndex={-1} ref={focusOnMount}>{receiverDisplayName}</h2>
      <h3>Their wishlist</h3>
      <p className="reveal-wishlist">{receiverWishlist || 'Nothing here yet. They can still add to it, so check back.'}</p>
      <p>Spend up to {formatInr(budgetInr)} and bring it on {formatDate(exchangeDate)}.</p>
      <button type="button" className="light" onClick={() => setOpen(false)}>Hide</button>
    </section>
  )
}
