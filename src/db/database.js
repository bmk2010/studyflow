/**
 * Minimal IndexedDB access layer. Every method returns a promise; the whole
 * app persists through these helpers so there is a single source of truth.
 */

export const DB_NAME = 'studyflow'
export const DB_VERSION = 1

export const STORES = {
  sessions: 'sessions',
  tasks: 'tasks',
  subjects: 'subjects',
  goals: 'goals',
  meta: 'meta',
}

let dbPromise = null

function openDB() {
  if (dbPromise) return dbPromise

  dbPromise = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB is not available in this browser.'))
      return
    }

    const request = indexedDB.open(DB_NAME, DB_VERSION)

    request.onupgradeneeded = () => {
      const db = request.result

      if (!db.objectStoreNames.contains(STORES.sessions)) {
        const store = db.createObjectStore(STORES.sessions, { keyPath: 'id' })
        store.createIndex('date', 'date', { unique: false })
        store.createIndex('startedAt', 'startedAt', { unique: false })
        store.createIndex('subjectId', 'subjectId', { unique: false })
      }

      if (!db.objectStoreNames.contains(STORES.tasks)) {
        const store = db.createObjectStore(STORES.tasks, { keyPath: 'id' })
        store.createIndex('completed', 'completed', { unique: false })
        store.createIndex('subjectId', 'subjectId', { unique: false })
      }

      if (!db.objectStoreNames.contains(STORES.subjects)) {
        db.createObjectStore(STORES.subjects, { keyPath: 'id' })
      }

      if (!db.objectStoreNames.contains(STORES.goals)) {
        db.createObjectStore(STORES.goals, { keyPath: 'id' })
      }

      if (!db.objectStoreNames.contains(STORES.meta)) {
        db.createObjectStore(STORES.meta, { keyPath: 'key' })
      }
    }

    request.onsuccess = () => {
      const db = request.result
      db.onversionchange = () => db.close()
      resolve(db)
    }

    request.onerror = () => reject(request.error ?? new Error('Could not open the database.'))
    request.onblocked = () => reject(new Error('The database is blocked by another tab.'))
  })

  return dbPromise
}

async function withStore(storeName, mode, callback) {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    let transaction
    try {
      transaction = db.transaction(storeName, mode)
    } catch (error) {
      reject(error)
      return
    }
    const store = transaction.objectStore(storeName)
    let result

    try {
      result = callback(store)
    } catch (error) {
      reject(error)
      return
    }

    transaction.oncomplete = () => resolve(result)
    transaction.onerror = () => reject(transaction.error ?? new Error('Database write failed.'))
    transaction.onabort = () => reject(transaction.error ?? new Error('Database transaction aborted.'))
  })
}

function requestResult(request) {
  return new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result)
    request.onerror = () => reject(request.error)
  })
}

export async function getAll(storeName) {
  const db = await openDB()
  return new Promise((resolve, reject) => {
    const request = db.transaction(storeName, 'readonly').objectStore(storeName).getAll()
    request.onsuccess = () => resolve(request.result ?? [])
    request.onerror = () => reject(request.error)
  })
}

export async function getOne(storeName, key) {
  const db = await openDB()
  return requestResult(db.transaction(storeName, 'readonly').objectStore(storeName).get(key))
}

export function putOne(storeName, value) {
  return withStore(storeName, 'readwrite', (store) => store.put(value))
}

export function putMany(storeName, values) {
  return withStore(storeName, 'readwrite', (store) => {
    values.forEach((value) => store.put(value))
  })
}

export function deleteOne(storeName, key) {
  return withStore(storeName, 'readwrite', (store) => store.delete(key))
}

export function clearStore(storeName) {
  return withStore(storeName, 'readwrite', (store) => store.clear())
}

export async function getMeta(key) {
  const record = await getOne(STORES.meta, key)
  return record?.value ?? null
}

export function setMeta(key, value) {
  return putOne(STORES.meta, { key, value })
}

export function deleteMeta(key) {
  return deleteOne(STORES.meta, key)
}

export async function clearAll() {
  await Promise.all(Object.values(STORES).map((store) => clearStore(store)))
}
