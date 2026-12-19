// Talks to Cognito directly over HTTPS (no SDK needed).
const REGION = import.meta.env.VITE_COGNITO_REGION
const CLIENT_ID = import.meta.env.VITE_COGNITO_CLIENT_ID
const STORAGE_KEY = 'buildopt-auth'

export class AuthError extends Error {
  constructor(code, message) {
    super(message)
    this.code = code
  }
}

async function cognito(action, body) {
  const res = await fetch(`https://cognito-idp.${REGION}.amazonaws.com/`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-amz-json-1.1',
      'X-Amz-Target': `AWSCognitoIdentityProviderService.${action}`,
    },
    body: JSON.stringify({ ClientId: CLIENT_ID, ...body }),
  })
  const data = await res.json().catch(() => ({}))
  if (!res.ok) {
    const code = (data.__type ?? 'UnknownError').split('#').pop()
    throw new AuthError(code, data.message ?? 'Sign-in failed')
  }
  return data
}

// Reads the claims from a JWT (no signature check; the API does that).
export function decodeToken(token) {
  const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
  const bytes = Uint8Array.from(atob(payload), (c) => c.charCodeAt(0))
  return JSON.parse(new TextDecoder().decode(bytes))
}

// Tokens live in localStorage when "keep me signed in" is on, else sessionStorage.
export function loadSession() {
  const raw = localStorage.getItem(STORAGE_KEY) ?? sessionStorage.getItem(STORAGE_KEY)
  return raw ? JSON.parse(raw) : null
}

function saveSession(session) {
  const store = session.remember ? localStorage : sessionStorage
  store.setItem(STORAGE_KEY, JSON.stringify(session))
}

export function clearSession() {
  localStorage.removeItem(STORAGE_KEY)
  sessionStorage.removeItem(STORAGE_KEY)
}

function sessionFrom(result, remember, refreshToken) {
  const session = {
    idToken: result.IdToken,
    refreshToken: result.RefreshToken ?? refreshToken,
    remember,
  }
  saveSession(session)
  return session
}

// Returns { session } on success, or { challenge } when a new password is needed.
export async function signIn(username, password, remember) {
  const data = await cognito('InitiateAuth', {
    AuthFlow: 'USER_PASSWORD_AUTH',
    AuthParameters: { USERNAME: username, PASSWORD: password },
  })
  if (data.ChallengeName === 'NEW_PASSWORD_REQUIRED') {
    return { challenge: { username, cognitoSession: data.Session, remember } }
  }
  if (!data.AuthenticationResult) throw new AuthError('UnsupportedChallenge', 'Sign-in step not supported')
  return { session: sessionFrom(data.AuthenticationResult, remember) }
}

// First sign-in with a temporary password: set a permanent one.
export async function completeNewPassword(challenge, newPassword) {
  const data = await cognito('RespondToAuthChallenge', {
    ChallengeName: 'NEW_PASSWORD_REQUIRED',
    Session: challenge.cognitoSession,
    ChallengeResponses: { USERNAME: challenge.username, NEW_PASSWORD: newPassword },
  })
  return sessionFrom(data.AuthenticationResult, challenge.remember)
}

// Returns a valid ID token, refreshing it if it expires within a minute.
export async function getIdToken() {
  const session = loadSession()
  if (!session) return null

  const { exp } = decodeToken(session.idToken)
  if (exp * 1000 - Date.now() > 60_000) return session.idToken

  try {
    const data = await cognito('InitiateAuth', {
      AuthFlow: 'REFRESH_TOKEN_AUTH',
      AuthParameters: { REFRESH_TOKEN: session.refreshToken },
    })
    return sessionFrom(data.AuthenticationResult, session.remember, session.refreshToken).idToken
  } catch {
    clearSession()
    return null
  }
}

export async function signOut() {
  const session = loadSession()
  clearSession()
  if (session) await cognito('RevokeToken', { Token: session.refreshToken }).catch(() => {})
}
