import type { Request, Response, NextFunction } from 'express';
import type { DecodedIdToken } from 'firebase-admin/auth';
import { eq, and } from 'drizzle-orm';
import { adminAuth } from '../lib/firebase-admin.ts';
import { db } from '../db/index.ts';
import { auditLogs, facilities, staffInvitations, subscriptionPackages, users } from '../db/schema.ts';
import { ensureSeedData } from '../db/seed.ts';
import type { CustomPermissions, UserRole } from '../lib/roles.ts';

export interface AuthContext {
  uid: string;
  email: string;
  userId: number;
  fullName: string;
  actualRole: UserRole;
  effectiveRole: UserRole;
  actualFacilityId: number | null;
  effectiveFacilityId: number | null;
  facilityName: string;
  facilityCode: string;
  currency: string;
  enabledModules: string[];
  customPermissions: CustomPermissions | null;
  mfaEnabled: boolean;
  isSuperAdmin: boolean;
  isPreviewActive: boolean;
}

export interface AuthRequest extends Request {
  firebaseUser?: DecodedIdToken;
  authCtx?: AuthContext;
}

export const PLATFORM_OWNER_EMAILS = new Set([
  'mukisachristiandaniel@gmail.com',
  'kiggunduakram80@gmail.com',
]);

export function isPlatformOwnerEmail(email?: string | null): boolean {
  return Boolean(email && PLATFORM_OWNER_EMAILS.has(email.toLowerCase()));
}

export const requireAuth = async (
  req: AuthRequest,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Authentication required. Please sign in.' });
    return;
  }

  const token = authHeader.slice('Bearer '.length).trim();
  if (!token) {
    res.status(401).json({ error: 'Authentication token is missing.' });
    return;
  }

  try {
    const decoded = await adminAuth.verifyIdToken(token);
    req.firebaseUser = decoded;

    await ensureSeedData();

    const email = (decoded.email ?? '').toLowerCase();
    const displayName = decoded.name ?? email.split('@')[0] ?? 'NVA User';

    // Look up existing user or resolve pending staff invitation
    let existingUsers = await db.select().from(users).where(eq(users.uid, decoded.uid)).limit(1);

    if (existingUsers.length === 0 && email) {
      // Check if an invited staff email exists (pre-seeded or invited by admin)
      const byEmail = await db.select().from(users).where(eq(users.email, email)).limit(1);
      if (byEmail.length > 0) {
        const updated = await db
          .update(users)
          .set({ uid: decoded.uid, lastLoginAt: new Date() })
          .where(eq(users.id, byEmail[0].id))
          .returning();
        existingUsers = updated;
      }
    }

    let userRecord = existingUsers[0];

    if (!userRecord) {
      // Check pending invitation
      const invites = email
        ? await db
            .select()
            .from(staffInvitations)
            .where(and(eq(staffInvitations.email, email), eq(staffInvitations.status, 'pending')))
            .limit(1)
        : [];

      const defaultFacilities = await db.select().from(facilities).limit(1);
      const defaultFacilityId = defaultFacilities[0]?.id ?? null;

      let assignedRole: UserRole = 'patient';
      let assignedFacilityId: number | null = defaultFacilityId;
      let assignedDeptId: number | null = null;

      if (isPlatformOwnerEmail(email) || (await db.select().from(users).limit(1)).length === 0) {
        assignedRole = 'nva_super_admin';
      } else if (invites.length > 0) {
        assignedRole = invites[0].role as UserRole;
        assignedFacilityId = invites[0].facilityId;
        assignedDeptId = invites[0].departmentId ?? null;
        await db
          .update(staffInvitations)
          .set({ status: 'accepted' })
          .where(eq(staffInvitations.id, invites[0].id));
      }

      const inserted = await db
        .insert(users)
        .values({
          uid: decoded.uid,
          email: email || `${decoded.uid}@nva.local`,
          fullName: displayName,
          role: assignedRole,
          facilityId: assignedFacilityId,
          departmentId: assignedDeptId,
          isActive: true,
          mfaEnabled: assignedRole === 'nva_super_admin' || assignedRole === 'hospital_admin',
          lastLoginAt: new Date(),
        })
        .onConflictDoUpdate({
          target: users.uid,
          set: { lastLoginAt: new Date() },
        })
        .returning();
      userRecord = inserted[0];
    } else {
      await db
        .update(users)
        .set({ lastLoginAt: new Date() })
        .where(eq(users.id, userRecord.id));
    }

    if (!userRecord.isActive) {
      res.status(403).json({ error: 'Your account has been suspended. Contact your facility administrator.' });
      return;
    }

    const actualRole = userRecord.role as UserRole;
    const isRealSuperAdmin = actualRole === 'nva_super_admin' || isPlatformOwnerEmail(email);

    // Controlled Role & Facility Preview Switcher for NVA Super Admin evaluation
    const previewRoleHeader = req.headers['x-nva-preview-role'] as string | undefined;
    const previewFacilityHeader = req.headers['x-nva-preview-facility'] as string | undefined;

    let effectiveRole: UserRole = actualRole;
    let effectiveFacilityId: number | null = userRecord.facilityId ?? null;
    let isPreviewActive = false;

    if (isRealSuperAdmin && previewRoleHeader && previewRoleHeader.trim()) {
      effectiveRole = previewRoleHeader.trim() as UserRole;
      isPreviewActive = true;
    }
    if (isRealSuperAdmin && previewFacilityHeader && !Number.isNaN(Number(previewFacilityHeader))) {
      effectiveFacilityId = Number(previewFacilityHeader);
      isPreviewActive = true;
    }

    if (!effectiveFacilityId) {
      const firstFac = await db.select().from(facilities).limit(1);
      effectiveFacilityId = firstFac[0]?.id ?? null;
    }

    let facilityName = 'NVA Platform';
    let facilityCode = 'NVA-HQ';
    let currency = 'UGX';
    let enabledModules: string[] = [
      'dashboard',
      'patients',
      'appointments',
      'admissions',
      'ehr',
      'pharmacy',
      'laboratory',
      'radiology',
      'billing',
      'insurance',
      'telemedicine',
      'reports',
      'notifications',
      'staff',
      'settings',
      'subscription',
      'support',
      'partners_portal',
      'research_portal',
      'communities_portal',
    ];

    if (effectiveFacilityId) {
      const facRows = await db.select().from(facilities).where(eq(facilities.id, effectiveFacilityId)).limit(1);
      if (facRows[0]) {
        if ((facRows[0].status === 'suspended' || facRows[0].status === 'pending') && !isRealSuperAdmin) {
          res.status(403).json({
            error:
              facRows[0].status === 'pending'
                ? 'This healthcare facility onboarding request is pending NVA Super Administrator approval.'
                : 'This healthcare facility subscription is suspended. Please contact NVA Support.',
          });
          return;
        }
        facilityName = facRows[0].name;
        facilityCode = facRows[0].facilityCode;
        currency = facRows[0].currency;

        if (facRows[0].subscriptionPackageId) {
          const pkgRows = await db
            .select()
            .from(subscriptionPackages)
            .where(eq(subscriptionPackages.id, facRows[0].subscriptionPackageId))
            .limit(1);
          if (pkgRows[0]) {
            try {
              enabledModules = JSON.parse(pkgRows[0].enabledModulesJson);
            } catch {
              // keep default
            }
          }
        }
      }
    }

    let parsedCustomPermissions: CustomPermissions | null = null;
    if (!isPreviewActive && userRecord.customPermissionsJson) {
      try {
        parsedCustomPermissions = JSON.parse(userRecord.customPermissionsJson) as CustomPermissions;
      } catch {
        parsedCustomPermissions = null;
      }
    }

    req.authCtx = {
      uid: decoded.uid,
      email: userRecord.email,
      userId: userRecord.id,
      fullName: userRecord.fullName,
      actualRole,
      effectiveRole,
      actualFacilityId: userRecord.facilityId ?? null,
      effectiveFacilityId,
      facilityName,
      facilityCode,
      currency,
      enabledModules,
      customPermissions: parsedCustomPermissions,
      mfaEnabled: Boolean(userRecord.mfaEnabled),
      isSuperAdmin: effectiveRole === 'nva_super_admin',
      isPreviewActive,
    };

    next();
  } catch (error) {
    console.error('Auth verification error:', error);
    res.status(401).json({ error: 'Invalid or expired authentication session.' });
  }
};

export function requireRoles(allowedRoles: UserRole[]) {
  return (req: AuthRequest, res: Response, next: NextFunction): void => {
    const ctx = req.authCtx;
    if (!ctx) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    if (ctx.effectiveRole === 'nva_super_admin' || allowedRoles.includes(ctx.effectiveRole)) {
      next();
      return;
    }
    res.status(403).json({
      error: `Access denied. Role '${ctx.effectiveRole}' is not permitted to perform this action.`,
    });
  };
}

export async function writeAuditLog(params: {
  facilityId: number | null;
  actorUserId: number | null;
  actorEmail: string;
  actorRole: string;
  action: string;
  resourceType: string;
  resourceId?: string | number | null;
  details?: string;
}) {
  try {
    await db.insert(auditLogs).values({
      facilityId: params.facilityId,
      actorUserId: params.actorUserId ?? null,
      actorEmail: params.actorEmail,
      actorRole: params.actorRole,
      action: params.action,
      resourceType: params.resourceType,
      resourceId: params.resourceId != null ? String(params.resourceId) : null,
      details: params.details ?? null,
    });
  } catch (err) {
    console.error('Audit log insert failed:', err);
  }
}
