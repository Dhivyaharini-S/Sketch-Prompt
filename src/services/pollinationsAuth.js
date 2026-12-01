const AUTHORIZATION_URL = 'https://enter.pollinations.ai/authorize'
const TOKEN_URL = 'https://enter.pollinations.ai/api/oauth/token'
const PENDING_AUTH_KEY = 'sketchprompt.pollinations.pending'
const ACCESS_TOKEN_KEY = 'sketchprompt.pollinations.session'

const CLIENT_ID = (import.meta.env?.VITE_POLLINATIONS_APP_KEY || '').trim()

function base64UrlEncode(bytes) {
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
}

function randomToken(byteLength = 32) {
  const bytes = crypto.getRandomValues(new Uint8Array(byteLength))
  return base64UrlEncode(bytes)
}

async function createCodeChallenge(verifier) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(verifier))
  return base64UrlEncode(new Uint8Array(digest))
}

export function getPollinationsAccessToken() {
  try {
    const saved = JSON.parse(sessionStorage.getItem(ACCESS_TOKEN_KEY) || 'null')
    if (!saved?.token || !Number.isFinite(saved.expiresAt) || saved.expiresAt <= Date.now()) {
      sessionStorage.removeItem(ACCESS_TOKEN_KEY)
      return ''
    }
    return saved.token
  } catch (error) {
    console.warn('Could not read the Pollinations session from browser storage.', error)
    return ''
  }
}

export async function startPollinationsAuthorization() {
  if (!globalThis.crypto?.subtle) {
    throw new Error('Secure browser cryptography is unavailable. Use localhost or deploy this app over HTTPS to connect Pollinations.')
  }

  const verifier = randomToken(48)
  const state = randomToken()
  const redirectUri = `${window.location.origin}${window.location.pathname}`
  const codeChallenge = await createCodeChallenge(verifier)

  sessionStorage.setItem(PENDING_AUTH_KEY, JSON.stringify({ verifier, state, redirectUri }))
  const authorization = new URL(AUTHORIZATION_URL)
  authorization.searchParams.set('response_type', 'code')
  authorization.searchParams.set('redirect_uri', redirectUri)
  authorization.searchParams.set('models', 'tongyi-mai/z-image-turbo')
  authorization.searchParams.set('budget', '1')
  authorization.searchParams.set('expiry', '7')
  authorization.searchParams.set('state', state)
  authorization.searchParams.set('code_challenge', codeChallenge)
  authorization.searchParams.set('code_challenge_method', 'S256')
  if (CLIENT_ID) authorization.searchParams.set('client_id', CLIENT_ID)

  window.location.assign(authorization.toString())
}

function takeOAuthCallback() {
  const callbackUrl = new URL(window.location.href)
  const code = callbackUrl.searchParams.get('code')
  const returnedState = callbackUrl.searchParams.get('state')
  const providerError = callbackUrl.searchParams.get('error')
  const providerErrorDescription = callbackUrl.searchParams.get('error_description')

  if (!code && !providerError) return null

  callbackUrl.searchParams.delete('code')
  callbackUrl.searchParams.delete('state')
  callbackUrl.searchParams.delete('error')
  callbackUrl.searchParams.delete('error_description')
  window.history.replaceState({}, '', `${callbackUrl.pathname}${callbackUrl.search}${callbackUrl.hash}`)

  let pending
  try {
    pending = JSON.parse(sessionStorage.getItem(PENDING_AUTH_KEY) || 'null')
    sessionStorage.removeItem(PENDING_AUTH_KEY)
  } catch (error) {
    throw new Error(`Could not read the pending provider authorization: ${error.message}`)
  }

  if (providerError) {
    if (providerError === 'access_denied') throw new Error('Pollinations access was declined. No API connection was made.')
    throw new Error(providerErrorDescription || `Pollinations authorization failed: ${providerError}`)
  }
  if (!pending?.verifier || !pending.redirectUri || !returnedState || returnedState !== pending.state) {
    throw new Error('The Pollinations sign-in could not be verified. Please connect again.')
  }

  return { code, ...pending }
}

export async function finishPollinationsAuthorization() {
  const callback = takeOAuthCallback()
  if (!callback) return ''

  const body = new URLSearchParams({
    grant_type: 'authorization_code',
    code: callback.code,
    redirect_uri: callback.redirectUri,
    code_verifier: callback.verifier,
  })
  if (CLIENT_ID) body.set('client_id', CLIENT_ID)

  let response
  try {
    response = await fetch(TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded', Accept: 'application/json' },
      body,
    })
  } catch {
    throw new Error('Could not reach Pollinations to finish sign-in. Check your connection and try again.')
  }

  let payload
  try {
    payload = await response.json()
  } catch {
    throw new Error('Pollinations returned an invalid sign-in response.')
  }

  if (!response.ok || !payload.access_token) {
    const detail = payload.error_description || payload.error || payload.message
    throw new Error(typeof detail === 'string' ? detail : `Pollinations sign-in failed (${response.status}).`)
  }

  const expiresIn = Number(payload.expires_in)
  const session = {
    token: payload.access_token,
    expiresAt: Date.now() + (Number.isFinite(expiresIn) && expiresIn > 0 ? expiresIn : 3600) * 1000,
  }
  try {
    sessionStorage.setItem(ACCESS_TOKEN_KEY, JSON.stringify(session))
  } catch {
    throw new Error('Could not save your temporary Pollinations session in this browser tab.')
  }

  return session.token
}

export function disconnectPollinations() {
  sessionStorage.removeItem(ACCESS_TOKEN_KEY)
  sessionStorage.removeItem(PENDING_AUTH_KEY)
}
