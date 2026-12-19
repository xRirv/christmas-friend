import { useAuth } from 'react-oidc-context'
import { useSignIn } from '../auth'
import { ErrorNote } from '../components/ui'

export function Landing() {
  const auth = useAuth()
  const signIn = useSignIn()
  return (
    <main className="landing">
      <div className="tag tag-hero">
        <span className="tag-label">To: someone in your class</span>
        <h1>Christmas Friend</h1>
        <span className="tag-label">From: it’s a secret</span>
      </div>
      <p className="pitch">
        Run a gift exchange for your class, hostel or team. Share a code, collect wishlists and draw names.
        Nobody sees the full list, not even the organiser.
      </p>
      <button type="button" onClick={() => void signIn()}>Sign in</button>
      <ErrorNote error={auth.error ? new Error('Sign-in did not finish. Please try again.') : null} />
    </main>
  )
}
