import {
  bigint,
  boolean,
  index,
  integer,
  numeric,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

// ─── 1. Commercial Platform, Organisations & Multi-Tenancy ─────────────────

export const subscriptionPackages = pgTable('subscription_packages', {
  id: serial('id').primaryKey(),
  code: text('code').notNull().unique(), // basic | professional | enterprise | custom
  name: text('name').notNull(),
  description: text('description').notNull(),
  monthlyPriceUgx: integer('monthly_price_ugx').notNull().default(0),
  annualPriceUgx: integer('annual_price_ugx').notNull().default(0),
  maxUsers: integer('max_users').notNull().default(25),
  maxFacilities: integer('max_facilities').notNull().default(1),
  enabledModulesJson: text('enabled_modules_json').notNull(), // JSON array of module keys
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const organisations = pgTable('organisations', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  registrationNumber: text('registration_number'),
  email: text('email').notNull(),
  phone: text('phone'),
  country: text('country').notNull().default('Uganda'),
  status: text('status').notNull().default('active'), // active | pending | suspended
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const facilities = pgTable(
  'facilities',
  {
    id: serial('id').primaryKey(),
    organisationId: integer('organisation_id')
      .references(() => organisations.id)
      .notNull(),
    name: text('name').notNull(),
    facilityCode: text('facility_code').notNull().unique(),
    facilityType: text('facility_type').notNull().default('Hospital'), // Hospital | Clinic | Medical Centre
    address: text('address'),
    phone: text('phone'),
    email: text('email'),
    currency: text('currency').notNull().default('UGX'),
    status: text('status').notNull().default('active'), // active | pending | suspended
    subscriptionPackageId: integer('subscription_package_id').references(
      () => subscriptionPackages.id,
    ),
    subscriptionStatus: text('subscription_status').notNull().default('active'), // active | trial | expired | suspended
    subscriptionStartsAt: timestamp('subscription_starts_at').defaultNow(),
    subscriptionEndsAt: timestamp('subscription_ends_at'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('facilities_org_idx').on(table.organisationId)],
);

export const subscriptions = pgTable('subscriptions', {
  id: serial('id').primaryKey(),
  organisationId: integer('organisation_id')
    .references(() => organisations.id)
    .notNull(),
  facilityId: integer('facility_id')
    .references(() => facilities.id)
    .notNull(),
  packageId: integer('package_id')
    .references(() => subscriptionPackages.id)
    .notNull(),
  billingCycle: text('billing_cycle').notNull().default('monthly'), // monthly | annual | custom
  amountUgx: integer('amount_ugx').notNull().default(0),
  status: text('status').notNull().default('active'), // active | expired | cancelled | pending
  startsAt: timestamp('starts_at').defaultNow().notNull(),
  endsAt: timestamp('ends_at').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const departments = pgTable(
  'departments',
  {
    id: serial('id').primaryKey(),
    facilityId: integer('facility_id')
      .references(() => facilities.id)
      .notNull(),
    name: text('name').notNull(),
    code: text('code').notNull(),
    headName: text('head_name'),
    operatingHours: text('operating_hours').default('08:00 - 17:00'),
    status: text('status').notNull().default('active'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('departments_facility_idx').on(table.facilityId)],
);

// ─── 2. Users, Roles, Onboarding & Governance ──────────────────────────────

export const users = pgTable(
  'users',
  {
    id: serial('id').primaryKey(),
    uid: text('uid').notNull().unique(), // Firebase Auth UID
    email: text('email').notNull(),
    fullName: text('full_name').notNull(),
    phone: text('phone'),
    facilityId: integer('facility_id').references(() => facilities.id),
    departmentId: integer('department_id').references(() => departments.id),
    role: text('role').notNull().default('patient'),
    customPermissionsJson: text('custom_permissions_json'), // Optional overrides per facility user
    isActive: boolean('is_active').notNull().default(true),
    mfaEnabled: boolean('mfa_enabled').notNull().default(false),
    lastLoginAt: timestamp('last_login_at'),
    failedLoginCount: integer('failed_login_count').notNull().default(0),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    index('users_facility_idx').on(table.facilityId),
    index('users_email_idx').on(table.email),
  ],
);

export const staffInvitations = pgTable('staff_invitations', {
  id: serial('id').primaryKey(),
  facilityId: integer('facility_id')
    .references(() => facilities.id)
    .notNull(),
  email: text('email').notNull(),
  fullName: text('full_name').notNull(),
  role: text('role').notNull(),
  departmentId: integer('department_id').references(() => departments.id),
  invitedByUserId: integer('invited_by_user_id').references(() => users.id),
  status: text('status').notNull().default('pending'), // pending | accepted | revoked
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const supportRequests = pgTable('support_requests', {
  id: serial('id').primaryKey(),
  facilityId: integer('facility_id')
    .references(() => facilities.id)
    .notNull(),
  requestedByUserId: integer('requested_by_user_id').references(() => users.id),
  subject: text('subject').notNull(),
  description: text('description').notNull(),
  priority: text('priority').notNull().default('normal'), // low | normal | high | urgent
  status: text('status').notNull().default('open'), // open | access_granted | resolved
  accessExpiresAt: timestamp('access_expires_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const auditLogs = pgTable(
  'audit_logs',
  {
    id: serial('id').primaryKey(),
    facilityId: integer('facility_id').references(() => facilities.id),
    actorUserId: integer('actor_user_id').references(() => users.id),
    actorEmail: text('actor_email').notNull(),
    actorRole: text('actor_role').notNull(),
    action: text('action').notNull(),
    resourceType: text('resource_type').notNull(),
    resourceId: text('resource_id'),
    details: text('details'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('audit_facility_idx').on(table.facilityId)],
);

export const systemConfigurations = pgTable('system_configurations', {
  id: serial('id').primaryKey(),
  facilityId: integer('facility_id').references(() => facilities.id),
  configKey: text('config_key').notNull(),
  configValue: text('config_value').notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

// ─── 3. Hospital & Clinic Management (HMS) ─────────────────────────────────

export const patients = pgTable(
  'patients',
  {
    id: serial('id').primaryKey(),
    facilityId: integer('facility_id')
      .references(() => facilities.id)
      .notNull(),
    mrn: text('mrn').notNull(), // Unique facility patient ID e.g. NVA-KMP-0001
    fullName: text('full_name').notNull(),
    dateOfBirth: text('date_of_birth').notNull(), // YYYY-MM-DD
    gender: text('gender').notNull(), // Male | Female | Other
    phone: text('phone').notNull(),
    email: text('email'),
    address: text('address'),
    emergencyContactName: text('emergency_contact_name'),
    emergencyContactPhone: text('emergency_contact_phone'),
    nextOfKin: text('next_of_kin'),
    nationalId: text('national_id'),
    medicalAlerts: text('medical_alerts'),
    status: text('status').notNull().default('active'), // active | admitted | inactive
    portalUserUid: text('portal_user_uid'),
    registeredAt: timestamp('registered_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('patients_facility_mrn_uidx').on(table.facilityId, table.mrn),
    index('patients_facility_name_idx').on(table.facilityId, table.fullName),
  ],
);

export const appointments = pgTable(
  'appointments',
  {
    id: serial('id').primaryKey(),
    facilityId: integer('facility_id')
      .references(() => facilities.id)
      .notNull(),
    patientId: integer('patient_id')
      .references(() => patients.id)
      .notNull(),
    departmentId: integer('department_id').references(() => departments.id),
    doctorUserId: integer('doctor_user_id').references(() => users.id),
    appointmentDate: text('appointment_date').notNull(), // YYYY-MM-DD
    timeSlot: text('time_slot').notNull(),
    appointmentType: text('appointment_type').notNull().default('Outpatient'), // Outpatient | Follow-up | Telemedicine
    reason: text('reason').notNull(),
    status: text('status').notNull().default('scheduled'), // scheduled | checked_in | waiting | in_consultation | completed | cancelled
    notes: text('notes'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('appointments_facility_date_idx').on(table.facilityId, table.appointmentDate)],
);

export const wards = pgTable('wards', {
  id: serial('id').primaryKey(),
  facilityId: integer('facility_id')
    .references(() => facilities.id)
    .notNull(),
  departmentId: integer('department_id').references(() => departments.id),
  name: text('name').notNull(),
  wardType: text('ward_type').notNull().default('General'), // General | Maternity | ICU | Pediatric | Surgical
  capacity: integer('capacity').notNull().default(10),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const beds = pgTable('beds', {
  id: serial('id').primaryKey(),
  facilityId: integer('facility_id')
    .references(() => facilities.id)
    .notNull(),
  wardId: integer('ward_id')
    .references(() => wards.id)
    .notNull(),
  bedNumber: text('bed_number').notNull(),
  status: text('status').notNull().default('available'), // available | occupied | maintenance
});

export const admissions = pgTable(
  'admissions',
  {
    id: serial('id').primaryKey(),
    facilityId: integer('facility_id')
      .references(() => facilities.id)
      .notNull(),
    patientId: integer('patient_id')
      .references(() => patients.id)
      .notNull(),
    wardId: integer('ward_id')
      .references(() => wards.id)
      .notNull(),
    bedId: integer('bed_id')
      .references(() => beds.id)
      .notNull(),
    admittingDoctorId: integer('admitting_doctor_id').references(() => users.id),
    admissionDate: timestamp('admission_date').defaultNow().notNull(),
    dischargeDate: timestamp('discharge_date'),
    reason: text('reason').notNull(),
    dischargeSummary: text('discharge_summary'),
    status: text('status').notNull().default('admitted'), // admitted | transferred | discharged
  },
  (table) => [index('admissions_facility_idx').on(table.facilityId)],
);

// ─── 4. Electronic Health Records (EHR) ────────────────────────────────────

export const clinicalEncounters = pgTable(
  'clinical_encounters',
  {
    id: serial('id').primaryKey(),
    facilityId: integer('facility_id')
      .references(() => facilities.id)
      .notNull(),
    patientId: integer('patient_id')
      .references(() => patients.id)
      .notNull(),
    appointmentId: integer('appointment_id').references(() => appointments.id),
    doctorUserId: integer('doctor_user_id')
      .references(() => users.id)
      .notNull(),
    chiefComplaint: text('chief_complaint').notNull(),
    examinationFindings: text('examination_findings'),
    assessment: text('assessment'),
    treatmentPlan: text('treatment_plan'),
    followUpDate: text('follow_up_date'),
    status: text('status').notNull().default('draft'), // draft | signed | finalised
    signedByUserId: integer('signed_by_user_id').references(() => users.id),
    signedAt: timestamp('signed_at'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('encounters_facility_patient_idx').on(table.facilityId, table.patientId)],
);

export const clinicalAmendments = pgTable('clinical_amendments', {
  id: serial('id').primaryKey(),
  facilityId: integer('facility_id')
    .references(() => facilities.id)
    .notNull(),
  encounterId: integer('encounter_id')
    .references(() => clinicalEncounters.id)
    .notNull(),
  authorUserId: integer('author_user_id')
    .references(() => users.id)
    .notNull(),
  reason: text('reason').notNull(),
  amendmentNote: text('amendment_note').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const vitalSigns = pgTable('vital_signs', {
  id: serial('id').primaryKey(),
  facilityId: integer('facility_id')
    .references(() => facilities.id)
    .notNull(),
    patientId: integer('patient_id')
    .references(() => patients.id)
    .notNull(),
  encounterId: integer('encounter_id').references(() => clinicalEncounters.id),
  recordedByUserId: integer('recorded_by_user_id').references(() => users.id),
  temperatureC: numeric('temperature_c', { precision: 4, scale: 1 }),
  bpSystolic: integer('bp_systolic'),
  bpDiastolic: integer('bp_diastolic'),
  heartRateBpm: integer('heart_rate_bpm'),
  respiratoryRate: integer('respiratory_rate'),
  spo2Percent: integer('spo2_percent'),
  weightKg: numeric('weight_kg', { precision: 5, scale: 1 }),
  recordedAt: timestamp('recorded_at').defaultNow().notNull(),
});

export const diagnoses = pgTable('diagnoses', {
  id: serial('id').primaryKey(),
  facilityId: integer('facility_id')
    .references(() => facilities.id)
    .notNull(),
  encounterId: integer('encounter_id')
    .references(() => clinicalEncounters.id)
    .notNull(),
  patientId: integer('patient_id')
    .references(() => patients.id)
    .notNull(),
  icdCode: text('icd_code'),
  description: text('description').notNull(),
  diagnosisType: text('diagnosis_type').notNull().default('Primary'), // Primary | Differential | Chronic
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const allergies = pgTable('allergies', {
  id: serial('id').primaryKey(),
  facilityId: integer('facility_id')
    .references(() => facilities.id)
    .notNull(),
  patientId: integer('patient_id')
    .references(() => patients.id)
    .notNull(),
  allergen: text('allergen').notNull(),
  reaction: text('reaction').notNull(),
  severity: text('severity').notNull().default('Moderate'), // Mild | Moderate | Severe
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// ─── 5. Pharmacy Management System ─────────────────────────────────────────

export const suppliers = pgTable('suppliers', {
  id: serial('id').primaryKey(),
  facilityId: integer('facility_id')
    .references(() => facilities.id)
    .notNull(),
  name: text('name').notNull(),
  contactPerson: text('contact_person'),
  phone: text('phone'),
  email: text('email'),
  address: text('address'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const medicines = pgTable(
  'medicines',
  {
    id: serial('id').primaryKey(),
    facilityId: integer('facility_id')
      .references(() => facilities.id)
      .notNull(),
    name: text('name').notNull(),
    genericName: text('generic_name').notNull(),
    brandName: text('brand_name'),
    category: text('category').notNull(),
    strength: text('strength').notNull(),
    dosageForm: text('dosage_form').notNull(),
    manufacturer: text('manufacturer'),
    reorderLevel: integer('reorder_level').notNull().default(20),
    storageLocation: text('storage_location'),
    sellingPriceUgx: integer('selling_price_ugx').notNull().default(0),
    isActive: boolean('is_active').notNull().default(true),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('medicines_facility_idx').on(table.facilityId)],
);

export const medicineBatches = pgTable(
  'medicine_batches',
  {
    id: serial('id').primaryKey(),
    facilityId: integer('facility_id')
      .references(() => facilities.id)
      .notNull(),
    medicineId: integer('medicine_id')
      .references(() => medicines.id)
      .notNull(),
    supplierId: integer('supplier_id').references(() => suppliers.id),
    batchNumber: text('batch_number').notNull(),
    expiryDate: text('expiry_date').notNull(), // YYYY-MM-DD
    quantityOnHand: integer('quantity_on_hand').notNull().default(0),
    purchasePriceUgx: integer('purchase_price_ugx').notNull().default(0),
    sellingPriceUgx: integer('selling_price_ugx').notNull().default(0),
    receivedAt: timestamp('received_at').defaultNow().notNull(),
  },
  (table) => [index('batches_facility_med_idx').on(table.facilityId, table.medicineId)],
);

export const stockMovements = pgTable('stock_movements', {
  id: serial('id').primaryKey(),
  facilityId: integer('facility_id')
    .references(() => facilities.id)
    .notNull(),
  medicineId: integer('medicine_id')
    .references(() => medicines.id)
    .notNull(),
  batchId: integer('batch_id').references(() => medicineBatches.id),
  movementType: text('movement_type').notNull(), // goods_received | dispense | adjustment | return | transfer
  quantityDelta: integer('quantity_delta').notNull(),
  referenceType: text('reference_type'),
  referenceId: integer('reference_id'),
  performedByUserId: integer('performed_by_user_id').references(() => users.id),
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const prescriptions = pgTable(
  'prescriptions',
  {
    id: serial('id').primaryKey(),
    facilityId: integer('facility_id')
      .references(() => facilities.id)
      .notNull(),
    encounterId: integer('encounter_id').references(() => clinicalEncounters.id),
    patientId: integer('patient_id')
      .references(() => patients.id)
      .notNull(),
    doctorUserId: integer('doctor_user_id')
      .references(() => users.id)
      .notNull(),
    medicineId: integer('medicine_id')
      .references(() => medicines.id)
      .notNull(),
    dosage: text('dosage').notNull(),
    frequency: text('frequency').notNull(),
    durationDays: integer('duration_days').notNull().default(5),
    quantityPrescribed: integer('quantity_prescribed').notNull(),
    quantityDispensed: integer('quantity_dispensed').notNull().default(0),
    instructions: text('instructions'),
    status: text('status').notNull().default('pending'), // pending | partially_dispensed | dispensed | cancelled
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('prescriptions_facility_status_idx').on(table.facilityId, table.status)],
);

// ─── 6. Laboratory Information Management System (LIMS) ────────────────────

export const labTests = pgTable('lab_tests', {
  id: serial('id').primaryKey(),
  facilityId: integer('facility_id')
    .references(() => facilities.id)
    .notNull(),
  code: text('code').notNull(),
  name: text('name').notNull(),
  category: text('category').notNull(), // Hematology | Biochemistry | Microbiology | Parasitology
  sampleType: text('sample_type').notNull(), // Whole Blood | Serum | Urine | Stool | Swab
  referenceRange: text('reference_range').notNull(),
  unit: text('unit').notNull(),
  priceUgx: integer('price_ugx').notNull().default(0),
  isActive: boolean('is_active').notNull().default(true),
});

export const labOrders = pgTable(
  'lab_orders',
  {
    id: serial('id').primaryKey(),
    facilityId: integer('facility_id')
      .references(() => facilities.id)
      .notNull(),
    patientId: integer('patient_id')
      .references(() => patients.id)
      .notNull(),
    encounterId: integer('encounter_id').references(() => clinicalEncounters.id),
    orderedByUserId: integer('ordered_by_user_id')
      .references(() => users.id)
      .notNull(),
    labTestId: integer('lab_test_id')
      .references(() => labTests.id)
      .notNull(),
    priority: text('priority').notNull().default('Routine'), // Routine | Urgent | STAT
    clinicalNotes: text('clinical_notes'),
    status: text('status').notNull().default('ordered'), // ordered | sample_collected | processing | awaiting_verification | verified | cancelled
    orderedAt: timestamp('ordered_at').defaultNow().notNull(),
  },
  (table) => [index('lab_orders_facility_status_idx').on(table.facilityId, table.status)],
);

export const specimens = pgTable('specimens', {
  id: serial('id').primaryKey(),
  facilityId: integer('facility_id')
    .references(() => facilities.id)
    .notNull(),
  labOrderId: integer('lab_order_id')
    .references(() => labOrders.id)
    .notNull(),
  specimenBarcode: text('specimen_barcode').notNull().unique(),
  collectedByUserId: integer('collected_by_user_id').references(() => users.id),
  collectedAt: timestamp('collected_at').defaultNow().notNull(),
  condition: text('condition').notNull().default('Acceptable'),
});

export const labResults = pgTable('lab_results', {
  id: serial('id').primaryKey(),
  facilityId: integer('facility_id')
    .references(() => facilities.id)
    .notNull(),
  labOrderId: integer('lab_order_id')
    .references(() => labOrders.id)
    .notNull(),
  resultValue: text('result_value').notNull(),
  interpretation: text('interpretation'),
  flag: text('flag').notNull().default('normal'), // normal | abnormal | critical
  enteredByUserId: integer('entered_by_user_id').references(() => users.id),
  enteredAt: timestamp('entered_at').defaultNow().notNull(),
  verifiedByUserId: integer('verified_by_user_id').references(() => users.id),
  verifiedAt: timestamp('verified_at'),
  remarks: text('remarks'),
});

// ─── 7. Billing, Accounting & Financial Management ─────────────────────────

export const serviceCatalogue = pgTable('service_catalogue', {
  id: serial('id').primaryKey(),
  facilityId: integer('facility_id')
    .references(() => facilities.id)
    .notNull(),
  code: text('code').notNull(),
  name: text('name').notNull(),
  category: text('category').notNull(), // Consultation | Procedure | Laboratory | Pharmacy | Imaging | Admission
  priceUgx: integer('price_ugx').notNull().default(0),
  isActive: boolean('is_active').notNull().default(true),
});

export const invoices = pgTable(
  'invoices',
  {
    id: serial('id').primaryKey(),
    facilityId: integer('facility_id')
      .references(() => facilities.id)
      .notNull(),
    patientId: integer('patient_id')
      .references(() => patients.id)
      .notNull(),
    invoiceNumber: text('invoice_number').notNull().unique(),
    totalAmountUgx: integer('total_amount_ugx').notNull().default(0),
    paidAmountUgx: integer('paid_amount_ugx').notNull().default(0),
    balanceUgx: integer('balance_ugx').notNull().default(0),
    status: text('status').notNull().default('unpaid'), // unpaid | partial | paid | refunded
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('invoices_facility_patient_idx').on(table.facilityId, table.patientId)],
);

export const invoiceItems = pgTable('invoice_items', {
  id: serial('id').primaryKey(),
  facilityId: integer('facility_id')
    .references(() => facilities.id)
    .notNull(),
  invoiceId: integer('invoice_id')
    .references(() => invoices.id)
    .notNull(),
  description: text('description').notNull(),
  category: text('category').notNull(),
  quantity: integer('quantity').notNull().default(1),
  unitPriceUgx: integer('unit_price_ugx').notNull(),
  lineTotalUgx: integer('line_total_ugx').notNull(),
  referenceType: text('reference_type'),
  referenceId: integer('reference_id'),
});

export const payments = pgTable('payments', {
  id: serial('id').primaryKey(),
  facilityId: integer('facility_id')
    .references(() => facilities.id)
    .notNull(),
  invoiceId: integer('invoice_id')
    .references(() => invoices.id)
    .notNull(),
  receiptNumber: text('receipt_number').notNull().unique(),
  amountUgx: integer('amount_ugx').notNull(),
  paymentMethod: text('payment_method').notNull(), // Cash | Bank Transfer | MTN MoMo (Manual Ref) | Airtel Money (Manual Ref) | Insurance
  transactionRef: text('transaction_ref'),
  receivedByUserId: integer('received_by_user_id').references(() => users.id),
  paidAt: timestamp('paid_at').defaultNow().notNull(),
});

// ─── 8. Phase 6 Foundations: Radiology, Insurance, Telemedicine, Notifications

export const imagingRequests = pgTable('imaging_requests', {
  id: serial('id').primaryKey(),
  facilityId: integer('facility_id')
    .references(() => facilities.id)
    .notNull(),
  patientId: integer('patient_id')
    .references(() => patients.id)
    .notNull(),
  encounterId: integer('encounter_id').references(() => clinicalEncounters.id),
  requestedByUserId: integer('requested_by_user_id').references(() => users.id),
  modality: text('modality').notNull(), // X-Ray | Ultrasound | CT | MRI
  bodyPart: text('body_part').notNull(),
  clinicalIndication: text('clinical_indication').notNull(),
  scheduledAt: text('scheduled_at'),
  status: text('status').notNull().default('requested'), // requested | scheduled | completed | reported
  radiologistReport: text('radiologist_report'),
  pacsReferenceId: text('pacs_reference_id'),
  reportedByUserId: integer('reported_by_user_id').references(() => users.id),
  reportedAt: timestamp('reported_at'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const insuranceProviders = pgTable('insurance_providers', {
  id: serial('id').primaryKey(),
  facilityId: integer('facility_id')
    .references(() => facilities.id)
    .notNull(),
  name: text('name').notNull(),
  code: text('code').notNull(),
  contactEmail: text('contact_email'),
  contactPhone: text('contact_phone'),
  status: text('status').notNull().default('active'),
});

export const insurancePolicies = pgTable('insurance_policies', {
  id: serial('id').primaryKey(),
  facilityId: integer('facility_id')
    .references(() => facilities.id)
    .notNull(),
  patientId: integer('patient_id')
    .references(() => patients.id)
    .notNull(),
  providerId: integer('provider_id')
    .references(() => insuranceProviders.id)
    .notNull(),
  memberNumber: text('member_number').notNull(),
  coveragePercent: integer('coverage_percent').notNull().default(80),
  validUntil: text('valid_until').notNull(),
  status: text('status').notNull().default('active'),
});

export const insuranceClaims = pgTable('insurance_claims', {
  id: serial('id').primaryKey(),
  facilityId: integer('facility_id')
    .references(() => facilities.id)
    .notNull(),
  invoiceId: integer('invoice_id')
    .references(() => invoices.id)
    .notNull(),
  policyId: integer('policy_id')
    .references(() => insurancePolicies.id)
    .notNull(),
  claimNumber: text('claim_number').notNull().unique(),
  claimedAmountUgx: integer('claimed_amount_ugx').notNull(),
  approvedAmountUgx: integer('approved_amount_ugx').notNull().default(0),
  status: text('status').notNull().default('draft'), // draft | submitted | approved | rejected | reimbursed
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const telemedicineSessions = pgTable('telemedicine_sessions', {
  id: serial('id').primaryKey(),
  facilityId: integer('facility_id')
    .references(() => facilities.id)
    .notNull(),
  appointmentId: integer('appointment_id').references(() => appointments.id),
  patientId: integer('patient_id')
    .references(() => patients.id)
    .notNull(),
  doctorUserId: integer('doctor_user_id')
    .references(() => users.id)
    .notNull(),
  scheduledAt: text('scheduled_at').notNull(),
  status: text('status').notNull().default('scheduled'), // scheduled | awaiting_provider | completed | cancelled
  sessionNotes: text('session_notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const notifications = pgTable(
  'notifications',
  {
    id: serial('id').primaryKey(),
    facilityId: integer('facility_id').references(() => facilities.id),
    userId: integer('user_id').references(() => users.id),
    patientId: integer('patient_id').references(() => patients.id),
    category: text('category').notNull(), // appointment | lab_result | pharmacy | billing | subscription | system
    title: text('title').notNull(),
    message: text('message').notNull(),
    channel: text('channel').notNull().default('in_app'), // in_app | email_queued | sms_queued
    isRead: boolean('is_read').notNull().default(false),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('notifications_facility_idx').on(table.facilityId)],
);

// ─── 9. Procurement, Lab QC, Refunds & Secure Telemedicine Messaging ───────

export const purchaseOrders = pgTable('purchase_orders', {
  id: serial('id').primaryKey(),
  facilityId: integer('facility_id')
    .references(() => facilities.id)
    .notNull(),
  supplierId: integer('supplier_id')
    .references(() => suppliers.id)
    .notNull(),
  poNumber: text('po_number').notNull().unique(),
  status: text('status').notNull().default('ordered'), // draft | ordered | received | cancelled
  totalAmountUgx: integer('total_amount_ugx').notNull().default(0),
  orderedByUserId: integer('ordered_by_user_id').references(() => users.id),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const purchaseOrderItems = pgTable('purchase_order_items', {
  id: serial('id').primaryKey(),
  facilityId: integer('facility_id')
    .references(() => facilities.id)
    .notNull(),
  purchaseOrderId: integer('purchase_order_id')
    .references(() => purchaseOrders.id)
    .notNull(),
  medicineId: integer('medicine_id')
    .references(() => medicines.id)
    .notNull(),
  quantityOrdered: integer('quantity_ordered').notNull(),
  unitCostUgx: integer('unit_cost_ugx').notNull().default(0),
  quantityReceived: integer('quantity_received').notNull().default(0),
});

export const labQcRecords = pgTable('lab_qc_records', {
  id: serial('id').primaryKey(),
  facilityId: integer('facility_id')
    .references(() => facilities.id)
    .notNull(),
  analyzerName: text('analyzer_name').notNull(),
  testCategory: text('test_category').notNull(),
  controlLevel: text('control_level').notNull(), // Normal Control | High Control | Low Control
  measuredValue: text('measured_value').notNull(),
  expectedRange: text('expected_range').notNull(),
  status: text('status').notNull().default('pass'), // pass | fail
  performedByUserId: integer('performed_by_user_id').references(() => users.id),
  recordedAt: timestamp('recorded_at').defaultNow().notNull(),
});

export const refunds = pgTable('refunds', {
  id: serial('id').primaryKey(),
  facilityId: integer('facility_id')
    .references(() => facilities.id)
    .notNull(),
  invoiceId: integer('invoice_id')
    .references(() => invoices.id)
    .notNull(),
  paymentId: integer('payment_id').references(() => payments.id),
  amountUgx: integer('amount_ugx').notNull(),
  reason: text('reason').notNull(),
  status: text('status').notNull().default('pending'), // pending | approved | rejected
  requestedByUserId: integer('requested_by_user_id').references(() => users.id),
  approvedByUserId: integer('approved_by_user_id').references(() => users.id),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const telemedicineMessages = pgTable('telemedicine_messages', {
  id: serial('id').primaryKey(),
  facilityId: integer('facility_id')
    .references(() => facilities.id)
    .notNull(),
  sessionId: integer('session_id')
    .references(() => telemedicineSessions.id)
    .notNull(),
  senderUserId: integer('sender_user_id').references(() => users.id),
  senderName: text('sender_name').notNull(),
  senderRole: text('sender_role').notNull(),
  messageBody: text('message_body').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// ─── 10. Customizable Client Facility Websites & Public Inquiries ───────────

export const facilityWebsites = pgTable(
  'facility_websites',
  {
    id: serial('id').primaryKey(),
    facilityId: integer('facility_id')
      .references(() => facilities.id)
      .notNull()
      .unique(),
    slug: text('slug').notNull().unique(),
    isPublished: boolean('is_published').notNull().default(true),
    themePreset: text('theme_preset').notNull().default('emerald_trust'),
    primaryColor: text('primary_color').notNull().default('#123F30'),
    accentColor: text('accent_color').notNull().default('#398653'),
    tagline: text('tagline').notNull(),
    heroTitle: text('hero_title').notNull(),
    heroSubtitle: text('hero_subtitle').notNull(),
    aboutTitle: text('about_title').notNull(),
    aboutText: text('about_text').notNull(),
    missionStatement: text('mission_statement').notNull().default('Delivering safe, timely, and patient-centered care powered by connected clinical records.'),
    servicesJson: text('services_json').notNull(),
    highlightsJson: text('highlights_json').notNull(),
    doctorsJson: text('doctors_json').notNull(),
    testimonialsJson: text('testimonials_json').notNull().default('[]'),
    announcementText: text('announcement_text'),
    openingHours: text('opening_hours').notNull(),
    emergencyPhone: text('emergency_phone').notNull(),
    contactEmail: text('contact_email').notNull(),
    address: text('address').notNull(),
    directionsNote: text('directions_note').notNull().default('Walk-in triage & dedicated patient parking available at main reception.'),
    showAppointmentForm: boolean('show_appointment_form').notNull().default(true),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('facility_websites_slug_idx').on(table.slug)],
);

export const publicBookings = pgTable(
  'public_bookings',
  {
    id: serial('id').primaryKey(),
    facilityId: integer('facility_id')
      .references(() => facilities.id)
      .notNull(),
    fullName: text('full_name').notNull(),
    phone: text('phone').notNull(),
    email: text('email'),
    departmentName: text('department_name').notNull(),
    preferredDate: text('preferred_date').notNull(),
    notes: text('notes'),
    status: text('status').notNull().default('pending'), // pending | contacted | scheduled | archived
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('public_bookings_facility_idx').on(table.facilityId)],
);

export const publicContactInquiries = pgTable('public_contact_inquiries', {
  id: serial('id').primaryKey(),
  fullName: text('full_name').notNull(),
  organisation: text('organisation'),
  email: text('email').notNull(),
  phone: text('phone').notNull(),
  topic: text('topic').notNull(), // Demo Request | Implementation | Partnership | Technical Support
  message: text('message').notNull(),
  status: text('status').notNull().default('new'), // new | contacted | resolved
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

// ─── 11. End-of-Day Cashier Reconciliation & Mobile Money Settlement Tracking

export const cashierReconciliations = pgTable(
  'cashier_reconciliations',
  {
    id: serial('id').primaryKey(),
    facilityId: integer('facility_id')
      .references(() => facilities.id)
      .notNull(),
    shiftDate: text('shift_date').notNull(),
    cashierUserId: integer('cashier_user_id').references(() => users.id),
    cashierName: text('cashier_name').notNull(),
    expectedCashUgx: integer('expected_cash_ugx').notNull().default(0),
    countedCashUgx: integer('counted_cash_ugx').notNull().default(0),
    cashVarianceUgx: integer('cash_variance_ugx').notNull().default(0),
    expectedMtnMomoUgx: integer('expected_mtn_momo_ugx').notNull().default(0),
    settledMtnMomoUgx: integer('settled_mtn_momo_ugx').notNull().default(0),
    expectedAirtelMoneyUgx: integer('expected_airtel_money_ugx').notNull().default(0),
    settledAirtelMoneyUgx: integer('settled_airtel_money_ugx').notNull().default(0),
    bankTransferUgx: integer('bank_transfer_ugx').notNull().default(0),
    insuranceUgx: integer('insurance_ugx').notNull().default(0),
    approvedRefundsUgx: integer('approved_refunds_ugx').notNull().default(0),
    verifiedMomoRefsJson: text('verified_momo_refs_json').notNull().default('[]'),
    notes: text('notes'),
    status: text('status').notNull().default('closed'), // closed
    closedAt: timestamp('closed_at').defaultNow().notNull(),
  },
  (table) => [index('cashier_recon_facility_date_idx').on(table.facilityId, table.shiftDate)],
);

// ─── 12. NVA Ecosystem Portals: Partners & Suppliers, Research, Communities

export const partnerOrganisations = pgTable(
  'partner_organisations',
  {
    id: serial('id').primaryKey(),
    facilityId: integer('facility_id')
      .references(() => facilities.id)
      .notNull(),
    name: text('name').notNull(),
    partnerType: text('partner_type').notNull(), // Pharmaceutical Supplier | Medical Equipment | Diagnostic Partner | Insurance Partner | NGO & Logistics
    registrationNo: text('registration_no'),
    contactPerson: text('contact_person').notNull(),
    email: text('email').notNull(),
    phone: text('phone').notNull(),
    country: text('country').notNull().default('Uganda'),
    slaLeadDays: integer('sla_lead_days').notNull().default(3),
    paymentTerms: text('payment_terms').notNull().default('Net 30'),
    status: text('status').notNull().default('active'), // active | pending_review | suspended
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('partner_orgs_facility_idx').on(table.facilityId)],
);

export const supplierCatalogItems = pgTable(
  'supplier_catalog_items',
  {
    id: serial('id').primaryKey(),
    facilityId: integer('facility_id')
      .references(() => facilities.id)
      .notNull(),
    partnerId: integer('partner_id')
      .references(() => partnerOrganisations.id)
      .notNull(),
    itemCode: text('item_code').notNull(),
    itemName: text('item_name').notNull(),
    category: text('category').notNull(), // Pharmaceuticals | Lab Reagents | Consumables | Medical Devices | Cold Chain
    unit: text('unit').notNull().default('Pack'),
    unitPriceUgx: integer('unit_price_ugx').notNull().default(0),
    leadTimeDays: integer('lead_time_days').notNull().default(2),
    minOrderQty: integer('min_order_qty').notNull().default(1),
    inStock: boolean('in_stock').notNull().default(true),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('supplier_catalog_facility_idx').on(table.facilityId)],
);

export const partnerShipments = pgTable(
  'partner_shipments',
  {
    id: serial('id').primaryKey(),
    facilityId: integer('facility_id')
      .references(() => facilities.id)
      .notNull(),
    partnerId: integer('partner_id')
      .references(() => partnerOrganisations.id)
      .notNull(),
    purchaseOrderId: integer('purchase_order_id').references(() => purchaseOrders.id),
    trackingNumber: text('tracking_number').notNull(),
    itemsSummary: text('items_summary').notNull(),
    totalValueUgx: integer('total_value_ugx').notNull().default(0),
    dispatchDate: text('dispatch_date').notNull(),
    expectedDeliveryDate: text('expected_delivery_date').notNull(),
    deliveredAt: timestamp('delivered_at'),
    status: text('status').notNull().default('preparing'), // preparing | dispatched | in_transit | delivered | issue_reported
    notes: text('notes'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('partner_shipments_facility_idx').on(table.facilityId)],
);

export const partnerCollaborations = pgTable(
  'partner_collaborations',
  {
    id: serial('id').primaryKey(),
    facilityId: integer('facility_id')
      .references(() => facilities.id)
      .notNull(),
    partnerId: integer('partner_id')
      .references(() => partnerOrganisations.id)
      .notNull(),
    title: text('title').notNull(),
    category: text('category').notNull(), // Supply Contract | Cold-Chain SLA | Insurance Settlement | Co-Funded Campaign
    referenceAmountUgx: integer('reference_amount_ugx').notNull().default(0),
    dueDate: text('due_date'),
    status: text('status').notNull().default('active'), // active | pending_review | completed
    notes: text('notes'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('partner_collab_facility_idx').on(table.facilityId)],
);

export const researchStudies = pgTable(
  'research_studies',
  {
    id: serial('id').primaryKey(),
    facilityId: integer('facility_id')
      .references(() => facilities.id)
      .notNull(),
    studyCode: text('study_code').notNull(),
    title: text('title').notNull(),
    principalInvestigator: text('principal_investigator').notNull(),
    domain: text('domain').notNull(), // Infectious Disease | Maternal Health | Pharmacy Outcomes | Digital Health AI | Diagnostics
    ethicsApprovalNo: text('ethics_approval_no'),
    sampleSizeTarget: integer('sample_size_target').notNull().default(100),
    enrolledCount: integer('enrolled_count').notNull().default(0),
    status: text('status').notNull().default('active'), // draft | ethics_review | active | completed | published
    startDate: text('start_date').notNull(),
    endDate: text('end_date'),
    summary: text('summary').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('research_studies_facility_idx').on(table.facilityId)],
);

export const researchDatasets = pgTable(
  'research_datasets',
  {
    id: serial('id').primaryKey(),
    facilityId: integer('facility_id')
      .references(() => facilities.id)
      .notNull(),
    studyId: integer('study_id').references(() => researchStudies.id),
    title: text('title').notNull(),
    sourceModule: text('source_module').notNull(), // EHR Encounters | Laboratory LIMS | Pharmacy FEFO | Admissions
    anonymizationLevel: text('anonymization_level').notNull().default('Aggregate K-Anonymous'), // Aggregate K-Anonymous | De-Identified Cohort
    recordCount: integer('record_count').notNull().default(0),
    accessStatus: text('access_status').notNull().default('approved'), // pending | approved | exported
    requestedBy: text('requested_by').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('research_datasets_facility_idx').on(table.facilityId)],
);

export const innovationProposals = pgTable(
  'innovation_proposals',
  {
    id: serial('id').primaryKey(),
    facilityId: integer('facility_id')
      .references(() => facilities.id)
      .notNull(),
    title: text('title').notNull(),
    proposerName: text('proposer_name').notNull(),
    category: text('category').notNull(), // Clinical Decision Support | Telehealth | Point-of-Care Lab | Supply Chain Automation
    stage: text('stage').notNull().default('sandbox'), // ideation | sandbox | clinical_pilot | production
    impactScore: integer('impact_score').notNull().default(85),
    description: text('description').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('innovation_proposals_facility_idx').on(table.facilityId)],
);

export const communityPrograms = pgTable(
  'community_programs',
  {
    id: serial('id').primaryKey(),
    facilityId: integer('facility_id')
      .references(() => facilities.id)
      .notNull(),
    programCode: text('program_code').notNull(),
    title: text('title').notNull(),
    category: text('category').notNull(), // Immunization | Maternal & Child | Malaria Screening | NCD Prevention | Youth Wellness
    districtRegion: text('district_region').notNull(),
    coordinatorName: text('coordinator_name').notNull(),
    targetBeneficiaries: integer('target_beneficiaries').notNull().default(500),
    reachedBeneficiaries: integer('reached_beneficiaries').notNull().default(0),
    status: text('status').notNull().default('active'), // planned | active | completed
    startDate: text('start_date').notNull(),
    endDate: text('end_date'),
    summary: text('summary').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('community_programs_facility_idx').on(table.facilityId)],
);

export const communityOutreachEvents = pgTable(
  'community_outreach_events',
  {
    id: serial('id').primaryKey(),
    facilityId: integer('facility_id')
      .references(() => facilities.id)
      .notNull(),
    programId: integer('program_id')
      .references(() => communityPrograms.id)
      .notNull(),
    title: text('title').notNull(),
    location: text('location').notNull(),
    eventDate: text('event_date').notNull(),
    timeWindow: text('time_window').notNull().default('09:00 - 15:00'),
    leadChwName: text('lead_chw_name').notNull(),
    registeredAttendees: integer('registered_attendees').notNull().default(0),
    screenedCount: integer('screened_count').notNull().default(0),
    referralsGenerated: integer('referrals_generated').notNull().default(0),
    status: text('status').notNull().default('scheduled'), // scheduled | ongoing | completed
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('community_events_facility_idx').on(table.facilityId)],
);

export const communityReferrals = pgTable(
  'community_referrals',
  {
    id: serial('id').primaryKey(),
    facilityId: integer('facility_id')
      .references(() => facilities.id)
      .notNull(),
    programId: integer('program_id').references(() => communityPrograms.id),
    referralCode: text('referral_code').notNull(),
    villageParish: text('village_parish').notNull(),
    ageGroup: text('age_group').notNull(), // Child (0-12) | Youth (13-24) | Adult (25-59) | Senior (60+)
    urgency: text('urgency').notNull().default('Priority'), // Routine | Priority | Urgent
    chiefComplaint: text('chief_complaint').notNull(),
    chwName: text('chw_name').notNull(),
    status: text('status').notNull().default('pending_intake'), // pending_intake | booked | admitted | completed
    notes: text('notes'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('community_referrals_facility_idx').on(table.facilityId)],
);

// ─── 13. Document, Medical File & Backup Storage Registry ──────────────────

export const storageQuotas = pgTable(
  'storage_quotas',
  {
    id: serial('id').primaryKey(),
    facilityId: integer('facility_id')
      .references(() => facilities.id)
      .notNull()
      .unique(),
    storageProvider: text('storage_provider').notNull().default('firebase_storage'), // firebase_storage | s3_compatible | gcs
    bucketName: text('bucket_name').notNull(),
    quotaBytes: bigint('quota_bytes', { mode: 'number' }).notNull().default(107374182400), // 100 GiB default
    usedBytes: bigint('used_bytes', { mode: 'number' }).notNull().default(0),
    maxFileSizeBytes: bigint('max_file_size_bytes', { mode: 'number' }).notNull().default(52428800), // 50 MiB default
    retentionYears: integer('retention_years').notNull().default(7),
    encryptionStandard: text('encryption_standard').notNull().default('AES-256-GCM'),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('storage_quotas_facility_idx').on(table.facilityId)],
);

export const storageDocuments = pgTable(
  'storage_documents',
  {
    id: serial('id').primaryKey(),
    facilityId: integer('facility_id')
      .references(() => facilities.id)
      .notNull(),
    patientId: integer('patient_id').references(() => patients.id),
    uploadedByUserId: integer('uploaded_by_user_id').references(() => users.id),
    documentCode: text('document_code').notNull().unique(),
    title: text('title').notNull(),
    category: text('category').notNull(), // ehr_record | lab_report | imaging_dicom | prescription | consent_form | referral_letter | insurance_card | invoice_receipt | staff_credential | facility_media | backup_archive
    entityType: text('entity_type').notNull(), // patient | encounter | lab_order | imaging_request | surgery | invoice | user | facility | system
    entityId: integer('entity_id'),
    storageProvider: text('storage_provider').notNull().default('firebase_storage'),
    bucketName: text('bucket_name').notNull(),
    objectPath: text('object_path').notNull(),
    fileName: text('file_name').notNull(),
    mimeType: text('mime_type').notNull(),
    fileSizeBytes: bigint('file_size_bytes', { mode: 'number' }).notNull().default(0),
    checksumSha256: text('checksum_sha256'),
    accessLevel: text('access_level').notNull().default('clinical_restricted'), // public_media | facility_internal | clinical_restricted | patient_accessible
    isEncrypted: boolean('is_encrypted').notNull().default(true),
    retentionUntil: text('retention_until'), // YYYY-MM-DD
    status: text('status').notNull().default('active'), // active | archived | deleted
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    index('storage_docs_facility_cat_idx').on(table.facilityId, table.category),
    index('storage_docs_patient_idx').on(table.patientId),
  ],
);

export const backupLogs = pgTable(
  'backup_logs',
  {
    id: serial('id').primaryKey(),
    facilityId: integer('facility_id').references(() => facilities.id), // null = full platform backup
    backupCode: text('backup_code').notNull().unique(),
    backupType: text('backup_type').notNull().default('full_snapshot'), // full_snapshot | database_only | storage_media | incremental
    storageTarget: text('storage_target').notNull(),
    sizeBytes: bigint('size_bytes', { mode: 'number' }).notNull().default(0),
    checksumSha256: text('checksum_sha256'),
    retentionUntil: text('retention_until'),
    triggeredBy: text('triggered_by').notNull().default('automated_scheduler'),
    status: text('status').notNull().default('completed'), // running | completed | verified | failed
    notes: text('notes'),
    startedAt: timestamp('started_at').defaultNow().notNull(),
    completedAt: timestamp('completed_at'),
  },
  (table) => [index('backup_logs_facility_idx').on(table.facilityId)],
);

// ─── 14. Emergency, Triage & Ambulance Dispatch ────────────────────────────

export const triageAssessments = pgTable(
  'triage_assessments',
  {
    id: serial('id').primaryKey(),
    facilityId: integer('facility_id')
      .references(() => facilities.id)
      .notNull(),
    patientId: integer('patient_id')
      .references(() => patients.id)
      .notNull(),
    triagedByUserId: integer('triaged_by_user_id').references(() => users.id),
    arrivalMode: text('arrival_mode').notNull().default('walk_in'), // walk_in | ambulance | referral | wheelchair
    acuityLevel: integer('acuity_level').notNull().default(3), // 1 (Resuscitation) .. 5 (Non-urgent)
    triageColor: text('triage_color').notNull().default('yellow'), // red | orange | yellow | green | blue
    chiefComplaint: text('chief_complaint').notNull(),
    painScore: integer('pain_score').notNull().default(0), // 0..10
    gcsScore: integer('gcs_score').notNull().default(15), // 3..15
    temperatureC: numeric('temperature_c', { precision: 4, scale: 1 }),
    bpSystolic: integer('bp_systolic'),
    bpDiastolic: integer('bp_diastolic'),
    heartRateBpm: integer('heart_rate_bpm'),
    spo2Percent: integer('spo2_percent'),
    disposition: text('disposition').notNull().default('waiting_queue'), // waiting_queue | resuscitation | consultation | observation | admitted | referred
    notes: text('notes'),
    assessedAt: timestamp('assessed_at').defaultNow().notNull(),
  },
  (table) => [
    index('triage_facility_acuity_idx').on(table.facilityId, table.acuityLevel),
    index('triage_patient_idx').on(table.patientId),
  ],
);

export const ambulanceFleet = pgTable(
  'ambulance_fleet',
  {
    id: serial('id').primaryKey(),
    facilityId: integer('facility_id')
      .references(() => facilities.id)
      .notNull(),
    vehicleCode: text('vehicle_code').notNull(),
    plateNumber: text('plate_number').notNull().unique(),
    vehicleType: text('vehicle_type').notNull().default('ALS'), // BLS | ALS | Neonatal | Referral Van
    equipmentSummary: text('equipment_summary'),
    assignedDriverName: text('assigned_driver_name'),
    assignedParamedicName: text('assigned_paramedic_name'),
    lastKnownLocation: text('last_known_location'),
    status: text('status').notNull().default('available'), // available | dispatched | en_route | maintenance
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('ambulance_fleet_facility_idx').on(table.facilityId)],
);

export const ambulanceDispatches = pgTable(
  'ambulance_dispatches',
  {
    id: serial('id').primaryKey(),
    facilityId: integer('facility_id')
      .references(() => facilities.id)
      .notNull(),
    ambulanceId: integer('ambulance_id')
      .references(() => ambulanceFleet.id)
      .notNull(),
    patientId: integer('patient_id').references(() => patients.id),
    dispatchCode: text('dispatch_code').notNull().unique(),
    callerName: text('caller_name').notNull(),
    callerPhone: text('caller_phone').notNull(),
    pickupLocation: text('pickup_location').notNull(),
    destinationLocation: text('destination_location').notNull(),
    urgency: text('urgency').notNull().default('emergency'), // emergency | urgent | routine_transfer
    clinicalNotes: text('clinical_notes'),
    dispatchedAt: timestamp('dispatched_at').defaultNow().notNull(),
    arrivedAtPickupAt: timestamp('arrived_at_pickup_at'),
    handoverAt: timestamp('handover_at'),
    status: text('status').notNull().default('dispatched'), // dispatched | en_route_pickup | transporting | completed | cancelled
  },
  (table) => [index('ambulance_dispatch_facility_idx').on(table.facilityId)],
);

// ─── 15. Operating Theatre & Surgical Suite ────────────────────────────────

export const operatingTheatres = pgTable(
  'operating_theatres',
  {
    id: serial('id').primaryKey(),
    facilityId: integer('facility_id')
      .references(() => facilities.id)
      .notNull(),
    theatreCode: text('theatre_code').notNull(),
    name: text('name').notNull(),
    theatreType: text('theatre_type').notNull().default('General'), // General | Obstetric | Orthopedic | Minor | Cardiac
    equipmentSummary: text('equipment_summary'),
    sterilizationStatus: text('sterilization_status').notNull().default('ready'), // ready | in_use | sterilizing | maintenance
    status: text('status').notNull().default('available'), // available | occupied | closed
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('operating_theatres_facility_idx').on(table.facilityId)],
);

export const surgicalCases = pgTable(
  'surgical_cases',
  {
    id: serial('id').primaryKey(),
    facilityId: integer('facility_id')
      .references(() => facilities.id)
      .notNull(),
    patientId: integer('patient_id')
      .references(() => patients.id)
      .notNull(),
    theatreId: integer('theatre_id')
      .references(() => operatingTheatres.id)
      .notNull(),
    admissionId: integer('admission_id').references(() => admissions.id),
    leadSurgeonId: integer('lead_surgeon_id').references(() => users.id),
    anesthetistId: integer('anesthetist_id').references(() => users.id),
    caseNumber: text('case_number').notNull().unique(),
    procedureName: text('procedure_name').notNull(),
    procedureCode: text('procedure_code'),
    urgency: text('urgency').notNull().default('elective'), // elective | urgent | emergency
    preOpDiagnosis: text('pre_op_diagnosis').notNull(),
    postOpDiagnosis: text('post_op_diagnosis'),
    whoChecklistDone: boolean('who_checklist_done').notNull().default(false),
    scheduledStart: text('scheduled_start').notNull(),
    estimatedMinutes: integer('estimated_minutes').notNull().default(60),
    actualStartAt: timestamp('actual_start_at'),
    actualEndAt: timestamp('actual_end_at'),
    operativeNotes: text('operative_notes'),
    outcome: text('outcome'),
    status: text('status').notNull().default('scheduled'), // scheduled | pre_op | in_theatre | recovery | completed | cancelled
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    index('surgical_cases_facility_idx').on(table.facilityId),
    index('surgical_cases_patient_idx').on(table.patientId),
  ],
);

export const anesthesiaRecords = pgTable(
  'anesthesia_records',
  {
    id: serial('id').primaryKey(),
    facilityId: integer('facility_id')
      .references(() => facilities.id)
      .notNull(),
    surgicalCaseId: integer('surgical_case_id')
      .references(() => surgicalCases.id)
      .notNull(),
    anesthetistId: integer('anesthetist_id').references(() => users.id),
    asaClass: text('asa_class').notNull().default('ASA II'), // ASA I .. ASA V
    technique: text('technique').notNull(), // General | Spinal | Epidural | Regional | Local Sedation
    airwayManagement: text('airway_management'),
    agentsUsed: text('agents_used'),
    inductionAt: timestamp('induction_at'),
    recoveryAt: timestamp('recovery_at'),
    aldreteScore: integer('aldrete_score'), // 0..10
    complications: text('complications'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('anesthesia_records_facility_idx').on(table.facilityId)],
);

// ─── 16. Inpatient Nursing Care & Medication Administration (MAR) ──────────

export const nursingNotes = pgTable(
  'nursing_notes',
  {
    id: serial('id').primaryKey(),
    facilityId: integer('facility_id')
      .references(() => facilities.id)
      .notNull(),
    admissionId: integer('admission_id').references(() => admissions.id),
    patientId: integer('patient_id')
      .references(() => patients.id)
      .notNull(),
    authorUserId: integer('author_user_id').references(() => users.id),
    shiftType: text('shift_type').notNull().default('day'), // morning | afternoon | night | day
    category: text('category').notNull().default('progress'), // progress | handover | observation | wound_care | education
    noteText: text('note_text').notNull(),
    flaggedForHandover: boolean('flagged_for_handover').notNull().default(false),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('nursing_notes_facility_patient_idx').on(table.facilityId, table.patientId)],
);

export const medicationAdministrations = pgTable(
  'medication_administrations',
  {
    id: serial('id').primaryKey(),
    facilityId: integer('facility_id')
      .references(() => facilities.id)
      .notNull(),
    prescriptionId: integer('prescription_id')
      .references(() => prescriptions.id)
      .notNull(),
    admissionId: integer('admission_id').references(() => admissions.id),
    patientId: integer('patient_id')
      .references(() => patients.id)
      .notNull(),
    medicineId: integer('medicine_id')
      .references(() => medicines.id)
      .notNull(),
    administeredByUserId: integer('administered_by_user_id').references(() => users.id),
    scheduledFor: text('scheduled_for').notNull(),
    administeredAt: timestamp('administered_at'),
    doseGiven: text('dose_given').notNull(),
    route: text('route').notNull().default('Oral'), // Oral | IV | IM | SC | Topical | Inhaled
    site: text('site'),
    batchNumber: text('batch_number'),
    status: text('status').notNull().default('scheduled'), // scheduled | given | held | refused | missed
    notes: text('notes'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('mar_facility_patient_idx').on(table.facilityId, table.patientId)],
);

export const fluidBalanceLogs = pgTable(
  'fluid_balance_logs',
  {
    id: serial('id').primaryKey(),
    facilityId: integer('facility_id')
      .references(() => facilities.id)
      .notNull(),
    admissionId: integer('admission_id').references(() => admissions.id),
    patientId: integer('patient_id')
      .references(() => patients.id)
      .notNull(),
    recordedByUserId: integer('recorded_by_user_id').references(() => users.id),
    entryType: text('entry_type').notNull(), // intake | output
    fluidCategory: text('fluid_category').notNull(), // Oral | IV Fluids | Blood | Urine | Drain | Emesis
    volumeMl: integer('volume_ml').notNull(),
    notes: text('notes'),
    recordedAt: timestamp('recorded_at').defaultNow().notNull(),
  },
  (table) => [index('fluid_balance_facility_idx').on(table.facilityId)],
);

export const carePlans = pgTable(
  'care_plans',
  {
    id: serial('id').primaryKey(),
    facilityId: integer('facility_id')
      .references(() => facilities.id)
      .notNull(),
    admissionId: integer('admission_id').references(() => admissions.id),
    patientId: integer('patient_id')
      .references(() => patients.id)
      .notNull(),
    createdByUserId: integer('created_by_user_id').references(() => users.id),
    nursingDiagnosis: text('nursing_diagnosis').notNull(),
    goal: text('goal').notNull(),
    interventions: text('interventions').notNull(),
    targetDate: text('target_date'),
    status: text('status').notNull().default('active'), // active | achieved | revised | discontinued
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('care_plans_facility_idx').on(table.facilityId)],
);

// ─── 17. Maternity, Antenatal & Immunization ───────────────────────────────

export const maternityRecords = pgTable(
  'maternity_records',
  {
    id: serial('id').primaryKey(),
    facilityId: integer('facility_id')
      .references(() => facilities.id)
      .notNull(),
    patientId: integer('patient_id')
      .references(() => patients.id)
      .notNull(),
    attendingClinicianId: integer('attending_clinician_id').references(() => users.id),
    gravida: integer('gravida').notNull().default(1),
    para: integer('para').notNull().default(0),
    lmpDate: text('lmp_date'),
    eddDate: text('edd_date'),
    bloodGroupRh: text('blood_group_rh'),
    ancVisitsCount: integer('anc_visits_count').notNull().default(0),
    deliveryDate: text('delivery_date'),
    deliveryMode: text('delivery_mode'), // SVD | Elective CS | Emergency CS | Assisted
    birthWeightKg: numeric('birth_weight_kg', { precision: 4, scale: 2 }),
    apgar1Min: integer('apgar_1_min'),
    apgar5Min: integer('apgar_5_min'),
    maternalOutcome: text('maternal_outcome'),
    neonatalOutcome: text('neonatal_outcome'),
    status: text('status').notNull().default('antenatal'), // antenatal | labour | delivered | postnatal | closed
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('maternity_facility_idx').on(table.facilityId)],
);

export const immunizationRecords = pgTable(
  'immunization_records',
  {
    id: serial('id').primaryKey(),
    facilityId: integer('facility_id')
      .references(() => facilities.id)
      .notNull(),
    patientId: integer('patient_id')
      .references(() => patients.id)
      .notNull(),
    administeredByUserId: integer('administered_by_user_id').references(() => users.id),
    vaccineName: text('vaccine_name').notNull(),
    vaccineCode: text('vaccine_code'),
    doseNumber: integer('dose_number').notNull().default(1),
    manufacturer: text('manufacturer'),
    batchNumber: text('batch_number').notNull(),
    route: text('route').notNull().default('IM'), // IM | SC | Oral | ID
    injectionSite: text('injection_site'),
    administeredDate: text('administered_date').notNull(),
    nextDueDate: text('next_due_date'),
    adverseEventNote: text('adverse_event_note'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('immunizations_facility_patient_idx').on(table.facilityId, table.patientId)],
);

// ─── 18. Blood Bank & Transfusion Management ───────────────────────────────

export const bloodInventoryUnits = pgTable(
  'blood_inventory_units',
  {
    id: serial('id').primaryKey(),
    facilityId: integer('facility_id')
      .references(() => facilities.id)
      .notNull(),
    unitBarcode: text('unit_barcode').notNull().unique(),
    bloodGroup: text('blood_group').notNull(), // A+ | A- | B+ | B- | AB+ | AB- | O+ | O-
    componentType: text('component_type').notNull(), // Whole Blood | Packed RBC | Platelets | FFP | Cryoprecipitate
    donorReference: text('donor_reference'),
    volumeMl: integer('volume_ml').notNull().default(450),
    collectedDate: text('collected_date').notNull(),
    expiryDate: text('expiry_date').notNull(),
    screeningStatus: text('screening_status').notNull().default('cleared'), // pending | cleared | reactive
    storageUnit: text('storage_unit').notNull().default('Blood Fridge A'),
    status: text('status').notNull().default('available'), // available | reserved | transfused | expired | quarantined
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('blood_inventory_facility_idx').on(table.facilityId)],
);

export const bloodTransfusions = pgTable(
  'blood_transfusions',
  {
    id: serial('id').primaryKey(),
    facilityId: integer('facility_id')
      .references(() => facilities.id)
      .notNull(),
    unitId: integer('unit_id')
      .references(() => bloodInventoryUnits.id)
      .notNull(),
    patientId: integer('patient_id')
      .references(() => patients.id)
      .notNull(),
    admissionId: integer('admission_id').references(() => admissions.id),
    orderedByUserId: integer('ordered_by_user_id').references(() => users.id),
    verifiedByUserId: integer('verified_by_user_id').references(() => users.id),
    indication: text('indication').notNull(),
    crossmatchStatus: text('crossmatch_status').notNull().default('compatible'), // compatible | emergency_o_neg | incompatible
    startedAt: timestamp('started_at'),
    completedAt: timestamp('completed_at'),
    reactionObserved: boolean('reaction_observed').notNull().default(false),
    reactionNotes: text('reaction_notes'),
    status: text('status').notNull().default('ordered'), // ordered | crossmatched | infusing | completed | aborted
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('blood_transfusions_facility_idx').on(table.facilityId)],
);

// ─── 19. Patient Consents & External Clinical Referrals ────────────────────

export const patientConsents = pgTable(
  'patient_consents',
  {
    id: serial('id').primaryKey(),
    facilityId: integer('facility_id')
      .references(() => facilities.id)
      .notNull(),
    patientId: integer('patient_id')
      .references(() => patients.id)
      .notNull(),
    documentId: integer('document_id').references(() => storageDocuments.id),
    consentType: text('consent_type').notNull(), // Treatment | Surgery | Anesthesia | Telemedicine | Data Sharing | Research
    grantedByName: text('granted_by_name').notNull(),
    relationshipToPatient: text('relationship_to_patient').notNull().default('Self'),
    witnessName: text('witness_name'),
    validFrom: text('valid_from').notNull(),
    validUntil: text('valid_until'),
    status: text('status').notNull().default('active'), // active | revoked | expired
    notes: text('notes'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('patient_consents_facility_idx').on(table.facilityId)],
);

export const patientReferrals = pgTable(
  'patient_referrals',
  {
    id: serial('id').primaryKey(),
    facilityId: integer('facility_id')
      .references(() => facilities.id)
      .notNull(),
    patientId: integer('patient_id')
      .references(() => patients.id)
      .notNull(),
    encounterId: integer('encounter_id').references(() => clinicalEncounters.id),
    documentId: integer('document_id').references(() => storageDocuments.id),
    referralNumber: text('referral_number').notNull().unique(),
    direction: text('direction').notNull().default('outbound'), // outbound | inbound
    referringFacility: text('referring_facility').notNull(),
    receivingFacility: text('receiving_facility').notNull(),
    specialty: text('specialty').notNull(),
    urgency: text('urgency').notNull().default('routine'), // routine | urgent | emergency
    clinicalSummary: text('clinical_summary').notNull(),
    status: text('status').notNull().default('issued'), // issued | accepted | completed | declined
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('patient_referrals_facility_idx').on(table.facilityId)],
);

// ─── 20. HR, Duty Roster, Attendance & Leave Management ────────────────────

export const staffShifts = pgTable(
  'staff_shifts',
  {
    id: serial('id').primaryKey(),
    facilityId: integer('facility_id')
      .references(() => facilities.id)
      .notNull(),
    userId: integer('user_id')
      .references(() => users.id)
      .notNull(),
    departmentId: integer('department_id').references(() => departments.id),
    shiftDate: text('shift_date').notNull(), // YYYY-MM-DD
    shiftType: text('shift_type').notNull().default('morning'), // morning | afternoon | night | on_call
    startTime: text('start_time').notNull(), // HH:MM
    endTime: text('end_time').notNull(), // HH:MM
    roleLabel: text('role_label'),
    status: text('status').notNull().default('scheduled'), // scheduled | active | completed | swapped | absent
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('staff_shifts_facility_date_idx').on(table.facilityId, table.shiftDate)],
);

export const staffAttendance = pgTable(
  'staff_attendance',
  {
    id: serial('id').primaryKey(),
    facilityId: integer('facility_id')
      .references(() => facilities.id)
      .notNull(),
    userId: integer('user_id')
      .references(() => users.id)
      .notNull(),
    shiftId: integer('shift_id').references(() => staffShifts.id),
    attendanceDate: text('attendance_date').notNull(),
    checkInAt: timestamp('check_in_at'),
    checkOutAt: timestamp('check_out_at'),
    status: text('status').notNull().default('present'), // present | late | absent | on_leave
    notes: text('notes'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('staff_attendance_facility_idx').on(table.facilityId)],
);

export const staffLeaveRequests = pgTable(
  'staff_leave_requests',
  {
    id: serial('id').primaryKey(),
    facilityId: integer('facility_id')
      .references(() => facilities.id)
      .notNull(),
    userId: integer('user_id')
      .references(() => users.id)
      .notNull(),
    leaveType: text('leave_type').notNull().default('annual'), // annual | sick | maternity | paternity | emergency | study
    startDate: text('start_date').notNull(),
    endDate: text('end_date').notNull(),
    reason: text('reason').notNull(),
    approvedByUserId: integer('approved_by_user_id').references(() => users.id),
    status: text('status').notNull().default('pending'), // pending | approved | rejected | cancelled
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('staff_leave_facility_idx').on(table.facilityId)],
);

// ─── 21. Biomedical Assets, Dietary, Mortuary & Social Media Accounts ──────

export const hospitalAssets = pgTable(
  'hospital_assets',
  {
    id: serial('id').primaryKey(),
    facilityId: integer('facility_id')
      .references(() => facilities.id)
      .notNull(),
    departmentId: integer('department_id').references(() => departments.id),
    assetTag: text('asset_tag').notNull().unique(),
    name: text('name').notNull(),
    category: text('category').notNull(), // Diagnostic Imaging | Life Support | Laboratory | IT & Servers | Cold Chain | Surgical
    serialNumber: text('serial_number'),
    manufacturer: text('manufacturer'),
    purchaseDate: text('purchase_date'),
    purchaseCostUgx: integer('purchase_cost_ugx').notNull().default(0),
    warrantyExpiresAt: text('warranty_expires_at'),
    lastCalibratedAt: text('last_calibrated_at'),
    nextMaintenanceDue: text('next_maintenance_due'),
    condition: text('condition').notNull().default('good'), // excellent | good | fair | faulty
    status: text('status').notNull().default('operational'), // operational | under_maintenance | decommissioned
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('hospital_assets_facility_idx').on(table.facilityId)],
);

export const maintenanceWorkOrders = pgTable(
  'maintenance_work_orders',
  {
    id: serial('id').primaryKey(),
    facilityId: integer('facility_id')
      .references(() => facilities.id)
      .notNull(),
    assetId: integer('asset_id')
      .references(() => hospitalAssets.id)
      .notNull(),
    reportedByUserId: integer('reported_by_user_id').references(() => users.id),
    assignedTechnician: text('assigned_technician'),
    priority: text('priority').notNull().default('normal'), // low | normal | high | critical
    issueDescription: text('issue_description').notNull(),
    resolutionNotes: text('resolution_notes'),
    costUgx: integer('cost_ugx').notNull().default(0),
    status: text('status').notNull().default('open'), // open | in_progress | awaiting_parts | completed
    openedAt: timestamp('opened_at').defaultNow().notNull(),
    completedAt: timestamp('completed_at'),
  },
  (table) => [index('maintenance_orders_facility_idx').on(table.facilityId)],
);

export const dietaryOrders = pgTable(
  'dietary_orders',
  {
    id: serial('id').primaryKey(),
    facilityId: integer('facility_id')
      .references(() => facilities.id)
      .notNull(),
    admissionId: integer('admission_id').references(() => admissions.id),
    patientId: integer('patient_id')
      .references(() => patients.id)
      .notNull(),
    orderedByUserId: integer('ordered_by_user_id').references(() => users.id),
    dietType: text('diet_type').notNull(), // Regular | Diabetic | Low Sodium | Soft / Liquid | NPO | High Protein
    restrictions: text('restrictions'),
    mealFrequency: text('meal_frequency').notNull().default('3 meals/day'),
    status: text('status').notNull().default('active'), // active | modified | completed
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('dietary_orders_facility_idx').on(table.facilityId)],
);

export const mortuaryRecords = pgTable(
  'mortuary_records',
  {
    id: serial('id').primaryKey(),
    facilityId: integer('facility_id')
      .references(() => facilities.id)
      .notNull(),
    patientId: integer('patient_id').references(() => patients.id),
    tagNumber: text('tag_number').notNull().unique(),
    deceasedName: text('deceased_name').notNull(),
    dateTimeOfDeath: text('date_time_of_death').notNull(),
    causeOfDeathRef: text('cause_of_death_ref'),
    compartmentCode: text('compartment_code'),
    releasedToName: text('released_to_name'),
    releasedToRelation: text('released_to_relation'),
    releasedAt: timestamp('released_at'),
    status: text('status').notNull().default('in_storage'), // in_storage | pending_release | released
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [index('mortuary_records_facility_idx').on(table.facilityId)],
);

export const socialMediaAccounts = pgTable(
  'social_media_accounts',
  {
    id: serial('id').primaryKey(),
    facilityId: integer('facility_id').references(() => facilities.id), // null = NVA corporate website
    platform: text('platform').notNull(), // facebook | x | instagram | linkedin | tiktok | youtube | whatsapp | telegram | threads | pinterest
    label: text('label').notNull(),
    handle: text('handle'),
    url: text('url').notNull().default(''),
    displayOrder: integer('display_order').notNull().default(0),
    isEnabled: boolean('is_enabled').notNull().default(true),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('social_media_facility_idx').on(table.facilityId)],
);

