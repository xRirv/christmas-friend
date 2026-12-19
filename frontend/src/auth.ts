import { WebStorageStateStore, type User } from 'oidc-client-ts'
import { useAuth, type AuthProviderProps } from 'react-oidc-context'

const clientId: string = import.meta.env.VITE_COGNITO_CLIENT_ID
const redirectUri: string = import.meta.env.VITE_REDIRECT_URI

interface LoginState {
  returnTo: string
}

export const authConfig: AuthProviderProps = {
  authority: import.meta.env.VITE_COGNITO_AUTHORITY,
  client_id: clientId,
  redirect_uri: redirectUri,
  response_type: 'code',
  scope: 'openid email',
  userStore: new WebStorageStateStore({ store: window.sessionStorage }),
  // Drops ?code=... from the address bar and returns to the page that asked for the login.
  onSigninCallback: (user: User | undefined) => {
    const returnTo = (user?.state as LoginState | undefined)?.returnTo ?? '/'
    window.history.replaceState({}, '', returnTo)
  },
}

export function useSignIn() {
  const auth = useAuth()
  return () => {
    const state: LoginState = { returnTo: window.location.pathname + window.location.search }
    return auth.signinRedirect({ state })
  }
}

export function useSignOut() {
  const auth = useAuth()
  return async () => {
    await auth.removeUser()
    // Cognito's own logout URL; it does not offer the standard end-session endpoint.
    const query = new URLSearchParams({ client_id: clientId, logout_uri: redirectUri })
    window.location.assign(`${import.meta.env.VITE_COGNITO_DOMAIN}/logout?${query}`)
  }
}
