import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useApi } from '../api'
import type { Group } from '../types'
import { ErrorNote, Redacted } from './ui'

export function MemberList({ group }: { group: Group }) {
  const api = useApi()
  const queryClient = useQueryClient()
  const [confirming, setConfirming] = useState<string | null>(null)
  const me = useQuery({ queryKey: ['me', group.id], queryFn: () => api.getMe(group.id) })
  const remove = useMutation({
    mutationFn: (memberId: string) => api.removeMember(group.id, memberId),
    onSettled: () => {
      setConfirming(null)
      return queryClient.invalidateQueries({ queryKey: ['group', group.id] })
    },
  })
  const drawn = group.status === 'DRAWN'
  const canRemove = group.isOwner && group.status === 'OPEN' && me.isSuccess

  return (
    <section className="block">
      <h2>{group.memberCount} {group.memberCount === 1 ? 'person' : 'people'} in</h2>
      {drawn && <p className="hint">You can’t see who anyone else is gifting, and they can’t see yours.</p>}
      <ErrorNote error={remove.error} />
      <ul className="member-list">
        {group.members.map((m) => {
          const isMe = m.id === me.data?.id
          return (
            <li key={m.id}>
              <span className="person">{m.displayName}{isMe && <span className="hint"> (you)</span>}</span>
              {drawn && !isMe && <Redacted />}
              {canRemove && !isMe && (confirming === m.id ? (
                <span className="actions">
                  <button type="button" className="link danger" disabled={remove.isPending}
                    onClick={() => remove.mutate(m.id)}>Remove {m.displayName}</button>
                  <button type="button" className="link" onClick={() => setConfirming(null)}>Keep</button>
                </span>
              ) : (
                <button type="button" className="link" aria-label={`Remove ${m.displayName}`}
                  onClick={() => setConfirming(m.id)}>Remove</button>
              ))}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
