import { Router } from 'express';
import { and, desc, eq, sql } from 'drizzle-orm';
import {
  allergies,
  clinicalAmendments,
  clinicalEncounters,
  diagnoses,
  imagingRequests,
  labOrders,
  labQcRecords,
  labResults,
  labTests,
  patients,
  prescriptions,
  specimens,
  vitalSigns,
} from '../../db/schema.ts';
import { DomainError, withTenantDb } from '../../db/tenant.ts';
import { requireAuth, requireRoles, writeAuditLog, type AuthRequest } from '../../middleware/auth.ts';

export const clinicalRouter = Router();

// Unified Electronic Health Record (EHR) for a Patient
clinicalRouter.get('/ehr/patient/:patientId', requireAuth, async (req: AuthRequest, res) => {
  try {
    const ctx = req.authCtx!;
    const facId = ctx.effectiveFacilityId!;
    const patientId = Number(req.params.patientId);

    const record = await withTenantDb(facId, ctx.isSuperAdmin, async (tx) => {
      const patientRows = await tx
        .select()
        .from(patients)
        .where(and(eq(patients.id, patientId), eq(patients.facilityId, facId)))
        .limit(1);

      if (!patientRows[0]) {
        throw new DomainError('Patient record not found in this facility.', 404);
      }

      const [encountersRes, amendmentsRes, vitalsRows, diagRows, allergyRows, rxRes, labRes, imgRows] =
        await Promise.all([
          tx.execute(sql`
            SELECT e.*, u.full_name AS doctor_name
            FROM clinical_encounters e
            LEFT JOIN users u ON u.id = e.doctor_user_id
            WHERE e.facility_id = ${facId} AND e.patient_id = ${patientId}
            ORDER BY e.created_at DESC
          `),
          tx.execute(sql`
            SELECT a.*, u.full_name AS author_name
            FROM clinical_amendments a
            LEFT JOIN users u ON u.id = a.author_user_id
            WHERE a.facility_id = ${facId}
            ORDER BY a.created_at DESC
          `),
          tx
            .select()
            .from(vitalSigns)
            .where(and(eq(vitalSigns.facilityId, facId), eq(vitalSigns.patientId, patientId)))
            .orderBy(desc(vitalSigns.recordedAt))
            .limit(20),
          tx
            .select()
            .from(diagnoses)
            .where(and(eq(diagnoses.facilityId, facId), eq(diagnoses.patientId, patientId)))
            .orderBy(desc(diagnoses.createdAt)),
          tx
            .select()
            .from(allergies)
            .where(and(eq(allergies.facilityId, facId), eq(allergies.patientId, patientId)))
            .orderBy(desc(allergies.createdAt)),
          tx.execute(sql`
            SELECT pr.*, m.name AS medicine_name, m.strength, u.full_name AS doctor_name
            FROM prescriptions pr
            JOIN medicines m ON m.id = pr.medicine_id
            LEFT JOIN users u ON u.id = pr.doctor_user_id
            WHERE pr.facility_id = ${facId} AND pr.patient_id = ${patientId}
            ORDER BY pr.created_at DESC
          `),
          tx.execute(sql`
            SELECT lo.*, lt.name AS test_name, lt.code AS test_code, lt.reference_range, lt.unit,
                   s.specimen_barcode, lr.result_value, lr.interpretation, lr.flag, lr.verified_at
            FROM lab_orders lo
            JOIN lab_tests lt ON lt.id = lo.lab_test_id
            LEFT JOIN specimens s ON s.lab_order_id = lo.id
            LEFT JOIN lab_results lr ON lr.lab_order_id = lo.id
            WHERE lo.facility_id = ${facId} AND lo.patient_id = ${patientId}
            ORDER BY lo.ordered_at DESC
          `),
          tx
            .select()
            .from(imagingRequests)
            .where(and(eq(imagingRequests.facilityId, facId), eq(imagingRequests.patientId, patientId)))
            .orderBy(desc(imagingRequests.createdAt)),
        ]);

      return {
        patient: patientRows[0],
        encounters: encountersRes.rows,
        amendments: amendmentsRes.rows,
        vitals: vitalsRows,
        diagnoses: diagRows,
        allergies: allergyRows,
        prescriptions: rxRes.rows,
        labOrders: labRes.rows,
        imagingRequests: imgRows,
      };
    });

    await writeAuditLog({
      facilityId: facId,
      actorUserId: ctx.userId,
      actorEmail: ctx.email,
      actorRole: ctx.effectiveRole,
      action: 'EHR_RECORD_ACCESSED',
      resourceType: 'patient_ehr',
      resourceId: patientId,
      details: `Accessed unified EHR for ${record.patient.mrn}`,
    });

    res.json(record);
  } catch (error) {
    if (error instanceof DomainError) {
      res.status(error.statusCode).json({ error: error.message });
      return;
    }
    console.error('Load EHR error:', error);
    res.status(500).json({ error: 'Unable to load patient EHR.' });
  }
});

// Create Clinical Encounter (Draft or Signed) + Optional Vitals, Diagnosis, Allergy, Prescriptions, Lab Orders
clinicalRouter.post(
  '/ehr/encounters',
  requireAuth,
  requireRoles(['hospital_admin', 'doctor', 'nurse']),
  async (req: AuthRequest, res) => {
    try {
      const ctx = req.authCtx!;
      const facId = ctx.effectiveFacilityId!;
      const {
        patientId,
        appointmentId,
        chiefComplaint,
        examinationFindings,
        assessment,
        treatmentPlan,
        followUpDate,
        status,
        vitals,
        diagnosis,
        allergy,
        prescriptionItems,
        labTestIds,
      } = req.body;

      if (!patientId || !chiefComplaint) {
        res.status(400).json({ error: 'Patient and chief complaint are required.' });
        return;
      }

      const numericPatientId = Number(patientId);
      if (!Number.isInteger(numericPatientId) || numericPatientId <= 0) {
        res.status(400).json({ error: 'Valid patient ID is required.' });
        return;
      }

      const targetStatus = status === 'signed' || status === 'finalised' ? status : 'draft';
      if (targetStatus !== 'draft' && ctx.effectiveRole === 'nurse') {
        res.status(403).json({ error: 'Only an authorised doctor can sign or finalise clinical encounters.' });
        return;
      }

      const created = await withTenantDb(facId, ctx.isSuperAdmin, async (tx) => {
        const ptRows = await tx
          .select({ id: patients.id })
          .from(patients)
          .where(and(eq(patients.id, numericPatientId), eq(patients.facilityId, facId)))
          .limit(1);
        if (!ptRows[0]) {
          throw new DomainError('Patient record not found in active facility.', 404);
        }

        const [enc] = await tx
          .insert(clinicalEncounters)
          .values({
            facilityId: facId,
            patientId: numericPatientId,
            appointmentId: appointmentId ? Number(appointmentId) : null,
            doctorUserId: ctx.userId,
            chiefComplaint: String(chiefComplaint),
            examinationFindings: examinationFindings ? String(examinationFindings) : null,
            assessment: assessment ? String(assessment) : null,
            treatmentPlan: treatmentPlan ? String(treatmentPlan) : null,
            followUpDate: followUpDate ? String(followUpDate) : null,
            status: targetStatus,
            signedByUserId: targetStatus !== 'draft' ? ctx.userId : null,
            signedAt: targetStatus !== 'draft' ? new Date() : null,
          })
          .returning();

        if (
          vitals &&
          (vitals.temperatureC ||
            vitals.bpSystolic ||
            vitals.heartRateBpm ||
            vitals.respiratoryRate ||
            vitals.spo2Percent ||
            vitals.weightKg)
        ) {
          await tx.insert(vitalSigns).values({
            facilityId: facId,
            patientId: numericPatientId,
            encounterId: enc.id,
            recordedByUserId: ctx.userId,
            temperatureC: vitals.temperatureC ? String(vitals.temperatureC) : null,
            bpSystolic: vitals.bpSystolic ? Number(vitals.bpSystolic) : null,
            bpDiastolic: vitals.bpDiastolic ? Number(vitals.bpDiastolic) : null,
            heartRateBpm: vitals.heartRateBpm ? Number(vitals.heartRateBpm) : null,
            respiratoryRate: vitals.respiratoryRate ? Number(vitals.respiratoryRate) : null,
            spo2Percent: vitals.spo2Percent ? Number(vitals.spo2Percent) : null,
            weightKg: vitals.weightKg ? String(vitals.weightKg) : null,
          });
        }

        if (diagnosis && diagnosis.description) {
          await tx.insert(diagnoses).values({
            facilityId: facId,
            encounterId: enc.id,
            patientId: numericPatientId,
            icdCode: diagnosis.icdCode ? String(diagnosis.icdCode) : null,
            description: String(diagnosis.description),
            diagnosisType: String(diagnosis.diagnosisType || 'Primary'),
          });
        }

        if (allergy && allergy.allergen) {
          await tx.insert(allergies).values({
            facilityId: facId,
            patientId: numericPatientId,
            allergen: String(allergy.allergen),
            reaction: String(allergy.reaction || 'Reported hypersensitivity'),
            severity: String(allergy.severity || 'Moderate'),
          });
        }

        if (Array.isArray(prescriptionItems)) {
          for (const item of prescriptionItems) {
            if (!item.medicineId || !item.quantityPrescribed) continue;
            await tx.insert(prescriptions).values({
              facilityId: facId,
              encounterId: enc.id,
              patientId: numericPatientId,
              doctorUserId: ctx.userId,
              medicineId: Number(item.medicineId),
              dosage: String(item.dosage || '1 unit'),
              frequency: String(item.frequency || 'Once daily'),
              durationDays: Number(item.durationDays || 5),
              quantityPrescribed: Number(item.quantityPrescribed),
              instructions: item.instructions ? String(item.instructions) : null,
              status: 'pending',
            });
          }
        }

        if (Array.isArray(labTestIds)) {
          for (const testId of labTestIds) {
            if (!testId) continue;
            await tx.insert(labOrders).values({
              facilityId: facId,
              patientId: numericPatientId,
              encounterId: enc.id,
              orderedByUserId: ctx.userId,
              labTestId: Number(testId),
              priority: 'Routine',
              status: 'ordered',
            });
          }
        }

        return enc;
      });

      await writeAuditLog({
        facilityId: facId,
        actorUserId: ctx.userId,
        actorEmail: ctx.email,
        actorRole: ctx.effectiveRole,
        action: targetStatus === 'draft' ? 'ENCOUNTER_DRAFT_SAVED' : 'ENCOUNTER_SIGNED',
        resourceType: 'clinical_encounter',
        resourceId: created.id,
        details: `Encounter ${created.status} for patient #${numericPatientId}`,
      });

      res.status(201).json({ encounter: created });
    } catch (error) {
      if (error instanceof DomainError) {
        res.status(error.statusCode).json({ error: error.message });
        return;
      }
      console.error('Create encounter error:', error);
      res.status(500).json({ error: 'Unable to save clinical encounter.' });
    }
  },
);

// Update Draft Only (Signed records CANNOT be silently altered)
clinicalRouter.patch(
  '/ehr/encounters/:id',
  requireAuth,
  requireRoles(['hospital_admin', 'doctor']),
  async (req: AuthRequest, res) => {
    try {
      const ctx = req.authCtx!;
      const facId = ctx.effectiveFacilityId!;
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ error: 'Valid encounter ID is required.' });
        return;
      }

      const updated = await withTenantDb(facId, ctx.isSuperAdmin, async (tx) => {
        const rows = await tx
          .select()
          .from(clinicalEncounters)
          .where(and(eq(clinicalEncounters.id, id), eq(clinicalEncounters.facilityId, facId)))
          .limit(1);
        if (!rows[0]) {
          throw new DomainError('Clinical encounter not found.', 404);
        }
        if (rows[0].status !== 'draft') {
          throw new DomainError(
            'Signed or finalised clinical encounters cannot be edited directly. Submit a traceable amendment instead.',
            403,
          );
        }

        const { chiefComplaint, examinationFindings, assessment, treatmentPlan, followUpDate, status } = req.body;
        const nextStatus = status === 'signed' || status === 'finalised' ? status : 'draft';
        const [enc] = await tx
          .update(clinicalEncounters)
          .set({
            chiefComplaint: chiefComplaint ? String(chiefComplaint) : rows[0].chiefComplaint,
            examinationFindings:
              examinationFindings !== undefined ? String(examinationFindings) : rows[0].examinationFindings,
            assessment: assessment !== undefined ? String(assessment) : rows[0].assessment,
            treatmentPlan: treatmentPlan !== undefined ? String(treatmentPlan) : rows[0].treatmentPlan,
            followUpDate: followUpDate !== undefined ? (followUpDate ? String(followUpDate) : null) : rows[0].followUpDate,
            status: nextStatus,
            signedByUserId: nextStatus !== 'draft' ? ctx.userId : null,
            signedAt: nextStatus !== 'draft' ? new Date() : null,
            updatedAt: new Date(),
          })
          .where(and(eq(clinicalEncounters.id, id), eq(clinicalEncounters.facilityId, facId)))
          .returning();
        return enc;
      });

      await writeAuditLog({
        facilityId: facId,
        actorUserId: ctx.userId,
        actorEmail: ctx.email,
        actorRole: ctx.effectiveRole,
        action: updated.status === 'draft' ? 'ENCOUNTER_DRAFT_UPDATED' : 'ENCOUNTER_SIGNED',
        resourceType: 'clinical_encounter',
        resourceId: updated.id,
        details: `Updated encounter #${updated.id} to status ${updated.status}`,
      });

      res.json({ encounter: updated });
    } catch (error) {
      if (error instanceof DomainError) {
        res.status(error.statusCode).json({ error: error.message });
        return;
      }
      console.error('Update encounter error:', error);
      res.status(500).json({ error: 'Unable to update clinical encounter.' });
    }
  },
);

// Traceable Amendment on Signed / Finalised Encounters
clinicalRouter.post(
  '/ehr/encounters/:id/amendments',
  requireAuth,
  requireRoles(['hospital_admin', 'doctor']),
  async (req: AuthRequest, res) => {
    try {
      const ctx = req.authCtx!;
      const facId = ctx.effectiveFacilityId!;
      const encounterId = Number(req.params.id);
      const { reason, amendmentNote } = req.body;

      if (!Number.isInteger(encounterId) || encounterId <= 0) {
        res.status(400).json({ error: 'Valid encounter ID is required.' });
        return;
      }

      if (!reason || !amendmentNote) {
        res.status(400).json({ error: 'Amendment reason and clinical note are required.' });
        return;
      }

      const amendment = await withTenantDb(facId, ctx.isSuperAdmin, async (tx) => {
        const encRows = await tx
          .select({ id: clinicalEncounters.id, status: clinicalEncounters.status })
          .from(clinicalEncounters)
          .where(and(eq(clinicalEncounters.id, encounterId), eq(clinicalEncounters.facilityId, facId)))
          .limit(1);
        if (!encRows[0]) {
          throw new DomainError('Clinical encounter not found in active facility.', 404);
        }
        if (encRows[0].status === 'draft') {
          throw new DomainError('Draft encounters can be edited directly without a formal amendment.', 400);
        }

        const rows = await tx
          .insert(clinicalAmendments)
          .values({
            facilityId: facId,
            encounterId,
            authorUserId: ctx.userId,
            reason: String(reason),
            amendmentNote: String(amendmentNote),
          })
          .returning();
        return rows[0];
      });

      await writeAuditLog({
        facilityId: facId,
        actorUserId: ctx.userId,
        actorEmail: ctx.email,
        actorRole: ctx.effectiveRole,
        action: 'EHR_AMENDMENT_RECORDED',
        resourceType: 'clinical_encounter',
        resourceId: encounterId,
        details: `Amendment added: ${reason}`,
      });

      res.status(201).json({ amendment });
    } catch (error) {
      if (error instanceof DomainError) {
        res.status(error.statusCode).json({ error: error.message });
        return;
      }
      console.error('Amendment error:', error);
      res.status(500).json({ error: 'Unable to record clinical amendment.' });
    }
  },
);

// Record standalone Allergy Alert
clinicalRouter.post(
  '/ehr/allergies',
  requireAuth,
  requireRoles(['hospital_admin', 'doctor', 'nurse']),
  async (req: AuthRequest, res) => {
    try {
      const ctx = req.authCtx!;
      const facId = ctx.effectiveFacilityId!;
      const { patientId, allergen, reaction, severity } = req.body;
      const numericPatientId = Number(patientId);
      if (!Number.isInteger(numericPatientId) || numericPatientId <= 0 || !String(allergen || '').trim()) {
        res.status(400).json({ error: 'Valid patient ID and allergen name are required.' });
        return;
      }
      const allowedSeverities = ['Mild', 'Moderate', 'Severe'];
      const cleanSeverity = allowedSeverities.includes(String(severity)) ? String(severity) : 'Moderate';

      const created = await withTenantDb(facId, ctx.isSuperAdmin, async (tx) => {
        const ptRows = await tx
          .select({ id: patients.id })
          .from(patients)
          .where(and(eq(patients.id, numericPatientId), eq(patients.facilityId, facId)))
          .limit(1);
        if (!ptRows[0]) {
          throw new DomainError('Patient not found in active facility.', 404);
        }
        const [al] = await tx
          .insert(allergies)
          .values({
            facilityId: facId,
            patientId: numericPatientId,
            allergen: String(allergen).trim(),
            reaction: String(reaction || 'Reported hypersensitivity').trim(),
            severity: cleanSeverity,
          })
          .returning();
        return al;
      });

      await writeAuditLog({
        facilityId: facId,
        actorUserId: ctx.userId,
        actorEmail: ctx.email,
        actorRole: ctx.effectiveRole,
        action: 'ALLERGY_RECORDED',
        resourceType: 'allergy',
        resourceId: created.id,
        details: `Flagged ${created.severity} allergy to ${created.allergen} for patient #${numericPatientId}`,
      });

      res.status(201).json({ allergy: created });
    } catch (error) {
      if (error instanceof DomainError) {
        res.status(error.statusCode).json({ error: error.message });
        return;
      }
      console.error('Record allergy error:', error);
      res.status(500).json({ error: 'Unable to record patient allergy.' });
    }
  },
);

// Record standalone Vitals (Nurse Triage)
clinicalRouter.post(
  '/ehr/vitals',
  requireAuth,
  requireRoles(['hospital_admin', 'doctor', 'nurse']),
  async (req: AuthRequest, res) => {
    try {
      const ctx = req.authCtx!;
      const facId = ctx.effectiveFacilityId!;
      const { patientId, temperatureC, bpSystolic, bpDiastolic, heartRateBpm, respiratoryRate, spo2Percent, weightKg } = req.body;
      const numericPatientId = Number(patientId);
      if (!Number.isInteger(numericPatientId) || numericPatientId <= 0) {
        res.status(400).json({ error: 'Valid patient ID is required.' });
        return;
      }
      const created = await withTenantDb(facId, ctx.isSuperAdmin, async (tx) => {
        const ptRows = await tx
          .select({ id: patients.id })
          .from(patients)
          .where(and(eq(patients.id, numericPatientId), eq(patients.facilityId, facId)))
          .limit(1);
        if (!ptRows[0]) {
          throw new DomainError('Patient not found in active facility.', 404);
        }
        const rows = await tx
          .insert(vitalSigns)
          .values({
            facilityId: facId,
            patientId: numericPatientId,
            recordedByUserId: ctx.userId,
            temperatureC: temperatureC ? String(temperatureC) : null,
            bpSystolic: bpSystolic ? Number(bpSystolic) : null,
            bpDiastolic: bpDiastolic ? Number(bpDiastolic) : null,
            heartRateBpm: heartRateBpm ? Number(heartRateBpm) : null,
            respiratoryRate: respiratoryRate ? Number(respiratoryRate) : null,
            spo2Percent: spo2Percent ? Number(spo2Percent) : null,
            weightKg: weightKg ? String(weightKg) : null,
          })
          .returning();
        return rows[0];
      });
      await writeAuditLog({
        facilityId: facId,
        actorUserId: ctx.userId,
        actorEmail: ctx.email,
        actorRole: ctx.effectiveRole,
        action: 'VITALS_RECORDED',
        resourceType: 'vital_signs',
        resourceId: created.id,
        details: `Recorded triage vital signs for patient #${numericPatientId}`,
      });
      res.status(201).json({ vitals: created });
    } catch (error) {
      if (error instanceof DomainError) {
        res.status(error.statusCode).json({ error: error.message });
        return;
      }
      console.error('Record vitals error:', error);
      res.status(500).json({ error: 'Unable to save vital signs.' });
    }
  },
);

// ─── Laboratory Information Management System (LIMS) ──────────────────────

clinicalRouter.get('/lab/overview', requireAuth, async (req: AuthRequest, res) => {
  try {
    const ctx = req.authCtx!;
    const facId = ctx.effectiveFacilityId!;

    const data = await withTenantDb(facId, ctx.isSuperAdmin, async (tx) => {
      const [tests, ordersRes] = await Promise.all([
        tx.select().from(labTests).where(eq(labTests.facilityId, facId)).orderBy(labTests.name),
        tx.execute(sql`
          SELECT
            lo.id, lo.patient_id, lo.lab_test_id, lo.priority, lo.clinical_notes, lo.status, lo.ordered_at,
            p.full_name AS patient_name, p.mrn,
            lt.name AS test_name, lt.code AS test_code, lt.category, lt.sample_type, lt.reference_range, lt.unit, lt.price_ugx,
            s.specimen_barcode, s.collected_at,
            lr.id AS result_id, lr.result_value, lr.interpretation, lr.flag, lr.entered_at, lr.verified_at, lr.remarks,
            u_ord.full_name AS ordered_by_name,
            u_ver.full_name AS verified_by_name
          FROM lab_orders lo
          JOIN patients p ON p.id = lo.patient_id
          JOIN lab_tests lt ON lt.id = lo.lab_test_id
          LEFT JOIN specimens s ON s.lab_order_id = lo.id
          LEFT JOIN lab_results lr ON lr.lab_order_id = lo.id
          LEFT JOIN users u_ord ON u_ord.id = lo.ordered_by_user_id
          LEFT JOIN users u_ver ON u_ver.id = lr.verified_by_user_id
          WHERE lo.facility_id = ${facId}
          ORDER BY lo.ordered_at DESC
          LIMIT 100
        `),
      ]);
      return { tests, orders: ordersRes.rows };
    });

    res.json(data);
  } catch (error) {
    console.error('Lab overview error:', error);
    res.status(500).json({ error: 'Unable to load laboratory worklist.' });
  }
});

clinicalRouter.post(
  '/lab/tests',
  requireAuth,
  requireRoles(['hospital_admin', 'hospital_manager', 'lab_technician']),
  async (req: AuthRequest, res) => {
    try {
      const ctx = req.authCtx!;
      const facId = ctx.effectiveFacilityId!;
      const { code, name, category, sampleType, referenceRange, unit, priceUgx } = req.body;
      if (!code || !name || !category || !sampleType || !referenceRange || !unit) {
        res.status(400).json({ error: 'Test code, name, category, sample type, reference range, and unit are required.' });
        return;
      }

      const test = await withTenantDb(facId, ctx.isSuperAdmin, async (tx) => {
        const [created] = await tx
          .insert(labTests)
          .values({
            facilityId: facId,
            code: String(code).trim().toUpperCase(),
            name: String(name).trim(),
            category: String(category).trim(),
            sampleType: String(sampleType).trim(),
            referenceRange: String(referenceRange).trim(),
            unit: String(unit).trim(),
            priceUgx: Number(priceUgx || 0),
            isActive: true,
          })
          .returning();
        return created;
      });

      await writeAuditLog({
        facilityId: facId,
        actorUserId: ctx.userId,
        actorEmail: ctx.email,
        actorRole: ctx.effectiveRole,
        action: 'LAB_TEST_CATALOGUE_ADDED',
        resourceType: 'lab_test',
        resourceId: test.id,
        details: `Added ${test.code} (${test.name})`,
      });

      res.status(201).json({ test });
    } catch (error) {
      console.error('Create lab test error:', error);
      res.status(500).json({ error: 'Unable to add laboratory test to catalogue.' });
    }
  },
);

clinicalRouter.post(
  '/lab/orders',
  requireAuth,
  requireRoles(['hospital_admin', 'doctor', 'nurse', 'lab_technician']),
  async (req: AuthRequest, res) => {
    try {
      const ctx = req.authCtx!;
      const facId = ctx.effectiveFacilityId!;
      const { patientId, labTestId, priority, clinicalNotes } = req.body;
      if (!patientId || !labTestId) {
        res.status(400).json({ error: 'Patient and laboratory test are required.' });
        return;
      }

      const order = await withTenantDb(facId, ctx.isSuperAdmin, async (tx) => {
        const rows = await tx
          .insert(labOrders)
          .values({
            facilityId: facId,
            patientId: Number(patientId),
            orderedByUserId: ctx.userId,
            labTestId: Number(labTestId),
            priority: String(priority || 'Routine'),
            clinicalNotes: clinicalNotes ? String(clinicalNotes) : null,
            status: 'ordered',
          })
          .returning();
        return rows[0];
      });

      res.status(201).json({ order });
    } catch (error) {
      console.error('Create lab order error:', error);
      res.status(500).json({ error: 'Unable to create laboratory order.' });
    }
  },
);

// Step 1: Collect Specimen & Generate Unique Barcode
clinicalRouter.post(
  '/lab/orders/:id/collect',
  requireAuth,
  requireRoles(['hospital_admin', 'lab_technician', 'nurse']),
  async (req: AuthRequest, res) => {
    try {
      const ctx = req.authCtx!;
      const facId = ctx.effectiveFacilityId!;
      const orderId = Number(req.params.id);
      const barcode = `NVA-SPEC-${Date.now().toString().slice(-6)}-${orderId}`;

      const result = await withTenantDb(facId, ctx.isSuperAdmin, async (tx) => {
        const [spec] = await tx
          .insert(specimens)
          .values({
            facilityId: facId,
            labOrderId: orderId,
            specimenBarcode: barcode,
            collectedByUserId: ctx.userId,
            condition: String(req.body.condition || 'Acceptable'),
          })
          .returning();

        const [order] = await tx
          .update(labOrders)
          .set({ status: 'processing' })
          .where(and(eq(labOrders.id, orderId), eq(labOrders.facilityId, facId)))
          .returning();

        return { specimen: spec, order };
      });

      res.status(201).json(result);
    } catch (error) {
      console.error('Specimen collect error:', error);
      res.status(500).json({ error: 'Unable to record specimen collection.' });
    }
  },
);

// Step 2: Enter Lab Result (moves to awaiting_verification)
clinicalRouter.post(
  '/lab/orders/:id/result',
  requireAuth,
  requireRoles(['hospital_admin', 'lab_technician']),
  async (req: AuthRequest, res) => {
    try {
      const ctx = req.authCtx!;
      const facId = ctx.effectiveFacilityId!;
      const orderId = Number(req.params.id);
      const { resultValue, interpretation, flag, remarks } = req.body;
      if (!resultValue) {
        res.status(400).json({ error: 'Result value is required.' });
        return;
      }

      const result = await withTenantDb(facId, ctx.isSuperAdmin, async (tx) => {
        const [lr] = await tx
          .insert(labResults)
          .values({
            facilityId: facId,
            labOrderId: orderId,
            resultValue: String(resultValue),
            interpretation: interpretation ? String(interpretation) : null,
            flag: String(flag || 'normal'),
            enteredByUserId: ctx.userId,
            remarks: remarks ? String(remarks) : null,
          })
          .returning();

        await tx
          .update(labOrders)
          .set({ status: 'awaiting_verification' })
          .where(and(eq(labOrders.id, orderId), eq(labOrders.facilityId, facId)));

        return lr;
      });

      await writeAuditLog({
        facilityId: facId,
        actorUserId: ctx.userId,
        actorEmail: ctx.email,
        actorRole: ctx.effectiveRole,
        action: 'LAB_RESULT_ENTERED',
        resourceType: 'lab_order',
        resourceId: orderId,
        details: `Entered result (${result.flag})`,
      });

      res.status(201).json({ result });
    } catch (error) {
      console.error('Enter lab result error:', error);
      res.status(500).json({ error: 'Unable to save laboratory result.' });
    }
  },
);

// Step 3: Verify & Release Lab Result to Clinicians & Patient Portal
clinicalRouter.post(
  '/lab/orders/:id/verify',
  requireAuth,
  requireRoles(['hospital_admin', 'lab_technician', 'doctor']),
  async (req: AuthRequest, res) => {
    try {
      const ctx = req.authCtx!;
      const facId = ctx.effectiveFacilityId!;
      const orderId = Number(req.params.id);

      const verified = await withTenantDb(facId, ctx.isSuperAdmin, async (tx) => {
        const [lr] = await tx
          .update(labResults)
          .set({ verifiedByUserId: ctx.userId, verifiedAt: new Date() })
          .where(and(eq(labResults.labOrderId, orderId), eq(labResults.facilityId, facId)))
          .returning();

        if (!lr) {
          throw new DomainError('Result must be entered before verification.', 400);
        }

        await tx
          .update(labOrders)
          .set({ status: 'verified' })
          .where(and(eq(labOrders.id, orderId), eq(labOrders.facilityId, facId)));

        return lr;
      });

      await writeAuditLog({
        facilityId: facId,
        actorUserId: ctx.userId,
        actorEmail: ctx.email,
        actorRole: ctx.effectiveRole,
        action: 'LAB_RESULT_VERIFIED',
        resourceType: 'lab_order',
        resourceId: orderId,
        details: `Verified and released laboratory result #${verified.id}`,
      });

      res.json({ result: verified });
    } catch (error) {
      if (error instanceof DomainError) {
        res.status(error.statusCode).json({ error: error.message });
        return;
      }
      console.error('Verify lab result error:', error);
      res.status(500).json({ error: 'Unable to verify laboratory result.' });
    }
  },
);

// Reject / Cancel Lab Specimen Order (e.g., hemolyzed or insufficient specimen)
clinicalRouter.post(
  '/lab/orders/:id/reject',
  requireAuth,
  requireRoles(['hospital_admin', 'lab_technician', 'doctor', 'nurse']),
  async (req: AuthRequest, res) => {
    try {
      const ctx = req.authCtx!;
      const facId = ctx.effectiveFacilityId!;
      const orderId = Number(req.params.id);
      const reason = String(req.body.reason ?? '').trim();
      if (!reason) {
        res.status(400).json({ error: 'Rejection reason is required for specimen audit.' });
        return;
      }

      const rejected = await withTenantDb(facId, ctx.isSuperAdmin, async (tx) => {
        const existing = await tx
          .select()
          .from(labOrders)
          .where(and(eq(labOrders.id, orderId), eq(labOrders.facilityId, facId)))
          .limit(1);
        if (!existing[0]) {
          throw new DomainError('Laboratory order not found.', 404);
        }
        if (existing[0].status === 'verified' || existing[0].status === 'cancelled') {
          throw new DomainError('Verified or already cancelled orders cannot be rejected.', 400);
        }

        const nextNotes = existing[0].clinicalNotes
          ? `${existing[0].clinicalNotes} | Rejected: ${reason}`
          : `Rejected: ${reason}`;

        const [order] = await tx
          .update(labOrders)
          .set({ status: 'cancelled', clinicalNotes: nextNotes })
          .where(and(eq(labOrders.id, orderId), eq(labOrders.facilityId, facId)))
          .returning();

        return order;
      });

      await writeAuditLog({
        facilityId: facId,
        actorUserId: ctx.userId,
        actorEmail: ctx.email,
        actorRole: ctx.effectiveRole,
        action: 'LAB_ORDER_REJECTED',
        resourceType: 'lab_order',
        resourceId: orderId,
        details: `Rejected specimen/order #${orderId}: ${reason}`,
      });

      res.json({ order: rejected });
    } catch (error) {
      if (error instanceof DomainError) {
        res.status(error.statusCode).json({ error: error.message });
        return;
      }
      console.error('Reject lab order error:', error);
      res.status(500).json({ error: 'Unable to reject laboratory order.' });
    }
  },
);

// Laboratory Quality Control (QC) Records
clinicalRouter.get('/lab/qc', requireAuth, async (req: AuthRequest, res) => {
  try {
    const ctx = req.authCtx!;
    const facId = ctx.effectiveFacilityId!;
    const records = await withTenantDb(facId, ctx.isSuperAdmin, async (tx) => {
      const result = await tx.execute(sql`
        SELECT qc.*, u.full_name AS performed_by_name
        FROM lab_qc_records qc
        LEFT JOIN users u ON u.id = qc.performed_by_user_id
        WHERE qc.facility_id = ${facId}
        ORDER BY qc.recorded_at DESC
        LIMIT 80
      `);
      return result.rows;
    });
    res.json({ qcRecords: records });
  } catch (error) {
    console.error('Load lab QC error:', error);
    res.status(500).json({ error: 'Unable to load laboratory QC logs.' });
  }
});

clinicalRouter.post(
  '/lab/qc',
  requireAuth,
  requireRoles(['hospital_admin', 'lab_technician']),
  async (req: AuthRequest, res) => {
    try {
      const ctx = req.authCtx!;
      const facId = ctx.effectiveFacilityId!;
      const { analyzerName, testCategory, controlLevel, measuredValue, expectedRange, status } = req.body;
      if (!analyzerName || !testCategory || !controlLevel || !measuredValue || !expectedRange) {
        res.status(400).json({ error: 'Analyzer, category, control level, measured value, and expected range are required.' });
        return;
      }

      const qcStatus = status === 'fail' ? 'fail' : 'pass';
      const created = await withTenantDb(facId, ctx.isSuperAdmin, async (tx) => {
        const rows = await tx
          .insert(labQcRecords)
          .values({
            facilityId: facId,
            analyzerName: String(analyzerName),
            testCategory: String(testCategory),
            controlLevel: String(controlLevel),
            measuredValue: String(measuredValue),
            expectedRange: String(expectedRange),
            status: qcStatus,
            performedByUserId: ctx.userId,
          })
          .returning();
        return rows[0];
      });

      await writeAuditLog({
        facilityId: facId,
        actorUserId: ctx.userId,
        actorEmail: ctx.email,
        actorRole: ctx.effectiveRole,
        action: 'LAB_QC_RECORDED',
        resourceType: 'lab_qc_record',
        resourceId: created.id,
        details: `${analyzerName} (${controlLevel}): ${qcStatus.toUpperCase()}`,
      });

      res.status(201).json({ qcRecord: created });
    } catch (error) {
      console.error('Create lab QC error:', error);
      res.status(500).json({ error: 'Unable to record laboratory QC check.' });
    }
  },
);

