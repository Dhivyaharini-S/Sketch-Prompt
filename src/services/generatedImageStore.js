const DATABASE_NAME = 'sketchprompt.images'
const STORE_NAME = 'generated'
const DATABASE_VERSION = 1

function openDatabase() {
  if (!globalThis.indexedDB) {
    return Promise.reject(new Error('This browser does not support local image storage.'))
  }

  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DATABASE_NAME, DATABASE_VERSION)
    request.onupgradeneeded = () => {
      if (!request.result.objectStoreNames.contains(STORE_NAME)) {
        request.result.createObjectStore(STORE_NAME)
      }
    }
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(new Error('Could not open local image storage.'))
    request.onblocked = () => reject(new Error('Local image storage is blocked by another open tab.'))
  })
}

export async function saveGeneratedImage(id, blob) {
  const database = await openDatabase()
  try {
    await new Promise((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, 'readwrite')
      transaction.objectStore(STORE_NAME).put(blob, id)
      transaction.oncomplete = resolve
      transaction.onerror = () => reject(new Error('Could not save the generated image in this browser.'))
      transaction.onabort = () => reject(new Error('Saving the generated image was interrupted.'))
    })
  } finally {
    database.close()
  }
}

export async function getGeneratedImage(id) {
  const database = await openDatabase()
  try {
    return await new Promise((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, 'readonly')
      const request = transaction.objectStore(STORE_NAME).get(id)
      request.onsuccess = () => resolve(request.result || null)
      request.onerror = () => reject(new Error('Could not read the generated image from this browser.'))
      transaction.onabort = () => reject(new Error('Reading the generated image was interrupted.'))
    })
  } finally {
    database.close()
  }
}

export async function deleteGeneratedImage(id) {
  const database = await openDatabase()
  try {
    await new Promise((resolve, reject) => {
      const transaction = database.transaction(STORE_NAME, 'readwrite')
      transaction.objectStore(STORE_NAME).delete(id)
      transaction.oncomplete = resolve
      transaction.onerror = () => reject(new Error('Could not remove the image from this browser.'))
      transaction.onabort = () => reject(new Error('Removing the image was interrupted.'))
    })
  } finally {
    database.close()
  }
}
