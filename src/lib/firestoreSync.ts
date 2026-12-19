import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type Timestamp,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase.ts';

// Synchronized verbatim with firebase-blueprint.json constraints
export const FIRESTORE_ID_PATTERN = /^[a-zA-Z0-9_-]+$/;
export const FIRESTORE_MODULE_PATTERN = /^[a-z_]+$/;
export const SHIFT_TITLE_MIN_LENGTH = 1;
export const SHIFT_TITLE_MAX_LENGTH = 120;
export const MODULE_MAX_LENGTH = 40;

export interface ShiftReminderRecord {
  id: string;
  ownerId: string;
  facilityId: number;
  title: string;
  priority: 'routine' | 'urgent';
  status: 'open' | 'done';
  createdAt?: Timestamp | null;
  updatedAt?: Timestamp | null;
}

export interface WorkspacePreferenceRecord {
  ownerId: string;
  defaultModule: string;
  lastFacilityId: number;
  compactTables: boolean;
}

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 128);
  return cleaned || `item_${Date.now()}`;
}

export async function loadWorkspacePreferences(
  uid: string,
): Promise<WorkspacePreferenceRecord | null> {
  if (!uid || !auth.currentUser || !auth.currentUser.emailVerified) return null;
  const docId = sanitizeId(uid);
  const path = `workspaces/${docId}`;
  try {
    const snap = await getDoc(doc(db, 'workspaces', docId));
    if (!snap.exists()) return null;
    return snap.data() as WorkspacePreferenceRecord;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveWorkspacePreferences(
  uid: string,
  prefs: { defaultModule: string; lastFacilityId: number; compactTables: boolean },
): Promise<void> {
  if (!uid || !auth.currentUser || !auth.currentUser.emailVerified) return;
  const docId = sanitizeId(uid);
  const moduleKey = FIRESTORE_MODULE_PATTERN.test(prefs.defaultModule)
    ? prefs.defaultModule.slice(0, MODULE_MAX_LENGTH)
    : 'dashboard';
  const facilityId =
    Number.isInteger(prefs.lastFacilityId) && prefs.lastFacilityId >= 0 && prefs.lastFacilityId <= 1000000
      ? prefs.lastFacilityId
      : 0;
  const compactTables = Boolean(prefs.compactTables);

  const ref = doc(db, 'workspaces', docId);
  const path = `workspaces/${docId}`;

  try {
    const existing = await getDoc(ref);
    if (!existing.exists()) {
      await setDoc(ref, {
        ownerId: docId,
        defaultModule: moduleKey,
        lastFacilityId: facilityId,
        compactTables,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      const data = existing.data();
      if (
        data?.defaultModule === moduleKey &&
        data?.lastFacilityId === facilityId &&
        data?.compactTables === compactTables
      ) {
        return; // Skip no-op writes
      }
      await updateDoc(ref, {
        defaultModule: moduleKey,
        lastFacilityId: facilityId,
        compactTables,
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export function subscribeShiftReminders(
  uid: string,
  onUpdate: (items: ShiftReminderRecord[]) => void,
  onError?: (err: Error) => void,
): () => void {
  const path = 'shift_reminders';
  const q = query(
    collection(db, path),
    where('ownerId', '==', uid),
    limit(20),
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const rows: ShiftReminderRecord[] = snapshot.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<ShiftReminderRecord, 'id'>),
      }));
      rows.sort((a, b) => {
        if (a.status !== b.status) return a.status === 'open' ? -1 : 1;
        const aSec = a.createdAt?.seconds ?? 0;
        const bSec = b.createdAt?.seconds ?? 0;
        return bSec - aSec;
      });
      onUpdate(rows);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError) onError(wrapped as Error);
      }
    },
  );
}

export async function createShiftReminder(
  uid: string,
  facilityId: number,
  rawTitle: string,
  priority: 'routine' | 'urgent',
): Promise<void> {
  if (!auth.currentUser?.emailVerified) {
    throw new Error('Verified email authentication is required to save reminders.');
  }
  const title = rawTitle.trim().slice(0, SHIFT_TITLE_MAX_LENGTH);
  if (title.length < SHIFT_TITLE_MIN_LENGTH) {
    throw new Error('Please enter a shift reminder title.');
  }
  const safeFacilityId =
    Number.isInteger(facilityId) && facilityId >= 0 && facilityId <= 1000000 ? facilityId : 0;
  const id = sanitizeId(`rem_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`);
  const path = `shift_reminders/${id}`;

  try {
    await setDoc(doc(db, 'shift_reminders', id), {
      ownerId: uid,
      facilityId: safeFacilityId,
      title,
      priority: priority === 'urgent' ? 'urgent' : 'routine',
      status: 'open',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function markShiftReminderDone(reminderId: string): Promise<void> {
  const safeId = sanitizeId(reminderId);
  const path = `shift_reminders/${safeId}`;
  try {
    await updateDoc(doc(db, 'shift_reminders', safeId), {
      status: 'done',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteShiftReminder(reminderId: string): Promise<void> {
  const safeId = sanitizeId(reminderId);
  const path = `shift_reminders/${safeId}`;
  try {
    await deleteDoc(doc(db, 'shift_reminders', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
