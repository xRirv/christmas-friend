import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import { mockApi, renderPage } from '../testUtils'
import type { Group } from '../types'
import { GroupPage } from './GroupPage'

vi.mock('react-oidc-context', () => ({ useAuth: () => ({ user: { access_token: 't' } }) }))
afterEach(cleanup)

function group(overrides: Partial<Group>): Group {
  const members = ['Asha', 'Ravi', 'Meera'].map((displayName, i) => ({ id: `m${i}`, displayName, isOrganiser: i === 0 }))
  return {
    id: 'g1', name: 'Hostel B', joinCode: 'ABC234', budgetInr: 500, exchangeDate: '2026-12-24',
    status: 'OPEN', isOwner: true, memberCount: members.length, members, ...overrides,
  }
}
const me = { body: { id: 'm0', displayName: 'Asha', wishlist: 'Books' } }
const show = () => renderPage(<GroupPage />, '/groups/:id', '/groups/g1')

test('the organiser cannot draw with fewer than three people', async () => {
  mockApi({ 'GET /groups/g1': { body: group({ memberCount: 2 }) }, 'GET /groups/g1/me': me })
  show()
  const button = await screen.findByRole<HTMLButtonElement>('button', { name: 'Draw names' })
  expect(button.disabled).toBe(true)
  screen.getByText('You need 1 more person before you can draw.')
})

test('a member sees neither the draw button nor the join code', async () => {
  mockApi({ 'GET /groups/g1': { body: group({ isOwner: false, joinCode: undefined }) }, 'GET /groups/g1/me': me })
  show()
  await screen.findByText(/Waiting for an organiser/)
  expect(screen.queryByRole('button', { name: 'Draw names' })).toBeNull()
  expect(screen.queryByText('Join code')).toBeNull()
})

test('drawing polls the status and then reveals only the recipient', async () => {
  const statuses = ['DRAWING', 'DRAWN']
  mockApi({
    'GET /groups/g1': { body: group({}) },
    'GET /groups/g1/me': me,
    'POST /groups/g1/draw': { status: 202, body: { status: 'DRAWING' } },
    'GET /groups/g1/status': () => ({ body: { status: statuses.shift() ?? 'DRAWN' } }),
    'GET /groups/g1/assignment': {
      body: { receiverDisplayName: 'Ravi', receiverWishlist: 'Filter coffee', budgetInr: 500, exchangeDate: '2026-12-24' },
    },
  })
  show()
  fireEvent.click(await screen.findByRole('button', { name: 'Draw names' }))
  await screen.findByText(/Drawing names\. This takes/)
  const reveal = await screen.findByRole('button', { name: 'Reveal my match' })
  expect(screen.queryByText('Filter coffee')).toBeNull()
  fireEvent.click(reveal)
  screen.getByRole('heading', { name: 'Ravi' })
  screen.getByText('Filter coffee')
})

test('a failed draw shows the reason and can be retried', async () => {
  mockApi({
    'GET /groups/g1': { body: group({ status: 'FAILED' }) },
    'GET /groups/g1/me': me,
    'GET /groups/g1/status': { body: { status: 'FAILED', failureReason: 'Too many exclusions' } },
  })
  show()
  await screen.findByText('Too many exclusions')
  screen.getByRole('button', { name: 'Draw again' })
})

test('an organiser can make someone else an organiser', async () => {
  let promoted = false
  const members = () => group({}).members.map((m) => (m.id === 'm1' ? { ...m, isOrganiser: promoted } : m))
  mockApi({
    'GET /groups/g1': () => ({ body: group({ members: members() }) }),
    'GET /groups/g1/me': me,
    'PUT /groups/g1/members/m1/organiser': () => {
      promoted = true
      return { status: 204 }
    },
  })
  show()
  await screen.findByText(/You’re the only organiser/)
  fireEvent.click(await screen.findByRole('button', { name: 'Manage Ravi' }))
  fireEvent.click(screen.getByRole('button', { name: 'Make organiser' }))
  await screen.findByRole('button', { name: 'Leave group' })
  expect(screen.getAllByText('Organiser')).toHaveLength(2)
})

test('a member leaves only after confirming', async () => {
  const leave = vi.fn(() => ({ status: 204 }))
  mockApi({
    'GET /groups/g1': { body: group({ isOwner: false, joinCode: undefined }) },
    'GET /groups/g1/me': me,
    'DELETE /groups/g1/me': leave,
  })
  show()
  fireEvent.click(await screen.findByRole('button', { name: 'Leave group' }))
  expect(leave).not.toHaveBeenCalled()
  expect(screen.queryByRole('button', { name: /^Manage/ })).toBeNull()
  fireEvent.click(screen.getByRole('button', { name: 'Yes, leave' }))
  await waitFor(() => expect(leave).toHaveBeenCalledOnce())
})

test('nobody can leave once names are drawn', async () => {
  mockApi({ 'GET /groups/g1': { body: group({ status: 'DRAWN' }) }, 'GET /groups/g1/me': me,
    'GET /groups/g1/assignment': {
      body: { receiverDisplayName: 'Ravi', receiverWishlist: '', budgetInr: 500, exchangeDate: '2026-12-24' },
    } })
  show()
  await screen.findByRole('button', { name: 'Reveal my match' })
  expect(screen.queryByText('Leave group')).toBeNull()
})
