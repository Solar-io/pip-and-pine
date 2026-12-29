// Backup housekeeping around the library. These keys never enter a backup file.
type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>;
export const BACKUP_KEY = 'pip-and-pine:backup:1';
export const VERSION_KEY = 'pip-and-pine:version:1';
export const BEFORE_UPDATE_KEY = 'pip-and-pine:before-update:1';
export const REMIND_AFTER = 14 * 86_400_000;

/** A backup, or "Later": both restart the wait. */
export function noteBackup(storage: Store, now = Date.now()) {
  try { storage.setItem(BACKUP_KEY, String(now)); } catch { /* A reminder is never worth an error. */ }
}

/** True two weeks after the last backup, "Later", or the first visit with saved games. */
export function reminderDue(storage: Store, hasSaves: boolean, now = Date.now()) {
  if (!hasSaves) return false;
  try {
    const at = Number(storage.getItem(BACKUP_KEY));
    if (at > 0 && at <= now) return now - at >= REMIND_AFTER;
    noteBackup(storage, now);
  } catch { /* Storage is unavailable; the main warning already says so. */ }
  return false;
}

/**
 * The first time a new version opens, keep the library as the old one left it. Only one copy:
 * a browser allows a few megabytes in all, and the games themselves come first.
 */
export function keepBeforeUpdate(storage: Store, library: string | null, version: string) {
  try {
    if (storage.getItem(VERSION_KEY) === version) return;
    if (library !== null) storage.setItem(BEFORE_UPDATE_KEY, library);
    storage.setItem(VERSION_KEY, version);
  } catch { /* No room. Never block play; try again next visit. */ }
}

export function beforeUpdate(storage: Store) {
  try { return storage.getItem(BEFORE_UPDATE_KEY); } catch { return null; }
}

export function dropBeforeUpdate(storage: Store) {
  try { storage.removeItem(BEFORE_UPDATE_KEY); } catch { /* Nothing more to do. */ }
}
