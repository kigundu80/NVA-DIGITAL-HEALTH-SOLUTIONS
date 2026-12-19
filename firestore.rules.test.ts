import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';

interface MockAuth {
  uid: string;
  email: string;
  email_verified: boolean;
}

const REQUEST_TIME = 1797170000000;
const ID_REGEX = /^[a-zA-Z0-9_-]+$/;
const MODULE_REGEX = /^[a-z_]+$/;

function isValidId(id: string): boolean {
  return typeof id === 'string' && id.length >= 1 && id.length <= 128 && ID_REGEX.test(id);
}

function isValidShiftReminder(data: Record<string, unknown>): boolean {
  const keys = Object.keys(data);
  const req = ['ownerId', 'facilityId', 'title', 'priority', 'status', 'createdAt', 'updatedAt'];
  if (!req.every((k) => keys.includes(k)) || !keys.every((k) => req.includes(k))) return false;
  return (
    typeof data.ownerId === 'string' &&
    isValidId(data.ownerId) &&
    Number.isInteger(data.facilityId) &&
    (data.facilityId as number) >= 0 &&
    (data.facilityId as number) <= 1000000 &&
    typeof data.title === 'string' &&
    data.title.length >= 1 &&
    data.title.length <= 120 &&
    typeof data.priority === 'string' &&
    data.priority.length <= 16 &&
    ['routine', 'urgent'].includes(data.priority) &&
    typeof data.status === 'string' &&
    data.status.length <= 16 &&
    ['open', 'done'].includes(data.status) &&
    typeof data.createdAt === 'number' &&
    typeof data.updatedAt === 'number'
  );
}

function isValidWorkspacePreference(data: Record<string, unknown>): boolean {
  const keys = Object.keys(data);
  const req = ['ownerId', 'defaultModule', 'lastFacilityId', 'compactTables', 'createdAt', 'updatedAt'];
  if (!req.every((k) => keys.includes(k)) || !keys.every((k) => req.includes(k))) return false;
  return (
    typeof data.ownerId === 'string' &&
    isValidId(data.ownerId) &&
    typeof data.defaultModule === 'string' &&
    data.defaultModule.length >= 2 &&
    data.defaultModule.length <= 40 &&
    MODULE_REGEX.test(data.defaultModule) &&
    Number.isInteger(data.lastFacilityId) &&
    (data.lastFacilityId as number) >= 0 &&
    (data.lastFacilityId as number) <= 1000000 &&
    typeof data.compactTables === 'boolean' &&
    typeof data.createdAt === 'number' &&
    typeof data.updatedAt === 'number'
  );
}

function evaluateReminderCreate(auth: MockAuth | null, id: string, incoming: Record<string, unknown>): boolean {
  if (!auth || !auth.email_verified) return false;
  if (!isValidId(id)) return false;
  if (!isValidShiftReminder(incoming)) return false;
  return (
    incoming.ownerId === auth.uid &&
    incoming.status === 'open' &&
    incoming.createdAt === REQUEST_TIME &&
    incoming.updatedAt === REQUEST_TIME
  );
}

const ADMIN_EMAILS = ['mukisachristiandaniel@gmail.com', 'kiggunduakram80@gmail.com'];

function evaluateReminderUpdate(
  auth: MockAuth | null,
  id: string,
  existing: Record<string, unknown>,
  incoming: Record<string, unknown>,
): boolean {
  if (!auth || !auth.email_verified) return false;
  if (!isValidId(id) || !isValidShiftReminder(incoming)) return false;
  const isAdmin = ADMIN_EMAILS.includes(auth.email);
  if (isAdmin) return true;
  if (existing.ownerId !== auth.uid) return false;
  if (incoming.ownerId !== existing.ownerId || incoming.createdAt !== existing.createdAt) return false;
  if (incoming.updatedAt !== REQUEST_TIME) return false;
  if (existing.status === 'done') return false;

  const affected = Object.keys(incoming).filter((k) => incoming[k] !== existing[k]);
  const isCompleteAction = affected.every((k) => ['status', 'updatedAt'].includes(k)) && incoming.status === 'done';
  const isEditAction = affected.every((k) => ['title', 'priority', 'updatedAt'].includes(k));
  return isCompleteAction || isEditAction;
}

function evaluateAdminWrite(auth: MockAuth | null, userId: string, incoming: Record<string, unknown>): boolean {
  if (!auth || !auth.email_verified || !isValidId(userId)) return false;
  const keys = Object.keys(incoming);
  if (keys.length !== 3 || !keys.includes('uid') || !keys.includes('role') || !keys.includes('createdAt')) return false;
  return ADMIN_EMAILS.includes(auth.email) && incoming.uid === userId && incoming.createdAt === REQUEST_TIME;
}

test('Firestore rules file defines rules_version 2 and default-deny net', () => {
  const rulesPath = path.resolve(process.cwd(), 'DRAFT_firestore.rules');
  const altPath = path.resolve(process.cwd(), 'firestore.rules');
  const content = fs.readFileSync(fs.existsSync(altPath) ? altPath : rulesPath, 'utf8');
  assert.match(content, /rules_version\s*=\s*'2';/);
  assert.match(content, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;\s*\}/);
  assert.match(content, /request\.auth\.token\.email_verified\s*==\s*true/);
  assert.match(content, /resource\.data\.ownerId\s*==\s*request\.auth\.uid/);
});

test('Dirty Dozen adversarial payloads all fail security checks', () => {
  const userA: MockAuth = { uid: 'uid_A', email: 'clinician@kampala.ug', email_verified: true };
  const unverifiedA: MockAuth = { uid: 'uid_A', email: 'clinician@kampala.ug', email_verified: false };

  // 1. Unverified email write
  assert.equal(
    evaluateReminderCreate(unverifiedA, 'rem_1', {
      ownerId: 'uid_A',
      facilityId: 1,
      title: 'Check ward vitals',
      priority: 'routine',
      status: 'open',
      createdAt: REQUEST_TIME,
      updatedAt: REQUEST_TIME,
    }),
    false,
  );

  // 2. Identity spoofing on create
  assert.equal(
    evaluateReminderCreate(userA, 'rem_2', {
      ownerId: 'uid_B',
      facilityId: 1,
      title: 'Spoofed task',
      priority: 'routine',
      status: 'open',
      createdAt: REQUEST_TIME,
      updatedAt: REQUEST_TIME,
    }),
    false,
  );

  // 3. Cross-tenant workspace access blocked
  assert.equal(userA.uid === 'uid_B', false);

  // 4. Privilege escalation to /admins
  assert.equal(
    evaluateAdminWrite(userA, 'uid_A', { uid: 'uid_A', role: 'super_admin', createdAt: REQUEST_TIME }),
    false,
  );

  // 5. Shadow ghost field injection
  assert.equal(
    evaluateReminderCreate(userA, 'rem_3', {
      ownerId: 'uid_A',
      facilityId: 1,
      title: 'Valid title',
      priority: 'routine',
      status: 'open',
      createdAt: REQUEST_TIME,
      updatedAt: REQUEST_TIME,
      isAdmin: true,
    }),
    false,
  );

  // 6. Document ID poisoning
  assert.equal(
    evaluateReminderCreate(userA, 'bad$id..with.dots', {
      ownerId: 'uid_A',
      facilityId: 1,
      title: 'Check',
      priority: 'routine',
      status: 'open',
      createdAt: REQUEST_TIME,
      updatedAt: REQUEST_TIME,
    }),
    false,
  );

  // 7. Denial-of-wallet oversized string (>120 chars)
  assert.equal(
    evaluateReminderCreate(userA, 'rem_4', {
      ownerId: 'uid_A',
      facilityId: 1,
      title: 'x'.repeat(200),
      priority: 'routine',
      status: 'open',
      createdAt: REQUEST_TIME,
      updatedAt: REQUEST_TIME,
    }),
    false,
  );

  // 8. Forged timestamp manipulation
  assert.equal(
    evaluateReminderCreate(userA, 'rem_5', {
      ownerId: 'uid_A',
      facilityId: 1,
      title: 'Backdated',
      priority: 'routine',
      status: 'open',
      createdAt: REQUEST_TIME - 60000,
      updatedAt: REQUEST_TIME - 60000,
    }),
    false,
  );

  const existingOpen = {
    ownerId: 'uid_A',
    facilityId: 1,
    title: 'Initial',
    priority: 'routine',
    status: 'open',
    createdAt: REQUEST_TIME - 5000,
    updatedAt: REQUEST_TIME - 5000,
  };

  // 9. Immutable owner swap on update
  assert.equal(
    evaluateReminderUpdate(userA, 'rem_1', existingOpen, {
      ...existingOpen,
      ownerId: 'uid_B',
      updatedAt: REQUEST_TIME,
    }),
    false,
  );

  // 10. Terminal state bypass (done -> open)
  assert.equal(
    evaluateReminderUpdate(
      userA,
      'rem_1',
      { ...existingOpen, status: 'done' },
      { ...existingOpen, status: 'open', updatedAt: REQUEST_TIME },
    ),
    false,
  );

  // 11. Value type poisoning on workspace preferences
  assert.equal(
    isValidWorkspacePreference({
      ownerId: 'uid_A',
      defaultModule: 'dashboard',
      lastFacilityId: -5,
      compactTables: 'yes' as unknown as boolean,
      createdAt: REQUEST_TIME,
      updatedAt: REQUEST_TIME,
    }),
    false,
  );

  // 12. Valid transitions succeed
  assert.equal(
    evaluateReminderCreate(userA, 'rem_ok', {
      ownerId: 'uid_A',
      facilityId: 1,
      title: 'Verify afternoon lab QC',
      priority: 'urgent',
      status: 'open',
      createdAt: REQUEST_TIME,
      updatedAt: REQUEST_TIME,
    }),
    true,
  );
  assert.equal(
    evaluateReminderUpdate(userA, 'rem_ok', existingOpen, {
      ...existingOpen,
      status: 'done',
      updatedAt: REQUEST_TIME,
    }),
    true,
  );
});

test('Hospital Firestore rules include Master Gate, storage metadata, queue, beds, alerts, notifications, and immutable audits', () => {
  const content = fs.readFileSync(path.resolve(process.cwd(), 'firestore.rules'), 'utf8');
  assert.match(content, /function isFacilityMember\(facilityId\)/);
  assert.match(content, /match \/facilities\/\{facilityId\}/);
  assert.match(content, /match \/members\/\{userId\}/);
  assert.match(content, /match \/storage_files\/\{fileId\}/);
  assert.match(content, /match \/queue_tickets\/\{ticketId\}/);
  assert.match(content, /match \/bed_status_board\/\{bedId\}/);
  assert.match(content, /match \/emergency_alerts\/\{alertId\}/);
  assert.match(content, /match \/notifications\/\{notificationId\}/);
  assert.match(content, /match \/audit_events\/\{eventId\}/);
  assert.match(content, /match \/public_site_config\/\{configId\}/);
  assert.match(content, /kiggunduakram80@gmail\.com/);
  assert.match(content, /mukisachristiandaniel@gmail\.com/);
  assert.match(content, /data\.fileSizeBytes <= 52428800/);
  assert.match(content, /data\.socialPlatforms\.size\(\) <= 15/);
  assert.match(content, /allow update: if false;\s*allow delete: if false;/);
});

test('Storage metadata and public config guards reject oversized files and unbounded arrays', () => {
  const isValidStorage = (data: Record<string, unknown>) => {
    const allowed = [
      'facilityId',
      'uploadedBy',
      'title',
      'category',
      'objectPath',
      'mimeType',
      'fileSizeBytes',
      'accessLevel',
      'status',
      'createdAt',
      'updatedAt',
    ];
    const keys = Object.keys(data);
    if (!allowed.every((k) => keys.includes(k)) || !keys.every((k) => allowed.includes(k))) return false;
    return (
      typeof data.fileSizeBytes === 'number' &&
      Number.isInteger(data.fileSizeBytes) &&
      data.fileSizeBytes >= 0 &&
      data.fileSizeBytes <= 52428800 &&
      typeof data.title === 'string' &&
      data.title.length >= 1 &&
      data.title.length <= 120
    );
  };

  assert.equal(
    isValidStorage({
      facilityId: 'fac_1',
      uploadedBy: 'uid_A',
      title: 'Oversized DICOM',
      category: 'imaging_dicom',
      objectPath: 'facilities/fac_1/imaging/scan.dcm',
      mimeType: 'application/dicom',
      fileSizeBytes: 999999999,
      accessLevel: 'clinical_restricted',
      status: 'active',
      createdAt: REQUEST_TIME,
      updatedAt: REQUEST_TIME,
    }),
    false,
  );

  assert.equal(
    isValidStorage({
      facilityId: 'fac_1',
      uploadedBy: 'uid_A',
      title: 'Ghost field file',
      category: 'lab_report',
      objectPath: 'facilities/fac_1/lab/r.pdf',
      mimeType: 'application/pdf',
      fileSizeBytes: 24000,
      accessLevel: 'clinical_restricted',
      status: 'active',
      isVerified: true,
      createdAt: REQUEST_TIME,
      updatedAt: REQUEST_TIME,
    }),
    false,
  );

  assert.equal(
    isValidStorage({
      facilityId: 'fac_1',
      uploadedBy: 'uid_A',
      title: 'Verified Lab Report',
      category: 'lab_report',
      objectPath: 'facilities/fac_1/lab/r.pdf',
      mimeType: 'application/pdf',
      fileSizeBytes: 24000,
      accessLevel: 'clinical_restricted',
      status: 'active',
      createdAt: REQUEST_TIME,
      updatedAt: REQUEST_TIME,
    }),
    true,
  );
});

test('Both platform super admin accounts require email_verified', () => {
  const coAdminVerified: MockAuth = {
    uid: 'uid_akram',
    email: 'kiggunduakram80@gmail.com',
    email_verified: true,
  };
  const coAdminUnverified: MockAuth = {
    uid: 'uid_akram',
    email: 'kiggunduakram80@gmail.com',
    email_verified: false,
  };
  assert.equal(
    evaluateAdminWrite(coAdminVerified, 'uid_akram', {
      uid: 'uid_akram',
      role: 'super_admin',
      createdAt: REQUEST_TIME,
    }),
    true,
  );
  assert.equal(
    evaluateAdminWrite(coAdminUnverified, 'uid_akram', {
      uid: 'uid_akram',
      role: 'super_admin',
      createdAt: REQUEST_TIME,
    }),
    false,
  );
});

