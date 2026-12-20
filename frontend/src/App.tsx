import { MutationCache, QueryCache, QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { useState } from 'react'
import { useAuth } from 'react-oidc-context'
import { BrowserRouter, Link, Route, Routes } from 'react-router'
import { ApiError } from './api'
import { useSignOut } from './auth'
import { Brand } from './components/PixelArt'
import { Snow, SnowToggle } from './components/Snow'
import { Loading } from './components/ui'
import { Village } from './components/Village'
import { CreateGroupPage } from './pages/CreateGroupPage'
import { GroupPage } from './pages/GroupPage'
import { GroupsPage } from './pages/GroupsPage'
import { JoinPage } from './pages/JoinPage'
import { Landing } from './pages/Landing'

export function App() {
  const auth = useAuth()
  const signOut = useSignOut()
  const { removeUser } = auth
  const [queryClient] = useState(() => {
    // An expired session drops back to the sign-in page, which returns here afterwards.
    const onError = (error: Error) => {
      if (error instanceof ApiError && error.status === 401) void removeUser()
    }
    return new QueryClient({
      queryCache: new QueryCache({ onError }),
      mutationCache: new MutationCache({ onError }),
      defaultOptions: {
        queries: {
          staleTime: 5_000,
          // Client errors will not fix themselves; only retry network and server errors.
          retry: (count, error) => count < 2 && !(error instanceof ApiError && error.status >= 400 && error.status < 500),
        },
      },
    })
  })

  if (auth.isLoading) return <main><Loading>Signing you in…</Loading></main>
  if (!auth.isAuthenticated) return <><Snow /><Landing /></>
  const email = auth.user?.profile.email ?? 'Signed in'

  return (
    <QueryClientProvider client={queryClient}>
      <Snow />
      <BrowserRouter>
        <div className="app">
          <header className="topbar">
            <div className="topbar-inner">
              <Link to="/" className="brand"><Brand /></Link>
              <span className="who">{email}</span>
              <SnowToggle />
              <button type="button" className="link" onClick={() => void signOut()}>Sign out</button>
            </div>
          </header>
          <Routes>
            <Route path="/" element={<GroupsPage />} />
            <Route path="/new" element={<CreateGroupPage />} />
            <Route path="/join" element={<JoinPage />} />
            <Route path="/groups/:id" element={<GroupPage />} />
            <Route path="*" element={<main><h1>Page not found</h1><Link to="/">Back to my groups</Link></main>} />
          </Routes>
          <Village />
        </div>
      </BrowserRouter>
    </QueryClientProvider>
  )
}
