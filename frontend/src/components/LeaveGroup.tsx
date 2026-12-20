import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { useApi } from '../api'
import type { Group } from '../types'
import { ErrorNote } from './ui'

/** Leaving is possible until the draw; after that someone is relying on this person's gift. */
export function LeaveGroup({ group }: { group: Group }) {
  const api = useApi()
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [confirming, setConfirming] = useState(false)
  const leave = useMutation({
    mutationFn: () => api.leaveGroup(group.id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['groups'] })
      await navigate('/')
    },
    onError: () => queryClient.invalidateQueries({ queryKey: ['group', group.id] }),
  })

  if (group.status !== 'OPEN') return null
  const alone = group.memberCount === 1
  const onlyOrganiser = group.isOwner && group.members.filter((m) => m.isOrganiser).length === 1

  return (
    <section className="block">
      <h2>Leave group</h2>
      {onlyOrganiser && !alone ? (
        <p className="hint">You’re the only organiser. Make someone else an organiser first, then you can leave.</p>
      ) : confirming ? (
        <>
          <p>{alone ? `You’re the only person here, so leaving deletes ${group.name}.`
            : `Leave ${group.name}? Your wishlist is deleted. You’ll need the join code to come back.`}</p>
          <div className="actions">
            <button type="button" disabled={leave.isPending} onClick={() => leave.mutate()}>
              {leave.isPending ? 'Leaving…' : alone ? 'Leave and delete' : 'Yes, leave'}
            </button>
            <button type="button" className="secondary" disabled={leave.isPending} onClick={() => setConfirming(false)}>Stay</button>
          </div>
        </>
      ) : (
        <>
          <p className="hint">You can leave until names are drawn.</p>
          <button type="button" className="secondary" onClick={() => setConfirming(true)}>Leave group</button>
        </>
      )}
      <ErrorNote error={leave.error} />
    </section>
  )
}
