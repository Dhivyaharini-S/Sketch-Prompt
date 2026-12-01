const REQUEST_TIMEOUT_MS = 120_000

function getImageFromResponse(payload) {
  const candidate = payload?.images?.[0]
    || payload?.data?.[0]
    || payload?.image
    || payload

  if (typeof candidate === 'string') return candidate
  if (candidate && typeof candidate === 'object') {
    if (typeof candidate.url === 'string') return candidate.url
    if (typeof candidate.imageUrl === 'string') return candidate.imageUrl
    if (typeof candidate.b64_json === 'string') return `data:image/png;base64,${candidate.b64_json}`
    if (typeof candidate.base64 === 'string') return `data:image/png;base64,${candidate.base64}`
  }
  return null
}

export async function generateImage({ endpoint, prompt, style, aspectRatio }) {
  const controller = new AbortController()
  const timeoutId = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS)

  try {
    let response
    try {
      response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify({ prompt, style, aspectRatio }),
        signal: controller.signal,
      })
    } catch (error) {
      if (error.name === 'AbortError') {
        throw new Error('The image request timed out after two minutes. Please try again.')
      }
      throw new Error('Could not reach your image endpoint. Check the URL, network, and CORS settings.')
    }

    const contentType = response.headers.get('content-type') || ''
    let payload
    if (contentType.includes('application/json')) {
      try {
        payload = await response.json()
      } catch {
        throw new Error('The image endpoint returned invalid JSON.')
      }
    } else {
      const body = await response.text()
      if (!response.ok) {
        throw new Error(body.trim().slice(0, 300) || `Image endpoint returned an error (${response.status}).`)
      }
      throw new Error('The image endpoint must return JSON containing an image URL or base64 image.')
    }

    if (!response.ok) {
      const detail = payload?.error?.message || payload?.error || payload?.message
      throw new Error(typeof detail === 'string' ? detail : `Image endpoint returned an error (${response.status}).`)
    }

    const imageUrl = getImageFromResponse(payload)
    if (!imageUrl || !/^(https?:\/\/|data:image\/)/i.test(imageUrl)) {
      throw new Error('The endpoint succeeded but did not return a usable image. Return a URL or base64 image in JSON.')
    }

    return { imageUrl }
  } finally {
    window.clearTimeout(timeoutId)
  }
}
