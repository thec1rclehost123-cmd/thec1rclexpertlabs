const STORAGE_KEY = 'c1rcle:door-device:v1';
const DEVICE_ID_PATTERN = /^[0-9a-f-]{36}$/i;
let unsavedDeviceId: string | null = null;

/**
 * One id per browser, and not a secret. The backend counts live devices per
 * door code, so a new id on every page load would use up another place on each
 * refresh. It also names which saved Door Mode draft belongs to this device.
 */
export function doorDeviceId(): string {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved !== null && DEVICE_ID_PATTERN.test(saved)) return saved;
    const created = unsavedDeviceId ?? crypto.randomUUID();
    window.localStorage.setItem(STORAGE_KEY, created);
    return created;
  } catch {
    // Storage can be blocked. Keep one id for as long as the page is open.
    unsavedDeviceId ??= crypto.randomUUID();
    return unsavedDeviceId;
  }
}
