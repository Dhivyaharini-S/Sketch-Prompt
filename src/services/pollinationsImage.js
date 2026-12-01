const IMAGE_ENDPOINT = 'https://gen.pollinations.ai/image/'
const IMAGE_MODEL = 'tongyi-mai/z-image-turbo'
const REQUEST_TIMEOUT_MS = 120_000

const dimensionsByRatio = {
  '1:1': { width: 1024, height: 1024 },
  '3:4': { width: 768, height: 1024 },
  '16:9': { width: 1536, height: 864 },
}

function getProviderError(status, body) {
  let detail = ''
  try {
    const payload = JSON.parse(body)
    detail = payload?.error?.message || payload?.message || ''
  } catch {
    detail = body.slice(0, 240)
  }

  if (status === 401) return 'Your Pollinations session is missing or expired. Reconnect in Settings.'
  if (status === 402) return `Pollinations could not cover this request. Check your account balance and approved budget.${detail ? ` ${detail}` : ''}`
  if (status === 403) return `This Pollinations key is not allowed to use the selected image model.${detail ? ` ${detail}` : ''}`
  if (status === 429) return 'Pollinations rate limit reached. Wait a moment, then try again.'
  if (status >= 500) return `Pollinations image generation is temporarily unavailable (${status}). Try again shortly.`
  return detail || `Pollinations rejected the image request (${status}).`
}

export async function generatePollinationsImage({ accessToken, prompt, style, aspectRatio }) {
  if (!accessToken) throw new Error('Connect your Pollinations account in Settings before generating an image.')

  const dimensions = dimensionsByRatio[aspectRatio]
  if (!dimensions) throw new Error('Choose a supported aspect ratio.')

  const styledPrompt = style ? `${prompt}, ${style.toLowerCase()} art style` : prompt
  const seed = crypto.getRandomValues(new Uint32Array(1))[0] % 2_147_483_648
  const url = new URL(`${IMAGE_ENDPOINT}${encodeURIComponent(styledPrompt)}`)
  url.searchParams.set('model', IMAGE_MODEL)
  url.searchParams.set('width', String(dimensions.width))
  url.searchParams.set('height', String(dimensions.height))
  url.searchParams.set('seed', String(seed))
  url.searchParams.set('safe', 'true')

  const controller = new AbortController()
  const timeoutId = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)

  try {
    let response
    try {
      response = await fetch(url, {
        headers: { Authorization: `Bearer ${accessToken}`, Accept: 'image/*, application/json' },
        signal: controller.signal,
      })
    } catch (error) {
      if (error.name === 'AbortError') {
        throw new Error('Image generation timed out after two minutes. Please try again.')
      }
      throw new Error('Could not reach Pollinations. Check your connection and try again.')
    }

    if (!response.ok) {
      const body = await response.text()
      throw new Error(getProviderError(response.status, body))
    }

    const contentType = response.headers.get('content-type') || ''
    if (!contentType.startsWith('image/')) {
      throw new Error('Pollinations returned a response that was not an image.')
    }

    const blob = await response.blob()
    if (!blob.size) throw new Error('Pollinations returned an empty image.')

    return { blob, contentType, model: IMAGE_MODEL }
  } finally {
    window.clearTimeout(timeoutId)
  }
}
