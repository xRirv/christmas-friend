import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect } from 'react'
import { Link, useParams } from 'react-router'
import { useApi } from '../api'
import { MemberList } from '../components/MemberList'
import { RevealCard } from '../components/RevealCard'
import { WishlistEditor } from '../components/WishlistEditor'
import { Icon } from '../components/Icon'
import { ErrorNote, InviteCard, Loading, StatusBadge } from '../components/ui'
import { countdown, formatDate, formatInr } from '../format'
import type { Group, GroupStatus } from '../types'

const MIN_MEMBERS = 3
const DRAW_POLL_MS = 2_000
const GROUP_POLL_MS = 10_000

export function GroupPage() {
  const { id = '' } = useParams()
  const api = useApi()
  const queryClient = useQueryClient()
  const groupQuery = useQuery({
    queryKey: ['group', id],
    queryFn: () => api.getGroup(id),
    // Picks up new members, and the draw starting, while people wait on this page.
    refetchInterval: (q) => (q.state.data?.status === 'DRAWN' ? false : GROUP_POLL_MS),
  })
  const stored = groupQuery.data?.status
  const drawQuery = useQuery({
    queryKey: ['status', id],
    queryFn: () => api.getStatus(id),
    enabled: stored === 'DRAWING' || stored === 'FAILED',
    refetchInterval: (q) => {
      const latest = q.state.data?.status
      return latest === 'DRAWN' || latest === 'FAILED' ? false : DRAW_POLL_MS
    },
  })
  // The group view is cached on the server, so during a draw the status endpoint has the final word.
  const status = stored === 'DRAWING' ? (drawQuery.data?.status ?? stored) : stored

  useEffect(() => {
    if (status === 'DRAWN' || status === 'FAILED') void queryClient.invalidateQueries({ queryKey: ['groups'] })
  }, [status, queryClient])

  if (groupQuery.isPending) return <main><Loading>Loading the group…</Loading></main>
  if (!groupQuery.data || !status) {
    return <main><ErrorNote error={groupQuery.error} /><Link to="/">Back to my groups</Link></main>
  }
  const group: Group = { ...groupQuery.data, status }

  return (
    <main>
      <Link className="back" to="/"><Icon name="back" size={16} />My groups</Link>
      <header className="group-head">
        <div className="title-row"><h1>{group.name}</h1><StatusBadge status={status} /></div>
        <ul className="facts">
          <li><Icon name="calendar" />{formatDate(group.exchangeDate)}<span className="hint">{countdown(group.exchangeDate)}</span></li>
          <li><Icon name="wallet" />Up to {formatInr(group.budgetInr)}</li>
          <li><Icon name="people" />{group.memberCount} {group.memberCount === 1 ? 'person' : 'people'}</li>
        </ul>
      </header>
      <div className="layout">
        <div className="stack">
          {status === 'DRAWN' ? <RevealCard groupId={id} />
            : <DrawPanel group={group} status={status} failureReason={drawQuery.data?.failureReason} />}
          <WishlistEditor groupId={id} />
        </div>
        <div className="stack">
          {group.isOwner && status === 'OPEN' && (
            <section className="card"><h2>Invite people</h2><InviteCard group={group} /></section>
          )}
          <MemberList group={group} />
        </div>
      </div>
    </main>
  )
}

function DrawPanel({ group, status, failureReason }: { group: Group; status: GroupStatus; failureReason?: string }) {
  const api = useApi()
  const queryClient = useQueryClient()
  const draw = useMutation({
    mutationFn: () => api.startDraw(group.id),
    onSuccess: async () => {
      await queryClient.cancelQueries({ queryKey: ['group', group.id] })
      // Forget the result of an earlier failed draw before polling the new one.
      queryClient.removeQueries({ queryKey: ['status', group.id] })
      queryClient.setQueryData<Group>(['group', group.id], (old) => old && { ...old, status: 'DRAWING' })
    },
    onError: () => queryClient.invalidateQueries({ queryKey: ['group', group.id] }),
  })

  if (status === 'DRAWING') {
    return (
      <section className="card draw">
        <h2>Drawing names</h2>
        <div className="progress" aria-hidden="true" />
        <p className="lede" role="status">Drawing names. This takes a few seconds.</p>
      </section>
    )
  }
  if (!group.isOwner) {
    return (
      <section className="card draw">
        <h2>{status === 'FAILED' ? 'The draw didn’t work' : 'You’re in'}</h2>
        <p className="lede">{status === 'FAILED' ? 'Your organiser can try again.'
          : 'Waiting for your organiser to draw names. Add your wishlist in the meantime.'}</p>
      </section>
    )
  }
  const missing = MIN_MEMBERS - group.memberCount
  return (
    <section className="card draw">
      <h2>{missing > 0 ? 'Waiting for people to join' : 'Ready to draw'}</h2>
      {status === 'FAILED' && <p className="error-note">{failureReason ?? 'The draw failed.'}</p>}
      <p className="lede">{missing > 0 ? `You need ${missing} more ${missing === 1 ? 'person' : 'people'} before you can draw.`
        : 'Once you draw, nobody else can join. You’ll see your own match and no one else’s.'}</p>
      <button type="button" disabled={missing > 0 || draw.isPending} onClick={() => draw.mutate()}>
        <Icon name="shuffle" />{status === 'FAILED' ? 'Draw again' : 'Draw names'}
      </button>
      <ErrorNote error={draw.error} />
    </section>
  )
}
