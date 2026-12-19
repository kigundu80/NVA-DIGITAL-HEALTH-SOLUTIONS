import { Router } from 'express';
import { and, asc, desc, eq, gte, sql } from 'drizzle-orm';
import { z } from 'zod';
import {
  allergies,
  cashierReconciliations,
  diagnoses,
  imagingRequests,
  insuranceClaims,
  insurancePolicies,
  insuranceProviders,
  invoiceItems,
  invoices,
  medicineBatches,
  medicines,
  notifications,
  patients,
  payments,
  prescriptions,
  purchaseOrderItems,
  purchaseOrders,
  refunds,
  serviceCatalogue,
  stockMovements,
  suppliers,
  telemedicineMessages,
  telemedicineSessions,
  users,
  vitalSigns,
} from '../../db/schema.ts';
import { DomainError, withTenantDb } from '../../db/tenant.ts';
import { requireAuth, requireRoles, writeAuditLog, type AuthRequest } from '../../middleware/auth.ts';
import type { UserRole } from '../../lib/roles.ts';
import { checkMedicineAllergyConflict } from '../../lib/clinicalSafety.ts';

export const pharmacyBillingRouter = Router();

// ─── Pharmacy Inventory, Batches & Dispensing ─────────────────────────────

pharmacyBillingRouter.get('/pharmacy/overview', requireAuth, async (req: AuthRequest, res) => {
  try {
    const ctx = req.authCtx!;
    const facId = ctx.effectiveFacilityId!;
    const today = new Date().toISOString().slice(0, 10);

    const data = await withTenantDb(facId, ctx.isSuperAdmin, async (tx) => {
      const [medRows, batchRows, supplierRows, allergyRows, rxRes, movementRes] = await Promise.all([
        tx.select().from(medicines).where(eq(medicines.facilityId, facId)).orderBy(medicines.name),
        tx.select().from(medicineBatches).where(eq(medicineBatches.facilityId, facId)).orderBy(asc(medicineBatches.expiryDate)),
        tx.select().from(suppliers).where(eq(suppliers.facilityId, facId)).orderBy(suppliers.name),
        tx.select().from(allergies).where(eq(allergies.facilityId, facId)),
        tx.execute(sql`
          SELECT pr.*, p.full_name AS patient_name, p.mrn, p.medical_alerts AS patient_medical_alerts,
                 m.name AS medicine_name, m.generic_name, m.category, m.strength, m.selling_price_ugx,
                 u.full_name AS doctor_name
          FROM prescriptions pr
          JOIN patients p ON p.id = pr.patient_id
          JOIN medicines m ON m.id = pr.medicine_id
          LEFT JOIN users u ON u.id = pr.doctor_user_id
          WHERE pr.facility_id = ${facId}
          ORDER BY pr.created_at DESC
          LIMIT 80
        `),
        tx.execute(sql`
          SELECT sm.*, m.name AS medicine_name, mb.batch_number
          FROM stock_movements sm
          JOIN medicines m ON m.id = sm.medicine_id
          LEFT JOIN medicine_batches mb ON mb.id = sm.batch_id
          WHERE sm.facility_id = ${facId}
          ORDER BY sm.created_at DESC
          LIMIT 40
        `),
      ]);

      const inventory = medRows.map((m) => {
        const medBatches = batchRows.filter((b) => b.medicineId === m.id);
        const validStock = medBatches
          .filter((b) => b.expiryDate >= today)
          .reduce((sum, b) => sum + b.quantityOnHand, 0);
        const expiredStock = medBatches
          .filter((b) => b.expiryDate < today)
          .reduce((sum, b) => sum + b.quantityOnHand, 0);
        return {
          ...m,
          availableStock: validStock,
          expiredStock,
          isLowStock: validStock <= m.reorderLevel,
          batches: medBatches.map((b) => ({
            ...b,
            isExpired: b.expiryDate < today,
            isNearExpiry:
              b.expiryDate >= today &&
              (new Date(b.expiryDate).getTime() - Date.now()) / 86400000 <= 45,
          })),
        };
      });

      const prescriptionsWithSafety = (rxRes.rows as any[]).map((rx) => {
        const ptAllergies = allergyRows.filter((a) => a.patientId === Number(rx.patient_id));
        const allergyConflict = checkMedicineAllergyConflict(
          {
            name: rx.medicine_name,
            generic_name: rx.generic_name,
            category: rx.category,
          },
          ptAllergies,
          rx.patient_medical_alerts,
        );
        return {
          ...rx,
          allergyConflict,
          patientAllergies: ptAllergies.map((a) => ({
            allergen: a.allergen,
            severity: a.severity,
            reaction: a.reaction,
          })),
        };
      });

      return {
        inventory,
        suppliers: supplierRows,
        prescriptions: prescriptionsWithSafety,
        movements: movementRes.rows,
      };
    });

    res.json(data);
  } catch (error) {
    console.error('Pharmacy overview error:', error);
    res.status(500).json({ error: 'Unable to load pharmacy data.' });
  }
});

// Add Medicine or Receive Stock Batch
pharmacyBillingRouter.post(
  '/pharmacy/batches',
  requireAuth,
  requireRoles(['hospital_admin', 'pharmacist']),
  async (req: AuthRequest, res) => {
    try {
      const ctx = req.authCtx!;
      const facId = ctx.effectiveFacilityId!;
      const { medicineId, newMedicine, supplierId, batchNumber, expiryDate, quantity, purchasePriceUgx, sellingPriceUgx } = req.body;

      if (!batchNumber || !expiryDate || !quantity || Number(quantity) <= 0) {
        res.status(400).json({ error: 'Batch number, expiry date, and positive quantity are required.' });
        return;
      }

      const created = await withTenantDb(facId, ctx.isSuperAdmin, async (tx) => {
        let targetMedId = medicineId ? Number(medicineId) : null;

        if (!targetMedId && newMedicine?.name) {
          const [med] = await tx
            .insert(medicines)
            .values({
              facilityId: facId,
              name: String(newMedicine.name),
              genericName: String(newMedicine.genericName || newMedicine.name),
              brandName: newMedicine.brandName ? String(newMedicine.brandName) : null,
              category: String(newMedicine.category || 'General'),
              strength: String(newMedicine.strength || 'Standard'),
              dosageForm: String(newMedicine.dosageForm || 'Tablet'),
              reorderLevel: Number(newMedicine.reorderLevel || 20),
              storageLocation: newMedicine.storageLocation ? String(newMedicine.storageLocation) : 'Main Store',
              sellingPriceUgx: Number(sellingPriceUgx || 0),
            })
            .returning();
          targetMedId = med.id;
        }

        if (!targetMedId) {
          throw new DomainError('Select an existing medicine or provide new medicine details.', 400);
        }

        if (medicineId) {
          const medCheck = await tx
            .select({ id: medicines.id })
            .from(medicines)
            .where(and(eq(medicines.id, targetMedId), eq(medicines.facilityId, facId)))
            .limit(1);
          if (!medCheck[0]) {
            throw new DomainError('Selected medicine was not found in active facility.', 404);
          }
        }

        const [batch] = await tx
          .insert(medicineBatches)
          .values({
            facilityId: facId,
            medicineId: targetMedId,
            supplierId: supplierId ? Number(supplierId) : null,
            batchNumber: String(batchNumber).trim(),
            expiryDate: String(expiryDate),
            quantityOnHand: Number(quantity),
            purchasePriceUgx: Number(purchasePriceUgx || 0),
            sellingPriceUgx: Number(sellingPriceUgx || 0),
          })
          .returning();

        await tx.insert(stockMovements).values({
          facilityId: facId,
          medicineId: targetMedId,
          batchId: batch.id,
          movementType: 'goods_received',
          quantityDelta: Number(quantity),
          performedByUserId: ctx.userId,
          notes: `Received batch ${batch.batchNumber}`,
        });

        return batch;
      });

      await writeAuditLog({
        facilityId: facId,
        actorUserId: ctx.userId,
        actorEmail: ctx.email,
        actorRole: ctx.effectiveRole,
        action: 'PHARMACY_STOCK_RECEIVED',
        resourceType: 'medicine_batch',
        resourceId: created.id,
        details: `Received batch ${created.batchNumber} (qty ${created.quantityOnHand})`,
      });

      res.status(201).json({ batch: created });
    } catch (error) {
      if (error instanceof DomainError) {
        res.status(error.statusCode).json({ error: error.message });
        return;
      }
      console.error('Receive batch error:', error);
      res.status(500).json({ error: 'Unable to record goods received.' });
    }
  },
);

// Dispense Prescription (Strict Expiry Check + Automatic Stock Deduction + Invoice Line Optional)
pharmacyBillingRouter.post(
  '/pharmacy/dispense/:prescriptionId',
  requireAuth,
  requireRoles(['hospital_admin', 'pharmacist']),
  async (req: AuthRequest, res) => {
    try {
      const ctx = req.authCtx!;
      const facId = ctx.effectiveFacilityId!;
      const prescriptionId = Number(req.params.prescriptionId);
      const { batchId, quantityToDispense } = req.body;
      const qty = Number(quantityToDispense);

      if (!batchId || !qty || qty <= 0) {
        res.status(400).json({ error: 'Select a valid non-expired batch and positive dispense quantity.' });
        return;
      }

      const today = new Date().toISOString().slice(0, 10);

      const outcome = await withTenantDb(facId, ctx.isSuperAdmin, async (tx) => {
        const rxRows = await tx
          .select()
          .from(prescriptions)
          .where(and(eq(prescriptions.id, prescriptionId), eq(prescriptions.facilityId, facId)))
          .limit(1);

        if (!rxRows[0]) {
          throw new DomainError('Prescription not found.', 404);
        }
        const rx = rxRows[0];
        const remaining = rx.quantityPrescribed - rx.quantityDispensed;
        if (qty > remaining) {
          throw new DomainError(`Cannot dispense ${qty}; only ${remaining} remaining on prescription.`, 400);
        }

        const batchRows = await tx
          .select()
          .from(medicineBatches)
          .where(
            and(
              eq(medicineBatches.id, Number(batchId)),
              eq(medicineBatches.facilityId, facId),
              eq(medicineBatches.medicineId, rx.medicineId),
            ),
          )
          .limit(1);

        if (!batchRows[0]) {
          throw new DomainError('Selected batch does not match prescribed medicine.', 400);
        }
        const batch = batchRows[0];

        if (batch.expiryDate < today) {
          throw new DomainError(
            `Safety Block: Batch ${batch.batchNumber} expired on ${batch.expiryDate} and cannot be dispensed.`,
            400,
          );
        }
        if (batch.quantityOnHand < qty) {
          throw new DomainError(
            `Insufficient stock in batch ${batch.batchNumber} (${batch.quantityOnHand} available).`,
            400,
          );
        }

        await tx
          .update(medicineBatches)
          .set({ quantityOnHand: batch.quantityOnHand - qty })
          .where(eq(medicineBatches.id, batch.id));

        const newDispensed = rx.quantityDispensed + qty;
        const nextStatus = newDispensed >= rx.quantityPrescribed ? 'dispensed' : 'partially_dispensed';

        const [updatedRx] = await tx
          .update(prescriptions)
          .set({ quantityDispensed: newDispensed, status: nextStatus })
          .where(eq(prescriptions.id, rx.id))
          .returning();

        await tx.insert(stockMovements).values({
          facilityId: facId,
          medicineId: rx.medicineId,
          batchId: batch.id,
          movementType: 'dispense',
          quantityDelta: -qty,
          referenceType: 'prescription',
          referenceId: rx.id,
          performedByUserId: ctx.userId,
          notes: `Dispensed ${qty} from batch ${batch.batchNumber}`,
        });

        // Auto-add to existing unpaid/partial invoice or create pharmacy invoice
        const medRows = await tx.select().from(medicines).where(eq(medicines.id, rx.medicineId)).limit(1);
        const unitPrice = batch.sellingPriceUgx || medRows[0]?.sellingPriceUgx || 0;
        const lineTotal = unitPrice * qty;

        if (lineTotal > 0) {
          const openInvoices = await tx
            .select()
            .from(invoices)
            .where(and(eq(invoices.facilityId, facId), eq(invoices.patientId, rx.patientId)))
            .orderBy(desc(invoices.createdAt))
            .limit(1);

          let targetInvoice = openInvoices.find((inv) => inv.status !== 'paid');
          if (!targetInvoice) {
            const invNum = `INV-${ctx.facilityCode.slice(0, 6)}-${Date.now().toString().slice(-6)}`;
            const [newInv] = await tx
              .insert(invoices)
              .values({
                facilityId: facId,
                patientId: rx.patientId,
                invoiceNumber: invNum,
                totalAmountUgx: 0,
                paidAmountUgx: 0,
                balanceUgx: 0,
                status: 'unpaid',
              })
              .returning();
            targetInvoice = newInv;
          }

          await tx.insert(invoiceItems).values({
            facilityId: facId,
            invoiceId: targetInvoice.id,
            description: `${medRows[0]?.name ?? 'Medication'} (${batch.batchNumber})`,
            category: 'Pharmacy',
            quantity: qty,
            unitPriceUgx: unitPrice,
            lineTotalUgx: lineTotal,
            referenceType: 'prescription',
            referenceId: rx.id,
          });

          const newTotal = targetInvoice.totalAmountUgx + lineTotal;
          const newBalance = Math.max(0, newTotal - targetInvoice.paidAmountUgx);
          await tx
            .update(invoices)
            .set({
              totalAmountUgx: newTotal,
              balanceUgx: newBalance,
              status: newBalance === 0 ? 'paid' : targetInvoice.paidAmountUgx > 0 ? 'partial' : 'unpaid',
            })
            .where(eq(invoices.id, targetInvoice.id));
        }

        return updatedRx;
      });

      await writeAuditLog({
        facilityId: facId,
        actorUserId: ctx.userId,
        actorEmail: ctx.email,
        actorRole: ctx.effectiveRole,
        action: 'MEDICINE_DISPENSED',
        resourceType: 'prescription',
        resourceId: prescriptionId,
        details: `Dispensed ${qty} units from batchId=${batchId}`,
      });

      res.status(201).json({ prescription: outcome });
    } catch (error) {
      if (error instanceof DomainError) {
        res.status(error.statusCode).json({ error: error.message });
        return;
      }
      console.error('Dispense prescription error:', error);
      res.status(500).json({ error: 'Unable to dispense medicine.' });
    }
  },
);

// Cancel / Discontinue Pending or Partial Prescription
pharmacyBillingRouter.patch(
  '/pharmacy/prescriptions/:id/cancel',
  requireAuth,
  requireRoles(['hospital_admin', 'doctor', 'pharmacist']),
  async (req: AuthRequest, res) => {
    try {
      const ctx = req.authCtx!;
      const facId = ctx.effectiveFacilityId!;
      const prescriptionId = Number(req.params.id);
      if (!Number.isInteger(prescriptionId) || prescriptionId <= 0) {
        res.status(400).json({ error: 'Valid prescription ID is required.' });
        return;
      }

      const updated = await withTenantDb(facId, ctx.isSuperAdmin, async (tx) => {
        const rows = await tx
          .select()
          .from(prescriptions)
          .where(and(eq(prescriptions.id, prescriptionId), eq(prescriptions.facilityId, facId)))
          .limit(1);
        if (!rows[0]) {
          throw new DomainError('Prescription not found in active facility.', 404);
        }
        if (rows[0].status === 'dispensed' || rows[0].status === 'cancelled') {
          throw new DomainError(`Cannot cancel a prescription that is already ${rows[0].status}.`, 400);
        }
        const [rx] = await tx
          .update(prescriptions)
          .set({ status: 'cancelled' })
          .where(and(eq(prescriptions.id, prescriptionId), eq(prescriptions.facilityId, facId)))
          .returning();
        return rx;
      });

      await writeAuditLog({
        facilityId: facId,
        actorUserId: ctx.userId,
        actorEmail: ctx.email,
        actorRole: ctx.effectiveRole,
        action: 'PRESCRIPTION_CANCELLED',
        resourceType: 'prescription',
        resourceId: prescriptionId,
        details: `Cancelled prescription #${prescriptionId}`,
      });

      res.json({ prescription: updated });
    } catch (error) {
      if (error instanceof DomainError) {
        res.status(error.statusCode).json({ error: error.message });
        return;
      }
      console.error('Cancel prescription error:', error);
      res.status(500).json({ error: 'Unable to cancel prescription.' });
    }
  },
);

// Suppliers & Procurement Purchase Orders & Stock Adjustments
pharmacyBillingRouter.post(
  '/pharmacy/suppliers',
  requireAuth,
  requireRoles(['hospital_admin', 'hospital_manager', 'pharmacist']),
  async (req: AuthRequest, res) => {
    try {
      const ctx = req.authCtx!;
      const facId = ctx.effectiveFacilityId!;
      const { name, contactPerson, phone, email, address } = req.body;
      if (!name) {
        res.status(400).json({ error: 'Supplier name is required.' });
        return;
      }
      const supplier = await withTenantDb(facId, ctx.isSuperAdmin, async (tx) => {
        const rows = await tx
          .insert(suppliers)
          .values({
            facilityId: facId,
            name: String(name),
            contactPerson: contactPerson ? String(contactPerson) : null,
            phone: phone ? String(phone) : null,
            email: email ? String(email) : null,
            address: address ? String(address) : null,
          })
          .returning();
        return rows[0];
      });
      res.status(201).json({ supplier });
    } catch (error) {
      console.error('Create supplier error:', error);
      res.status(500).json({ error: 'Unable to register supplier.' });
    }
  },
);

pharmacyBillingRouter.get('/pharmacy/purchase-orders', requireAuth, async (req: AuthRequest, res) => {
  try {
    const ctx = req.authCtx!;
    const facId = ctx.effectiveFacilityId!;
    const payload = await withTenantDb(facId, ctx.isSuperAdmin, async (tx) => {
      const [poRes, itemsRes] = await Promise.all([
        tx.execute(sql`
          SELECT po.*, s.name AS supplier_name, u.full_name AS ordered_by_name
          FROM purchase_orders po
          JOIN suppliers s ON s.id = po.supplier_id
          LEFT JOIN users u ON u.id = po.ordered_by_user_id
          WHERE po.facility_id = ${facId}
          ORDER BY po.created_at DESC
          LIMIT 50
        `),
        tx.execute(sql`
          SELECT poi.*, m.name AS medicine_name, m.strength
          FROM purchase_order_items poi
          JOIN medicines m ON m.id = poi.medicine_id
          WHERE poi.facility_id = ${facId}
        `),
      ]);
      const itemsByPo = new Map<number, any[]>();
      for (const item of itemsRes.rows as any[]) {
        const poId = Number(item.purchase_order_id);
        const list = itemsByPo.get(poId) ?? [];
        list.push(item);
        itemsByPo.set(poId, list);
      }
      return {
        purchaseOrders: (poRes.rows as any[]).map((po) => ({
          ...po,
          items: itemsByPo.get(Number(po.id)) ?? [],
        })),
      };
    });
    res.json(payload);
  } catch (error) {
    console.error('Load purchase orders error:', error);
    res.status(500).json({ error: 'Unable to load purchase orders.' });
  }
});

pharmacyBillingRouter.post(
  '/pharmacy/purchase-orders',
  requireAuth,
  requireRoles(['hospital_admin', 'hospital_manager', 'pharmacist']),
  async (req: AuthRequest, res) => {
    try {
      const ctx = req.authCtx!;
      const facId = ctx.effectiveFacilityId!;
      const { supplierId, items } = req.body;
      if (!supplierId || !Array.isArray(items) || items.length === 0) {
        res.status(400).json({ error: 'Supplier and at least one medicine line item are required.' });
        return;
      }

      const created = await withTenantDb(facId, ctx.isSuperAdmin, async (tx) => {
        const totalAmountUgx = items.reduce(
          (sum: number, it: any) => sum + Number(it.quantityOrdered || 0) * Number(it.unitCostUgx || 0),
          0,
        );
        const poNumber = `PO-${ctx.facilityCode.slice(0, 6)}-${Date.now().toString().slice(-6)}`;
        const [po] = await tx
          .insert(purchaseOrders)
          .values({
            facilityId: facId,
            supplierId: Number(supplierId),
            poNumber,
            status: 'ordered',
            totalAmountUgx,
            orderedByUserId: ctx.userId,
          })
          .returning();

        for (const it of items) {
          if (!it.medicineId || !it.quantityOrdered) continue;
          await tx.insert(purchaseOrderItems).values({
            facilityId: facId,
            purchaseOrderId: po.id,
            medicineId: Number(it.medicineId),
            quantityOrdered: Number(it.quantityOrdered),
            unitCostUgx: Number(it.unitCostUgx || 0),
            quantityReceived: 0,
          });
        }
        return po;
      });

      await writeAuditLog({
        facilityId: facId,
        actorUserId: ctx.userId,
        actorEmail: ctx.email,
        actorRole: ctx.effectiveRole,
        action: 'PURCHASE_ORDER_CREATED',
        resourceType: 'purchase_order',
        resourceId: created.id,
        details: `Issued ${created.poNumber} for ${created.totalAmountUgx} UGX`,
      });

      res.status(201).json({ purchaseOrder: created });
    } catch (error) {
      console.error('Create PO error:', error);
      res.status(500).json({ error: 'Unable to create purchase order.' });
    }
  },
);

pharmacyBillingRouter.post(
  '/pharmacy/purchase-orders/:id/receive',
  requireAuth,
  requireRoles(['hospital_admin', 'pharmacist']),
  async (req: AuthRequest, res) => {
    try {
      const ctx = req.authCtx!;
      const facId = ctx.effectiveFacilityId!;
      const poId = Number(req.params.id);
      const { expiryDate, batchPrefix } = req.body;
      const defaultExpiry = expiryDate
        ? String(expiryDate)
        : new Date(Date.now() + 365 * 86400 * 1000).toISOString().slice(0, 10);

      const receivedPo = await withTenantDb(facId, ctx.isSuperAdmin, async (tx) => {
        const poRows = await tx
          .select()
          .from(purchaseOrders)
          .where(and(eq(purchaseOrders.id, poId), eq(purchaseOrders.facilityId, facId)))
          .limit(1);
        if (!poRows[0]) {
          throw new DomainError('Purchase order not found.', 404);
        }
        if (poRows[0].status === 'received') {
          throw new DomainError('Purchase order has already been received.', 400);
        }

        const items = await tx
          .select()
          .from(purchaseOrderItems)
          .where(and(eq(purchaseOrderItems.purchaseOrderId, poId), eq(purchaseOrderItems.facilityId, facId)));

        for (const item of items) {
          const medRows = await tx
            .select()
            .from(medicines)
            .where(and(eq(medicines.id, item.medicineId), eq(medicines.facilityId, facId)))
            .limit(1);
          const batchNum = `${batchPrefix || 'PO'}-${poRows[0].poNumber.slice(-5)}-${item.id}`;
          const [batch] = await tx
            .insert(medicineBatches)
            .values({
              facilityId: facId,
              medicineId: item.medicineId,
              supplierId: poRows[0].supplierId,
              batchNumber: batchNum,
              expiryDate: defaultExpiry,
              quantityOnHand: item.quantityOrdered,
              purchasePriceUgx: item.unitCostUgx,
              sellingPriceUgx: medRows[0]?.sellingPriceUgx || Math.round(item.unitCostUgx * 1.35),
            })
            .returning();

          await tx
            .update(purchaseOrderItems)
            .set({ quantityReceived: item.quantityOrdered })
            .where(eq(purchaseOrderItems.id, item.id));

          await tx.insert(stockMovements).values({
            facilityId: facId,
            medicineId: item.medicineId,
            batchId: batch.id,
            movementType: 'goods_received',
            quantityDelta: item.quantityOrdered,
            referenceType: 'purchase_order',
            referenceId: poRows[0].id,
            performedByUserId: ctx.userId,
            notes: `Received PO ${poRows[0].poNumber} (${batchNum})`,
          });
        }

        const [updatedPo] = await tx
          .update(purchaseOrders)
          .set({ status: 'received' })
          .where(eq(purchaseOrders.id, poId))
          .returning();

        return updatedPo;
      });

      await writeAuditLog({
        facilityId: facId,
        actorUserId: ctx.userId,
        actorEmail: ctx.email,
        actorRole: ctx.effectiveRole,
        action: 'PURCHASE_ORDER_RECEIVED',
        resourceType: 'purchase_order',
        resourceId: poId,
        details: `Received ${receivedPo.poNumber} into pharmacy stock`,
      });

      res.json({ purchaseOrder: receivedPo });
    } catch (error) {
      if (error instanceof DomainError) {
        res.status(error.statusCode).json({ error: error.message });
        return;
      }
      console.error('Receive PO error:', error);
      res.status(500).json({ error: 'Unable to receive purchase order.' });
    }
  },
);

pharmacyBillingRouter.post(
  '/pharmacy/adjustments',
  requireAuth,
  requireRoles(['hospital_admin', 'pharmacist']),
  async (req: AuthRequest, res) => {
    try {
      const ctx = req.authCtx!;
      const facId = ctx.effectiveFacilityId!;
      const { batchId, quantityDelta, reason } = req.body;
      const delta = Number(quantityDelta);

      if (!batchId || Number.isNaN(delta) || delta === 0 || !reason) {
        res.status(400).json({ error: 'Batch, non-zero quantity delta, and reason are required.' });
        return;
      }

      const updatedBatch = await withTenantDb(facId, ctx.isSuperAdmin, async (tx) => {
        const rows = await tx
          .select()
          .from(medicineBatches)
          .where(and(eq(medicineBatches.id, Number(batchId)), eq(medicineBatches.facilityId, facId)))
          .limit(1);
        if (!rows[0]) {
          throw new DomainError('Medicine batch not found.', 404);
        }
        const nextQty = rows[0].quantityOnHand + delta;
        if (nextQty < 0) {
          throw new DomainError('Adjustment cannot reduce batch quantity below zero.', 400);
        }

        const [batch] = await tx
          .update(medicineBatches)
          .set({ quantityOnHand: nextQty })
          .where(eq(medicineBatches.id, rows[0].id))
          .returning();

        await tx.insert(stockMovements).values({
          facilityId: facId,
          medicineId: rows[0].medicineId,
          batchId: rows[0].id,
          movementType: 'adjustment',
          quantityDelta: delta,
          performedByUserId: ctx.userId,
          notes: `Stock adjustment: ${String(reason)}`,
        });

        return batch;
      });

      await writeAuditLog({
        facilityId: facId,
        actorUserId: ctx.userId,
        actorEmail: ctx.email,
        actorRole: ctx.effectiveRole,
        action: 'PHARMACY_STOCK_ADJUSTED',
        resourceType: 'medicine_batch',
        resourceId: batchId,
        details: `Adjusted batchId=${batchId} by ${delta} (${reason})`,
      });

      res.json({ batch: updatedBatch });
    } catch (error) {
      if (error instanceof DomainError) {
        res.status(error.statusCode).json({ error: error.message });
        return;
      }
      console.error('Stock adjustment error:', error);
      res.status(500).json({ error: 'Unable to post stock adjustment.' });
    }
  },
);

// ─── Billing, Invoices, Payments & Financial Reports ──────────────────────

pharmacyBillingRouter.get('/billing/overview', requireAuth, async (req: AuthRequest, res) => {
  try {
    const ctx = req.authCtx!;
    const facId = ctx.effectiveFacilityId!;

    const data = await withTenantDb(facId, ctx.isSuperAdmin, async (tx) => {
      const [catalogue, invRes, itemRows, payRes, refundRes, reconRes] = await Promise.all([
        tx.select().from(serviceCatalogue).where(eq(serviceCatalogue.facilityId, facId)).orderBy(serviceCatalogue.category),
        tx.execute(sql`
          SELECT i.*, p.full_name AS patient_name, p.mrn
          FROM invoices i
          JOIN patients p ON p.id = i.patient_id
          WHERE i.facility_id = ${facId}
          ORDER BY i.created_at DESC
          LIMIT 80
        `),
        tx.select().from(invoiceItems).where(eq(invoiceItems.facilityId, facId)),
        tx.execute(sql`
          SELECT pay.*, i.invoice_number, p.full_name AS patient_name
          FROM payments pay
          JOIN invoices i ON i.id = pay.invoice_id
          JOIN patients p ON p.id = i.patient_id
          WHERE pay.facility_id = ${facId}
          ORDER BY pay.paid_at DESC
          LIMIT 60
        `),
        tx.execute(sql`
          SELECT r.*, i.invoice_number, p.full_name AS patient_name,
                 u_req.full_name AS requested_by_name, u_app.full_name AS approved_by_name
          FROM refunds r
          JOIN invoices i ON i.id = r.invoice_id
          JOIN patients p ON p.id = i.patient_id
          LEFT JOIN users u_req ON u_req.id = r.requested_by_user_id
          LEFT JOIN users u_app ON u_app.id = r.approved_by_user_id
          WHERE r.facility_id = ${facId}
          ORDER BY r.created_at DESC
          LIMIT 50
        `),
        tx.execute(sql`
          SELECT
            COALESCE(SUM(CASE WHEN paid_at >= CURRENT_DATE THEN amount_ugx ELSE 0 END), 0)::bigint AS daily_collected,
            COALESCE(SUM(CASE WHEN paid_at >= CURRENT_DATE - INTERVAL '7 days' THEN amount_ugx ELSE 0 END), 0)::bigint AS weekly_collected,
            COALESCE(SUM(CASE WHEN paid_at >= CURRENT_DATE - INTERVAL '30 days' THEN amount_ugx ELSE 0 END), 0)::bigint AS monthly_collected
          FROM payments
          WHERE facility_id = ${facId}
        `),
      ]);

      const reconRow = (reconRes.rows[0] as Record<string, unknown>) ?? {};
      const approvedRefundTotal = (refundRes.rows as any[])
        .filter((r) => r.status === 'approved')
        .reduce((s, r) => s + Number(r.amount_ugx ?? 0), 0);

      return {
        serviceCatalogue: catalogue,
        invoices: invRes.rows,
        invoiceItems: itemRows,
        payments: payRes.rows,
        refunds: refundRes.rows,
        reconciliation: {
          dailyCollectedUgx: Number(reconRow.daily_collected ?? 0),
          weeklyCollectedUgx: Number(reconRow.weekly_collected ?? 0),
          monthlyCollectedUgx: Number(reconRow.monthly_collected ?? 0),
          approvedRefundsUgx: approvedRefundTotal,
        },
      };
    });

    res.json(data);
  } catch (error) {
    console.error('Billing overview error:', error);
    res.status(500).json({ error: 'Unable to load billing records.' });
  }
});

pharmacyBillingRouter.post(
  '/billing/catalogue',
  requireAuth,
  requireRoles(['hospital_admin', 'hospital_manager', 'accountant']),
  async (req: AuthRequest, res) => {
    try {
      const ctx = req.authCtx!;
      const facId = ctx.effectiveFacilityId!;
      const { code, name, category, priceUgx } = req.body;
      if (!code || !name || !category || priceUgx === undefined) {
        res.status(400).json({ error: 'Service code, name, category, and price are required.' });
        return;
      }

      const item = await withTenantDb(facId, ctx.isSuperAdmin, async (tx) => {
        const [created] = await tx
          .insert(serviceCatalogue)
          .values({
            facilityId: facId,
            code: String(code).trim().toUpperCase(),
            name: String(name).trim(),
            category: String(category).trim(),
            priceUgx: Number(priceUgx),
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
        action: 'SERVICE_CATALOGUE_ADDED',
        resourceType: 'service_catalogue',
        resourceId: item.id,
        details: `Added ${item.code} (${item.name}) at ${item.priceUgx}`,
      });

      res.status(201).json({ service: item });
    } catch (error) {
      console.error('Add service catalogue item error:', error);
      res.status(500).json({ error: 'Unable to add service item.' });
    }
  },
);

pharmacyBillingRouter.patch(
  '/billing/catalogue/:id',
  requireAuth,
  requireRoles(['hospital_admin', 'hospital_manager', 'accountant']),
  async (req: AuthRequest, res) => {
    try {
      const ctx = req.authCtx!;
      const facId = ctx.effectiveFacilityId!;
      const id = Number(req.params.id);
      if (!Number.isInteger(id) || id <= 0) {
        res.status(400).json({ error: 'Valid service item ID is required.' });
        return;
      }
      const { name, category, priceUgx, isActive } = req.body;
      const numericPrice = priceUgx !== undefined ? Number(priceUgx) : undefined;
      if (numericPrice !== undefined && (!Number.isFinite(numericPrice) || numericPrice < 0)) {
        res.status(400).json({ error: 'Tariff price must be a non-negative number.' });
        return;
      }

      const updated = await withTenantDb(facId, ctx.isSuperAdmin, async (tx) => {
        const rows = await tx
          .update(serviceCatalogue)
          .set({
            name: name ? String(name).trim() : undefined,
            category: category ? String(category).trim() : undefined,
            priceUgx: numericPrice !== undefined ? Math.round(numericPrice) : undefined,
            isActive: typeof isActive === 'boolean' ? isActive : undefined,
          })
          .where(and(eq(serviceCatalogue.id, id), eq(serviceCatalogue.facilityId, facId)))
          .returning();
        return rows[0];
      });

      if (!updated) {
        res.status(404).json({ error: 'Service catalogue item not found in active facility.' });
        return;
      }

      await writeAuditLog({
        facilityId: facId,
        actorUserId: ctx.userId,
        actorEmail: ctx.email,
        actorRole: ctx.effectiveRole,
        action: 'SERVICE_CATALOGUE_UPDATED',
        resourceType: 'service_catalogue',
        resourceId: updated.id,
        details: `Updated ${updated.code} (${updated.name}) -> ${updated.priceUgx}, active=${updated.isActive}`,
      });

      res.json({ service: updated });
    } catch (error) {
      console.error('Update service catalogue item error:', error);
      res.status(500).json({ error: 'Unable to update service tariff.' });
    }
  },
);

pharmacyBillingRouter.post(
  '/billing/invoices',
  requireAuth,
  requireRoles(['hospital_admin', 'hospital_manager', 'accountant', 'cashier', 'receptionist']),
  async (req: AuthRequest, res) => {
    try {
      const ctx = req.authCtx!;
      const facId = ctx.effectiveFacilityId!;
      const { patientId, items } = req.body;
      if (!patientId || !Array.isArray(items) || items.length === 0) {
        res.status(400).json({ error: 'Patient and at least one billable item are required.' });
        return;
      }

      const invoice = await withTenantDb(facId, ctx.isSuperAdmin, async (tx) => {
        const ptRows = await tx
          .select()
          .from(patients)
          .where(and(eq(patients.id, Number(patientId)), eq(patients.facilityId, facId)))
          .limit(1);
        if (!ptRows[0]) {
          throw new DomainError('Patient not found in active facility.', 404);
        }

        const sanitizedItems = items.map((it: { description?: string; category?: string; quantity?: number; unitPriceUgx?: number }) => {
          const qty = Math.max(1, Math.round(Number(it.quantity || 1)));
          const price = Math.max(0, Math.round(Number(it.unitPriceUgx || 0)));
          if (!it.description || !String(it.description).trim()) {
            throw new DomainError('Every invoice line item requires a description.', 400);
          }
          return {
            description: String(it.description).trim(),
            category: String(it.category || 'Consultation').trim(),
            quantity: qty,
            unitPriceUgx: price,
            lineTotalUgx: qty * price,
          };
        });

        const total = sanitizedItems.reduce((sum: number, it) => sum + it.lineTotalUgx, 0);
        const invNumber = `INV-${Date.now().toString().slice(-7)}`;
        const [inv] = await tx
          .insert(invoices)
          .values({
            facilityId: facId,
            patientId: Number(patientId),
            invoiceNumber: invNumber,
            totalAmountUgx: total,
            paidAmountUgx: 0,
            balanceUgx: total,
            status: 'unpaid',
          })
          .returning();

        for (const it of sanitizedItems) {
          await tx.insert(invoiceItems).values({
            facilityId: facId,
            invoiceId: inv.id,
            description: it.description,
            category: it.category,
            quantity: it.quantity,
            unitPriceUgx: it.unitPriceUgx,
            lineTotalUgx: it.lineTotalUgx,
          });
        }
        return inv;
      });

      await writeAuditLog({
        facilityId: facId,
        actorUserId: ctx.userId,
        actorEmail: ctx.email,
        actorRole: ctx.effectiveRole,
        action: 'INVOICE_CREATED',
        resourceType: 'invoice',
        resourceId: invoice.id,
        details: `Created ${invoice.invoiceNumber} for ${invoice.totalAmountUgx}`,
      });

      res.status(201).json({ invoice });
    } catch (error) {
      if (error instanceof DomainError) {
        res.status(error.statusCode).json({ error: error.message });
        return;
      }
      console.error('Create invoice error:', error);
      res.status(500).json({ error: 'Unable to create invoice.' });
    }
  },
);

pharmacyBillingRouter.post(
  '/billing/invoices/:id/items',
  requireAuth,
  requireRoles(['hospital_admin', 'hospital_manager', 'accountant', 'cashier', 'receptionist']),
  async (req: AuthRequest, res) => {
    try {
      const ctx = req.authCtx!;
      const facId = ctx.effectiveFacilityId!;
      const invoiceId = Number(req.params.id);
      const { description, category, quantity, unitPriceUgx } = req.body;
      const qty = Math.max(1, Math.round(Number(quantity || 1)));
      const unitPrice = Math.round(Number(unitPriceUgx ?? -1));

      if (!description || !String(description).trim() || !Number.isFinite(unitPrice) || unitPrice < 0) {
        res.status(400).json({ error: 'Charge description, positive quantity, and valid price are required.' });
        return;
      }

      const outcome = await withTenantDb(facId, ctx.isSuperAdmin, async (tx) => {
        const invRows = await tx
          .select()
          .from(invoices)
          .where(and(eq(invoices.id, invoiceId), eq(invoices.facilityId, facId)))
          .limit(1);
        if (!invRows[0]) {
          throw new DomainError('Invoice not found.', 404);
        }
        const inv = invRows[0];
        if (inv.status === 'refunded') {
          throw new DomainError('Cannot append charges to a refunded invoice.', 400);
        }

        const lineTotal = qty * unitPrice;
        const [item] = await tx
          .insert(invoiceItems)
          .values({
            facilityId: facId,
            invoiceId: inv.id,
            description: String(description).trim(),
            category: String(category || 'Procedure').trim(),
            quantity: qty,
            unitPriceUgx: unitPrice,
            lineTotalUgx: lineTotal,
          })
          .returning();

        const nextTotal = inv.totalAmountUgx + lineTotal;
        const nextBalance = Math.max(0, nextTotal - inv.paidAmountUgx);
        const nextStatus = nextBalance === 0 ? 'paid' : inv.paidAmountUgx > 0 ? 'partial' : 'unpaid';

        const [updatedInvoice] = await tx
          .update(invoices)
          .set({
            totalAmountUgx: nextTotal,
            balanceUgx: nextBalance,
            status: nextStatus,
          })
          .where(eq(invoices.id, inv.id))
          .returning();

        return { item, invoice: updatedInvoice };
      });

      await writeAuditLog({
        facilityId: facId,
        actorUserId: ctx.userId,
        actorEmail: ctx.email,
        actorRole: ctx.effectiveRole,
        action: 'INVOICE_ITEM_ADDED',
        resourceType: 'invoice',
        resourceId: invoiceId,
        details: `Added ${outcome.item.description} x${outcome.item.quantity} (${outcome.item.lineTotalUgx})`,
      });

      res.status(201).json(outcome);
    } catch (error) {
      if (error instanceof DomainError) {
        res.status(error.statusCode).json({ error: error.message });
        return;
      }
      console.error('Append invoice item error:', error);
      res.status(500).json({ error: 'Unable to add charge item to invoice.' });
    }
  },
);

pharmacyBillingRouter.post(
  '/billing/invoices/:id/pay',
  requireAuth,
  requireRoles(['hospital_admin', 'accountant', 'cashier']),
  async (req: AuthRequest, res) => {
    try {
      const ctx = req.authCtx!;
      const facId = ctx.effectiveFacilityId!;
      const invoiceId = Number(req.params.id);
      const { amountUgx, paymentMethod, transactionRef } = req.body;
      const amount = Number(amountUgx);

      if (!amount || amount <= 0 || !paymentMethod) {
        res.status(400).json({ error: 'Valid positive payment amount and payment method are required.' });
        return;
      }

      const result = await withTenantDb(facId, ctx.isSuperAdmin, async (tx) => {
        const invRows = await tx
          .select()
          .from(invoices)
          .where(and(eq(invoices.id, invoiceId), eq(invoices.facilityId, facId)))
          .limit(1);

        if (!invRows[0]) {
          throw new DomainError('Invoice not found.', 404);
        }
        const inv = invRows[0];
        if (amount > inv.balanceUgx) {
          throw new DomainError(`Payment exceeds outstanding balance (${inv.balanceUgx}).`, 400);
        }

        const receiptNumber = `RCP-${Date.now().toString().slice(-7)}`;
        const [payment] = await tx
          .insert(payments)
          .values({
            facilityId: facId,
            invoiceId: inv.id,
            receiptNumber,
            amountUgx: amount,
            paymentMethod: String(paymentMethod),
            transactionRef: transactionRef ? String(transactionRef) : null,
            receivedByUserId: ctx.userId,
          })
          .returning();

        const nextPaid = inv.paidAmountUgx + amount;
        const nextBalance = Math.max(0, inv.totalAmountUgx - nextPaid);
        const nextStatus = nextBalance === 0 ? 'paid' : 'partial';

        const [updatedInvoice] = await tx
          .update(invoices)
          .set({
            paidAmountUgx: nextPaid,
            balanceUgx: nextBalance,
            status: nextStatus,
          })
          .where(eq(invoices.id, inv.id))
          .returning();

        return { payment, invoice: updatedInvoice };
      });

      await writeAuditLog({
        facilityId: facId,
        actorUserId: ctx.userId,
        actorEmail: ctx.email,
        actorRole: ctx.effectiveRole,
        action: 'PAYMENT_POSTED',
        resourceType: 'payment',
        resourceId: result.payment.id,
        details: `Recorded ${result.payment.receiptNumber} (${amount} via ${paymentMethod})`,
      });

      res.status(201).json(result);
    } catch (error) {
      if (error instanceof DomainError) {
        res.status(error.statusCode).json({ error: error.message });
        return;
      }
      console.error('Payment posting error:', error);
      res.status(500).json({ error: 'Unable to record payment.' });
    }
  },
);

pharmacyBillingRouter.post(
  '/billing/refunds',
  requireAuth,
  requireRoles(['hospital_admin', 'accountant', 'cashier']),
  async (req: AuthRequest, res) => {
    try {
      const ctx = req.authCtx!;
      const facId = ctx.effectiveFacilityId!;
      const { invoiceId, amountUgx, reason } = req.body;
      const amt = Number(amountUgx);
      if (!invoiceId || !amt || amt <= 0 || !reason) {
        res.status(400).json({ error: 'Invoice, positive refund amount, and reason are required.' });
        return;
      }

      const refund = await withTenantDb(facId, ctx.isSuperAdmin, async (tx) => {
        const invRows = await tx
          .select()
          .from(invoices)
          .where(and(eq(invoices.id, Number(invoiceId)), eq(invoices.facilityId, facId)))
          .limit(1);
        if (!invRows[0]) {
          throw new DomainError('Invoice not found.', 404);
        }
        if (amt > invRows[0].paidAmountUgx) {
          throw new DomainError(`Refund amount exceeds paid total (${invRows[0].paidAmountUgx}).`, 400);
        }

        const [created] = await tx
          .insert(refunds)
          .values({
            facilityId: facId,
            invoiceId: invRows[0].id,
            amountUgx: amt,
            reason: String(reason),
            status: 'pending',
            requestedByUserId: ctx.userId,
          })
          .returning();
        return created;
      });

      await writeAuditLog({
        facilityId: facId,
        actorUserId: ctx.userId,
        actorEmail: ctx.email,
        actorRole: ctx.effectiveRole,
        action: 'REFUND_REQUESTED',
        resourceType: 'refund',
        resourceId: refund.id,
        details: `Requested refund of ${amt} on invoiceId=${invoiceId}`,
      });

      res.status(201).json({ refund });
    } catch (error) {
      if (error instanceof DomainError) {
        res.status(error.statusCode).json({ error: error.message });
        return;
      }
      console.error('Request refund error:', error);
      res.status(500).json({ error: 'Unable to submit refund request.' });
    }
  },
);

pharmacyBillingRouter.post(
  '/billing/refunds/:id/approve',
  requireAuth,
  requireRoles(['hospital_admin', 'hospital_manager', 'accountant']),
  async (req: AuthRequest, res) => {
    try {
      const ctx = req.authCtx!;
      const facId = ctx.effectiveFacilityId!;
      const refundId = Number(req.params.id);
      const decision = req.body.decision === 'rejected' ? 'rejected' : 'approved';

      const outcome = await withTenantDb(facId, ctx.isSuperAdmin, async (tx) => {
        const refRows = await tx
          .select()
          .from(refunds)
          .where(and(eq(refunds.id, refundId), eq(refunds.facilityId, facId)))
          .limit(1);
        if (!refRows[0]) {
          throw new DomainError('Refund request not found.', 404);
        }
        if (refRows[0].status !== 'pending') {
          throw new DomainError('Refund has already been processed.', 400);
        }

        const [updatedRefund] = await tx
          .update(refunds)
          .set({ status: decision, approvedByUserId: ctx.userId })
          .where(eq(refunds.id, refundId))
          .returning();

        if (decision === 'approved') {
          const invRows = await tx
            .select()
            .from(invoices)
            .where(and(eq(invoices.id, refRows[0].invoiceId), eq(invoices.facilityId, facId)))
            .limit(1);
          if (invRows[0]) {
            const nextPaid = Math.max(0, invRows[0].paidAmountUgx - refRows[0].amountUgx);
            const nextBalance = Math.max(0, invRows[0].totalAmountUgx - nextPaid);
            const nextStatus = nextPaid === 0 ? 'refunded' : nextBalance === 0 ? 'paid' : 'partial';
            await tx
              .update(invoices)
              .set({ paidAmountUgx: nextPaid, balanceUgx: nextBalance, status: nextStatus })
              .where(eq(invoices.id, invRows[0].id));
          }
        }
        return updatedRefund;
      });

      await writeAuditLog({
        facilityId: facId,
        actorUserId: ctx.userId,
        actorEmail: ctx.email,
        actorRole: ctx.effectiveRole,
        action: `REFUND_${decision.toUpperCase()}`,
        resourceType: 'refund',
        resourceId: refundId,
        details: `Refund #${refundId} marked ${decision}`,
      });

      res.json({ refund: outcome });
    } catch (error) {
      if (error instanceof DomainError) {
        res.status(error.statusCode).json({ error: error.message });
        return;
      }
      console.error('Approve refund error:', error);
      res.status(500).json({ error: 'Unable to process refund decision.' });
    }
  },
);

// End-of-Day Cashier Reconciliation & Mobile Money Settlement Tracking
const CASHIER_RECON_ROLES: UserRole[] = ['hospital_admin', 'hospital_manager', 'accountant', 'cashier'];

function classifyPaymentMethod(methodRaw: unknown): 'mtn' | 'airtel' | 'bank' | 'insurance' | 'cash' {
  const m = String(methodRaw ?? '').toLowerCase();
  if (m.includes('mtn')) return 'mtn';
  if (m.includes('airtel')) return 'airtel';
  if (m.includes('bank')) return 'bank';
  if (m.includes('insur')) return 'insurance';
  return 'cash';
}

pharmacyBillingRouter.get(
  '/billing/reconciliation',
  requireAuth,
  requireRoles(CASHIER_RECON_ROLES),
  async (req: AuthRequest, res) => {
    try {
      const ctx = req.authCtx!;
      const facId = ctx.effectiveFacilityId!;
      const rawDate = String(req.query.date ?? new Date().toISOString().slice(0, 10)).trim();
      if (!/^\d{4}-\d{2}-\d{2}$/.test(rawDate)) {
        res.status(400).json({ error: 'Date must be formatted as YYYY-MM-DD.' });
        return;
      }

      const startDt = new Date(`${rawDate}T00:00:00.000Z`);
      const endDt = new Date(startDt.getTime() + 86400 * 1000);

      const data = await withTenantDb(facId, ctx.isSuperAdmin, async (tx) => {
        const [payRes, refundRes, historyRows] = await Promise.all([
          tx.execute(sql`
            SELECT pay.id, pay.receipt_number, pay.amount_ugx, pay.payment_method, pay.transaction_ref, pay.paid_at,
                   i.invoice_number, p.full_name AS patient_name, p.mrn
            FROM payments pay
            JOIN invoices i ON i.id = pay.invoice_id
            JOIN patients p ON p.id = i.patient_id
            WHERE pay.facility_id = ${facId}
              AND pay.paid_at >= ${startDt}
              AND pay.paid_at < ${endDt}
            ORDER BY pay.paid_at DESC
          `),
          tx.execute(sql`
            SELECT COALESCE(SUM(amount_ugx), 0)::bigint AS total
            FROM refunds
            WHERE facility_id = ${facId}
              AND status = 'approved'
              AND created_at >= ${startDt}
              AND created_at < ${endDt}
          `),
          tx
            .select()
            .from(cashierReconciliations)
            .where(eq(cashierReconciliations.facilityId, facId))
            .orderBy(desc(cashierReconciliations.closedAt))
            .limit(20),
        ]);

        let cashUgx = 0;
        let mtnMomoUgx = 0;
        let airtelMoneyUgx = 0;
        let bankTransferUgx = 0;
        let insuranceUgx = 0;
        const momoTransactions: Array<Record<string, any>> = [];

        for (const p of payRes.rows as Array<Record<string, any>>) {
          const amt = Number(p.amount_ugx ?? 0);
          const bucket = classifyPaymentMethod(p.payment_method);
          if (bucket === 'mtn') {
            mtnMomoUgx += amt;
          } else if (bucket === 'airtel') {
            airtelMoneyUgx += amt;
          } else if (bucket === 'bank') {
            bankTransferUgx += amt;
          } else if (bucket === 'insurance') {
            insuranceUgx += amt;
          } else {
            cashUgx += amt;
          }

          if (bucket === 'mtn' || bucket === 'airtel') {
            momoTransactions.push({
              id: Number(p.id),
              receiptNumber: String(p.receipt_number),
              invoiceNumber: String(p.invoice_number || ''),
              patientName: String(p.patient_name || 'Patient'),
              mrn: String(p.mrn || ''),
              paymentMethod: String(p.payment_method),
              transactionRef: p.transaction_ref ? String(p.transaction_ref) : '',
              amountUgx: amt,
              paidAt: p.paid_at,
            });
          }
        }

        const approvedRefundsUgx = Number((refundRes.rows[0] as any)?.total ?? 0);
        const grossCollectedUgx = cashUgx + mtnMomoUgx + airtelMoneyUgx + bankTransferUgx + insuranceUgx;
        const netCashExpectedUgx = cashUgx - approvedRefundsUgx;
        const existingCloseout = historyRows.find((h) => h.shiftDate === rawDate) ?? null;

        return {
          shiftDate: rawDate,
          summary: {
            paymentCount: payRes.rows.length,
            grossCollectedUgx,
            cashUgx,
            approvedRefundsUgx,
            netCashExpectedUgx,
            mtnMomoUgx,
            airtelMoneyUgx,
            bankTransferUgx,
            insuranceUgx,
          },
          momoTransactions,
          existingCloseout,
          history: historyRows,
        };
      });

      res.json(data);
    } catch (error) {
      console.error('Load cashier reconciliation error:', error);
      res.status(500).json({ error: 'Unable to load cashier reconciliation ledger.' });
    }
  },
);

const closeReconciliationSchema = z.object({
  shiftDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  countedCashUgx: z.coerce.number().int().min(0),
  settledMtnMomoUgx: z.coerce.number().int().min(0),
  settledAirtelMoneyUgx: z.coerce.number().int().min(0),
  verifiedMomoPaymentIds: z.array(z.coerce.number().int().positive()).max(500).default([]),
  notes: z.string().trim().max(1500).optional().or(z.literal('')),
});

pharmacyBillingRouter.post(
  '/billing/reconciliation/close',
  requireAuth,
  requireRoles(CASHIER_RECON_ROLES),
  async (req: AuthRequest, res) => {
    try {
      const ctx = req.authCtx!;
      const facId = ctx.effectiveFacilityId!;
      const parsed = closeReconciliationSchema.safeParse(req.body ?? {});
      if (!parsed.success) {
        res.status(400).json({ error: 'Valid shift date and non-negative cash/MoMo reconciliation amounts are required.' });
        return;
      }

      const d = parsed.data;
      const startDt = new Date(`${d.shiftDate}T00:00:00.000Z`);
      const endDt = new Date(startDt.getTime() + 86400 * 1000);

      const created = await withTenantDb(facId, ctx.isSuperAdmin, async (tx) => {
        const [userRows, payRes, refundRes] = await Promise.all([
          tx
            .select({ fullName: users.fullName })
            .from(users)
            .where(eq(users.id, ctx.userId))
            .limit(1),
          tx.execute(sql`
            SELECT id, receipt_number, amount_ugx, payment_method, transaction_ref
            FROM payments
            WHERE facility_id = ${facId}
              AND paid_at >= ${startDt}
              AND paid_at < ${endDt}
          `),
          tx.execute(sql`
            SELECT COALESCE(SUM(amount_ugx), 0)::bigint AS total
            FROM refunds
            WHERE facility_id = ${facId}
              AND status = 'approved'
              AND created_at >= ${startDt}
              AND created_at < ${endDt}
          `),
        ]);
        const cashierName = userRows[0]?.fullName || ctx.email;

        let cashUgx = 0;
        let mtnMomoUgx = 0;
        let airtelMoneyUgx = 0;
        let bankTransferUgx = 0;
        let insuranceUgx = 0;
        const verifiedSet = new Set(d.verifiedMomoPaymentIds);
        const verifiedRefs: Array<{
          paymentId: number;
          receiptNumber: string;
          paymentMethod: string;
          transactionRef: string;
          amountUgx: number;
        }> = [];

        for (const p of payRes.rows as Array<Record<string, any>>) {
          const amt = Number(p.amount_ugx ?? 0);
          const pid = Number(p.id);
          const bucket = classifyPaymentMethod(p.payment_method);
          if (bucket === 'mtn') mtnMomoUgx += amt;
          else if (bucket === 'airtel') airtelMoneyUgx += amt;
          else if (bucket === 'bank') bankTransferUgx += amt;
          else if (bucket === 'insurance') insuranceUgx += amt;
          else cashUgx += amt;

          if ((bucket === 'mtn' || bucket === 'airtel') && verifiedSet.has(pid)) {
            verifiedRefs.push({
              paymentId: pid,
              receiptNumber: String(p.receipt_number),
              paymentMethod: String(p.payment_method),
              transactionRef: p.transaction_ref ? String(p.transaction_ref) : '',
              amountUgx: amt,
            });
          }
        }

        const approvedRefundsUgx = Number((refundRes.rows[0] as any)?.total ?? 0);
        const expectedCashNetUgx = cashUgx - approvedRefundsUgx;
        const cashVarianceUgx = d.countedCashUgx - expectedCashNetUgx;

        const [row] = await tx
          .insert(cashierReconciliations)
          .values({
            facilityId: facId,
            shiftDate: d.shiftDate,
            cashierUserId: ctx.userId,
            cashierName,
            expectedCashUgx: expectedCashNetUgx,
            countedCashUgx: d.countedCashUgx,
            cashVarianceUgx,
            expectedMtnMomoUgx: mtnMomoUgx,
            settledMtnMomoUgx: d.settledMtnMomoUgx,
            expectedAirtelMoneyUgx: airtelMoneyUgx,
            settledAirtelMoneyUgx: d.settledAirtelMoneyUgx,
            bankTransferUgx,
            insuranceUgx,
            approvedRefundsUgx,
            verifiedMomoRefsJson: JSON.stringify(verifiedRefs),
            notes: d.notes || null,
            status: 'closed',
          })
          .returning();

        return row;
      });

      await writeAuditLog({
        facilityId: facId,
        actorUserId: ctx.userId,
        actorEmail: ctx.email,
        actorRole: ctx.effectiveRole,
        action: 'CASHIER_SHIFT_CLOSED',
        resourceType: 'cashier_reconciliation',
        resourceId: created.id,
        details: `Closed EOD shift for ${d.shiftDate}: countedCash=${created.countedCashUgx}, cashVar=${created.cashVarianceUgx}, mtnSettled=${created.settledMtnMomoUgx}, airtelSettled=${created.settledAirtelMoneyUgx}`,
      });

      res.status(201).json({ reconciliation: created });
    } catch (error) {
      console.error('Close cashier reconciliation error:', error);
      res.status(500).json({ error: 'Unable to save cashier shift closeout.' });
    }
  },
);

// ─── Phase 6 Foundations: Radiology, Insurance & Telemedicine ──────────────

pharmacyBillingRouter.get('/radiology/requests', requireAuth, async (req: AuthRequest, res) => {
  try {
    const ctx = req.authCtx!;
    const facId = ctx.effectiveFacilityId!;
    const rows = await withTenantDb(facId, ctx.isSuperAdmin, async (tx) => {
      const result = await tx.execute(sql`
        SELECT ir.*, p.full_name AS patient_name, p.mrn, u.full_name AS requested_by_name
        FROM imaging_requests ir
        JOIN patients p ON p.id = ir.patient_id
        LEFT JOIN users u ON u.id = ir.requested_by_user_id
        WHERE ir.facility_id = ${facId}
        ORDER BY ir.created_at DESC
      `);
      return result.rows;
    });
    res.json({ requests: rows });
  } catch (error) {
    console.error('Radiology list error:', error);
    res.status(500).json({ error: 'Unable to load imaging worklist.' });
  }
});

pharmacyBillingRouter.post(
  '/radiology/requests',
  requireAuth,
  requireRoles(['hospital_admin', 'doctor', 'radiologist']),
  async (req: AuthRequest, res) => {
    try {
      const ctx = req.authCtx!;
      const facId = ctx.effectiveFacilityId!;
      const { patientId, modality, bodyPart, clinicalIndication, scheduledAt } = req.body;
      const numericPatientId = Number(patientId);
      if (!Number.isInteger(numericPatientId) || numericPatientId <= 0 || !modality || !bodyPart || !clinicalIndication) {
        res.status(400).json({ error: 'Valid patient, modality, body part, and clinical indication are required.' });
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
          .insert(imagingRequests)
          .values({
            facilityId: facId,
            patientId: numericPatientId,
            requestedByUserId: ctx.userId,
            modality: String(modality),
            bodyPart: String(bodyPart),
            clinicalIndication: String(clinicalIndication),
            scheduledAt: scheduledAt ? String(scheduledAt) : new Date().toISOString().slice(0, 10),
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
        action: 'RADIOLOGY_REQUESTED',
        resourceType: 'imaging_request',
        resourceId: created.id,
        details: `Requested ${created.modality} (${created.bodyPart}) for patient #${numericPatientId}`,
      });
      res.status(201).json({ request: created });
    } catch (error) {
      if (error instanceof DomainError) {
        res.status(error.statusCode).json({ error: error.message });
        return;
      }
      console.error('Create imaging request error:', error);
      res.status(500).json({ error: 'Unable to submit imaging request.' });
    }
  },
);

pharmacyBillingRouter.post(
  '/radiology/requests/:id/report',
  requireAuth,
  requireRoles(['hospital_admin', 'radiologist']),
  async (req: AuthRequest, res) => {
    try {
      const ctx = req.authCtx!;
      const facId = ctx.effectiveFacilityId!;
      const id = Number(req.params.id);
      const { radiologistReport, pacsReferenceId } = req.body;
      if (!radiologistReport) {
        res.status(400).json({ error: 'Radiologist findings report is required.' });
        return;
      }
      const updated = await withTenantDb(facId, ctx.isSuperAdmin, async (tx) => {
        const rows = await tx
          .update(imagingRequests)
          .set({
            radiologistReport: String(radiologistReport),
            pacsReferenceId: pacsReferenceId ? String(pacsReferenceId) : null,
            reportedByUserId: ctx.userId,
            reportedAt: new Date(),
            status: 'reported',
          })
          .where(and(eq(imagingRequests.id, id), eq(imagingRequests.facilityId, facId)))
          .returning();
        return rows[0];
      });
      if (!updated) {
        res.status(404).json({ error: 'Imaging study not found in active facility.' });
        return;
      }
      await writeAuditLog({
        facilityId: facId,
        actorUserId: ctx.userId,
        actorEmail: ctx.email,
        actorRole: ctx.effectiveRole,
        action: 'RADIOLOGY_REPORTED',
        resourceType: 'imaging_request',
        resourceId: updated.id,
        details: `Reported ${updated.modality} study #${updated.id}`,
      });
      res.json({ request: updated });
    } catch (error) {
      console.error('Radiology report error:', error);
      res.status(500).json({ error: 'Unable to save radiology report.' });
    }
  },
);

pharmacyBillingRouter.post(
  '/radiology/requests/:id/complete',
  requireAuth,
  requireRoles(['hospital_admin', 'radiologist', 'nurse']),
  async (req: AuthRequest, res) => {
    try {
      const ctx = req.authCtx!;
      const facId = ctx.effectiveFacilityId!;
      const id = Number(req.params.id);
      const updated = await withTenantDb(facId, ctx.isSuperAdmin, async (tx) => {
        const rows = await tx
          .update(imagingRequests)
          .set({ status: 'completed' })
          .where(and(eq(imagingRequests.id, id), eq(imagingRequests.facilityId, facId)))
          .returning();
        return rows[0];
      });
      if (!updated) {
        res.status(404).json({ error: 'Imaging study not found.' });
        return;
      }
      res.json({ request: updated });
    } catch (error) {
      console.error('Complete imaging error:', error);
      res.status(500).json({ error: 'Unable to update imaging study status.' });
    }
  },
);

pharmacyBillingRouter.get('/insurance/overview', requireAuth, async (req: AuthRequest, res) => {
  try {
    const ctx = req.authCtx!;
    const facId = ctx.effectiveFacilityId!;
    const data = await withTenantDb(facId, ctx.isSuperAdmin, async (tx) => {
      const [providers, policiesRes, claimsRes] = await Promise.all([
        tx.select().from(insuranceProviders).where(eq(insuranceProviders.facilityId, facId)),
        tx.execute(sql`
          SELECT ip.*, p.full_name AS patient_name, p.mrn, prov.name AS provider_name
          FROM insurance_policies ip
          JOIN patients p ON p.id = ip.patient_id
          JOIN insurance_providers prov ON prov.id = ip.provider_id
          WHERE ip.facility_id = ${facId}
        `),
        tx.execute(sql`
          SELECT ic.*, i.invoice_number, ip.member_number, p.full_name AS patient_name, prov.name AS provider_name
          FROM insurance_claims ic
          JOIN invoices i ON i.id = ic.invoice_id
          JOIN insurance_policies ip ON ip.id = ic.policy_id
          JOIN patients p ON p.id = ip.patient_id
          JOIN insurance_providers prov ON prov.id = ip.provider_id
          WHERE ic.facility_id = ${facId}
          ORDER BY ic.created_at DESC
        `),
      ]);
      return { providers, policies: policiesRes.rows, claims: claimsRes.rows };
    });
    res.json(data);
  } catch (error) {
    console.error('Insurance overview error:', error);
    res.status(500).json({ error: 'Unable to load insurance records.' });
  }
});

pharmacyBillingRouter.post(
  '/insurance/providers',
  requireAuth,
  requireRoles(['hospital_admin', 'insurance_officer', 'accountant']),
  async (req: AuthRequest, res) => {
    try {
      const ctx = req.authCtx!;
      const facId = ctx.effectiveFacilityId!;
      const { name, code, contactEmail, contactPhone } = req.body;
      if (!name || !code) {
        res.status(400).json({ error: 'Insurer name and code are required.' });
        return;
      }
      const provider = await withTenantDb(facId, ctx.isSuperAdmin, async (tx) => {
        const rows = await tx
          .insert(insuranceProviders)
          .values({
            facilityId: facId,
            name: String(name),
            code: String(code).toUpperCase(),
            contactEmail: contactEmail ? String(contactEmail) : null,
            contactPhone: contactPhone ? String(contactPhone) : null,
            status: 'active',
          })
          .returning();
        return rows[0];
      });
      res.status(201).json({ provider });
    } catch (error) {
      console.error('Create insurance provider error:', error);
      res.status(500).json({ error: 'Unable to add insurance provider.' });
    }
  },
);

pharmacyBillingRouter.post(
  '/insurance/policies',
  requireAuth,
  requireRoles(['hospital_admin', 'insurance_officer', 'receptionist']),
  async (req: AuthRequest, res) => {
    try {
      const ctx = req.authCtx!;
      const facId = ctx.effectiveFacilityId!;
      const { patientId, providerId, memberNumber, coveragePercent, validUntil } = req.body;
      const numericPatientId = Number(patientId);
      const numericProviderId = Number(providerId);
      if (!Number.isInteger(numericPatientId) || numericPatientId <= 0 || !Number.isInteger(numericProviderId) || numericProviderId <= 0 || !memberNumber || !validUntil) {
        res.status(400).json({ error: 'Valid patient, insurer, member number, and validity date are required.' });
        return;
      }
      const policy = await withTenantDb(facId, ctx.isSuperAdmin, async (tx) => {
        const [ptRows, provRows] = await Promise.all([
          tx.select({ id: patients.id }).from(patients).where(and(eq(patients.id, numericPatientId), eq(patients.facilityId, facId))).limit(1),
          tx.select({ id: insuranceProviders.id }).from(insuranceProviders).where(and(eq(insuranceProviders.id, numericProviderId), eq(insuranceProviders.facilityId, facId))).limit(1),
        ]);
        if (!ptRows[0] || !provRows[0]) {
          throw new DomainError('Patient or insurance provider not found in active facility.', 404);
        }
        const rows = await tx
          .insert(insurancePolicies)
          .values({
            facilityId: facId,
            patientId: numericPatientId,
            providerId: numericProviderId,
            memberNumber: String(memberNumber),
            coveragePercent: Number(coveragePercent || 80),
            validUntil: String(validUntil),
            status: 'active',
          })
          .returning();
        return rows[0];
      });
      res.status(201).json({ policy });
    } catch (error) {
      if (error instanceof DomainError) {
        res.status(error.statusCode).json({ error: error.message });
        return;
      }
      console.error('Create insurance policy error:', error);
      res.status(500).json({ error: 'Unable to enroll patient policy.' });
    }
  },
);

pharmacyBillingRouter.post(
  '/insurance/claims',
  requireAuth,
  requireRoles(['hospital_admin', 'insurance_officer', 'accountant']),
  async (req: AuthRequest, res) => {
    try {
      const ctx = req.authCtx!;
      const facId = ctx.effectiveFacilityId!;
      const { invoiceId, policyId, claimedAmountUgx, notes } = req.body;
      const numericInvoiceId = Number(invoiceId);
      const numericPolicyId = Number(policyId);
      if (!Number.isInteger(numericInvoiceId) || numericInvoiceId <= 0 || !Number.isInteger(numericPolicyId) || numericPolicyId <= 0 || !claimedAmountUgx || Number(claimedAmountUgx) <= 0) {
        res.status(400).json({ error: 'Valid invoice, patient policy, and positive claimed amount are required.' });
        return;
      }
      const claim = await withTenantDb(facId, ctx.isSuperAdmin, async (tx) => {
        const [invRows, polRows] = await Promise.all([
          tx.select({ id: invoices.id }).from(invoices).where(and(eq(invoices.id, numericInvoiceId), eq(invoices.facilityId, facId))).limit(1),
          tx.select({ id: insurancePolicies.id }).from(insurancePolicies).where(and(eq(insurancePolicies.id, numericPolicyId), eq(insurancePolicies.facilityId, facId))).limit(1),
        ]);
        if (!invRows[0] || !polRows[0]) {
          throw new DomainError('Invoice or insurance policy not found in active facility.', 404);
        }
        const rows = await tx
          .insert(insuranceClaims)
          .values({
            facilityId: facId,
            invoiceId: numericInvoiceId,
            policyId: numericPolicyId,
            claimNumber: `CLM-${Date.now().toString().slice(-6)}`,
            claimedAmountUgx: Number(claimedAmountUgx),
            status: 'draft',
            notes: notes ? String(notes) : 'Prepared for external clearinghouse submission.',
          })
          .returning();
        return rows[0];
      });
      await writeAuditLog({
        facilityId: facId,
        actorUserId: ctx.userId,
        actorEmail: ctx.email,
        actorRole: ctx.effectiveRole,
        action: 'INSURANCE_CLAIM_CREATED',
        resourceType: 'insurance_claim',
        resourceId: claim.id,
        details: `Created claim ${claim.claimNumber} for ${claim.claimedAmountUgx}`,
      });
      res.status(201).json({ claim });
    } catch (error) {
      if (error instanceof DomainError) {
        res.status(error.statusCode).json({ error: error.message });
        return;
      }
      console.error('Create insurance claim error:', error);
      res.status(500).json({ error: 'Unable to create insurance claim.' });
    }
  },
);

pharmacyBillingRouter.patch(
  '/insurance/claims/:id/status',
  requireAuth,
  requireRoles(['hospital_admin', 'insurance_officer', 'accountant']),
  async (req: AuthRequest, res) => {
    try {
      const ctx = req.authCtx!;
      const facId = ctx.effectiveFacilityId!;
      const claimId = Number(req.params.id);
      const { status, approvedAmountUgx, notes } = req.body;
      if (!['draft', 'submitted', 'approved', 'rejected', 'reimbursed'].includes(status)) {
        res.status(400).json({ error: 'Invalid insurance claim status.' });
        return;
      }

      const result = await withTenantDb(facId, ctx.isSuperAdmin, async (tx) => {
        const existing = await tx
          .select()
          .from(insuranceClaims)
          .where(and(eq(insuranceClaims.id, claimId), eq(insuranceClaims.facilityId, facId)))
          .limit(1);
        if (!existing[0]) {
          throw new DomainError('Insurance claim not found.', 404);
        }

        const nextApprovedAmt =
          approvedAmountUgx !== undefined ? Number(approvedAmountUgx) : existing[0].approvedAmountUgx;
        const rows = await tx
          .update(insuranceClaims)
          .set({
            status,
            approvedAmountUgx: nextApprovedAmt,
            notes: notes !== undefined ? String(notes) : existing[0].notes,
          })
          .where(eq(insuranceClaims.id, claimId))
          .returning();

        let settledReceipt: string | null = null;
        if (status === 'reimbursed' && existing[0].status !== 'reimbursed') {
          const invRows = await tx
            .select()
            .from(invoices)
            .where(and(eq(invoices.id, existing[0].invoiceId), eq(invoices.facilityId, facId)))
            .limit(1);
          const inv = invRows[0];
          const settleBasis = Number(nextApprovedAmt || existing[0].claimedAmountUgx || 0);
          if (inv && inv.balanceUgx > 0 && settleBasis > 0) {
            const settleAmt = Math.min(inv.balanceUgx, settleBasis);
            const receiptNumber = `RCP-INS-${Date.now().toString().slice(-6)}`;
            await tx.insert(payments).values({
              facilityId: facId,
              invoiceId: inv.id,
              receiptNumber,
              amountUgx: settleAmt,
              paymentMethod: 'Insurance',
              transactionRef: existing[0].claimNumber,
              receivedByUserId: ctx.userId,
            });
            const nextPaid = inv.paidAmountUgx + settleAmt;
            const nextBalance = Math.max(0, inv.totalAmountUgx - nextPaid);
            await tx
              .update(invoices)
              .set({
                paidAmountUgx: nextPaid,
                balanceUgx: nextBalance,
                status: nextBalance === 0 ? 'paid' : 'partial',
              })
              .where(eq(invoices.id, inv.id));
            settledReceipt = receiptNumber;
          }
        }

        return { claim: rows[0], settledReceipt };
      });

      await writeAuditLog({
        facilityId: facId,
        actorUserId: ctx.userId,
        actorEmail: ctx.email,
        actorRole: ctx.effectiveRole,
        action: 'INSURANCE_CLAIM_UPDATED',
        resourceType: 'insurance_claim',
        resourceId: claimId,
        details: `Claim ${result.claim.claimNumber} status -> ${status}${result.settledReceipt ? ` (Settled invoice via ${result.settledReceipt})` : ''}`,
      });

      res.json(result);
    } catch (error) {
      if (error instanceof DomainError) {
        res.status(error.statusCode).json({ error: error.message });
        return;
      }
      console.error('Update claim status error:', error);
      res.status(500).json({ error: 'Unable to update insurance claim status.' });
    }
  },
);

pharmacyBillingRouter.get('/telemedicine/sessions', requireAuth, async (req: AuthRequest, res) => {
  try {
    const ctx = req.authCtx!;
    const facId = ctx.effectiveFacilityId!;
    const rows = await withTenantDb(facId, ctx.isSuperAdmin, async (tx) => {
      const result = await tx.execute(sql`
        SELECT ts.*, p.full_name AS patient_name, p.mrn, u.full_name AS doctor_name
        FROM telemedicine_sessions ts
        JOIN patients p ON p.id = ts.patient_id
        JOIN users u ON u.id = ts.doctor_user_id
        WHERE ts.facility_id = ${facId}
        ORDER BY ts.created_at DESC
      `);
      return result.rows;
    });
    res.json({ sessions: rows });
  } catch (error) {
    console.error('Telemedicine list error:', error);
    res.status(500).json({ error: 'Unable to load telemedicine sessions.' });
  }
});

pharmacyBillingRouter.post(
  '/telemedicine/sessions',
  requireAuth,
  requireRoles(['hospital_admin', 'doctor', 'receptionist', 'patient']),
  async (req: AuthRequest, res) => {
    try {
      const ctx = req.authCtx!;
      const facId = ctx.effectiveFacilityId!;
      const { patientId, scheduledAt, sessionNotes } = req.body;
      const numericPatientId = Number(patientId);
      if (!Number.isInteger(numericPatientId) || numericPatientId <= 0 || !scheduledAt) {
        res.status(400).json({ error: 'Valid patient and scheduled time are required.' });
        return;
      }
      const created = await withTenantDb(facId, ctx.isSuperAdmin, async (tx) => {
        const ptRows = await tx
          .select()
          .from(patients)
          .where(and(eq(patients.id, numericPatientId), eq(patients.facilityId, facId)))
          .limit(1);
        if (!ptRows[0]) {
          throw new DomainError('Patient not found in active facility.', 404);
        }
        if (ctx.effectiveRole === 'patient' && !ctx.isPreviewActive) {
          const matchesUid = ptRows[0].portalUserUid && ptRows[0].portalUserUid === ctx.uid;
          const matchesEmail =
            ptRows[0].email && ctx.email && ptRows[0].email.toLowerCase() === ctx.email.toLowerCase();
          if (!matchesUid && !matchesEmail) {
            throw new DomainError('Patients may only request telemedicine consultations for their own record.', 403);
          }
        }
        const rows = await tx
          .insert(telemedicineSessions)
          .values({
            facilityId: facId,
            patientId: numericPatientId,
            doctorUserId: ctx.userId,
            scheduledAt: String(scheduledAt),
            status: 'awaiting_provider',
            sessionNotes: sessionNotes ? String(sessionNotes) : null,
          })
          .returning();
        return rows[0];
      });
      await writeAuditLog({
        facilityId: facId,
        actorUserId: ctx.userId,
        actorEmail: ctx.email,
        actorRole: ctx.effectiveRole,
        action: 'TELEMEDICINE_SCHEDULED',
        resourceType: 'telemedicine_session',
        resourceId: created.id,
        details: `Scheduled telemedicine session for patient #${numericPatientId} at ${created.scheduledAt}`,
      });
      res.status(201).json({ session: created });
    } catch (error) {
      if (error instanceof DomainError) {
        res.status(error.statusCode).json({ error: error.message });
        return;
      }
      console.error('Create telemedicine session error:', error);
      res.status(500).json({ error: 'Unable to schedule telemedicine consultation.' });
    }
  },
);

pharmacyBillingRouter.get('/telemedicine/sessions/:id/messages', requireAuth, async (req: AuthRequest, res) => {
  try {
    const ctx = req.authCtx!;
    const facId = ctx.effectiveFacilityId!;
    const sessionId = Number(req.params.id);
    const messages = await withTenantDb(facId, ctx.isSuperAdmin, async (tx) => {
      return tx
        .select()
        .from(telemedicineMessages)
        .where(and(eq(telemedicineMessages.facilityId, facId), eq(telemedicineMessages.sessionId, sessionId)))
        .orderBy(asc(telemedicineMessages.createdAt));
    });
    res.json({ messages });
  } catch (error) {
    console.error('Load telemedicine messages error:', error);
    res.status(500).json({ error: 'Unable to load consultation messages.' });
  }
});

pharmacyBillingRouter.post('/telemedicine/sessions/:id/messages', requireAuth, async (req: AuthRequest, res) => {
  try {
    const ctx = req.authCtx!;
    const facId = ctx.effectiveFacilityId!;
    const sessionId = Number(req.params.id);
    const { messageBody } = req.body;
    if (!messageBody || !String(messageBody).trim()) {
      res.status(400).json({ error: 'Message text is required.' });
      return;
    }

    const message = await withTenantDb(facId, ctx.isSuperAdmin, async (tx) => {
      const sess = await tx
        .select()
        .from(telemedicineSessions)
        .where(and(eq(telemedicineSessions.id, sessionId), eq(telemedicineSessions.facilityId, facId)))
        .limit(1);
      if (!sess[0]) {
        throw new DomainError('Telemedicine session not found.', 404);
      }
      const rows = await tx
        .insert(telemedicineMessages)
        .values({
          facilityId: facId,
          sessionId,
          senderUserId: ctx.userId,
          senderName: ctx.fullName,
          senderRole: ctx.effectiveRole,
          messageBody: String(messageBody).trim(),
        })
        .returning();
      return rows[0];
    });
    res.status(201).json({ message });
  } catch (error) {
    if (error instanceof DomainError) {
      res.status(error.statusCode).json({ error: error.message });
      return;
    }
    console.error('Send telemedicine message error:', error);
    res.status(500).json({ error: 'Unable to send secure message.' });
  }
});

pharmacyBillingRouter.patch(
  '/telemedicine/sessions/:id/status',
  requireAuth,
  requireRoles(['hospital_admin', 'doctor', 'nurse']),
  async (req: AuthRequest, res) => {
    try {
      const ctx = req.authCtx!;
      const facId = ctx.effectiveFacilityId!;
      const sessionId = Number(req.params.id);
      const { status } = req.body;
      if (!['scheduled', 'awaiting_provider', 'in_progress', 'completed', 'cancelled'].includes(status)) {
        res.status(400).json({ error: 'Invalid session status.' });
        return;
      }
      const updated = await withTenantDb(facId, ctx.isSuperAdmin, async (tx) => {
        const rows = await tx
          .update(telemedicineSessions)
          .set({ status })
          .where(and(eq(telemedicineSessions.id, sessionId), eq(telemedicineSessions.facilityId, facId)))
          .returning();
        return rows[0];
      });
      if (!updated) {
        res.status(404).json({ error: 'Telemedicine session not found in active facility.' });
        return;
      }
      res.json({ session: updated });
    } catch (error) {
      console.error('Update telemedicine status error:', error);
      res.status(500).json({ error: 'Unable to update session status.' });
    }
  },
);

// ─── Patient Self-Service Portal (Strictly Scoped to Signed-In Patient) ──

pharmacyBillingRouter.get('/patient-portal/my-records', requireAuth, async (req: AuthRequest, res) => {
  try {
    const ctx = req.authCtx!;
    const facId = ctx.effectiveFacilityId!;

    const data = await withTenantDb(facId, ctx.isSuperAdmin, async (tx) => {
      // Match linked portal UID, matching email, or first facility patient when Super Admin tests Patient Portal role
      let patientRows = await tx
        .select()
        .from(patients)
        .where(and(eq(patients.facilityId, facId), eq(patients.portalUserUid, ctx.uid)))
        .limit(1);

      if (patientRows.length === 0 && ctx.email) {
        patientRows = await tx
          .select()
          .from(patients)
          .where(and(eq(patients.facilityId, facId), eq(patients.email, ctx.email)))
          .limit(1);
      }

      if (patientRows.length === 0 && ctx.isPreviewActive) {
        patientRows = await tx
          .select()
          .from(patients)
          .where(eq(patients.facilityId, facId))
          .orderBy(asc(patients.id))
          .limit(1);
      }

      if (!patientRows[0]) {
        return {
          linkedPatient: null,
          appointments: [],
          labResults: [],
          prescriptions: [],
          invoices: [],
          payments: [],
          telemedicineSessions: [],
          insurancePolicies: [],
          allergies: [],
          diagnoses: [],
          vitals: [],
        };
      }

      const p = patientRows[0];
      const [appts, labs, rx, invs, pays, teleSessions, insPolicies, ptAllergies, ptDiagnoses, ptVitals] =
        await Promise.all([
          tx.execute(sql`
            SELECT a.*, d.name AS department_name, u.full_name AS doctor_name
            FROM appointments a
            LEFT JOIN departments d ON d.id = a.department_id
            LEFT JOIN users u ON u.id = a.doctor_user_id
            WHERE a.facility_id = ${facId} AND a.patient_id = ${p.id}
            ORDER BY a.appointment_date DESC
          `),
          tx.execute(sql`
            SELECT lo.id, lo.ordered_at, lt.name AS test_name, lt.reference_range, lt.unit,
                   lr.result_value, lr.interpretation, lr.flag, lr.verified_at
            FROM lab_orders lo
            JOIN lab_tests lt ON lt.id = lo.lab_test_id
            JOIN lab_results lr ON lr.lab_order_id = lo.id
            WHERE lo.facility_id = ${facId} AND lo.patient_id = ${p.id} AND lo.status = 'verified'
            ORDER BY lr.verified_at DESC
          `),
          tx.execute(sql`
            SELECT pr.*, m.name AS medicine_name, m.strength, u.full_name AS doctor_name
            FROM prescriptions pr
            JOIN medicines m ON m.id = pr.medicine_id
            LEFT JOIN users u ON u.id = pr.doctor_user_id
            WHERE pr.facility_id = ${facId} AND pr.patient_id = ${p.id}
            ORDER BY pr.created_at DESC
          `),
          tx
            .select()
            .from(invoices)
            .where(and(eq(invoices.facilityId, facId), eq(invoices.patientId, p.id)))
            .orderBy(desc(invoices.createdAt)),
          tx.execute(sql`
            SELECT pay.*, i.invoice_number
            FROM payments pay
            JOIN invoices i ON i.id = pay.invoice_id
            WHERE pay.facility_id = ${facId} AND i.patient_id = ${p.id}
            ORDER BY pay.paid_at DESC
          `),
          tx.execute(sql`
            SELECT ts.*, u.full_name AS doctor_name
            FROM telemedicine_sessions ts
            LEFT JOIN users u ON u.id = ts.doctor_user_id
            WHERE ts.facility_id = ${facId} AND ts.patient_id = ${p.id}
            ORDER BY ts.created_at DESC
          `),
          tx.execute(sql`
            SELECT ip.*, prov.name AS provider_name, prov.code AS provider_code
            FROM insurance_policies ip
            JOIN insurance_providers prov ON prov.id = ip.provider_id
            WHERE ip.facility_id = ${facId} AND ip.patient_id = ${p.id}
            ORDER BY ip.id DESC
          `),
          tx
            .select()
            .from(allergies)
            .where(and(eq(allergies.facilityId, facId), eq(allergies.patientId, p.id))),
          tx
            .select()
            .from(diagnoses)
            .where(and(eq(diagnoses.facilityId, facId), eq(diagnoses.patientId, p.id)))
            .orderBy(desc(diagnoses.createdAt)),
          tx
            .select()
            .from(vitalSigns)
            .where(and(eq(vitalSigns.facilityId, facId), eq(vitalSigns.patientId, p.id)))
            .orderBy(desc(vitalSigns.recordedAt))
            .limit(10),
        ]);

      return {
        linkedPatient: p,
        appointments: appts.rows,
        labResults: labs.rows,
        prescriptions: rx.rows,
        invoices: invs,
        payments: pays.rows,
        telemedicineSessions: teleSessions.rows,
        insurancePolicies: insPolicies.rows,
        allergies: ptAllergies,
        diagnoses: ptDiagnoses,
        vitals: ptVitals,
      };
    });

    res.json(data);
  } catch (error) {
    console.error('Patient portal error:', error);
    res.status(500).json({ error: 'Unable to load your patient portal records.' });
  }
});
