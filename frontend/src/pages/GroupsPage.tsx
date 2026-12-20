import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router'
import { useApi } from '../api'
import { PixelArt } from '../components/PixelArt'
import { ErrorNote, Loading, StatusBadge } from '../components/ui'
import { formatDate, formatInr } from '../format'

export function GroupsPage() {
  const api = useApi()
  const [page, setPage] = useState(0)
  const groups = useQuery({
    queryKey: ['groups', page],
    queryFn: () => api.listGroups(page),
    placeholderData: keepPreviousData,
  })

  const isEmpty = groups.data?.page.totalElements === 0

  return (
    <main>
      <div className="page-head">
        <h1>My groups</h1>
        {!isEmpty && (
          <div className="actions">
            <Link className="button secondary" to="/join">Join with code</Link>
            <Link className="button" to="/new">Create group</Link>
          </div>
        )}
      </div>
      <ErrorNote error={groups.error} />
      {groups.isPending && <Loading>Loading your groups…</Loading>}
      {isEmpty && (
        <section className="empty">
          <PixelArt name="snowman" size={6} />
          <h2>You’re not in a group yet</h2>
          <p className="lede">Start one for your class, hostel or team, or join with a code someone sent you.</p>
          <div className="actions">
            <Link className="button" to="/new">Create group</Link>
            <Link className="button secondary" to="/join">Join with code</Link>
          </div>
        </section>
      )}
      <ul className="group-list">
        {groups.data?.content.map((g) => (
          <li key={g.id}>
            <Link to={`/groups/${g.id}`}>
              <span className="group-name">{g.name}{g.isOwner && <span className="hint"> You organise this</span>}</span>
              <span>{formatDate(g.exchangeDate)}</span>
              <span>{formatInr(g.budgetInr)}</span>
              <span>{g.memberCount} {g.memberCount === 1 ? 'person' : 'people'}</span>
              <StatusBadge status={g.status} />
            </Link>
          </li>
        ))}
      </ul>
      {groups.data && groups.data.page.totalPages > 1 && (
        <nav className="pager" aria-label="Pages">
          <button type="button" className="secondary" disabled={page === 0} onClick={() => setPage(page - 1)}>Newer</button>
          <span>Page {page + 1} of {groups.data.page.totalPages}</span>
          <button type="button" className="secondary" disabled={page + 1 >= groups.data.page.totalPages}
            onClick={() => setPage(page + 1)}>Older</button>
        </nav>
      )}
    </main>
  )
}
