import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { Link } from 'react-router'
import { useApi } from '../api'
import { Icon } from '../components/Icon'
import { DateTile, ErrorNote, Loading, StatusBadge } from '../components/ui'
import { countdown, formatInr } from '../format'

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
        <section className="card empty">
          <span className="empty-mark"><Icon name="gift" size={28} /></span>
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
              <DateTile date={g.exchangeDate} />
              <span className="group-text">
                <span className="group-name">{g.name}</span>
                <span className="hint">
                  {countdown(g.exchangeDate)} · {formatInr(g.budgetInr)} · {g.memberCount}{' '}
                  {g.memberCount === 1 ? 'person' : 'people'}{g.isOwner && ' · Organiser'}
                </span>
              </span>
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
