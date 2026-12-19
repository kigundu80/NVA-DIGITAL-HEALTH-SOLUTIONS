import { sql } from 'drizzle-orm';
import { db, isTransientPgError } from './index.ts';

export type DbTx = Parameters<Parameters<typeof db.transaction>[0]>[0];

/**
 * Executes database work inside a transaction with PostgreSQL Row-Level Security
 * session parameters bound locally to the transaction.
 */
export async function withTenantDb<T>(
  facilityId: number | null | undefined,
  isSuperAdmin: boolean,
  fn: (tx: DbTx) => Promise<T>,
): Promise<T> {
  const run = async () =>
    db.transaction(async (tx) => {
      const facVal = facilityId != null ? String(facilityId) : '';
      const superVal = isSuperAdmin ? 'true' : 'false';
      await tx.execute(
        sql`SELECT set_config('app.current_facility_id', ${facVal}, true), set_config('app.is_super_admin', ${superVal}, true)`,
      );
      return await fn(tx);
    });

  try {
    return await run();
  } catch (error) {
    if (error instanceof DomainError) {
      throw error;
    }
    if (isTransientPgError(error)) {
      console.warn('Transient SQL disconnect during transaction; retrying once...');
      try {
        return await run();
      } catch (retryError) {
        if (retryError instanceof DomainError) {
          throw retryError;
        }
        console.error('Database transaction error after retry:', retryError instanceof Error ? retryError.message : String(retryError));
        throw new Error('Database operation failed. Please try again.', { cause: retryError });
      }
    }
    console.error('Database transaction error:', error instanceof Error ? error.message : String(error));
    throw new Error('Database operation failed. Please try again.', { cause: error });
  }
}

export class DomainError extends Error {
  public readonly statusCode: number;

  constructor(message: string, statusCode = 400) {
    super(message);
    this.statusCode = statusCode;
  }
}

export const TENANT_SCOPED_TABLES = [
  'admissions',
  'allergies',
  'ambulance_dispatches',
  'ambulance_fleet',
  'anesthesia_records',
  'appointments',
  'beds',
  'blood_inventory_units',
  'blood_transfusions',
  'care_plans',
  'cashier_reconciliations',
  'clinical_amendments',
  'clinical_encounters',
  'community_outreach_events',
  'community_programs',
  'community_referrals',
  'diagnoses',
  'dietary_orders',
  'fluid_balance_logs',
  'hospital_assets',
  'imaging_requests',
  'immunization_records',
  'innovation_proposals',
  'insurance_claims',
  'insurance_policies',
  'insurance_providers',
  'invoice_items',
  'invoices',
  'lab_orders',
  'lab_qc_records',
  'lab_results',
  'lab_tests',
  'maintenance_work_orders',
  'maternity_records',
  'medication_administrations',
  'medicine_batches',
  'medicines',
  'mortuary_records',
  'nursing_notes',
  'operating_theatres',
  'partner_collaborations',
  'partner_organisations',
  'partner_shipments',
  'patient_consents',
  'patient_referrals',
  'patients',
  'payments',
  'prescriptions',
  'public_bookings',
  'purchase_order_items',
  'purchase_orders',
  'refunds',
  'research_datasets',
  'research_studies',
  'service_catalogue',
  'specimens',
  'staff_attendance',
  'staff_leave_requests',
  'staff_shifts',
  'stock_movements',
  'storage_documents',
  'storage_quotas',
  'supplier_catalog_items',
  'suppliers',
  'surgical_cases',
  'telemedicine_messages',
  'telemedicine_sessions',
  'triage_assessments',
  'vital_signs',
  'wards',
] as const;

let rlsSynced = false;

export async function ensureTenantRlsPolicies(): Promise<void> {
  if (rlsSynced) return;
  try {
    const rlsRes = await db.execute(sql`
      SELECT
        t.tablename,
        t.tableowner,
        current_user AS current_db_user,
        t.rowsecurity,
        c.relforcerowsecurity,
        p.policyname
      FROM pg_tables t
      JOIN pg_class c
        ON c.relname = t.tablename
       AND c.relnamespace = (SELECT oid FROM pg_namespace WHERE nspname = 'public')
      LEFT JOIN pg_policies p
        ON p.tablename = t.tablename
       AND p.schemaname = 'public'
       AND p.policyname = 'tenant_isolation_policy'
      WHERE t.schemaname = 'public'
    `);
    const existing = new Map<
      string,
      {
        tableowner: string;
        currentDbUser: string;
        rowsecurity: boolean;
        forcerowsecurity: boolean;
        policyname: string | null;
      }
    >();
    for (const row of rlsRes.rows as any[]) {
      existing.set(String(row.tablename), {
        tableowner: String(row.tableowner ?? ''),
        currentDbUser: String(row.current_db_user ?? ''),
        rowsecurity: row.rowsecurity === true || row.rowsecurity === 'true',
        forcerowsecurity: row.relforcerowsecurity === true || row.relforcerowsecurity === 'true',
        policyname: row.policyname ? String(row.policyname) : null,
      });
    }

    const pendingOwnerSync: string[] = [];

    for (const tbl of TENANT_SCOPED_TABLES) {
      const entry = existing.get(tbl);
      if (!entry) continue;

      const needsEnable = !entry.rowsecurity;
      const needsForce = !entry.forcerowsecurity;
      const needsPolicy = entry.policyname !== 'tenant_isolation_policy';

      if (!needsEnable && !needsForce && !needsPolicy) {
        continue;
      }

      if (entry.tableowner !== entry.currentDbUser) {
        pendingOwnerSync.push(tbl);
        continue;
      }

      if (needsEnable) {
        await db.execute(sql.raw(`ALTER TABLE "${tbl}" ENABLE ROW LEVEL SECURITY`));
      }
      if (needsForce) {
        await db.execute(sql.raw(`ALTER TABLE "${tbl}" FORCE ROW LEVEL SECURITY`));
      }
      if (needsPolicy) {
        await db.execute(
          sql.raw(
            `CREATE POLICY "tenant_isolation_policy" ON "${tbl}" ` +
              `USING (current_setting('app.is_super_admin', true) = 'true' OR facility_id = NULLIF(current_setting('app.current_facility_id', true), '')::integer) ` +
              `WITH CHECK (current_setting('app.is_super_admin', true) = 'true' OR facility_id = NULLIF(current_setting('app.current_facility_id', true), '')::integer)`,
          ),
        );
      }
    }

    if (pendingOwnerSync.length > 0) {
      console.warn(
        `RLS policy sync requires table owner privileges for: ${pendingOwnerSync.join(', ')}`,
      );
    }

    rlsSynced = true;
  } catch (err) {
    console.warn('RLS policy sync skipped:', err);
  }
}
