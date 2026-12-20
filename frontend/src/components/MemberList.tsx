import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useApi } from '../api'
import type { Group } from '../types'
import { Avatar, ErrorNote } from './ui'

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
  const canRemove = group.isOwner && group.status === 'OPEN' && me.isSuccess

  return (
    <section className="card">
      <h2>{group.memberCount} {group.memberCount === 1 ? 'person' : 'people'} in</h2>
      <ErrorNote error={remove.error} />
      <ul className="member-list">
        {group.members.map((m) => {
          const isMe = m.id === me.data?.id
          return (
            <li key={m.id}>
              <span className="person"><Avatar name={m.displayName} /><span>{m.displayName}{isMe && <span className="hint"> (you)</span>}</span></span>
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
