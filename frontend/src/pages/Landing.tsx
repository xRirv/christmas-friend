import { useAuth } from 'react-oidc-context'
import { useSignIn } from '../auth'
import { DrawDemo } from '../components/DrawDemo'
import { Brand, PixelArt } from '../components/PixelArt'
import { SnowToggle } from '../components/Snow'
import { ErrorNote } from '../components/ui'

export function Landing() {
  const auth = useAuth()
  const signIn = useSignIn()
  return (
    <div className="landing">
      <div className="hero">
        <header className="topbar">
          <div className="topbar-inner">
            <span className="brand"><Brand /></span>
            <SnowToggle />
            <button type="button" className="link" onClick={() => void signIn()}>Sign in</button>
          </div>
        </header>
        <div className="hero-body">
          <div className="hero-text">
            <h1>Secret Santa, and the organiser can’t peek</h1>
            <p>
              Set a budget and a date, send your group a code, and draw names when everyone’s in.
              Each person sees one name: the one they’re buying for.
            </p>
            <button type="button" className="light" onClick={() => void signIn()}>Start a group</button>
            <p className="hero-note">Been sent a code? Sign in and enter it to join.</p>
            <ErrorNote error={auth.error ? new Error('Sign-in did not finish. Please try again.') : null} />
          </div>
          <DrawDemo />
        </div>
        <div className="scene">
          <PixelArt name="tree" size={5} />
          <PixelArt name="tree" size={3} />
          <PixelArt name="snowman" size={4} />
          <PixelArt name="gift" size={2} />
          <PixelArt name="cane" size={4} className="scene-right" />
          <PixelArt name="tree" size={4} />
          <PixelArt name="tree" size={6} />
        </div>
      </div>
      <main>
        <section className="split">
          <h2>How it goes</h2>
          <ol>
            <li>Name the group, then pick a budget and the day you’ll swap gifts.</li>
            <li>Paste the invite into your class or hostel chat. People join with a six-character code.</li>
            <li>Everyone writes a wishlist. It goes only to whoever is buying for them.</li>
            <li>Press draw. It takes a few seconds, and joining closes.</li>
          </ol>
        </section>
        <section className="split">
          <h2>Questions people ask</h2>
          <dl>
            <div><dt>I’m organising. Can I see the pairs?</dt><dd>No. You get your own match, the same as everyone else.</dd></div>
            <div><dt>Could two people draw each other?</dt><dd>No. The draw makes one loop through the whole group, so nobody swaps directly and nobody gets themselves.</dd></div>
            <div><dt>Does an odd number work?</dt><dd>Yes. Any group of three or more works.</dd></div>
            <div><dt>Can I change my wishlist after the draw?</dt><dd>Yes. The person buying for you sees the latest version.</dd></div>
          </dl>
        </section>
      </main>
      <footer>
        <span>Made by team APNBF5 for AWS Winter Hacks 2026</span>
        <a href="https://github.com/xRirv/christmas-friend">Source code</a>
      </footer>
    </div>
  )
}
