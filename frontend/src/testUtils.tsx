import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { configure, render } from '@testing-library/react'
import type { ReactElement } from 'react'
import { MemoryRouter, Route, Routes } from 'react-router'
import { vi } from 'vitest'

// The default of one second is too short on a busy laptop.
configure({ asyncUtilTimeout: 10_000 })

export function renderPage(element: ReactElement, path = '/', url = '/') {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  return render(
    <QueryClientProvider client={client}>
      <MemoryRouter initialEntries={[url]}>
        <Routes><Route path={path} element={element} /></Routes>
      </MemoryRouter>
    </QueryClientProvider>,
  )
}

type Reply = { status?: number; body?: unknown }

/** Answers fetch by "METHOD /path" and fails the test on any call it does not know. */
export function mockApi(routes: Record<string, Reply | (() => Reply)>) {
  return vi.spyOn(globalThis, 'fetch').mockImplementation(async (input, init) => {
    const key = `${init?.method ?? 'GET'} ${String(input).replace('/api/v1', '')}`
    const route = routes[key]
    if (!route) throw new Error(`Unexpected request: ${key}`)
    const { status = 200, body } = typeof route === 'function' ? route() : route
    // A 204 must not carry a body.
    return new Response(status === 204 ? null : JSON.stringify(body), { status })
  })
}
