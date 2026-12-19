// LOCAL DEVELOPMENT ONLY. A stand-in for Cognito's hosted login: type any name to become that user.
// It speaks real OIDC (code flow + PKCE, RS256), so the app and the API run unchanged.
// Never deploy it: it has no passwords. It listens on 127.0.0.1 only.
import { createHash, generateKeyPairSync, randomUUID, sign } from 'node:crypto'
import { createServer } from 'node:http'

const PORT = 9000
const ISSUER = process.env.DEV_LOGIN_ISSUER ?? `http://localhost:${PORT}`
const CLIENT_ID = 'dev-client'
const APP_ORIGIN = 'http://localhost:5173'
const REDIRECT_URI = `${APP_ORIGIN}/`
const LIFETIME_SECONDS = 8 * 60 * 60

const { publicKey, privateKey } = generateKeyPairSync('rsa', { modulusLength: 2048 })
const kid = randomUUID()
const codes = new Map()

const b64 = (value) => Buffer.from(JSON.stringify(value)).toString('base64url')
const escapeHtml = (s) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`)

function jwt(claims) {
  const now = Math.floor(Date.now() / 1000)
  const body = `${b64({ alg: 'RS256', typ: 'JWT', kid })}.${b64({
    iss: ISSUER, iat: now, exp: now + LIFETIME_SECONDS, jti: randomUUID(), ...claims,
  })}`
  return `${body}.${sign('RSA-SHA256', Buffer.from(body), privateKey).toString('base64url')}`
}

function loginPage(params) {
  const hidden = ['redirect_uri', 'state', 'nonce', 'code_challenge']
    .map((k) => `<input type="hidden" name="${k}" value="${escapeHtml(params.get(k) ?? '')}">`).join('')
  return `<!doctype html><html lang="en"><meta name="viewport" content="width=device-width"><title>Dev login</title>
<style>body{font:16px system-ui;max-width:22rem;margin:15vh auto;padding:0 1rem}input,button{font:inherit;padding:.6rem;width:100%;box-sizing:border-box;margin-top:.5rem}</style>
<h1>Dev login</h1><p>Local development only. The same name is always the same user.</p>
<form method="post" action="/oauth2/authorize">${hidden}
<label>Name <input name="username" required maxlength="30" pattern="[A-Za-z0-9_\\-]+" autofocus></label><button>Sign in</button></form></html>`
}

async function readForm(req) {
  let body = ''
  for await (const chunk of req) {
    body += chunk
    if (body.length > 10_000) throw new Error('Body too large')
  }
  return new URLSearchParams(body)
}

async function handle(req, res) {
  const url = new URL(req.url, `http://localhost:${PORT}`)
  const json = (status, value) => {
    res.writeHead(status, { 'content-type': 'application/json' })
    res.end(JSON.stringify(value))
  }
  const redirect = (location) => {
    res.writeHead(302, { location })
    res.end()
  }
  res.setHeader('access-control-allow-origin', APP_ORIGIN)
  res.setHeader('access-control-allow-headers', 'content-type,authorization')

  switch (`${req.method} ${url.pathname}`) {
    case 'GET /.well-known/openid-configuration':
      return json(200, {
        issuer: ISSUER,
        authorization_endpoint: `${ISSUER}/oauth2/authorize`,
        token_endpoint: `${ISSUER}/oauth2/token`,
        jwks_uri: `${ISSUER}/.well-known/jwks.json`,
        response_types_supported: ['code'],
        subject_types_supported: ['public'],
        id_token_signing_alg_values_supported: ['RS256'],
        code_challenge_methods_supported: ['S256'],
      })
    case 'GET /.well-known/jwks.json':
      return json(200, { keys: [{ ...publicKey.export({ format: 'jwk' }), kid, use: 'sig', alg: 'RS256' }] })
    case 'GET /oauth2/authorize':
      res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' })
      return res.end(loginPage(url.searchParams))
    case 'POST /oauth2/authorize': {
      const form = await readForm(req)
      const username = form.get('username') ?? ''
      if (form.get('redirect_uri') !== REDIRECT_URI || !/^[\w-]{1,30}$/.test(username)) {
        return json(400, { error: 'invalid_request' })
      }
      const code = randomUUID()
      codes.set(code, { username, nonce: form.get('nonce'), challenge: form.get('code_challenge') })
      return redirect(`${REDIRECT_URI}?${new URLSearchParams({ code, state: form.get('state') ?? '' })}`)
    }
    case 'POST /oauth2/token': {
      const form = await readForm(req)
      const login = codes.get(form.get('code'))
      codes.delete(form.get('code'))
      const challenge = createHash('sha256').update(form.get('code_verifier') ?? '').digest('base64url')
      if (!login || login.challenge !== challenge || form.get('client_id') !== CLIENT_ID) {
        return json(400, { error: 'invalid_grant' })
      }
      const sub = `dev-${login.username.toLowerCase()}`
      return json(200, {
        token_type: 'Bearer',
        expires_in: LIFETIME_SECONDS,
        access_token: jwt({ sub, token_use: 'access', client_id: CLIENT_ID, scope: 'openid email' }),
        id_token: jwt({
          sub, aud: CLIENT_ID, token_use: 'id', email: `${login.username.toLowerCase()}@example.test`,
          ...(login.nonce ? { nonce: login.nonce } : {}),
        }),
      })
    }
    case 'GET /logout':
      return redirect(REDIRECT_URI)
    default:
      return req.method === 'OPTIONS' ? json(204, '') : json(404, { error: 'not_found' })
  }
}

createServer((req, res) => {
  handle(req, res).catch((error) => {
    console.error(error.message)
    if (!res.headersSent) res.writeHead(400)
    res.end()
  })
}).listen(PORT, '127.0.0.1', () => console.log(`Dev login on ${ISSUER} (local development only)`))
