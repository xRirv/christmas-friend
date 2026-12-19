import { cleanup, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import { mockApi, renderPage } from '../testUtils'
import { GroupsPage } from './GroupsPage'

vi.mock('react-oidc-context', () => ({ useAuth: () => ({ user: { access_token: 't' } }) }))
afterEach(cleanup)

const page = (content: unknown[]) => ({ content, page: { size: 20, number: 0, totalElements: content.length, totalPages: 1 } })

test('lists groups with their status', async () => {
  mockApi({
    'GET /groups?page=0&size=20': {
      body: page([{ id: 'g1', name: 'Hostel B', budgetInr: 500, exchangeDate: '2026-12-24', status: 'DRAWN', isOwner: true, memberCount: 12 }]),
    },
  })
  renderPage(<GroupsPage />)
  const link = await screen.findByRole('link', { name: /Hostel B/ })
  expect(link.getAttribute('href')).toBe('/groups/g1')
  expect(link.textContent).toContain('Names drawn')
  expect(link.textContent).toContain('12 people')
})

test('explains what to do when there are no groups', async () => {
  mockApi({ 'GET /groups?page=0&size=20': { body: page([]) } })
  renderPage(<GroupsPage />)
  await screen.findByText(/not in a group yet/)
})
