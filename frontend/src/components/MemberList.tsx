import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useApi } from '../api'
import type { Group, GroupMember } from '../types'
import { ErrorNote, Redacted } from './ui'

type Change = { member: GroupMember; action: 'remove' | 'promote' | 'demote' }

export function MemberList({ group }: { group: Group }) {
  const api = useApi()
  const queryClient = useQueryClient()
  const [managing, setManaging] = useState<string | null>(null)
  const me = useQuery({ queryKey: ['me', group.id], queryFn: () => api.getMe(group.id) })
  const change = useMutation({
    mutationFn: ({ member, action }: Change) =>
      action === 'remove' ? api.removeMember(group.id, member.id)
        : api.setOrganiser(group.id, member.id, action === 'promote'),
    onSettled: () => {
      setManaging(null)
      return queryClient.invalidateQueries({ queryKey: ['group', group.id] })
    },
  })
  const drawn = group.status === 'DRAWN'
  const canManage = group.isOwner && group.status === 'OPEN' && me.isSuccess

  return (
    <section className="block">
      <h2>{group.memberCount} {group.memberCount === 1 ? 'person' : 'people'} in</h2>
      {drawn && <p className="hint">You can’t see who anyone else is gifting, and they can’t see yours.</p>}
      <ErrorNote error={change.error} />
      <ul className="member-list">
        {group.members.map((m) => {
          const isMe = m.id === me.data?.id
          const open = managing === m.id
          const button = (action: Change['action'], label: string, className: string) => (
            <button type="button" className={className} disabled={change.isPending}
              onClick={() => change.mutate({ member: m, action })}>{label}</button>
          )
          return (
            <li key={m.id}>
              <span className="person">
                {m.displayName}{isMe && <span className="hint"> (you)</span>}
                {m.isOrganiser && <span className="role">Organiser</span>}
              </span>
              {drawn && !isMe && <Redacted />}
              {canManage && !isMe && (
                <button type="button" className="link" aria-expanded={open} aria-label={`Manage ${m.displayName}`}
                  onClick={() => setManaging(open ? null : m.id)}>{open ? 'Close' : 'Manage'}</button>
              )}
              {canManage && open && (
                <span className="manage">
                  {m.isOrganiser ? button('demote', 'Remove as organiser', 'secondary') : (
                    <>
                      {button('promote', 'Make organiser', 'secondary')}
                      {button('remove', 'Remove from group', 'link danger')}
                    </>
                  )}
                </span>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
