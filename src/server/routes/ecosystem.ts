import { Router } from 'express';
import { and, desc, eq, sql } from 'drizzle-orm';
import { z } from 'zod';
import {
  clinicalEncounters,
  communityOutreachEvents,
  communityPrograms,
  communityReferrals,
  diagnoses,
  innovationProposals,
  labOrders,
  partnerCollaborations,
  partnerOrganisations,
  partnerShipments,
  patients,
  prescriptions,
  purchaseOrders,
  researchDatasets,
  researchStudies,
  supplierCatalogItems,
} from '../../db/schema.ts';
import { withTenantDb } from '../../db/tenant.ts';
import { requireAuth, requireRoles, writeAuditLog, type AuthRequest } from '../../middleware/auth.ts';

export const ecosystemRouter = Router();

// ─── 1. PARTNERS & SUPPLIERS PORTAL ──────────────────────────────────────────

ecosystemRouter.get(
  '/ecosystem/partners/overview',
  requireAuth,
  requireRoles(['partner_supplier', 'pharmacist', 'hospital_admin', 'hospital_manager', 'accountant']),
  async (req: AuthRequest, res) => {
    try {
      const ctx = req.authCtx!;
      const facId = ctx.effectiveFacilityId!;
      const data = await withTenantDb(facId, ctx.isSuperAdmin, async (tx) => {
        const [partners, catalog, shipments, collaborations, orders] = await Promise.all([
          tx
            .select()
            .from(partnerOrganisations)
            .where(eq(partnerOrganisations.facilityId, facId))
            .orderBy(desc(partnerOrganisations.id)),
          tx
            .select()
            .from(supplierCatalogItems)
            .where(eq(supplierCatalogItems.facilityId, facId))
            .orderBy(desc(supplierCatalogItems.id)),
          tx
            .select()
            .from(partnerShipments)
            .where(eq(partnerShipments.facilityId, facId))
            .orderBy(desc(partnerShipments.id)),
          tx
            .select()
            .from(partnerCollaborations)
            .where(eq(partnerCollaborations.facilityId, facId))
            .orderBy(desc(partnerCollaborations.id)),
          tx
            .select()
            .from(purchaseOrders)
            .where(eq(purchaseOrders.facilityId, facId))
            .orderBy(desc(purchaseOrders.id))
            .limit(25),
        ]);
        return { partners, catalog, shipments, collaborations, purchaseOrders: orders };
      });
      res.json(data);
    } catch (error) {
      console.error('Partners portal overview error:', error);
      res.status(500).json({ error: 'Unable to load Partners & Suppliers portal data.' });
    }
  },
);

const createPartnerSchema = z.object({
  name: z.string().trim().min(2).max(160),
  partnerType: z.string().trim().min(2).max(80),
  registrationNo: z.string().trim().max(80).optional().or(z.literal('')),
  contactPerson: z.string().trim().min(2).max(120),
  email: z.string().trim().email().max(160),
  phone: z.string().trim().min(5).max(40),
  country: z.string().trim().min(2).max(80).default('Uganda'),
  slaLeadDays: z.coerce.number().int().min(1).max(90).default(3),
  paymentTerms: z.string().trim().min(2).max(60).default('Net 30'),
});

ecosystemRouter.post(
  '/ecosystem/partners/organisations',
  requireAuth,
  requireRoles(['partner_supplier', 'pharmacist', 'hospital_admin', 'hospital_manager']),
  async (req: AuthRequest, res) => {
    try {
      const parsed = createPartnerSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Please complete all required partner organisation fields.' });
        return;
      }
      const ctx = req.authCtx!;
      const facId = ctx.effectiveFacilityId!;
      const d = parsed.data;
      const [partner] = await withTenantDb(facId, ctx.isSuperAdmin, async (tx) => {
        return tx
          .insert(partnerOrganisations)
          .values({
            facilityId: facId,
            name: d.name,
            partnerType: d.partnerType,
            registrationNo: d.registrationNo || null,
            contactPerson: d.contactPerson,
            email: d.email,
            phone: d.phone,
            country: d.country,
            slaLeadDays: d.slaLeadDays,
            paymentTerms: d.paymentTerms,
            status: 'active',
          })
          .returning();
      });

      await writeAuditLog({
        facilityId: facId,
        actorUserId: ctx.userId,
        actorEmail: ctx.email,
        actorRole: ctx.effectiveRole,
        action: 'PARTNER_REGISTERED',
        resourceType: 'partner_organisation',
        resourceId: partner.id,
        details: `Registered partner ${partner.name} (${partner.partnerType})`,
      });
      res.status(201).json({ partner });
    } catch (error) {
      console.error('Create partner error:', error);
      res.status(500).json({ error: 'Unable to register partner organisation.' });
    }
  },
);

const createCatalogItemSchema = z.object({
  partnerId: z.coerce.number().int().positive(),
  itemCode: z.string().trim().min(2).max(40),
  itemName: z.string().trim().min(2).max(180),
  category: z.string().trim().min(2).max(80),
  unit: z.string().trim().min(1).max(40).default('Pack'),
  unitPriceUgx: z.coerce.number().int().min(0),
  leadTimeDays: z.coerce.number().int().min(1).max(90).default(2),
  minOrderQty: z.coerce.number().int().min(1).max(10000).default(1),
});

ecosystemRouter.post(
  '/ecosystem/partners/catalog',
  requireAuth,
  requireRoles(['partner_supplier', 'pharmacist', 'hospital_admin']),
  async (req: AuthRequest, res) => {
    try {
      const parsed = createCatalogItemSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Invalid supply catalogue item details.' });
        return;
      }
      const ctx = req.authCtx!;
      const facId = ctx.effectiveFacilityId!;
      const d = parsed.data;
      const [item] = await withTenantDb(facId, ctx.isSuperAdmin, async (tx) => {
        return tx
          .insert(supplierCatalogItems)
          .values({
            facilityId: facId,
            partnerId: d.partnerId,
            itemCode: d.itemCode.toUpperCase(),
            itemName: d.itemName,
            category: d.category,
            unit: d.unit,
            unitPriceUgx: d.unitPriceUgx,
            leadTimeDays: d.leadTimeDays,
            minOrderQty: d.minOrderQty,
            inStock: true,
          })
          .returning();
      });
      res.status(201).json({ item });
    } catch (error) {
      console.error('Create catalog item error:', error);
      res.status(500).json({ error: 'Unable to publish supply catalogue item.' });
    }
  },
);

const createShipmentSchema = z.object({
  partnerId: z.coerce.number().int().positive(),
  trackingNumber: z.string().trim().min(3).max(60),
  itemsSummary: z.string().trim().min(3).max(300),
  totalValueUgx: z.coerce.number().int().min(0),
  dispatchDate: z.string().trim().min(8).max(20),
  expectedDeliveryDate: z.string().trim().min(8).max(20),
  notes: z.string().trim().max(300).optional().or(z.literal('')),
});

ecosystemRouter.post(
  '/ecosystem/partners/shipments',
  requireAuth,
  requireRoles(['partner_supplier', 'pharmacist', 'hospital_admin']),
  async (req: AuthRequest, res) => {
    try {
      const parsed = createShipmentSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Please provide valid shipment tracking details.' });
        return;
      }
      const ctx = req.authCtx!;
      const facId = ctx.effectiveFacilityId!;
      const d = parsed.data;
      const [shipment] = await withTenantDb(facId, ctx.isSuperAdmin, async (tx) => {
        return tx
          .insert(partnerShipments)
          .values({
            facilityId: facId,
            partnerId: d.partnerId,
            trackingNumber: d.trackingNumber.toUpperCase(),
            itemsSummary: d.itemsSummary,
            totalValueUgx: d.totalValueUgx,
            dispatchDate: d.dispatchDate,
            expectedDeliveryDate: d.expectedDeliveryDate,
            status: 'dispatched',
            notes: d.notes || null,
          })
          .returning();
      });

      await writeAuditLog({
        facilityId: facId,
        actorUserId: ctx.userId,
        actorEmail: ctx.email,
        actorRole: ctx.effectiveRole,
        action: 'SHIPMENT_DISPATCHED',
        resourceType: 'partner_shipment',
        resourceId: shipment.id,
        details: `Dispatched shipment ${shipment.trackingNumber}`,
      });
      res.status(201).json({ shipment });
    } catch (error) {
      console.error('Create shipment error:', error);
      res.status(500).json({ error: 'Unable to log partner shipment.' });
    }
  },
);

const shipmentStatusSchema = z.object({
  status: z.enum(['preparing', 'dispatched', 'in_transit', 'delivered', 'issue_reported']),
});

ecosystemRouter.patch(
  '/ecosystem/partners/shipments/:id/status',
  requireAuth,
  requireRoles(['partner_supplier', 'pharmacist', 'hospital_admin']),
  async (req: AuthRequest, res) => {
    try {
      const parsed = shipmentStatusSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Invalid shipment status.' });
        return;
      }
      const id = Number(req.params.id);
      const ctx = req.authCtx!;
      const facId = ctx.effectiveFacilityId!;
      const [shipment] = await withTenantDb(facId, ctx.isSuperAdmin, async (tx) => {
        return tx
          .update(partnerShipments)
          .set({
            status: parsed.data.status,
            deliveredAt: parsed.data.status === 'delivered' ? new Date() : null,
          })
          .where(and(eq(partnerShipments.id, id), eq(partnerShipments.facilityId, facId)))
          .returning();
      });
      if (!shipment) {
        res.status(404).json({ error: 'Shipment not found.' });
        return;
      }
      res.json({ shipment });
    } catch (error) {
      console.error('Update shipment status error:', error);
      res.status(500).json({ error: 'Unable to update shipment status.' });
    }
  },
);

const createCollaborationSchema = z.object({
  partnerId: z.coerce.number().int().positive(),
  title: z.string().trim().min(3).max(180),
  category: z.string().trim().min(2).max(80),
  referenceAmountUgx: z.coerce.number().int().min(0).default(0),
  dueDate: z.string().trim().max(20).optional().or(z.literal('')),
  notes: z.string().trim().max(300).optional().or(z.literal('')),
});

ecosystemRouter.post(
  '/ecosystem/partners/collaborations',
  requireAuth,
  requireRoles(['partner_supplier', 'pharmacist', 'hospital_admin', 'hospital_manager']),
  async (req: AuthRequest, res) => {
    try {
      const parsed = createCollaborationSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Please complete collaboration agreement fields.' });
        return;
      }
      const ctx = req.authCtx!;
      const facId = ctx.effectiveFacilityId!;
      const d = parsed.data;
      const [collaboration] = await withTenantDb(facId, ctx.isSuperAdmin, async (tx) => {
        return tx
          .insert(partnerCollaborations)
          .values({
            facilityId: facId,
            partnerId: d.partnerId,
            title: d.title,
            category: d.category,
            referenceAmountUgx: d.referenceAmountUgx,
            dueDate: d.dueDate || null,
            status: 'active',
            notes: d.notes || null,
          })
          .returning();
      });
      res.status(201).json({ collaboration });
    } catch (error) {
      console.error('Create collaboration error:', error);
      res.status(500).json({ error: 'Unable to create partner collaboration.' });
    }
  },
);

// ─── 2. RESEARCHERS & INNOVATORS PORTAL ──────────────────────────────────────

ecosystemRouter.get(
  '/ecosystem/research/overview',
  requireAuth,
  requireRoles(['researcher', 'doctor', 'hospital_admin', 'hospital_manager']),
  async (req: AuthRequest, res) => {
    try {
      const ctx = req.authCtx!;
      const facId = ctx.effectiveFacilityId!;
      const data = await withTenantDb(facId, ctx.isSuperAdmin, async (tx) => {
        const [studies, datasets, proposals, patientMetrics, diagRows, labRows, rxCountRow, encCountRow] =
          await Promise.all([
            tx
              .select()
              .from(researchStudies)
              .where(eq(researchStudies.facilityId, facId))
              .orderBy(desc(researchStudies.id)),
            tx
              .select()
              .from(researchDatasets)
              .where(eq(researchDatasets.facilityId, facId))
              .orderBy(desc(researchDatasets.id)),
            tx
              .select()
              .from(innovationProposals)
              .where(eq(innovationProposals.facilityId, facId))
              .orderBy(desc(innovationProposals.id)),
            tx
              .select({
                gender: patients.gender,
                count: sql<number>`count(*)::int`,
              })
              .from(patients)
              .where(eq(patients.facilityId, facId))
              .groupBy(patients.gender),
            tx
              .select({
                diagnosis: diagnoses.description,
                icdCode: diagnoses.icdCode,
                count: sql<number>`count(*)::int`,
              })
              .from(diagnoses)
              .where(eq(diagnoses.facilityId, facId))
              .groupBy(diagnoses.description, diagnoses.icdCode)
              .limit(8),
            tx
              .select({
                status: labOrders.status,
                count: sql<number>`count(*)::int`,
              })
              .from(labOrders)
              .where(eq(labOrders.facilityId, facId))
              .groupBy(labOrders.status),
            tx
              .select({ count: sql<number>`count(*)::int` })
              .from(prescriptions)
              .where(eq(prescriptions.facilityId, facId)),
            tx
              .select({ count: sql<number>`count(*)::int` })
              .from(clinicalEncounters)
              .where(eq(clinicalEncounters.facilityId, facId)),
          ]);

        const totalCohortPatients = patientMetrics.reduce((s, r) => s + Number(r.count || 0), 0);

        return {
          studies,
          datasets,
          proposals,
          anonymizedInsights: {
            totalCohortPatients,
            totalEncounters: Number(encCountRow[0]?.count || 0),
            totalPrescriptions: Number(rxCountRow[0]?.count || 0),
            genderDistribution: patientMetrics,
            topDiagnoses: diagRows,
            labStatusMix: labRows,
          },
        };
      });
      res.json(data);
    } catch (error) {
      console.error('Research portal overview error:', error);
      res.status(500).json({ error: 'Unable to load Research & Innovation portal data.' });
    }
  },
);

const createStudySchema = z.object({
  studyCode: z.string().trim().min(3).max(40),
  title: z.string().trim().min(5).max(200),
  principalInvestigator: z.string().trim().min(2).max(120),
  domain: z.string().trim().min(2).max(80),
  ethicsApprovalNo: z.string().trim().max(80).optional().or(z.literal('')),
  sampleSizeTarget: z.coerce.number().int().min(5).max(100000).default(200),
  startDate: z.string().trim().min(8).max(20),
  summary: z.string().trim().min(5).max(500),
});

ecosystemRouter.post(
  '/ecosystem/research/studies',
  requireAuth,
  requireRoles(['researcher', 'doctor', 'hospital_admin']),
  async (req: AuthRequest, res) => {
    try {
      const parsed = createStudySchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Please complete all required study protocol fields.' });
        return;
      }
      const ctx = req.authCtx!;
      const facId = ctx.effectiveFacilityId!;
      const d = parsed.data;
      const [study] = await withTenantDb(facId, ctx.isSuperAdmin, async (tx) => {
        return tx
          .insert(researchStudies)
          .values({
            facilityId: facId,
            studyCode: d.studyCode.toUpperCase(),
            title: d.title,
            principalInvestigator: d.principalInvestigator,
            domain: d.domain,
            ethicsApprovalNo: d.ethicsApprovalNo || null,
            sampleSizeTarget: d.sampleSizeTarget,
            enrolledCount: 0,
            status: d.ethicsApprovalNo ? 'active' : 'ethics_review',
            startDate: d.startDate,
            summary: d.summary,
          })
          .returning();
      });

      await writeAuditLog({
        facilityId: facId,
        actorUserId: ctx.userId,
        actorEmail: ctx.email,
        actorRole: ctx.effectiveRole,
        action: 'RESEARCH_STUDY_CREATED',
        resourceType: 'research_study',
        resourceId: study.id,
        details: `Created study ${study.studyCode}: ${study.title}`,
      });
      res.status(201).json({ study });
    } catch (error) {
      console.error('Create research study error:', error);
      res.status(500).json({ error: 'Unable to create research study.' });
    }
  },
);

const studyStatusSchema = z.object({
  status: z.enum(['draft', 'ethics_review', 'active', 'completed', 'published']),
  enrolledCount: z.coerce.number().int().min(0).optional(),
});

ecosystemRouter.patch(
  '/ecosystem/research/studies/:id/status',
  requireAuth,
  requireRoles(['researcher', 'doctor', 'hospital_admin']),
  async (req: AuthRequest, res) => {
    try {
      const parsed = studyStatusSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Invalid study update payload.' });
        return;
      }
      const id = Number(req.params.id);
      const ctx = req.authCtx!;
      const facId = ctx.effectiveFacilityId!;
      const [study] = await withTenantDb(facId, ctx.isSuperAdmin, async (tx) => {
        return tx
          .update(researchStudies)
          .set({
            status: parsed.data.status,
            ...(parsed.data.enrolledCount !== undefined ? { enrolledCount: parsed.data.enrolledCount } : {}),
          })
          .where(and(eq(researchStudies.id, id), eq(researchStudies.facilityId, facId)))
          .returning();
      });
      if (!study) {
        res.status(404).json({ error: 'Research study not found.' });
        return;
      }
      res.json({ study });
    } catch (error) {
      console.error('Update study error:', error);
      res.status(500).json({ error: 'Unable to update research study.' });
    }
  },
);

const createDatasetSchema = z.object({
  studyId: z.coerce.number().int().positive().optional(),
  title: z.string().trim().min(3).max(180),
  sourceModule: z.string().trim().min(2).max(80),
  anonymizationLevel: z.enum(['Aggregate K-Anonymous', 'De-Identified Cohort']).default('Aggregate K-Anonymous'),
  recordCount: z.coerce.number().int().min(0).default(100),
});

ecosystemRouter.post(
  '/ecosystem/research/datasets',
  requireAuth,
  requireRoles(['researcher', 'doctor', 'hospital_admin']),
  async (req: AuthRequest, res) => {
    try {
      const parsed = createDatasetSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Invalid anonymized dataset request.' });
        return;
      }
      const ctx = req.authCtx!;
      const facId = ctx.effectiveFacilityId!;
      const d = parsed.data;
      const [dataset] = await withTenantDb(facId, ctx.isSuperAdmin, async (tx) => {
        return tx
          .insert(researchDatasets)
          .values({
            facilityId: facId,
            studyId: d.studyId ?? null,
            title: d.title,
            sourceModule: d.sourceModule,
            anonymizationLevel: d.anonymizationLevel,
            recordCount: d.recordCount,
            accessStatus: 'approved',
            requestedBy: ctx.fullName,
          })
          .returning();
      });
      res.status(201).json({ dataset });
    } catch (error) {
      console.error('Create research dataset error:', error);
      res.status(500).json({ error: 'Unable to request anonymized dataset.' });
    }
  },
);

const createProposalSchema = z.object({
  title: z.string().trim().min(3).max(180),
  proposerName: z.string().trim().min(2).max(120),
  category: z.string().trim().min(2).max(80),
  stage: z.enum(['ideation', 'sandbox', 'clinical_pilot', 'production']).default('sandbox'),
  impactScore: z.coerce.number().int().min(1).max(100).default(85),
  description: z.string().trim().min(5).max(500),
});

ecosystemRouter.post(
  '/ecosystem/research/proposals',
  requireAuth,
  requireRoles(['researcher', 'doctor', 'hospital_admin']),
  async (req: AuthRequest, res) => {
    try {
      const parsed = createProposalSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Please complete all innovation proposal fields.' });
        return;
      }
      const ctx = req.authCtx!;
      const facId = ctx.effectiveFacilityId!;
      const d = parsed.data;
      const [proposal] = await withTenantDb(facId, ctx.isSuperAdmin, async (tx) => {
        return tx
          .insert(innovationProposals)
          .values({
            facilityId: facId,
            title: d.title,
            proposerName: d.proposerName,
            category: d.category,
            stage: d.stage,
            impactScore: d.impactScore,
            description: d.description,
          })
          .returning();
      });
      res.status(201).json({ proposal });
    } catch (error) {
      console.error('Create proposal error:', error);
      res.status(500).json({ error: 'Unable to submit innovation proposal.' });
    }
  },
);

const proposalStageSchema = z.object({
  stage: z.enum(['ideation', 'sandbox', 'clinical_pilot', 'production']),
});

ecosystemRouter.patch(
  '/ecosystem/research/proposals/:id/stage',
  requireAuth,
  requireRoles(['researcher', 'doctor', 'hospital_admin']),
  async (req: AuthRequest, res) => {
    try {
      const parsed = proposalStageSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Invalid innovation stage.' });
        return;
      }
      const id = Number(req.params.id);
      const ctx = req.authCtx!;
      const facId = ctx.effectiveFacilityId!;
      const [proposal] = await withTenantDb(facId, ctx.isSuperAdmin, async (tx) => {
        return tx
          .update(innovationProposals)
          .set({ stage: parsed.data.stage })
          .where(and(eq(innovationProposals.id, id), eq(innovationProposals.facilityId, facId)))
          .returning();
      });
      if (!proposal) {
        res.status(404).json({ error: 'Innovation proposal not found.' });
        return;
      }
      res.json({ proposal });
    } catch (error) {
      console.error('Update proposal stage error:', error);
      res.status(500).json({ error: 'Unable to update innovation stage.' });
    }
  },
);

// ─── 3. COMMUNITIES PORTAL ───────────────────────────────────────────────────

ecosystemRouter.get(
  '/ecosystem/communities/overview',
  requireAuth,
  requireRoles(['community_coordinator', 'nurse', 'hospital_admin', 'hospital_manager']),
  async (req: AuthRequest, res) => {
    try {
      const ctx = req.authCtx!;
      const facId = ctx.effectiveFacilityId!;
      const data = await withTenantDb(facId, ctx.isSuperAdmin, async (tx) => {
        const [programs, events, referrals] = await Promise.all([
          tx
            .select()
            .from(communityPrograms)
            .where(eq(communityPrograms.facilityId, facId))
            .orderBy(desc(communityPrograms.id)),
          tx
            .select()
            .from(communityOutreachEvents)
            .where(eq(communityOutreachEvents.facilityId, facId))
            .orderBy(desc(communityOutreachEvents.id)),
          tx
            .select()
            .from(communityReferrals)
            .where(eq(communityReferrals.facilityId, facId))
            .orderBy(desc(communityReferrals.id)),
        ]);
        return { programs, events, referrals };
      });
      res.json(data);
    } catch (error) {
      console.error('Communities portal overview error:', error);
      res.status(500).json({ error: 'Unable to load Communities portal data.' });
    }
  },
);

const createProgramSchema = z.object({
  programCode: z.string().trim().min(3).max(40),
  title: z.string().trim().min(3).max(180),
  category: z.string().trim().min(2).max(80),
  districtRegion: z.string().trim().min(2).max(120),
  coordinatorName: z.string().trim().min(2).max(120),
  targetBeneficiaries: z.coerce.number().int().min(10).max(500000).default(500),
  startDate: z.string().trim().min(8).max(20),
  summary: z.string().trim().min(5).max(500),
});

ecosystemRouter.post(
  '/ecosystem/communities/programs',
  requireAuth,
  requireRoles(['community_coordinator', 'nurse', 'hospital_admin', 'hospital_manager']),
  async (req: AuthRequest, res) => {
    try {
      const parsed = createProgramSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Please complete all required community program fields.' });
        return;
      }
      const ctx = req.authCtx!;
      const facId = ctx.effectiveFacilityId!;
      const d = parsed.data;
      const [program] = await withTenantDb(facId, ctx.isSuperAdmin, async (tx) => {
        return tx
          .insert(communityPrograms)
          .values({
            facilityId: facId,
            programCode: d.programCode.toUpperCase(),
            title: d.title,
            category: d.category,
            districtRegion: d.districtRegion,
            coordinatorName: d.coordinatorName,
            targetBeneficiaries: d.targetBeneficiaries,
            reachedBeneficiaries: 0,
            status: 'active',
            startDate: d.startDate,
            summary: d.summary,
          })
          .returning();
      });

      await writeAuditLog({
        facilityId: facId,
        actorUserId: ctx.userId,
        actorEmail: ctx.email,
        actorRole: ctx.effectiveRole,
        action: 'COMMUNITY_PROGRAM_CREATED',
        resourceType: 'community_program',
        resourceId: program.id,
        details: `Created community health program ${program.programCode}: ${program.title}`,
      });
      res.status(201).json({ program });
    } catch (error) {
      console.error('Create community program error:', error);
      res.status(500).json({ error: 'Unable to create community program.' });
    }
  },
);

const createEventSchema = z.object({
  programId: z.coerce.number().int().positive(),
  title: z.string().trim().min(3).max(180),
  location: z.string().trim().min(2).max(160),
  eventDate: z.string().trim().min(8).max(20),
  timeWindow: z.string().trim().min(3).max(60).default('09:00 - 15:00'),
  leadChwName: z.string().trim().min(2).max(120),
});

ecosystemRouter.post(
  '/ecosystem/communities/events',
  requireAuth,
  requireRoles(['community_coordinator', 'nurse', 'hospital_admin', 'hospital_manager']),
  async (req: AuthRequest, res) => {
    try {
      const parsed = createEventSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Please complete all outreach camp details.' });
        return;
      }
      const ctx = req.authCtx!;
      const facId = ctx.effectiveFacilityId!;
      const d = parsed.data;
      const [event] = await withTenantDb(facId, ctx.isSuperAdmin, async (tx) => {
        return tx
          .insert(communityOutreachEvents)
          .values({
            facilityId: facId,
            programId: d.programId,
            title: d.title,
            location: d.location,
            eventDate: d.eventDate,
            timeWindow: d.timeWindow,
            leadChwName: d.leadChwName,
            registeredAttendees: 0,
            screenedCount: 0,
            referralsGenerated: 0,
            status: 'scheduled',
          })
          .returning();
      });
      res.status(201).json({ event });
    } catch (error) {
      console.error('Create outreach event error:', error);
      res.status(500).json({ error: 'Unable to schedule community outreach event.' });
    }
  },
);

const updateEventSchema = z.object({
  status: z.enum(['scheduled', 'ongoing', 'completed']).optional(),
  screenedCount: z.coerce.number().int().min(0).optional(),
  referralsGenerated: z.coerce.number().int().min(0).optional(),
});

ecosystemRouter.patch(
  '/ecosystem/communities/events/:id',
  requireAuth,
  requireRoles(['community_coordinator', 'nurse', 'hospital_admin', 'hospital_manager']),
  async (req: AuthRequest, res) => {
    try {
      const parsed = updateEventSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Invalid outreach event update.' });
        return;
      }
      const id = Number(req.params.id);
      const ctx = req.authCtx!;
      const facId = ctx.effectiveFacilityId!;
      const [event] = await withTenantDb(facId, ctx.isSuperAdmin, async (tx) => {
        return tx
          .update(communityOutreachEvents)
          .set({
            ...(parsed.data.status ? { status: parsed.data.status } : {}),
            ...(parsed.data.screenedCount !== undefined ? { screenedCount: parsed.data.screenedCount } : {}),
            ...(parsed.data.referralsGenerated !== undefined
              ? { referralsGenerated: parsed.data.referralsGenerated }
              : {}),
          })
          .where(and(eq(communityOutreachEvents.id, id), eq(communityOutreachEvents.facilityId, facId)))
          .returning();
      });
      if (!event) {
        res.status(404).json({ error: 'Outreach event not found.' });
        return;
      }
      res.json({ event });
    } catch (error) {
      console.error('Update outreach event error:', error);
      res.status(500).json({ error: 'Unable to update outreach event.' });
    }
  },
);

const createReferralSchema = z.object({
  programId: z.coerce.number().int().positive().optional(),
  villageParish: z.string().trim().min(2).max(160),
  ageGroup: z.enum(['Child (0-12)', 'Youth (13-24)', 'Adult (25-59)', 'Senior (60+)']),
  urgency: z.enum(['Routine', 'Priority', 'Urgent']).default('Priority'),
  chiefComplaint: z.string().trim().min(3).max(400),
  chwName: z.string().trim().min(2).max(120),
  notes: z.string().trim().max(300).optional().or(z.literal('')),
});

ecosystemRouter.post(
  '/ecosystem/communities/referrals',
  requireAuth,
  requireRoles(['community_coordinator', 'nurse', 'hospital_admin', 'hospital_manager']),
  async (req: AuthRequest, res) => {
    try {
      const parsed = createReferralSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Please complete all CHW field referral fields.' });
        return;
      }
      const ctx = req.authCtx!;
      const facId = ctx.effectiveFacilityId!;
      const d = parsed.data;
      const referralCode = `CHW-REF-${String(Date.now()).slice(-6)}`;
      const [referral] = await withTenantDb(facId, ctx.isSuperAdmin, async (tx) => {
        return tx
          .insert(communityReferrals)
          .values({
            facilityId: facId,
            programId: d.programId ?? null,
            referralCode,
            villageParish: d.villageParish,
            ageGroup: d.ageGroup,
            urgency: d.urgency,
            chiefComplaint: d.chiefComplaint,
            chwName: d.chwName,
            status: 'pending_intake',
            notes: d.notes || null,
          })
          .returning();
      });

      await writeAuditLog({
        facilityId: facId,
        actorUserId: ctx.userId,
        actorEmail: ctx.email,
        actorRole: ctx.effectiveRole,
        action: 'CHW_REFERRAL_LOGGED',
        resourceType: 'community_referral',
        resourceId: referral.id,
        details: `Logged field referral ${referral.referralCode} (${referral.urgency}) from ${referral.villageParish}`,
      });
      res.status(201).json({ referral });
    } catch (error) {
      console.error('Create referral error:', error);
      res.status(500).json({ error: 'Unable to log CHW field referral.' });
    }
  },
);

const referralStatusSchema = z.object({
  status: z.enum(['pending_intake', 'booked', 'admitted', 'completed']),
});

ecosystemRouter.patch(
  '/ecosystem/communities/referrals/:id/status',
  requireAuth,
  requireRoles(['community_coordinator', 'nurse', 'receptionist', 'doctor', 'hospital_admin']),
  async (req: AuthRequest, res) => {
    try {
      const parsed = referralStatusSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: 'Invalid referral status.' });
        return;
      }
      const id = Number(req.params.id);
      const ctx = req.authCtx!;
      const facId = ctx.effectiveFacilityId!;
      const [referral] = await withTenantDb(facId, ctx.isSuperAdmin, async (tx) => {
        return tx
          .update(communityReferrals)
          .set({ status: parsed.data.status })
          .where(and(eq(communityReferrals.id, id), eq(communityReferrals.facilityId, facId)))
          .returning();
      });
      if (!referral) {
        res.status(404).json({ error: 'Community referral not found.' });
        return;
      }
      res.json({ referral });
    } catch (error) {
      console.error('Update referral status error:', error);
      res.status(500).json({ error: 'Unable to update community referral status.' });
    }
  },
);
