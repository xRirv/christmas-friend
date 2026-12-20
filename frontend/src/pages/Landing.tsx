import { useAuth } from 'react-oidc-context'
import { useSignIn } from '../auth'
import { Icon, Logo } from '../components/Icon'
import { Avatar, ErrorNote } from '../components/ui'

const STEPS = [
  { title: 'Share one code', text: 'Create a group with a budget and a date. Friends join with six characters or a link.' },
  { title: 'Collect wishlists', text: 'Everyone writes what they’d like. Only the person gifting them will ever read it.' },
  { title: 'Draw names', text: 'One press matches the whole group, whether that’s 3 people or 60.' },
]

const PROMISES = [
  { icon: 'lock', title: 'The organiser can’t peek', text: 'The app only ever shows you your own match. There’s no admin view of the pairs.' },
  { icon: 'shuffle', title: 'Nobody draws themselves', text: 'Names form one random loop, so everyone gives one gift and gets one back.' },
  { icon: 'list', title: 'Wishlists stay live', text: 'Changed your mind after the draw? Edit your list and your gifter sees the update.' },
] as const

export function Landing() {
  const auth = useAuth()
  const signIn = useSignIn()
  return (
    <div className="landing">
      <header className="landing-bar">
        <Logo />
        <button type="button" className="secondary small" onClick={() => void signIn()}>Sign in</button>
      </header>
      <main>
        <section className="hero">
          <div className="hero-text">
            <h1>Secret gift exchanges that stay secret</h1>
            <p className="lede">
              Christmas Friend runs the draw for your class, hostel or team. Share a code, collect wishlists
              and draw names. Not even the organiser knows who got whom.
            </p>
            <button type="button" className="large" onClick={() => void signIn()}>Start a gift exchange<Icon name="arrow" /></button>
            <p className="hint">Got a code from a friend? Sign in to join their group.</p>
            <ErrorNote error={auth.error ? new Error('Sign-in did not finish. Please try again.') : null} />
          </div>
          <Preview />
        </section>
        <section className="band">
          <h2>From group chat to gifts in three steps</h2>
          <ol className="steps">
            {STEPS.map((s) => <li key={s.title}><h3>{s.title}</h3><p>{s.text}</p></li>)}
          </ol>
        </section>
        <section className="promises">
          {PROMISES.map((p) => (
            <div key={p.title}><Icon name={p.icon} size={24} /><h3>{p.title}</h3><p>{p.text}</p></div>
          ))}
        </section>
      </main>
      <footer className="landing-foot">
        <span>Built by team APNBF5 for AWS Winter Hacks 2026</span>
        <a href="https://github.com/xRirv/christmas-friend">View the code on GitHub</a>
      </footer>
    </div>
  )
}

/** A sample of the real screens, so visitors see the product before signing in. */
function Preview() {
  return (
    <div className="preview" role="img" aria-label="Example: a group with its members, and one member’s private match with a wishlist">
      <div className="card preview-group">
        <strong>Hostel B, 2nd floor</strong>
        <ul className="member-list">
          {['Asha Rao', 'Farhan Ali', 'Meera Nair'].map((name) => (
            <li key={name}><span className="person"><Avatar name={name} />{name}</span></li>
          ))}
        </ul>
      </div>
      <div className="reveal preview-match">
        <p className="reveal-lead">You’re gifting</p>
        <p className="reveal-name">Meera</p>
        <div className="reveal-wishlist"><p>A good fountain pen, or anything by Perumal Murugan</p></div>
        <div className="reveal-foot"><span><Icon name="wallet" />Up to ₹500</span><span><Icon name="lock" />Only you see this</span></div>
      </div>
    </div>
  )
}
