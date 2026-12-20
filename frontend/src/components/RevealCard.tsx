import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { useApi } from '../api'
import { formatDate, formatInr } from '../format'
import { giftIdeas } from '../giftIdeas'
import { Shatter } from './Celebration'
import { PixelArt } from './PixelArt'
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
        <PixelArt name="gift" size={5} className="reveal-art" />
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
      <PixelArt name="cane" size={5} className="reveal-art" />
      <p className="reveal-lead">You’re gifting</p>
      <div className="reveal-stage">
        <h2 className="reveal-name" tabIndex={-1} ref={focusOnMount}>{receiverDisplayName}</h2>
        <Shatter />
      </div>
      <h3>Their wishlist</h3>
      <p className="reveal-wishlist">{receiverWishlist || 'Nothing here yet. They can still add to it, so check back.'}</p>
      <GiftIdeas wishlist={receiverWishlist} budgetInr={budgetInr} />
      <p>Spend up to {formatInr(budgetInr)} and bring it on {formatDate(exchangeDate)}.</p>
      <button type="button" className="light" onClick={() => setOpen(false)}>Hide</button>
    </section>
  )
}

function GiftIdeas({ wishlist, budgetInr }: { wishlist: string; budgetInr: number }) {
  const { basedOn, ideas } = giftIdeas(wishlist, budgetInr)
  if (ideas.length === 0) return null
  return (
    <div className="ideas">
      <h3>Gift ideas</h3>
      <p>{basedOn.length > 0
        ? `Because they mentioned ${new Intl.ListFormat('en-IN').format(basedOn)}.`
        : 'Their wishlist doesn’t point to anything specific, so here are some easy ones to like.'}</p>
      <ul>
        {ideas.map((idea) => (
          <li key={idea}>
            <a href={`https://www.amazon.in/s?k=${encodeURIComponent(idea)}`} target="_blank" rel="noreferrer">{idea}</a>
          </li>
        ))}
      </ul>
      <p className="ideas-note">Links search Amazon. Prices vary, so check it fits the budget.</p>
    </div>
  )
}
