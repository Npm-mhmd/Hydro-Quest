const STORAGE_KEY = 'hydroquest.state.v1';

let memoryFallback = null;

function getStorage() {
  try {
    if (typeof window !== 'undefined' && window.localStorage) return window.localStorage;
  } catch (error) {
    return null;
  }
  return null;
}

export async function loadStoredState() {
  const storage = getStorage();
  if (!storage) {
    return {
      state: memoryFallback,
      error: typeof window !== 'undefined' ? 'Browser storage is unavailable. Progress will last for this session only.' : null,
    };
  }
  try {
    const raw = storage.getItem(STORAGE_KEY);
    if (!raw) return { state: memoryFallback, error: null };
    try {
      return { state: JSON.parse(raw), error: null };
    } catch (parseError) {
      return { state: null, error: 'Saved progress was corrupted and could not be read.' };
    }
  } catch (error) {
    return { state: memoryFallback, error: 'Could not read saved progress from browser storage.' };
  }
}

export async function saveStoredState(state) {
  memoryFallback = state;
  const storage = getStorage();
  if (!storage) {
    return { ok: false, error: 'Browser storage is unavailable. Progress will last for this session only.' };
  }
  try {
    storage.setItem(STORAGE_KEY, JSON.stringify(state));
    return { ok: true };
  } catch (error) {
    return { ok: false, error: 'Browser storage is full or blocked. Progress may not persist.' };
  }
}

export async function clearStoredState() {
  memoryFallback = null;
  const storage = getStorage();
  if (!storage) return { ok: true };
  try {
    storage.removeItem(STORAGE_KEY);
    return { ok: true };
  } catch (error) {
    return { ok: false, error: 'Could not clear browser storage.' };
  }
}
