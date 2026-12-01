import { useEffect, useState } from 'react'
import { getGeneratedImage } from '../services/generatedImageStore.js'

function GeneratedImage({ item, className }) {
  const [loadedImage, setLoadedImage] = useState({ id: '', source: '', unavailable: false })

  useEffect(() => {
    if (item.imageStorage !== 'indexeddb') return undefined

    let active = true
    let objectUrl = ''
    getGeneratedImage(item.id)
      .then((blob) => {
        if (!blob) throw new Error('Generated image is not available in local browser storage.')
        objectUrl = URL.createObjectURL(blob)
        if (active) setLoadedImage({ id: item.id, source: objectUrl, unavailable: false })
        else URL.revokeObjectURL(objectUrl)
      })
      .catch((error) => {
        console.warn('Could not load a saved SketchPrompt image.', error)
        if (active) setLoadedImage({ id: item.id, source: '', unavailable: true })
      })

    return () => {
      active = false
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [item.id, item.imageStorage, item.imageUrl])

  const isLoadedItem = loadedImage.id === item.id
  const source = item.imageStorage === 'indexeddb'
    ? isLoadedItem ? loadedImage.source : ''
    : item.imageUrl
  const unavailable = isLoadedItem && loadedImage.unavailable

  if (unavailable) {
    return <div className={`${className} stored-image-error`} role="img" aria-label={`${item.prompt}. Saved image unavailable.`}>Saved image unavailable</div>
  }

  return source ? <img className={className} src={source} alt={item.prompt} /> : <div className={`${className} stored-image-loading`} role="status">Loading saved image…</div>
}

export default GeneratedImage
