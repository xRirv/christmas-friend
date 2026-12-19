import { useQuery } from '@tanstack/react-query'
import { useApi } from '../api'
import { formatDate, formatInr } from '../format'
import { ErrorNote, Loading } from './ui'

export function RevealCard({ groupId }: { groupId: string }) {
  const api = useApi()
  const assignment = useQuery({ queryKey: ['assignment', groupId], queryFn: () => api.getAssignment(groupId) })

  if (assignment.isPending) return <Loading>Opening your envelope…</Loading>
  if (assignment.error) return <ErrorNote error={assignment.error} />
  const { receiverDisplayName, receiverWishlist, budgetInr, exchangeDate } = assignment.data
  return (
    <section className="tag tag-hero reveal" aria-label="Your Christmas Friend">
      <span className="tag-label">You’re gifting</span>
      <h2>{receiverDisplayName}</h2>
      <p className="wishlist">{receiverWishlist || 'No wishlist yet. Check back, or ask a mutual friend.'}</p>
      <span className="tag-label">Up to {formatInr(budgetInr)} · {formatDate(exchangeDate)} · Keep it secret</span>
    </section>
  )
}
