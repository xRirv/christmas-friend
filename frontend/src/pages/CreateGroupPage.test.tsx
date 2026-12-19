import { cleanup, fireEvent, screen } from '@testing-library/react'
import { afterEach, expect, test, vi } from 'vitest'
import { mockApi, renderPage } from '../testUtils'
import { CreateGroupPage } from './CreateGroupPage'

vi.mock('react-oidc-context', () => ({ useAuth: () => ({ user: { access_token: 'token-1' } }) }))
afterEach(cleanup)

function fill(values: Record<string, string>) {
  for (const [label, value] of Object.entries(values)) {
    fireEvent.change(screen.getByLabelText(label), { target: { value } })
  }
  fireEvent.click(screen.getByRole('button', { name: 'Create group' }))
}
const valid = { 'Group name': ' CSE-B ', 'Gift budget (₹)': '500', 'Exchange date': '2099-12-24', 'Your name': 'Asha' }

test('shows field errors and sends nothing when the form is invalid', () => {
  const fetch = mockApi({})
  renderPage(<CreateGroupPage />)
  fill({ 'Group name': 'ab', 'Gift budget (₹)': '50', 'Exchange date': '2020-01-01' })
  screen.getByText('Use 3 to 60 characters.')
  screen.getByText('Enter a whole amount from ₹100 to ₹10,000.')
  screen.getByText('Choose today or a later date.')
  screen.getByText('Use 2 to 40 characters.')
  expect(fetch).not.toHaveBeenCalled()
})

test('submits with the access token and shows the join code', async () => {
  const fetch = mockApi({
    'POST /groups': { status: 201, body: { id: 'g1', name: 'CSE-B', joinCode: 'ABC234', budgetInr: 500, exchangeDate: '2099-12-24' } },
  })
  renderPage(<CreateGroupPage />)
  fill(valid)
  await screen.findByText('ABC234')
  const init = fetch.mock.calls[0][1]
  expect(init?.headers).toMatchObject({ Authorization: 'Bearer token-1' })
  expect(JSON.parse(String(init?.body))).toEqual({
    name: 'CSE-B', budgetInr: 500, exchangeDate: '2099-12-24', displayName: 'Asha',
  })
})

test('shows errors returned by the server next to the field', async () => {
  mockApi({ 'POST /groups': { status: 400, body: { detail: 'Some fields are invalid.', errors: { exchangeDate: 'must be today or later' } } } })
  renderPage(<CreateGroupPage />)
  fill(valid)
  await screen.findByText('must be today or later')
})
