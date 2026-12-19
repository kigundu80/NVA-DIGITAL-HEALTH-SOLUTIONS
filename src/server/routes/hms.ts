import { Router } from 'express';
import { and, desc, eq, ilike, ne, notInArray, or, sql } from 'drizzle-orm';
import { z } from 'zod';
import { db } from '../../db/index.ts';
import {
  admissions,
  appointments,
  beds,
  clinicalEncounters,
  departments,
  facilities,
  patients,
  staffInvitations,
  subscriptionPackages,
  users,
  vitalSigns,
  wards,
} from '../../db/schema.ts';
import { DomainError, withTenantDb } from '../../db/tenant.ts';
import { requireAuth, requireRoles, writeAuditLog, type AuthRequest } from '../../middleware/auth.ts';
import type { CustomPermissions, ModuleKey } from '../../lib/roles.ts';

export const hmsRouter = Router();

// ─── Patients (Registration, Search, Duplicate Check, Demographics Update) ─

hmsRouter.get('/patients', requireAuth, async (req: AuthRequest, res) => {
  try {
    const ctx = req.authCtx!;
    const facId = ctx.effectiveFacilityId;
    if (!facId) {
      res.status(400).json({ error: 'Facility context required.' });
      return;
    }
    const q = String(req.query.q ?? '').trim();

    const rows = await withTenantDb(facId, ctx.isSuperAdmin, async (tx) => {
      if (q) {
        return tx
          .select()
          .from(patients)
          .where(
            and(
              eq(patients.facilityId, facId),
              or(
                ilike(patients.fullName, `%${q}%`),
                ilike(patients.mrn, `%${q}%`),
                ilike(patients.phone, `%${q}%`),
              ),
            ),
          )
          .orderBy(desc(patients.registeredAt))
          .limit(100);
      }
      return tx
        .select()
        .from(patients)
        .where(eq(patients.facilityId, facId))
        .orderBy(desc(patients.registeredAt))
        .limit(100);
    });

    res.json({ patients: rows });
  } catch (error) {
    console.error('List patients error:', error);
    res.status(500).json({ error: 'Unable to load patients.' });
  }
});

const patientSchema = z.object({
  fullName: z.string().min(2),
  dateOfBirth: z.string().min(4),
  gender: z.enum(['Male', 'Female', 'Other']),
  phone: z.string().min(6),
  email: z.string().email().optional().or(z.literal('')),
  address: z.string().optional(),
  emergencyContactName: z.string().optional(),
  emergencyContactPhone: z.string().optional(),
  nextOfKin: z.string().optional(),
  nationalId: z.string().optional(),
  medicalAlerts: z.string().optional(),
  confirmNotDuplicate: z.boolean().optional(),
});

hmsRouter.post(
  '/patients',
  requireAuth,
  requireRoles(['hospital_admin', 'hospital_manager', 'doctor', 'nurse', 'receptionist']),
  async (req: AuthRequest, res) => {
    try {
      const ctx = req.authCtx!;
      const facId = ctx.effectiveFacilityId;
      if (!facId) {
        res.status(400).json({ error: 'Facility context required.' });
        return;
      }

      const parsed = patientSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Please provide valid patient demographics (name, DOB, gender, phone).' });
        return;
      }
      const data = parsed.data;

      const result = await withTenantDb(facId, ctx.isSuperAdmin, async (tx) => {
        // Duplicate screening by phone or exact name + DOB within facility
        if (!data.confirmNotDuplicate) {
          const dupes = await tx
            .select()
            .from(patients)
            .where(
              and(
                eq(patients.facilityId, facId),
                or(
                  eq(patients.phone, data.phone.trim()),
                  and(
                    ilike(patients.fullName, data.fullName.trim()),
                    eq(patients.dateOfBirth, data.dateOfBirth),
                  ),
                ),
              ),
            );
          if (dupes.length > 0) {
            return { duplicateMatch: dupes[0], patient: null };
          }
        }

        const countRes = await tx.execute(
          sql`SELECT COUNT(*)::int AS count FROM patients WHERE facility_id = ${facId}`,
        );
        const seq = Number((countRes.rows[0] as { count: number })?.count ?? 0) + 1;
        const prefix = ctx.facilityCode.replace(/[^A-Z0-9]/gi, '').slice(0, 7) || 'NVA';
        const mrn = `${prefix}-${String(seq).padStart(4, '0')}`;

        const [created] = await tx
          .insert(patients)
          .values({
            facilityId: facId,
            mrn,
            fullName: data.fullName.trim(),
            dateOfBirth: data.dateOfBirth,
            gender: data.gender,
            phone: data.phone.trim(),
            email: data.email || null,
            address: data.address || null,
            emergencyContactName: data.emergencyContactName || null,
            emergencyContactPhone: data.emergencyContactPhone || null,
            nextOfKin: data.nextOfKin || null,
            nationalId: data.nationalId || null,
            medicalAlerts: data.medicalAlerts || null,
            status: 'active',
          })
          .returning();

        return { duplicateMatch: null, patient: created };
      });

      if (result.duplicateMatch) {
        res.status(409).json({
          error: `Potential duplicate patient found (${result.duplicateMatch.fullName} · ${result.duplicateMatch.mrn}). Confirm if this is a new registration.`,
          duplicate: result.duplicateMatch,
        });
        return;
      }

      await writeAuditLog({
        facilityId: facId,
        actorUserId: ctx.userId,
        actorEmail: ctx.email,
        actorRole: ctx.effectiveRole,
        action: 'PATIENT_REGISTERED',
        resourceType: 'patient',
        resourceId: result.patient!.id,
        details: `Registered ${result.patient!.fullName} (${result.patient!.mrn})`,
      });

      res.status(201).json({ patient: result.patient });
    } catch (error) {
      console.error('Register patient error:', error);
      res.status(500).json({ error: 'Unable to register patient.' });
    }
  },
);

hmsRouter.patch(
  '/patients/:id',
  requireAuth,
  requireRoles(['hospital_admin', 'hospital_manager', 'doctor', 'nurse', 'receptionist']),
  async (req: AuthRequest, res) => {
    try {
      const ctx = req.authCtx!;
      const facId = ctx.effectiveFacilityId!;
      const id = Number(req.params.id);
      const {
        phone,
        email,
        nationalId,
        address,
        emergencyContactName,
        emergencyContactPhone,
        nextOfKin,
        medicalAlerts,
      } = req.body;

      const normalizedEmail =
        email === undefined ? undefined : String(email).trim() ? String(email).trim().toLowerCase() : null;
      if (normalizedEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
        res.status(400).json({ error: 'Please provide a valid email address.' });
        return;
      }

      const updated = await withTenantDb(facId, ctx.isSuperAdmin, async (tx) => {
        const rows = await tx
          .update(patients)
          .set({
            phone: phone ? String(phone) : undefined,
            email: normalizedEmail,
            nationalId:
              nationalId === undefined ? undefined : String(nationalId).trim() ? String(nationalId).trim() : null,
            address: address !== undefined ? String(address) : undefined,
            emergencyContactName: emergencyContactName !== undefined ? String(emergencyContactName) : undefined,
            emergencyContactPhone: emergencyContactPhone !== undefined ? String(emergencyContactPhone) : undefined,
            nextOfKin: nextOfKin !== undefined ? String(nextOfKin) : undefined,
            medicalAlerts: medicalAlerts !== undefined ? String(medicalAlerts) : undefined,
          })
          .where(and(eq(patients.id, id), eq(patients.facilityId, facId)))
          .returning();
        return rows[0];
      });

      if (!updated) {
        res.status(404).json({ error: 'Patient not found in active facility.' });
        return;
      }

      await writeAuditLog({
        facilityId: facId,
        actorUserId: ctx.userId,
        actorEmail: ctx.email,
        actorRole: ctx.effectiveRole,
        action: 'PATIENT_DEMOGRAPHICS_UPDATED',
        resourceType: 'patient',
        resourceId: id,
        details: `Updated demographic record for ${updated.mrn}`,
      });

      res.json({ patient: updated });
    } catch (error) {
      console.error('Update patient error:', error);
      res.status(500).json({ error: 'Unable to update patient details.' });
    }
  },
);

// ─── Departments & Staff Management ───────────────────────────────────────

hmsRouter.get('/departments', requireAuth, async (req: AuthRequest, res) => {
  try {
    const ctx = req.authCtx!;
    const facId = ctx.effectiveFacilityId;
    if (!facId) {
      res.json({ departments: [] });
      return;
    }
    const rows = await db
      .select()
      .from(departments)
      .where(eq(departments.facilityId, facId))
      .orderBy(departments.name);
    res.json({ departments: rows });
  } catch (error) {
    console.error('List departments error:', error);
    res.status(500).json({ error: 'Unable to load departments.' });
  }
});

hmsRouter.post(
  '/departments',
  requireAuth,
  requireRoles(['hospital_admin', 'hospital_manager']),
  async (req: AuthRequest, res) => {
    try {
      const ctx = req.authCtx!;
      const facId = ctx.effectiveFacilityId!;
      const { name, code, headName, operatingHours } = req.body;
      if (!name || !code) {
        res.status(400).json({ error: 'Department name and code are required.' });
        return;
      }
      const [created] = await db
        .insert(departments)
        .values({
          facilityId: facId,
          name: String(name),
          code: String(code).toUpperCase(),
          headName: headName ? String(headName) : null,
          operatingHours: operatingHours ? String(operatingHours) : '08:00 - 17:00',
        })
        .returning();

      res.status(201).json({ department: created });
    } catch (error) {
      console.error('Create department error:', error);
      res.status(500).json({ error: 'Unable to create department.' });
    }
  },
);

const ALLOWED_CUSTOM_MODULES: ModuleKey[] = [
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
];

hmsRouter.get('/staff', requireAuth, async (req: AuthRequest, res) => {
  try {
    const ctx = req.authCtx!;
    const facId = ctx.effectiveFacilityId;
    if (!facId) {
      res.json({ staff: [], invitations: [], departments: [], packageLimits: { maxUsers: 25, usedSeats: 0 } });
      return;
    }
    const [staffRows, inviteRows, deptRows, facRows] = await Promise.all([
      db.select().from(users).where(eq(users.facilityId, facId)).orderBy(users.fullName),
      db
        .select()
        .from(staffInvitations)
        .where(eq(staffInvitations.facilityId, facId))
        .orderBy(desc(staffInvitations.createdAt)),
      db.select().from(departments).where(eq(departments.facilityId, facId)).orderBy(departments.name),
      db.select().from(facilities).where(eq(facilities.id, facId)).limit(1),
    ]);

    let maxUsers = 25;
    if (facRows[0]?.subscriptionPackageId) {
      const pkgRows = await db
        .select()
        .from(subscriptionPackages)
        .where(eq(subscriptionPackages.id, facRows[0].subscriptionPackageId))
        .limit(1);
      if (pkgRows[0]) maxUsers = pkgRows[0].maxUsers;
    }

    const activeUsersCount = staffRows.filter((u) => u.isActive).length;
    const pendingInvitesCount = inviteRows.filter((i) => i.status === 'pending').length;

    res.json({
      staff: staffRows,
      invitations: inviteRows,
      departments: deptRows,
      packageLimits: {
        maxUsers,
        usedSeats: activeUsersCount + pendingInvitesCount,
      },
    });
  } catch (error) {
    console.error('List staff error:', error);
    res.status(500).json({ error: 'Unable to load facility staff.' });
  }
});

hmsRouter.post(
  '/staff/invite',
  requireAuth,
  requireRoles(['hospital_admin', 'hospital_manager']),
  async (req: AuthRequest, res) => {
    try {
      const ctx = req.authCtx!;
      const facId = ctx.effectiveFacilityId!;
      const { email, fullName, role, departmentId } = req.body;
      if (!email || !fullName || !role) {
        res.status(400).json({ error: 'Email, full name, and role are required.' });
        return;
      }
      if (role === 'nva_super_admin' && !ctx.isSuperAdmin) {
        res.status(403).json({ error: 'Hospital administrators cannot assign NVA Super Administrator role.' });
        return;
      }

      const normalizedEmail = String(email).trim().toLowerCase();

      // Check subscription package seat limit
      const [facRows, facUsers, facInvites] = await Promise.all([
        db.select().from(facilities).where(eq(facilities.id, facId)).limit(1),
        db.select().from(users).where(eq(users.facilityId, facId)),
        db.select().from(staffInvitations).where(eq(staffInvitations.facilityId, facId)),
      ]);

      let maxUsers = 25;
      if (facRows[0]?.subscriptionPackageId) {
        const pkgRows = await db
          .select()
          .from(subscriptionPackages)
          .where(eq(subscriptionPackages.id, facRows[0].subscriptionPackageId))
          .limit(1);
        if (pkgRows[0]) maxUsers = pkgRows[0].maxUsers;
      }

      const usedSeats =
        facUsers.filter((u) => u.isActive).length +
        facInvites.filter((i) => i.status === 'pending').length;
      if (usedSeats >= maxUsers) {
        res.status(409).json({
          error: `Facility user seat limit (${maxUsers}) reached for your active subscription package. Suspend inactive accounts or upgrade your subscription.`,
        });
        return;
      }

      if (facInvites.some((i) => i.email === normalizedEmail && i.status === 'pending')) {
        res.status(409).json({ error: `A pending invitation already exists for ${normalizedEmail}.` });
        return;
      }

      const [invite] = await db
        .insert(staffInvitations)
        .values({
          facilityId: facId,
          email: normalizedEmail,
          fullName: String(fullName).trim(),
          role: String(role),
          departmentId: departmentId ? Number(departmentId) : null,
          invitedByUserId: ctx.userId,
          status: 'pending',
        })
        .returning();

      await writeAuditLog({
        facilityId: facId,
        actorUserId: ctx.userId,
        actorEmail: ctx.email,
        actorRole: ctx.effectiveRole,
        action: 'STAFF_INVITED',
        resourceType: 'staff_invitation',
        resourceId: invite.id,
        details: `Invited ${invite.email} as ${invite.role}`,
      });

      res.status(201).json({ invitation: invite });
    } catch (error) {
      console.error('Invite staff error:', error);
      res.status(500).json({ error: 'Unable to create staff invitation.' });
    }
  },
);

hmsRouter.delete(
  '/staff/invitations/:id',
  requireAuth,
  requireRoles(['hospital_admin', 'hospital_manager']),
  async (req: AuthRequest, res) => {
    try {
      const ctx = req.authCtx!;
      const facId = ctx.effectiveFacilityId!;
      const id = Number(req.params.id);

      const [updated] = await db
        .update(staffInvitations)
        .set({ status: 'revoked' })
        .where(and(eq(staffInvitations.id, id), eq(staffInvitations.facilityId, facId)))
        .returning();

      if (!updated) {
        res.status(404).json({ error: 'Staff invitation not found in your facility.' });
        return;
      }

      await writeAuditLog({
        facilityId: facId,
        actorUserId: ctx.userId,
        actorEmail: ctx.email,
        actorRole: ctx.effectiveRole,
        action: 'STAFF_INVITATION_REVOKED',
        resourceType: 'staff_invitation',
        resourceId: id,
        details: `Revoked onboarding invitation for ${updated.email}`,
      });

      res.json({ invitation: updated });
    } catch (error) {
      console.error('Revoke invitation error:', error);
      res.status(500).json({ error: 'Unable to revoke staff invitation.' });
    }
  },
);

hmsRouter.patch(
  '/staff/:id',
  requireAuth,
  requireRoles(['hospital_admin']),
  async (req: AuthRequest, res) => {
    try {
      const ctx = req.authCtx!;
      const facId = ctx.effectiveFacilityId!;
      const id = Number(req.params.id);
      const { role, isActive, departmentId, mfaEnabled, customPermissions } = req.body;
      if (role === 'nva_super_admin' && !ctx.isSuperAdmin) {
        res.status(403).json({ error: 'Cannot elevate facility user to platform super admin.' });
        return;
      }

      let customPermissionsJson: string | undefined;
      if (customPermissions !== undefined) {
        if (customPermissions === null) {
          customPermissionsJson = undefined;
        } else {
          const cleanPerms: CustomPermissions = {
            grantModules: Array.isArray(customPermissions.grantModules)
              ? customPermissions.grantModules.filter((m: ModuleKey) => ALLOWED_CUSTOM_MODULES.includes(m))
              : [],
            revokeModules: Array.isArray(customPermissions.revokeModules)
              ? customPermissions.revokeModules.filter((m: ModuleKey) => ALLOWED_CUSTOM_MODULES.includes(m))
              : [],
          };
          customPermissionsJson = JSON.stringify(cleanPerms);
        }
      }

      const [updated] = await db
        .update(users)
        .set({
          role: role ? String(role) : undefined,
          isActive: typeof isActive === 'boolean' ? isActive : undefined,
          mfaEnabled: typeof mfaEnabled === 'boolean' ? mfaEnabled : undefined,
          departmentId: departmentId !== undefined ? (departmentId ? Number(departmentId) : null) : undefined,
          customPermissionsJson,
        })
        .where(and(eq(users.id, id), eq(users.facilityId, facId)))
        .returning();

      if (!updated) {
        res.status(404).json({ error: 'Staff member not found in your facility.' });
        return;
      }

      await writeAuditLog({
        facilityId: facId,
        actorUserId: ctx.userId,
        actorEmail: ctx.email,
        actorRole: ctx.effectiveRole,
        action: 'STAFF_ACCESS_UPDATED',
        resourceType: 'user',
        resourceId: id,
        details: `Updated ${updated.email}: role=${updated.role}, active=${updated.isActive}, mfa=${updated.mfaEnabled}`,
      });

      res.json({ user: updated });
    } catch (error) {
      console.error('Update staff error:', error);
      res.status(500).json({ error: 'Unable to update staff permissions.' });
    }
  },
);

// ─── Appointments & Scheduling ────────────────────────────────────────────

hmsRouter.get('/appointments', requireAuth, async (req: AuthRequest, res) => {
  try {
    const ctx = req.authCtx!;
    const facId = ctx.effectiveFacilityId!;

    const rows = await withTenantDb(facId, ctx.isSuperAdmin, async (tx) => {
      const result = await tx.execute(sql`
        SELECT
          a.id, a.patient_id, a.department_id, a.doctor_user_id, a.appointment_date,
          a.time_slot, a.appointment_type, a.reason, a.status, a.notes, a.created_at,
          p.full_name AS patient_name, p.mrn, p.phone AS patient_phone,
          d.name AS department_name,
          u.full_name AS doctor_name
        FROM appointments a
        JOIN patients p ON p.id = a.patient_id
        LEFT JOIN departments d ON d.id = a.department_id
        LEFT JOIN users u ON u.id = a.doctor_user_id
        WHERE a.facility_id = ${facId}
        ORDER BY a.appointment_date DESC, a.time_slot ASC
        LIMIT 120
      `);
      return result.rows;
    });

    res.json({ appointments: rows });
  } catch (error) {
    console.error('List appointments error:', error);
    res.status(500).json({ error: 'Unable to load appointments.' });
  }
});

hmsRouter.post(
  '/appointments',
  requireAuth,
  requireRoles(['hospital_admin', 'hospital_manager', 'doctor', 'nurse', 'receptionist', 'patient']),
  async (req: AuthRequest, res) => {
    try {
      const ctx = req.authCtx!;
      const facId = ctx.effectiveFacilityId!;
      const { patientId, departmentId, doctorUserId, appointmentDate, timeSlot, appointmentType, reason } = req.body;

      if (!patientId || !appointmentDate || !timeSlot || !reason) {
        res.status(400).json({ error: 'Patient, date, time slot, and reason are required.' });
        return;
      }

      const created = await withTenantDb(facId, ctx.isSuperAdmin, async (tx) => {
        const ptRows = await tx
          .select()
          .from(patients)
          .where(and(eq(patients.id, Number(patientId)), eq(patients.facilityId, facId)))
          .limit(1);
        if (!ptRows[0]) {
          throw new DomainError('Patient not found in active facility.', 404);
        }
        if (ctx.effectiveRole === 'patient' && !ctx.isPreviewActive) {
          const matchesUid = ptRows[0].portalUserUid && ptRows[0].portalUserUid === ctx.uid;
          const matchesEmail =
            ptRows[0].email && ctx.email && ptRows[0].email.toLowerCase() === ctx.email.toLowerCase();
          if (!matchesUid && !matchesEmail) {
            throw new DomainError('Patients may only book appointments for their own linked medical record.', 403);
          }
        }

        if (doctorUserId) {
          const conflict = await tx
            .select({ id: appointments.id })
            .from(appointments)
            .where(
              and(
                eq(appointments.facilityId, facId),
                eq(appointments.doctorUserId, Number(doctorUserId)),
                eq(appointments.appointmentDate, String(appointmentDate)),
                eq(appointments.timeSlot, String(timeSlot)),
                notInArray(appointments.status, ['cancelled', 'no_show', 'completed']),
              ),
            )
            .limit(1);
          if (conflict[0]) {
            throw new DomainError(
              'Selected clinician already has an active appointment at that date and time slot.',
              409,
            );
          }
        }

        const rows = await tx
          .insert(appointments)
          .values({
            facilityId: facId,
            patientId: Number(patientId),
            departmentId: departmentId ? Number(departmentId) : null,
            doctorUserId: doctorUserId ? Number(doctorUserId) : null,
            appointmentDate: String(appointmentDate),
            timeSlot: String(timeSlot),
            appointmentType: String(appointmentType || 'Outpatient'),
            reason: String(reason),
            status: 'scheduled',
          })
          .returning();
        return rows[0];
      });

      await writeAuditLog({
        facilityId: facId,
        actorUserId: ctx.userId,
        actorEmail: ctx.email,
        actorRole: ctx.effectiveRole,
        action: 'APPOINTMENT_BOOKED',
        resourceType: 'appointment',
        resourceId: created.id,
        details: `Booked ${created.appointmentDate} ${created.timeSlot} for patientId=${created.patientId}`,
      });

      res.status(201).json({ appointment: created });
    } catch (error) {
      if (error instanceof DomainError) {
        res.status(error.statusCode).json({ error: error.message });
        return;
      }
      console.error('Create appointment error:', error);
      res.status(500).json({ error: 'Unable to book appointment.' });
    }
  },
);

const ALLOWED_APPT_STATUSES = [
  'scheduled',
  'checked_in',
  'waiting',
  'in_consultation',
  'completed',
  'cancelled',
  'no_show',
] as const;

hmsRouter.patch(
  '/appointments/:id/status',
  requireAuth,
  requireRoles(['hospital_admin', 'hospital_manager', 'doctor', 'nurse', 'receptionist', 'patient']),
  async (req: AuthRequest, res) => {
    try {
      const ctx = req.authCtx!;
      const facId = ctx.effectiveFacilityId!;
      const id = Number(req.params.id);
      const { status, appointmentDate, timeSlot } = req.body;

      if (status !== undefined && !ALLOWED_APPT_STATUSES.includes(status)) {
        res.status(400).json({ error: 'Invalid appointment status.' });
        return;
      }

      const updated = await withTenantDb(facId, ctx.isSuperAdmin, async (tx) => {
        const existing = await tx
          .select()
          .from(appointments)
          .where(and(eq(appointments.id, id), eq(appointments.facilityId, facId)))
          .limit(1);
        if (!existing[0]) {
          throw new DomainError('Appointment not found.', 404);
        }

        if (ctx.effectiveRole === 'patient' && !ctx.isPreviewActive) {
          const ptRows = await tx
            .select()
            .from(patients)
            .where(and(eq(patients.id, existing[0].patientId), eq(patients.facilityId, facId)))
            .limit(1);
          const pt = ptRows[0];
          const matchesUid = pt?.portalUserUid && pt.portalUserUid === ctx.uid;
          const matchesEmail = pt?.email && ctx.email && pt.email.toLowerCase() === ctx.email.toLowerCase();
          if (!matchesUid && !matchesEmail) {
            throw new DomainError('You may only manage your own clinic appointments.', 403);
          }
          if (status !== 'cancelled' || existing[0].status !== 'scheduled' || appointmentDate || timeSlot) {
            throw new DomainError('Patients may only cancel their own upcoming scheduled appointments.', 403);
          }
        }

        if ((appointmentDate || timeSlot) && existing[0].doctorUserId) {
          const nextDate = appointmentDate ? String(appointmentDate) : existing[0].appointmentDate;
          const nextSlot = timeSlot ? String(timeSlot) : existing[0].timeSlot;
          const conflict = await tx
            .select({ id: appointments.id })
            .from(appointments)
            .where(
              and(
                eq(appointments.facilityId, facId),
                eq(appointments.doctorUserId, existing[0].doctorUserId),
                eq(appointments.appointmentDate, nextDate),
                eq(appointments.timeSlot, nextSlot),
                ne(appointments.id, id),
                notInArray(appointments.status, ['cancelled', 'no_show', 'completed']),
              ),
            )
            .limit(1);
          if (conflict[0]) {
            throw new DomainError(
              'Selected clinician already has an active appointment at that date and time slot.',
              409,
            );
          }
        }

        const rows = await tx
          .update(appointments)
          .set({
            status: status ? String(status) : undefined,
            appointmentDate: appointmentDate ? String(appointmentDate) : undefined,
            timeSlot: timeSlot ? String(timeSlot) : undefined,
          })
          .where(and(eq(appointments.id, id), eq(appointments.facilityId, facId)))
          .returning();
        return rows[0];
      });

      await writeAuditLog({
        facilityId: facId,
        actorUserId: ctx.userId,
        actorEmail: ctx.email,
        actorRole: ctx.effectiveRole,
        action: 'APPOINTMENT_UPDATED',
        resourceType: 'appointment',
        resourceId: id,
        details: `Status=${updated.status}, slot=${updated.appointmentDate} ${updated.timeSlot}`,
      });

      res.json({ appointment: updated });
    } catch (error) {
      if (error instanceof DomainError) {
        res.status(error.statusCode).json({ error: error.message });
        return;
      }
      console.error('Update appointment status error:', error);
      res.status(500).json({ error: 'Unable to update appointment.' });
    }
  },
);

// ─── Wards, Beds & Admissions / Discharge ─────────────────────────────────

hmsRouter.get('/admissions', requireAuth, async (req: AuthRequest, res) => {
  try {
    const ctx = req.authCtx!;
    const facId = ctx.effectiveFacilityId!;

    const data = await withTenantDb(facId, ctx.isSuperAdmin, async (tx) => {
      const [wardRows, bedRows, admissionRes] = await Promise.all([
        tx.select().from(wards).where(eq(wards.facilityId, facId)).orderBy(wards.name),
        tx.select().from(beds).where(eq(beds.facilityId, facId)).orderBy(beds.bedNumber),
        tx.execute(sql`
          SELECT
            adm.id, adm.patient_id, adm.ward_id, adm.bed_id, adm.admission_date,
            adm.discharge_date, adm.reason, adm.discharge_summary, adm.status,
            p.full_name AS patient_name, p.mrn,
            w.name AS ward_name, b.bed_number
          FROM admissions adm
          JOIN patients p ON p.id = adm.patient_id
          JOIN wards w ON w.id = adm.ward_id
          JOIN beds b ON b.id = adm.bed_id
          WHERE adm.facility_id = ${facId}
          ORDER BY adm.admission_date DESC
          LIMIT 80
        `),
      ]);
      return { wards: wardRows, beds: bedRows, admissions: admissionRes.rows };
    });

    res.json(data);
  } catch (error) {
    console.error('List admissions error:', error);
    res.status(500).json({ error: 'Unable to load ward and admission records.' });
  }
});

hmsRouter.post(
  '/admissions',
  requireAuth,
  requireRoles(['hospital_admin', 'hospital_manager', 'doctor', 'nurse']),
  async (req: AuthRequest, res) => {
    try {
      const ctx = req.authCtx!;
      const facId = ctx.effectiveFacilityId!;
      const { patientId, wardId, bedId, reason } = req.body;
      if (!patientId || !wardId || !bedId || !reason) {
        res.status(400).json({ error: 'Patient, ward, bed, and admission reason are required.' });
        return;
      }

      const created = await withTenantDb(facId, ctx.isSuperAdmin, async (tx) => {
        const [ptRows, bedRows] = await Promise.all([
          tx
            .select({ id: patients.id })
            .from(patients)
            .where(and(eq(patients.id, Number(patientId)), eq(patients.facilityId, facId)))
            .limit(1),
          tx
            .select()
            .from(beds)
            .where(and(eq(beds.id, Number(bedId)), eq(beds.wardId, Number(wardId)), eq(beds.facilityId, facId)))
            .limit(1),
        ]);
        if (!ptRows[0]) {
          throw new DomainError('Patient record not found in active facility.', 404);
        }
        if (!bedRows[0] || bedRows[0].status !== 'available') {
          throw new DomainError('Selected bed is not available in the chosen ward.', 409);
        }

        const [adm] = await tx
          .insert(admissions)
          .values({
            facilityId: facId,
            patientId: Number(patientId),
            wardId: Number(wardId),
            bedId: Number(bedId),
            admittingDoctorId: ctx.userId,
            reason: String(reason),
            status: 'admitted',
          })
          .returning();

        await tx.update(beds).set({ status: 'occupied' }).where(and(eq(beds.id, Number(bedId)), eq(beds.facilityId, facId)));
        await tx.update(patients).set({ status: 'admitted' }).where(and(eq(patients.id, Number(patientId)), eq(patients.facilityId, facId)));
        return adm;
      });

      await writeAuditLog({
        facilityId: facId,
        actorUserId: ctx.userId,
        actorEmail: ctx.email,
        actorRole: ctx.effectiveRole,
        action: 'PATIENT_ADMITTED',
        resourceType: 'admission',
        resourceId: created.id,
        details: `Admitted patient ${patientId} to bed ${bedId}`,
      });

      res.status(201).json({ admission: created });
    } catch (error) {
      if (error instanceof DomainError) {
        res.status(error.statusCode).json({ error: error.message });
        return;
      }
      console.error('Create admission error:', error);
      res.status(500).json({ error: 'Unable to admit patient.' });
    }
  },
);

hmsRouter.post(
  '/admissions/:id/discharge',
  requireAuth,
  requireRoles(['hospital_admin', 'doctor', 'nurse']),
  async (req: AuthRequest, res) => {
    try {
      const ctx = req.authCtx!;
      const facId = ctx.effectiveFacilityId!;
      const id = Number(req.params.id);
      const { dischargeSummary } = req.body;
      if (!dischargeSummary) {
        res.status(400).json({ error: 'Discharge summary is required.' });
        return;
      }

      const updated = await withTenantDb(facId, ctx.isSuperAdmin, async (tx) => {
        const rows = await tx
          .select()
          .from(admissions)
          .where(and(eq(admissions.id, id), eq(admissions.facilityId, facId)))
          .limit(1);
        if (!rows[0]) {
          throw new DomainError('Admission record not found.', 404);
        }
        const [adm] = await tx
          .update(admissions)
          .set({
            status: 'discharged',
            dischargeSummary: String(dischargeSummary),
            dischargeDate: new Date(),
          })
          .where(eq(admissions.id, id))
          .returning();

        await tx.update(beds).set({ status: 'available' }).where(and(eq(beds.id, rows[0].bedId), eq(beds.facilityId, facId)));
        await tx.update(patients).set({ status: 'active' }).where(and(eq(patients.id, rows[0].patientId), eq(patients.facilityId, facId)));
        return adm;
      });

      await writeAuditLog({
        facilityId: facId,
        actorUserId: ctx.userId,
        actorEmail: ctx.email,
        actorRole: ctx.effectiveRole,
        action: 'PATIENT_DISCHARGED',
        resourceType: 'admission',
        resourceId: updated.id,
        details: `Discharged patient #${updated.patientId} from bed #${updated.bedId}`,
      });

      res.json({ admission: updated });
    } catch (error) {
      if (error instanceof DomainError) {
        res.status(error.statusCode).json({ error: error.message });
        return;
      }
      console.error('Discharge error:', error);
      res.status(500).json({ error: 'Unable to discharge patient.' });
    }
  },
);

// Create Ward & Beds
hmsRouter.post(
  '/wards',
  requireAuth,
  requireRoles(['hospital_admin', 'hospital_manager', 'nurse']),
  async (req: AuthRequest, res) => {
    try {
      const ctx = req.authCtx!;
      const facId = ctx.effectiveFacilityId!;
      const { name, wardType, capacity, departmentId } = req.body;
      if (!name) {
        res.status(400).json({ error: 'Ward name is required.' });
        return;
      }
      const ward = await withTenantDb(facId, ctx.isSuperAdmin, async (tx) => {
        const [created] = await tx
          .insert(wards)
          .values({
            facilityId: facId,
            name: String(name).trim(),
            wardType: String(wardType || 'General'),
            capacity: Number(capacity || 10),
            departmentId: departmentId ? Number(departmentId) : null,
          })
          .returning();
        return created;
      });
      await writeAuditLog({
        facilityId: facId,
        actorUserId: ctx.userId,
        actorEmail: ctx.email,
        actorRole: ctx.effectiveRole,
        action: 'WARD_CREATED',
        resourceType: 'ward',
        resourceId: ward.id,
        details: `Created ${ward.name} (${ward.wardType})`,
      });
      res.status(201).json({ ward });
    } catch (error) {
      console.error('Create ward error:', error);
      res.status(500).json({ error: 'Unable to create ward.' });
    }
  },
);

hmsRouter.post(
  '/beds',
  requireAuth,
  requireRoles(['hospital_admin', 'hospital_manager', 'nurse']),
  async (req: AuthRequest, res) => {
    try {
      const ctx = req.authCtx!;
      const facId = ctx.effectiveFacilityId!;
      const { wardId, bedNumber } = req.body;
      if (!wardId || !bedNumber) {
        res.status(400).json({ error: 'Ward and bed number are required.' });
        return;
      }
      const bed = await withTenantDb(facId, ctx.isSuperAdmin, async (tx) => {
        const wardRows = await tx
          .select()
          .from(wards)
          .where(and(eq(wards.id, Number(wardId)), eq(wards.facilityId, facId)))
          .limit(1);
        if (!wardRows[0]) {
          throw new DomainError('Selected ward not found in active facility.', 404);
        }
        const [created] = await tx
          .insert(beds)
          .values({
            facilityId: facId,
            wardId: Number(wardId),
            bedNumber: String(bedNumber).trim().toUpperCase(),
            status: 'available',
          })
          .returning();
        return created;
      });
      res.status(201).json({ bed });
    } catch (error) {
      if (error instanceof DomainError) {
        res.status(error.statusCode).json({ error: error.message });
        return;
      }
      console.error('Create bed error:', error);
      res.status(500).json({ error: 'Unable to add bed to ward.' });
    }
  },
);

// Transfer Inpatient to Another Ward & Bed Atomically
hmsRouter.post(
  '/admissions/:id/transfer',
  requireAuth,
  requireRoles(['hospital_admin', 'hospital_manager', 'doctor', 'nurse']),
  async (req: AuthRequest, res) => {
    try {
      const ctx = req.authCtx!;
      const facId = ctx.effectiveFacilityId!;
      const id = Number(req.params.id);
      const { wardId, bedId, transferReason } = req.body;
      if (!wardId || !bedId) {
        res.status(400).json({ error: 'Target ward and available bed are required.' });
        return;
      }

      const result = await withTenantDb(facId, ctx.isSuperAdmin, async (tx) => {
        const admRows = await tx
          .select()
          .from(admissions)
          .where(and(eq(admissions.id, id), eq(admissions.facilityId, facId)))
          .limit(1);
        if (!admRows[0] || admRows[0].status !== 'admitted') {
          throw new DomainError('Active admission record not found.', 404);
        }
        const currentAdm = admRows[0];

        const targetBedRows = await tx
          .select()
          .from(beds)
          .where(
            and(
              eq(beds.id, Number(bedId)),
              eq(beds.wardId, Number(wardId)),
              eq(beds.facilityId, facId),
            ),
          )
          .limit(1);
        if (!targetBedRows[0] || targetBedRows[0].status !== 'available') {
          throw new DomainError('Target bed is not available in the selected ward.', 409);
        }

        await tx
          .update(beds)
          .set({ status: 'available' })
          .where(and(eq(beds.id, currentAdm.bedId), eq(beds.facilityId, facId)));

        await tx
          .update(beds)
          .set({ status: 'occupied' })
          .where(and(eq(beds.id, Number(bedId)), eq(beds.facilityId, facId)));

        const transferTag = transferReason
          ? ` | Transferred to Bed ${targetBedRows[0].bedNumber}: ${String(transferReason)}`
          : ` | Transferred to Bed ${targetBedRows[0].bedNumber}`;

        const [updatedAdm] = await tx
          .update(admissions)
          .set({
            wardId: Number(wardId),
            bedId: Number(bedId),
            reason: `${currentAdm.reason}${transferTag}`,
          })
          .where(eq(admissions.id, id))
          .returning();

        return updatedAdm;
      });

      await writeAuditLog({
        facilityId: facId,
        actorUserId: ctx.userId,
        actorEmail: ctx.email,
        actorRole: ctx.effectiveRole,
        action: 'PATIENT_WARD_TRANSFERRED',
        resourceType: 'admission',
        resourceId: id,
        details: `Transferred admission #${id} to wardId=${wardId}, bedId=${bedId}`,
      });

      res.json({ admission: result });
    } catch (error) {
      if (error instanceof DomainError) {
        res.status(error.statusCode).json({ error: error.message });
        return;
      }
      console.error('Transfer admission error:', error);
      res.status(500).json({ error: 'Unable to transfer patient to new ward/bed.' });
    }
  },
);

const shiftNoteSchema = z.object({
  shiftLabel: z.enum(['Morning Shift', 'Afternoon Shift', 'Night Shift', 'Ward Round']).default('Ward Round'),
  nursingNotes: z.string().trim().min(3).max(2000),
  medicationAdministered: z.string().trim().max(500).optional().or(z.literal('')),
  temperatureC: z.string().trim().max(12).optional().or(z.literal('')),
  bpSystolic: z.coerce.number().int().min(40).max(300).optional().nullable(),
  bpDiastolic: z.coerce.number().int().min(20).max(200).optional().nullable(),
  heartRateBpm: z.coerce.number().int().min(20).max(250).optional().nullable(),
  spo2Percent: z.coerce.number().int().min(30).max(100).optional().nullable(),
});

// Record Inpatient Nursing Shift Handover & Medication Administration Note (MAR) directly into Patient EHR
hmsRouter.post(
  '/admissions/:id/shift-note',
  requireAuth,
  requireRoles(['hospital_admin', 'doctor', 'nurse']),
  async (req: AuthRequest, res) => {
    try {
      const ctx = req.authCtx!;
      const facId = ctx.effectiveFacilityId!;
      const admissionId = Number(req.params.id);
      const parsed = shiftNoteSchema.safeParse(req.body);
      if (!Number.isInteger(admissionId) || admissionId <= 0 || !parsed.success) {
        res.status(400).json({ error: 'Valid admission ID and inpatient shift observation notes are required.' });
        return;
      }
      const d = parsed.data;

      const created = await withTenantDb(facId, ctx.isSuperAdmin, async (tx) => {
        const admRows = await tx
          .select()
          .from(admissions)
          .where(and(eq(admissions.id, admissionId), eq(admissions.facilityId, facId)))
          .limit(1);
        if (!admRows[0] || admRows[0].status !== 'admitted') {
          throw new DomainError('Active inpatient admission not found.', 404);
        }
        const adm = admRows[0];

        const [wardRows, bedRows] = await Promise.all([
          tx.select({ name: wards.name }).from(wards).where(eq(wards.id, adm.wardId)).limit(1),
          tx.select({ bedNumber: beds.bedNumber }).from(beds).where(eq(beds.id, adm.bedId)).limit(1),
        ]);

        const wardLabel = `${wardRows[0]?.name || 'Ward'} · Bed ${bedRows[0]?.bedNumber || adm.bedId}`;

        const [encounter] = await tx
          .insert(clinicalEncounters)
          .values({
            facilityId: facId,
            patientId: adm.patientId,
            doctorUserId: ctx.userId,
            chiefComplaint: `Inpatient ${d.shiftLabel} (${wardLabel})`,
            examinationFindings: d.medicationAdministered
              ? `Medications Administered (MAR): ${d.medicationAdministered}`
              : null,
            assessment: d.nursingNotes,
            treatmentPlan: 'Continue inpatient monitoring and shift handover protocol.',
            status: 'signed',
          })
          .returning();

        const hasVitals =
          Boolean(d.temperatureC) ||
          d.bpSystolic != null ||
          d.bpDiastolic != null ||
          d.heartRateBpm != null ||
          d.spo2Percent != null;

        let vitalsRow = null;
        if (hasVitals) {
          const [v] = await tx
            .insert(vitalSigns)
            .values({
              facilityId: facId,
              patientId: adm.patientId,
              encounterId: encounter.id,
              recordedByUserId: ctx.userId,
              temperatureC: d.temperatureC || null,
              bpSystolic: d.bpSystolic ?? null,
              bpDiastolic: d.bpDiastolic ?? null,
              heartRateBpm: d.heartRateBpm ?? null,
              spo2Percent: d.spo2Percent ?? null,
            })
            .returning();
          vitalsRow = v;
        }

        return { encounter, vitals: vitalsRow, patientId: adm.patientId };
      });

      await writeAuditLog({
        facilityId: facId,
        actorUserId: ctx.userId,
        actorEmail: ctx.email,
        actorRole: ctx.effectiveRole,
        action: 'INPATIENT_SHIFT_NOTE',
        resourceType: 'admission',
        resourceId: admissionId,
        details: `Recorded ${d.shiftLabel} note for admission #${admissionId} (patient #${created.patientId})`,
      });

      res.status(201).json(created);
    } catch (error) {
      if (error instanceof DomainError) {
        res.status(error.statusCode).json({ error: error.message });
        return;
      }
      console.error('Inpatient shift note error:', error);
      res.status(500).json({ error: 'Unable to save inpatient shift note.' });
    }
  },
);

// Ward Shift Handover & Bed Board Summary
hmsRouter.get(
  '/admissions/shift-briefing',
  requireAuth,
  requireRoles(['hospital_admin', 'hospital_manager', 'doctor', 'nurse']),
  async (req: AuthRequest, res) => {
    try {
      const ctx = req.authCtx!;
      const facId = ctx.effectiveFacilityId!;
      const rawWardId = req.query.wardId ? Number(req.query.wardId) : null;
      if (rawWardId !== null && (!Number.isInteger(rawWardId) || rawWardId <= 0)) {
        res.status(400).json({ error: 'Invalid ward filter ID.' });
        return;
      }

      const [facRows, briefing] = await Promise.all([
        db.select({ name: facilities.name }).from(facilities).where(eq(facilities.id, facId)).limit(1),
        withTenantDb(facId, ctx.isSuperAdmin, async (tx) => {
          const [wardRows, bedRows, admRes, vitalsRes, rxRes, encRes] = await Promise.all([
            tx.select().from(wards).where(eq(wards.facilityId, facId)).orderBy(wards.name),
            tx.select().from(beds).where(eq(beds.facilityId, facId)).orderBy(beds.bedNumber),
            tx.execute(sql`
              SELECT
                adm.id, adm.patient_id, adm.ward_id, adm.bed_id, adm.admission_date, adm.reason,
                p.full_name AS patient_name, p.mrn, p.gender, p.date_of_birth, p.medical_alerts,
                w.name AS ward_name, w.ward_type, b.bed_number,
                u.full_name AS admitting_doctor_name
              FROM admissions adm
              JOIN patients p ON p.id = adm.patient_id
              JOIN wards w ON w.id = adm.ward_id
              JOIN beds b ON b.id = adm.bed_id
              LEFT JOIN users u ON u.id = adm.admitted_by_user_id
              WHERE adm.facility_id = ${facId} AND adm.status = 'admitted'
              ORDER BY w.name ASC, b.bed_number ASC
            `),
            tx.execute(sql`
              SELECT id, patient_id, temperature_c, bp_systolic, bp_diastolic, heart_rate_bpm, spo2_percent, recorded_at
              FROM vital_signs
              WHERE facility_id = ${facId}
              ORDER BY recorded_at DESC
              LIMIT 250
            `),
            tx.execute(sql`
              SELECT pr.id, pr.patient_id, pr.dosage, pr.frequency, pr.status, pr.quantity_prescribed, pr.quantity_dispensed,
                     m.name AS medicine_name, m.strength
              FROM prescriptions pr
              JOIN medicines m ON m.id = pr.medicine_id
              WHERE pr.facility_id = ${facId}
                AND pr.status IN ('pending', 'partially_dispensed')
              ORDER BY pr.created_at DESC
              LIMIT 250
            `),
            tx.execute(sql`
              SELECT ce.id, ce.patient_id, ce.chief_complaint, ce.examination_findings, ce.assessment, ce.created_at,
                     u.full_name AS author_name
              FROM clinical_encounters ce
              LEFT JOIN users u ON u.id = ce.doctor_user_id
              WHERE ce.facility_id = ${facId}
              ORDER BY ce.created_at DESC
              LIMIT 250
            `),
          ]);

          const latestVitalByPatient = new Map<number, Record<string, any>>();
          for (const v of vitalsRes.rows as Array<Record<string, any>>) {
            const pid = Number(v.patient_id);
            if (!latestVitalByPatient.has(pid)) {
              latestVitalByPatient.set(pid, v);
            }
          }

          const pendingRxByPatient = new Map<number, Array<Record<string, any>>>();
          for (const r of rxRes.rows as Array<Record<string, any>>) {
            const pid = Number(r.patient_id);
            const list = pendingRxByPatient.get(pid) ?? [];
            list.push({
              id: Number(r.id),
              medicineName: String(r.medicine_name),
              strength: String(r.strength || ''),
              dosage: String(r.dosage || ''),
              frequency: String(r.frequency || ''),
              status: String(r.status),
              remainingQty: Math.max(0, Number(r.quantity_prescribed || 0) - Number(r.quantity_dispensed || 0)),
            });
            pendingRxByPatient.set(pid, list);
          }

          const latestHandoverByPatient = new Map<number, Record<string, any>>();
          for (const e of encRes.rows as Array<Record<string, any>>) {
            const pid = Number(e.patient_id);
            const existing = latestHandoverByPatient.get(pid);
            const isInpatientNote = String(e.chief_complaint || '').startsWith('Inpatient ');
            if (!existing || (isInpatientNote && !existing._isInpatientNote)) {
              latestHandoverByPatient.set(pid, { ...e, _isInpatientNote: isInpatientNote });
            }
          }

          const allActive = (admRes.rows as Array<Record<string, any>>).filter((a) =>
            rawWardId ? Number(a.ward_id) === rawWardId : true,
          );

          const filteredBeds = rawWardId
            ? bedRows.filter((b) => b.wardId === rawWardId)
            : bedRows;
          const totalBeds = filteredBeds.length;
          const occupiedBeds = filteredBeds.filter((b) => b.status === 'occupied').length;

          const wardSummary = (rawWardId ? wardRows.filter((w) => w.id === rawWardId) : wardRows).map((w) => {
            const wBeds = bedRows.filter((b) => b.wardId === w.id);
            const occ = wBeds.filter((b) => b.status === 'occupied').length;
            return {
              wardId: w.id,
              wardName: w.name,
              wardType: w.wardType,
              totalBeds: wBeds.length,
              occupiedBeds: occ,
              availableBeds: Math.max(0, wBeds.length - occ),
            };
          });

          const inpatients = allActive.map((a) => {
            const pid = Number(a.patient_id);
            const v = latestVitalByPatient.get(pid);
            const alerts: string[] = [];

            if (v) {
              const temp = v.temperature_c != null ? Number(v.temperature_c) : null;
              const sys = v.bp_systolic != null ? Number(v.bp_systolic) : null;
              const dia = v.bp_diastolic != null ? Number(v.bp_diastolic) : null;
              const hr = v.heart_rate_bpm != null ? Number(v.heart_rate_bpm) : null;
              const spo2 = v.spo2_percent != null ? Number(v.spo2_percent) : null;

              if (temp !== null && Number.isFinite(temp) && (temp >= 38.0 || temp < 35.5)) {
                alerts.push(`Temp ${temp}°C`);
              }
              if ((sys !== null && (sys >= 140 || sys < 90)) || (dia !== null && dia >= 90)) {
                alerts.push(`BP ${sys ?? '?'}/${dia ?? '?'}`);
              }
              if (spo2 !== null && spo2 < 94) {
                alerts.push(`SpO2 ${spo2}%`);
              }
              if (hr !== null && (hr > 110 || hr < 50)) {
                alerts.push(`HR ${hr} bpm`);
              }
            }

            const handover = latestHandoverByPatient.get(pid);
            const pendingRx = pendingRxByPatient.get(pid) ?? [];
            const admittedAtMs = a.admission_date ? new Date(String(a.admission_date)).getTime() : Date.now();
            const losDays = Math.max(0, Math.floor((Date.now() - admittedAtMs) / 86400000));

            return {
              admissionId: Number(a.id),
              patientId: pid,
              patientName: String(a.patient_name),
              mrn: String(a.mrn),
              gender: String(a.gender || ''),
              medicalAlerts: a.medical_alerts ? String(a.medical_alerts) : null,
              wardId: Number(a.ward_id),
              wardName: String(a.ward_name),
              wardType: String(a.ward_type || 'General'),
              bedNumber: String(a.bed_number),
              admittingDoctor: a.admitting_doctor_name ? String(a.admitting_doctor_name) : 'Assigned Clinician',
              admissionDate: a.admission_date,
              lengthOfStayDays: losDays,
              reason: String(a.reason || ''),
              latestVitals: v
                ? {
                    temperatureC: v.temperature_c,
                    bpSystolic: v.bp_systolic,
                    bpDiastolic: v.bp_diastolic,
                    heartRateBpm: v.heart_rate_bpm,
                    spo2Percent: v.spo2_percent,
                    recordedAt: v.recorded_at,
                  }
                : null,
              abnormalVitalFlags: alerts,
              pendingPrescriptionsCount: pendingRx.length,
              pendingPrescriptions: pendingRx,
              latestHandoverNote: handover
                ? {
                    title: String(handover.chief_complaint || 'Clinical Note'),
                    marSummary: handover.examination_findings ? String(handover.examination_findings) : null,
                    assessment: String(handover.assessment || ''),
                    authorName: handover.author_name ? String(handover.author_name) : 'Clinician',
                    createdAt: handover.created_at,
                  }
                : null,
            };
          });

          return {
            wards: wardRows,
            wardSummary,
            occupancy: {
              totalBeds,
              occupiedBeds,
              availableBeds: Math.max(0, totalBeds - occupiedBeds),
              activeInpatients: inpatients.length,
              flaggedVitalsCount: inpatients.filter((p) => p.abnormalVitalFlags.length > 0).length,
            },
            inpatients,
          };
        }),
      ]);

      res.json({
        facilityName: facRows[0]?.name || 'Facility',
        generatedAt: new Date().toISOString(),
        ...briefing,
      });
    } catch (error) {
      console.error('Load ward shift briefing error:', error);
      res.status(500).json({ error: 'Unable to compile ward shift handover briefing.' });
    }
  },
);

