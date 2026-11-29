// Thin promise wrapper over IndexedDB. All personal data lives here, on this device only.

export const DB_NAME = 'iron-soldier';
export const DB_VERSION = 1;

export const STORES = {
  kv: { keyPath: 'key' },
  workouts: { keyPath: 'id', index: 'date' },
  measurements: { keyPath: 'id', index: 'date' },
  photos: { keyPath: 'id', index: 'date' },
  nutrition: { keyPath: 'date' },
  recovery: { keyPath: 'date' },
  pain: { keyPath: 'id' },
  foods: { keyPath: 'id' },
  notiflog: { keyPath: 'key' },
};

let dbPromise = null;

export function open() {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      for (const [name, cfg] of Object.entries(STORES)) {
        if (db.objectStoreNames.contains(name)) continue;
        const os = db.createObjectStore(name, { keyPath: cfg.keyPath });
        if (cfg.index) os.createIndex(cfg.index, cfg.index, { unique: false });
      }
    };
    req.onsuccess = () => {
      const db = req.result;
      db.onversionchange = () => db.close();
      resolve(db);
    };
    req.onerror = () => reject(req.error);
    req.onblocked = () => reject(new Error('Database upgrade blocked by another open tab.'));
  });
  return dbPromise;
}

function wrap(req) {
  return new Promise((resolve, reject) => {
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function store(name, mode = 'readonly') {
  const db = await open();
  return db.transaction(name, mode).objectStore(name);
}

export async function get(name, key) { return wrap((await store(name)).get(key)); }
export async function all(name) { return wrap((await store(name)).getAll()); }
export async function put(name, value) { return wrap((await store(name, 'readwrite')).put(value)); }
export async function del(name, key) { return wrap((await store(name, 'readwrite')).delete(key)); }
export async function clear(name) { return wrap((await store(name, 'readwrite')).clear()); }

/** Replace the full content of several stores in one transaction (used by backup restore). */
export async function replaceAll(data) {
  const db = await open();
  const names = Object.keys(STORES);
  return new Promise((resolve, reject) => {
    const tx = db.transaction(names, 'readwrite');
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
    tx.onabort = () => reject(tx.error || new Error('Restore aborted'));
    for (const name of names) {
      const os = tx.objectStore(name);
      os.clear();
      for (const row of data[name] || []) os.put(row);
    }
  });
}

export const kv = {
  async get(key, fallback) {
    const row = await get('kv', key);
    return row ? row.value : fallback;
  },
  set(key, value) { return put('kv', { key, value }); },
};
