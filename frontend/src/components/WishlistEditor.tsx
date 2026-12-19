import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'
import { useApi } from '../api'
import type { Me } from '../types'
import { ErrorNote, Loading } from './ui'

const MAX_LENGTH = 500

export function WishlistEditor({ groupId }: { groupId: string }) {
  const api = useApi()
  const me = useQuery({ queryKey: ['me', groupId], queryFn: () => api.getMe(groupId) })
  return (
    <section className="panel">
      <h2>My wishlist</h2>
      <p className="hint">Only the person gifting you will see this. You can change it any time.</p>
      <ErrorNote error={me.error} />
      {me.isPending && <Loading>Loading your wishlist…</Loading>}
      {me.data && <Editor groupId={groupId} me={me.data} />}
    </section>
  )
}

function Editor({ groupId, me }: { groupId: string; me: Me }) {
  const api = useApi()
  const queryClient = useQueryClient()
  const [text, setText] = useState(me.wishlist)
  const save = useMutation({
    mutationFn: () => api.saveWishlist(groupId, text),
    onSuccess: (saved) => queryClient.setQueryData(['me', groupId], saved),
  })
  const changed = text !== me.wishlist

  return (
    <form onSubmit={(event) => { event.preventDefault(); save.mutate() }}>
      <label htmlFor="wishlist" className="visually-hidden">My wishlist</label>
      <textarea id="wishlist" rows={4} maxLength={MAX_LENGTH} value={text} onChange={(e) => setText(e.target.value)}
        placeholder="Filter coffee, a good pen, anything by Perumal Murugan…" />
      <div className="row">
        <button className="secondary" disabled={!changed || save.isPending}>
          {save.isPending ? 'Saving…' : changed || !save.isSuccess ? 'Save wishlist' : 'Wishlist saved'}
        </button>
        <span className="hint">{text.length}/{MAX_LENGTH}</span>
      </div>
      <ErrorNote error={save.error} />
    </form>
  )
}
