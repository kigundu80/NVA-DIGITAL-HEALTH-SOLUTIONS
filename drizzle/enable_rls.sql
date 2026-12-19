-- NVA Digital Health Solutions — Multi-Tenant PostgreSQL Row-Level Security (RLS) Policy Script
-- Run as the table owner (e.g., ai_studio_admin) after any schema push (`drizzle-kit push`)
-- because Drizzle Kit drops custom RLS policies not declared inside Drizzle table definitions.

DO $$
DECLARE
  tbl text;
  tables text[] := ARRAY[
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
    'wards'
  ];
BEGIN
  FOREACH tbl IN ARRAY tables LOOP
    EXECUTE format('ALTER TABLE public.%I ENABLE ROW LEVEL SECURITY', tbl);
    EXECUTE format('ALTER TABLE public.%I FORCE ROW LEVEL SECURITY', tbl);
    EXECUTE format('DROP POLICY IF EXISTS "tenant_isolation_policy" ON public.%I', tbl);
    EXECUTE format(
      'CREATE POLICY "tenant_isolation_policy" ON public.%I ' ||
      'USING (current_setting(''app.is_super_admin'', true) = ''true'' OR facility_id = NULLIF(current_setting(''app.current_facility_id'', true), '''')::integer) ' ||
      'WITH CHECK (current_setting(''app.is_super_admin'', true) = ''true'' OR facility_id = NULLIF(current_setting(''app.current_facility_id'', true), '''')::integer)',
      tbl
    );
  END LOOP;
END $$;
