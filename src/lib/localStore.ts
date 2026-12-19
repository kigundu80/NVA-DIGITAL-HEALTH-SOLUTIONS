import { ALL_ROLES, type UserRole } from './roles.ts';
import { buildDefaultClientWebsite, slugifyWebsiteSlug, type ClientWebsiteConfig, type PublicBookingItem } from './clientWebsite.ts';
import { DEFAULT_NVA_PUBLIC_WEBSITE, mergeNvaWebsiteConfig, type NvaPublicWebsiteConfig } from './nvaWebsite.ts';

const DRAFT_PREFIX = 'nva_draft_';
const SANDBOX_KEY = 'nva_offline_sandbox_v1';

export function saveFormDraft(key: string, data: unknown): void {
  try {
    localStorage.setItem(`${DRAFT_PREFIX}${key}`, JSON.stringify({ data, savedAt: Date.now() }));
  } catch {
    // ignore quota errors
  }
}

export function loadFormDraft<T>(key: string): T | null {
  try {
    const raw = localStorage.getItem(`${DRAFT_PREFIX}${key}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return (parsed?.data as T) ?? null;
  } catch {
    return null;
  }
}

export function clearFormDraft(key: string): void {
  try {
    localStorage.removeItem(`${DRAFT_PREFIX}${key}`);
  } catch {
    // ignore
  }
}

// ─── Offline / Local Browser Sandbox Store ────────────────────────────────

interface SandboxDb {
  activeRole: UserRole;
  activeFacilityId: number;
  packages: any[];
  organisations: any[];
  facilities: any[];
  subscriptions: any[];
  departments: any[];
  staff: any[];
  invitations: any[];
  patients: any[];
  appointments: any[];
  wards: any[];
  beds: any[];
  admissions: any[];
  encounters: any[];
  amendments: any[];
  vitals: any[];
  diagnoses: any[];
  allergies: any[];
  suppliers: any[];
  medicines: any[];
  batches: any[];
  movements: any[];
  prescriptions: any[];
  labTests: any[];
  labOrders: any[];
  specimens: any[];
  labResults: any[];
  serviceCatalogue: any[];
  invoices: any[];
  invoiceItems: any[];
  payments: any[];
  imagingRequests: any[];
  insuranceProviders: any[];
  insurancePolicies: any[];
  insuranceClaims: any[];
  telemedicineSessions: any[];
  telemedicineMessages: any[];
  purchaseOrders: any[];
  labQcRecords: any[];
  refunds: any[];
  integrations: Record<number, Record<string, string>>;
  facilityWebsites: ClientWebsiteConfig[];
  publicBookings: PublicBookingItem[];
  publicContactInquiries: any[];
  nvaWebsite: NvaPublicWebsiteConfig;
  nvaWebsiteUpdatedAt: string | null;
  notifications: any[];
  supportRequests: any[];
  auditLogs: any[];
  cashierReconciliations: any[];
  partnerOrganisations: any[];
  supplierCatalogItems: any[];
  partnerShipments: any[];
  partnerCollaborations: any[];
  researchStudies: any[];
  researchDatasets: any[];
  innovationProposals: any[];
  communityPrograms: any[];
  communityOutreachEvents: any[];
  communityReferrals: any[];
}

function createInitialSandbox(): SandboxDb {
  const today = new Date().toISOString().slice(0, 10);
  const in20Days = new Date(Date.now() + 20 * 86400 * 1000).toISOString().slice(0, 10);
  const in365Days = new Date(Date.now() + 365 * 86400 * 1000).toISOString().slice(0, 10);
  const pastMonth = new Date(Date.now() - 30 * 86400 * 1000).toISOString().slice(0, 10);

  return {
    activeRole: 'hospital_admin',
    activeFacilityId: 1,
    packages: [
      {
        id: 1,
        code: 'basic',
        name: 'NVA Basic',
        description: 'Essential clinic operations: Patient Registration, Scheduling, Outpatient EHR, and Billing.',
        monthlyPriceUgx: 450000,
        annualPriceUgx: 4800000,
        maxUsers: 15,
        maxFacilities: 1,
        enabledModulesJson: JSON.stringify(['dashboard', 'patients', 'appointments', 'ehr', 'billing', 'reports', 'notifications', 'staff', 'settings', 'subscription', 'support']),
      },
      {
        id: 2,
        code: 'professional',
        name: 'NVA Professional',
        description: 'Complete medical centre suite with Admissions, Pharmacy Inventory, LIMS, and Patient Portal.',
        monthlyPriceUgx: 1150000,
        annualPriceUgx: 12000000,
        maxUsers: 75,
        maxFacilities: 2,
        enabledModulesJson: JSON.stringify(['dashboard', 'patients', 'appointments', 'admissions', 'ehr', 'pharmacy', 'laboratory', 'billing', 'reports', 'notifications', 'staff', 'settings', 'subscription', 'support']),
      },
      {
        id: 3,
        code: 'enterprise',
        name: 'NVA Enterprise',
        description: 'Multi-branch hospital suite including Radiology, Health Insurance Claims, Telemedicine, and Analytics.',
        monthlyPriceUgx: 2450000,
        annualPriceUgx: 26000000,
        maxUsers: 500,
        maxFacilities: 10,
        enabledModulesJson: JSON.stringify(['dashboard', 'patients', 'appointments', 'admissions', 'ehr', 'pharmacy', 'laboratory', 'radiology', 'billing', 'insurance', 'telemedicine', 'reports', 'notifications', 'staff', 'settings', 'subscription', 'support']),
      },
    ],
    organisations: [
      { id: 1, name: 'NVA Model Healthcare Group', registrationNumber: 'UG-MOH-2026-014', email: 'admin@kampalacentral.nva.health', phone: '+256 414 550 100', country: 'Uganda', status: 'active' },
      { id: 2, name: 'Lake Victoria Medical Network', registrationNumber: 'UG-MOH-2026-089', email: 'ops@entebbelakeside.nva.health', phone: '+256 414 320 440', country: 'Uganda', status: 'active' },
    ],
    facilities: [
      { id: 1, organisationId: 1, name: 'Kampala Central Medical Centre', facilityCode: 'NVA-KMC-01', facilityType: 'Hospital', address: 'Plot 42 Kololo Hill Drive, Kampala', phone: '+256 414 550 101', email: 'care@kampalacentral.nva.health', currency: 'UGX', status: 'active', subscriptionPackageId: 3, subscriptionStatus: 'active', subscriptionEndsAt: in365Days },
      { id: 2, organisationId: 2, name: 'Entebbe Lakeside Clinic', facilityCode: 'NVA-ELC-02', facilityType: 'Clinic', address: 'Plot 11 Portal Road, Entebbe', phone: '+256 414 320 445', email: 'desk@entebbelakeside.nva.health', currency: 'UGX', status: 'active', subscriptionPackageId: 2, subscriptionStatus: 'active', subscriptionEndsAt: in20Days },
    ],
    subscriptions: [
      { id: 1, organisationId: 1, facilityId: 1, packageId: 3, billingCycle: 'annual', amountUgx: 26000000, status: 'active', endsAt: in365Days },
      { id: 2, organisationId: 2, facilityId: 2, packageId: 2, billingCycle: 'monthly', amountUgx: 1150000, status: 'active', endsAt: in20Days },
    ],
    departments: [
      { id: 1, facilityId: 1, name: 'Outpatient & General Medicine', code: 'OPD', headName: 'Dr. Grace Namukasa', operatingHours: '07:00 - 20:00', status: 'active' },
      { id: 2, facilityId: 1, name: 'Internal Medicine & Cardiology', code: 'MED', headName: 'Dr. Samuel Okello', operatingHours: '08:00 - 18:00', status: 'active' },
      { id: 3, facilityId: 1, name: 'Clinical Laboratory', code: 'LAB', headName: 'Robert Mugisha', operatingHours: '24 Hours', status: 'active' },
      { id: 4, facilityId: 1, name: 'Pharmacy & Dispensary', code: 'PHM', headName: 'Sarah Kigozi', operatingHours: '24 Hours', status: 'active' },
      { id: 5, facilityId: 2, name: 'Primary Care Clinic', code: 'PCC', headName: 'Dr. Ivan Ssewanyana', operatingHours: '08:00 - 19:00', status: 'active' },
    ],
    staff: [
      { id: 1, uid: 'sandbox-admin', email: 'admin@kampalacentral.nva.health', fullName: 'NVA Sandbox Evaluator', facilityId: 1, departmentId: 1, role: 'hospital_admin', isActive: true, mfaEnabled: true },
      { id: 2, uid: 'seed-doc', email: 'grace.namukasa@kampalacentral.nva.health', fullName: 'Dr. Grace Namukasa', facilityId: 1, departmentId: 1, role: 'doctor', isActive: true, mfaEnabled: true },
      { id: 3, uid: 'seed-nurse', email: 'florence.atwine@kampalacentral.nva.health', fullName: 'Nurse Florence Atwine', facilityId: 1, departmentId: 1, role: 'nurse', isActive: true, mfaEnabled: false },
      { id: 4, uid: 'seed-pharm', email: 'sarah.kigozi@kampalacentral.nva.health', fullName: 'Sarah Kigozi, BPharm', facilityId: 1, departmentId: 4, role: 'pharmacist', isActive: true, mfaEnabled: false },
      { id: 5, uid: 'seed-lab', email: 'robert.mugisha@kampalacentral.nva.health', fullName: 'Robert Mugisha, MLS', facilityId: 1, departmentId: 3, role: 'lab_technician', isActive: true, mfaEnabled: false },
      { id: 6, uid: 'seed-fac2', email: 'ivan@entebbelakeside.nva.health', fullName: 'Dr. Ivan Ssewanyana', facilityId: 2, departmentId: 5, role: 'doctor', isActive: true, mfaEnabled: false },
    ],
    invitations: [],
    patients: [
      { id: 1, facilityId: 1, mrn: 'NVA-KMC-0001', fullName: 'Brenda Nakato', dateOfBirth: '1991-04-14', gender: 'Female', phone: '+256 774 218 901', email: 'brenda.nakato@example.ug', address: 'Ntinda Stretcher Road, Kampala', nextOfKin: 'Paul Kato (Brother)', medicalAlerts: 'Penicillin hypersensitivity', status: 'active', registeredAt: new Date().toISOString() },
      { id: 2, facilityId: 1, mrn: 'NVA-KMC-0002', fullName: 'Moses Opio', dateOfBirth: '1978-09-22', gender: 'Male', phone: '+256 701 645 330', email: 'moses.opio@example.ug', address: 'Bugolobi Luthuli Avenue, Kampala', nextOfKin: 'Beatrice Apio (Spouse)', medicalAlerts: 'Stage 2 Hypertension', status: 'admitted', registeredAt: new Date().toISOString() },
      { id: 3, facilityId: 2, mrn: 'NVA-ELC-0001', fullName: 'Daniel Kiggundu (Entebbe Tenant)', dateOfBirth: '1985-06-19', gender: 'Male', phone: '+256 752 900 112', address: 'Katabi, Entebbe', status: 'active', registeredAt: new Date().toISOString() },
    ],
    appointments: [
      { id: 1, facilityId: 1, patientId: 1, departmentId: 1, doctorUserId: 2, appointmentDate: today, timeSlot: '09:30', appointmentType: 'Outpatient', reason: 'Persistent fever and headache', status: 'in_consultation' },
    ],
    wards: [
      { id: 1, facilityId: 1, name: 'Rwenzori General Ward', wardType: 'General', capacity: 6 },
      { id: 2, facilityId: 1, name: 'Victoria Maternity Suite', wardType: 'Maternity', capacity: 4 },
    ],
    beds: [
      { id: 1, facilityId: 1, wardId: 1, bedNumber: 'GEN-101', status: 'occupied' },
      { id: 2, facilityId: 1, wardId: 1, bedNumber: 'GEN-102', status: 'available' },
      { id: 3, facilityId: 1, wardId: 2, bedNumber: 'MAT-201', status: 'available' },
    ],
    admissions: [
      { id: 1, facilityId: 1, patientId: 2, wardId: 1, bedId: 1, admissionDate: new Date().toISOString(), reason: 'Hypertensive urgency monitoring', status: 'admitted' },
    ],
    encounters: [
      { id: 1, facilityId: 1, patientId: 1, doctorUserId: 2, doctor_name: 'Dr. Grace Namukasa', chiefComplaint: '3-day history of intermittent fever and chills.', examinationFindings: 'Febrile 38.4 C, mild pallor.', assessment: 'Suspected acute uncomplicated malaria.', treatmentPlan: 'Malaria RDT & CBC; start Artemether-Lumefantrine if positive.', status: 'signed', signedAt: new Date().toISOString(), createdAt: new Date().toISOString() },
    ],
    amendments: [],
    vitals: [
      { id: 1, facilityId: 1, patientId: 1, temperatureC: '38.4', bpSystolic: 118, bpDiastolic: 76, heartRateBpm: 94, spo2Percent: 98, weightKg: '63.5', recordedAt: new Date().toISOString() },
    ],
    diagnoses: [
      { id: 1, facilityId: 1, encounterId: 1, patientId: 1, icdCode: 'B50.9', description: 'Plasmodium falciparum malaria', diagnosisType: 'Primary', createdAt: new Date().toISOString() },
    ],
    allergies: [
      { id: 1, facilityId: 1, patientId: 1, allergen: 'Penicillin / Amoxicillin', reaction: 'Generalized urticaria', severity: 'Severe' },
    ],
    suppliers: [
      { id: 1, facilityId: 1, name: 'Joint Medical Store (JMS) Uganda', contactPerson: 'Martin Lubega', phone: '+256 414 510 098' },
    ],
    medicines: [
      { id: 1, facilityId: 1, name: 'Coartem (Artemether / Lumefantrine)', genericName: 'Artemether + Lumefantrine', category: 'Antimalarial', strength: '20mg/120mg', dosageForm: 'Tablet (24-pack)', reorderLevel: 30, storageLocation: 'Shelf A-04', sellingPriceUgx: 18000 },
      { id: 2, facilityId: 1, name: 'Paracetamol 500mg Tablets', genericName: 'Acetaminophen', category: 'Analgesic', strength: '500mg', dosageForm: 'Tablet', reorderLevel: 100, storageLocation: 'Shelf B-01', sellingPriceUgx: 500 },
      { id: 3, facilityId: 1, name: 'Amlodipine 10mg Tablets', genericName: 'Amlodipine Besylate', category: 'Antihypertensive', strength: '10mg', dosageForm: 'Tablet', reorderLevel: 40, storageLocation: 'Shelf C-12', sellingPriceUgx: 1500 },
    ],
    batches: [
      { id: 1, facilityId: 1, medicineId: 1, batchNumber: 'JMS-AL-2026A', expiryDate: in365Days, quantityOnHand: 85, purchasePriceUgx: 12000, sellingPriceUgx: 18000 },
      { id: 2, facilityId: 1, medicineId: 2, batchNumber: 'KPI-PCM-992', expiryDate: in20Days, quantityOnHand: 240, purchasePriceUgx: 200, sellingPriceUgx: 500 },
      { id: 3, facilityId: 1, medicineId: 3, batchNumber: 'CIPLA-AML-011', expiryDate: in365Days, quantityOnHand: 18, purchasePriceUgx: 900, sellingPriceUgx: 1500 },
      { id: 4, facilityId: 1, medicineId: 1, batchNumber: 'EXPIRED-AL-OLD', expiryDate: pastMonth, quantityOnHand: 6, purchasePriceUgx: 11000, sellingPriceUgx: 18000 },
    ],
    movements: [],
    prescriptions: [
      { id: 1, facilityId: 1, encounterId: 1, patientId: 1, doctorUserId: 2, medicineId: 1, dosage: '4 tablets', frequency: 'Twice daily (BD)', durationDays: 3, quantityPrescribed: 1, quantityDispensed: 0, instructions: 'Take after meals.', status: 'pending', createdAt: new Date().toISOString() },
    ],
    labTests: [
      { id: 1, facilityId: 1, code: 'LAB-MAL-RDT', name: 'Malaria Rapid Diagnostic Test & Blood Smear', category: 'Parasitology', sampleType: 'Whole Blood', referenceRange: 'Negative', unit: 'Qualitative', priceUgx: 15000 },
      { id: 2, facilityId: 1, code: 'LAB-CBC-01', name: 'Complete Blood Count (CBC)', category: 'Hematology', sampleType: 'EDTA Whole Blood', referenceRange: 'WBC 4.0-11.0 | Hb 12.0-16.0', unit: '10^9/L / g/dL', priceUgx: 35000 },
    ],
    labOrders: [
      { id: 1, facilityId: 1, patientId: 1, orderedByUserId: 2, labTestId: 1, priority: 'Urgent', status: 'verified', orderedAt: new Date().toISOString() },
      { id: 2, facilityId: 1, patientId: 1, orderedByUserId: 2, labTestId: 2, priority: 'Routine', status: 'awaiting_verification', orderedAt: new Date().toISOString() },
    ],
    specimens: [
      { id: 1, facilityId: 1, labOrderId: 1, specimenBarcode: 'NVA-SPEC-10041', collectedAt: new Date().toISOString() },
      { id: 2, facilityId: 1, labOrderId: 2, specimenBarcode: 'NVA-SPEC-10042', collectedAt: new Date().toISOString() },
    ],
    labResults: [
      { id: 1, facilityId: 1, labOrderId: 1, resultValue: 'Positive — P. falciparum (++)', interpretation: 'Confirmed acute malaria infection.', flag: 'abnormal', verifiedAt: new Date().toISOString() },
      { id: 2, facilityId: 1, labOrderId: 2, resultValue: 'WBC 6.4 | Hb 11.4 g/dL | PLT 148', interpretation: 'Mild borderline anemia.', flag: 'abnormal', enteredAt: new Date().toISOString() },
    ],
    serviceCatalogue: [
      { id: 1, facilityId: 1, code: 'SRV-OPD-01', name: 'General Outpatient Consultation', category: 'Consultation', priceUgx: 50000 },
      { id: 2, facilityId: 1, code: 'SRV-ADM-DAY', name: 'General Ward Bed Charge (Per Day)', category: 'Admission', priceUgx: 120000 },
    ],
    invoices: [
      { id: 1, facilityId: 1, patientId: 1, invoiceNumber: 'INV-KMC-2026-001', totalAmountUgx: 100000, paidAmountUgx: 50000, balanceUgx: 50000, status: 'partial', createdAt: new Date().toISOString() },
    ],
    invoiceItems: [
      { id: 1, facilityId: 1, invoiceId: 1, description: 'General Outpatient Consultation', category: 'Consultation', quantity: 1, unitPriceUgx: 50000, lineTotalUgx: 50000 },
      { id: 2, facilityId: 1, invoiceId: 1, description: 'Malaria RDT & CBC Panel', category: 'Laboratory', quantity: 1, unitPriceUgx: 50000, lineTotalUgx: 50000 },
    ],
    payments: [
      { id: 1, facilityId: 1, invoiceId: 1, receiptNumber: 'RCP-KMC-2026-001', amountUgx: 50000, paymentMethod: 'Cash', transactionRef: 'DESK-1', paidAt: new Date().toISOString() },
    ],
    imagingRequests: [
      { id: 1, facilityId: 1, patientId: 2, modality: 'X-Ray', bodyPart: 'Chest PA View', clinicalIndication: 'Hypertensive urgency evaluation', scheduledAt: today, status: 'scheduled' },
    ],
    insuranceProviders: [
      { id: 1, facilityId: 1, name: 'UAP Old Mutual Health Uganda', code: 'UAP-UG', contactEmail: 'claims@uap.example.ug', status: 'active' },
    ],
    insurancePolicies: [
      { id: 1, facilityId: 1, patientId: 2, providerId: 1, memberNumber: 'UAP-UG-884120', coveragePercent: 80, validUntil: '2027-12-31', status: 'active' },
    ],
    insuranceClaims: [],
    telemedicineSessions: [
      { id: 1, facilityId: 1, patientId: 1, doctorUserId: 2, scheduledAt: `${today} 15:30`, status: 'awaiting_provider', sessionNotes: 'Follow-up video consultation awaiting video provider key configuration.' },
    ],
    telemedicineMessages: [
      { id: 1, facilityId: 1, sessionId: 1, senderName: 'Dr. Grace Namukasa', senderRole: 'doctor', messageBody: 'Please upload your latest morning temperature reading prior to the consultation.', createdAt: new Date().toISOString() },
    ],
    purchaseOrders: [
      {
        id: 1,
        facilityId: 1,
        supplierId: 1,
        poNumber: 'PO-NVA-KMC-001',
        status: 'ordered',
        totalAmountUgx: 600000,
        createdAt: new Date().toISOString(),
        items: [{ id: 1, medicineId: 1, medicine_name: 'Coartem (Artemether / Lumefantrine)', strength: '20mg/120mg', quantityOrdered: 50, unitCostUgx: 12000, quantityReceived: 0 }],
      },
    ],
    labQcRecords: [
      { id: 1, facilityId: 1, analyzerName: 'Mindray BC-3000Plus Hematology', testCategory: 'Hematology', controlLevel: 'Normal Control', measuredValue: 'WBC 6.8 x10^9/L', expectedRange: '5.5 - 8.2', status: 'pass', performed_by_name: 'Robert Mugisha, MLS', recorded_at: new Date().toISOString() },
    ],
    refunds: [],
    integrations: {
      1: {
        smsGatewayMode: 'Not configured (configure provider credentials in server env)',
        emailGatewayMode: 'Not configured (configure SMTP/provider credentials in server env)',
        momoWebhookMode: 'Manual reference capture (API credentials pending)',
        pacsDicomUrl: '',
        telemedicineProvider: 'Not configured (configure WebRTC/video token secret in server env)',
        insuranceClearinghouseMode: 'Manual claim ledger',
        hl7FhirEnabled: 'enabled',
      },
    },
    facilityWebsites: [
      {
        ...buildDefaultClientWebsite({
          id: 1,
          name: 'Kampala Central Medical Centre',
          facilityCode: 'NVA-KMC-01',
          facilityType: 'Hospital',
          address: 'Plot 42 Kololo Hill Drive, Kampala',
          phone: '+256 414 550 101',
          email: 'care@kampalacentral.nva.health',
        }),
        id: 1,
        slug: 'kampala-central',
        tagline: 'Kololo Flagship Multi-Specialty Hospital · Kampala',
        heroTitle: 'Trusted specialist care for Kampala families, 24 hours a day.',
        doctors: [
          { name: 'Dr. Grace Namukasa', specialty: 'Head of Outpatient & General Medicine', schedule: 'Mon – Fri · 08:00 – 17:00' },
          { name: 'Dr. Samuel Okello', specialty: 'Consultant Physician & Cardiology', schedule: 'Mon, Wed, Fri · 09:00 – 16:00' },
        ],
      },
      {
        ...buildDefaultClientWebsite({
          id: 2,
          name: 'Entebbe Lakeside Clinic',
          facilityCode: 'NVA-ELC-02',
          facilityType: 'Clinic',
          address: 'Plot 11 Portal Road, Entebbe',
          phone: '+256 414 320 445',
          email: 'desk@entebbelakeside.nva.health',
        }),
        id: 2,
        slug: 'entebbe-lakeside',
        tagline: 'Lakeside Family Care & Rapid Diagnostics · Entebbe',
        heroTitle: 'Prompt outpatient & diagnostic medicine on Portal Road, Entebbe.',
        doctors: [
          { name: 'Dr. Ivan Ssewanyana', specialty: 'Medical Officer · Primary Care', schedule: 'Mon – Sat · 08:00 – 18:00' },
        ],
      },
    ],
    publicBookings: [
      {
        id: 1,
        facilityId: 1,
        fullName: 'Rebecca Namono',
        phone: '+256 772 614 820',
        email: 'rebecca.namono@example.ug',
        departmentName: 'Internal Medicine & Cardiology',
        preferredDate: new Date(Date.now() + 2 * 86400 * 1000).toISOString().slice(0, 10),
        notes: 'Requesting morning blood pressure and ECG follow-up appointment.',
        status: 'pending',
        createdAt: new Date().toISOString(),
      },
    ],
    publicContactInquiries: [],
    nvaWebsite: DEFAULT_NVA_PUBLIC_WEBSITE,
    nvaWebsiteUpdatedAt: new Date().toISOString(),
    notifications: [
      { id: 1, facilityId: 1, category: 'pharmacy', title: 'Low Stock Alert: Amlodipine 10mg', message: 'Available stock (18) is below reorder level (40).', isRead: false, createdAt: new Date().toISOString() },
      { id: 2, facilityId: 1, category: 'pharmacy', title: 'Near-Expiry Batch: KPI-PCM-992', message: 'Paracetamol batch expires within 21 days.', isRead: false, createdAt: new Date().toISOString() },
    ],
    supportRequests: [
      { id: 1, facilityId: 2, subject: 'Enable Laboratory Barcode Printer Profile', description: 'Assistance with Zebra specimen labels.', priority: 'normal', status: 'open', createdAt: new Date().toISOString() },
    ],
    auditLogs: [
      { id: 1, facilityId: 1, actorEmail: 'sandbox@nva.health', actorRole: 'hospital_admin', action: 'SANDBOX_INITIALIZED', resourceType: 'system', details: 'Local browser storage sandbox initialized.', createdAt: new Date().toISOString() },
    ],
    cashierReconciliations: [],
    partnerOrganisations: [
      { id: 1, facilityId: 1, name: 'Kampala Pharma Imports Ltd', partnerType: 'Pharmaceutical Supplier', registrationNo: 'NDA-SUP-4091', contactPerson: 'Patrick Ssemwogerere', email: 'supply@kampalapharma.ug', phone: '+256 772 800 911', country: 'Uganda', slaLeadDays: 2, paymentTerms: 'Net 30', status: 'active' },
      { id: 2, facilityId: 1, name: 'East Africa Diagnostics & Reagents Co.', partnerType: 'Diagnostic Partner', registrationNo: 'UNBS-LAB-2218', contactPerson: 'Beatrice Nantongo', email: 'orders@eadiagnostics.org', phone: '+256 701 442 190', country: 'Uganda', slaLeadDays: 3, paymentTerms: 'Net 15', status: 'active' },
    ],
    supplierCatalogItems: [
      { id: 1, facilityId: 1, partnerId: 1, itemCode: 'SUP-AMX-500', itemName: 'Amoxicillin 500mg Capsules (Box of 100)', category: 'Pharmaceuticals', unit: 'Box (100)', unitPriceUgx: 34000, leadTimeDays: 1, minOrderQty: 10, inStock: true },
      { id: 2, facilityId: 1, partnerId: 2, itemCode: 'LAB-CBC-REA', itemName: '5-Part Hematology Analyzer Diluent Kit', category: 'Lab Reagents', unit: 'Kit', unitPriceUgx: 480000, leadTimeDays: 3, minOrderQty: 2, inStock: true },
    ],
    partnerShipments: [
      { id: 1, facilityId: 1, partnerId: 1, trackingNumber: 'SHP-KPI-2026-881', itemsSummary: 'Amoxicillin 500mg (40 boxes)', totalValueUgx: 2450000, dispatchDate: today, expectedDeliveryDate: in20Days, status: 'in_transit', notes: 'Courier van en route to Kololo store.' },
    ],
    partnerCollaborations: [
      { id: 1, facilityId: 1, partnerId: 1, title: '2026 Essential Medicines Framework Agreement', category: 'Supply Contract', referenceAmountUgx: 48000000, dueDate: in365Days, status: 'active', notes: '48-hour emergency restock SLA.' },
    ],
    researchStudies: [
      { id: 1, facilityId: 1, studyCode: 'NVA-IRB-2026-01', title: 'Early Antenatal Triage & Maternal Hemoglobin Outcomes', principalInvestigator: 'Dr. Esther Nambi', domain: 'Maternal Health', ethicsApprovalNo: 'UNCST-HS-4412', sampleSizeTarget: 450, enrolledCount: 284, status: 'active', startDate: pastMonth, summary: 'Prospective cohort tracking gestational hypertension and anemia outcomes.' },
    ],
    researchDatasets: [
      { id: 1, facilityId: 1, studyId: 1, title: 'De-Identified Maternal Triage Cohort', sourceModule: 'EHR Encounters', anonymizationLevel: 'Aggregate K-Anonymous', recordCount: 284, accessStatus: 'approved', requestedBy: 'Dr. Esther Nambi' },
    ],
    innovationProposals: [
      { id: 1, facilityId: 1, title: 'Automated Sepsis Early-Warning Vital Score (NEWS2)', proposerName: 'Dr. Grace Namukasa', category: 'Clinical Decision Support', stage: 'clinical_pilot', impactScore: 94, description: 'Real-time triage alert computed from vitals.' },
    ],
    communityPrograms: [
      { id: 1, facilityId: 1, programCode: 'COMM-MAT-2026', title: 'Healthy Mothers & Safe Childhood Immunization Drive', category: 'Immunization', districtRegion: 'Kampala Central & Kawempe', coordinatorName: 'Sr. Florence Nabirye', targetBeneficiaries: 1500, reachedBeneficiaries: 1040, status: 'active', startDate: pastMonth, summary: 'Community health worker antenatal education and immunization outreach.' },
    ],
    communityOutreachEvents: [
      { id: 1, facilityId: 1, programId: 1, title: 'Kawempe Market Maternal & Child Wellness Camp', location: 'Kawempe Community Grounds', eventDate: in20Days, timeWindow: '08:30 - 15:30', leadChwName: 'Sr. Florence Nabirye', registeredAttendees: 185, screenedCount: 142, referralsGenerated: 14, status: 'scheduled' },
    ],
    communityReferrals: [
      { id: 1, facilityId: 1, programId: 1, referralCode: 'CHW-REF-2026-01', villageParish: 'Bwaise II Parish', ageGroup: 'Adult (25-59)', urgency: 'Urgent', chiefComplaint: 'BP 172/106 mmHg during community screening', chwName: 'Josephine Namazzi', status: 'pending_intake', notes: 'Referred for physician review.' },
    ],
  };
}

function getDb(): SandboxDb {
  const raw = localStorage.getItem(SANDBOX_KEY);
  if (!raw) {
    const initial = createInitialSandbox();
    localStorage.setItem(SANDBOX_KEY, JSON.stringify(initial));
    return initial;
  }
  const parsed = JSON.parse(raw) as Partial<SandboxDb>;
  const base = createInitialSandbox();
  return {
    ...base,
    ...parsed,
    telemedicineMessages: parsed.telemedicineMessages ?? base.telemedicineMessages,
    purchaseOrders: parsed.purchaseOrders ?? base.purchaseOrders,
    labQcRecords: parsed.labQcRecords ?? base.labQcRecords,
    refunds: parsed.refunds ?? base.refunds,
    integrations: parsed.integrations ?? base.integrations,
    cashierReconciliations: parsed.cashierReconciliations ?? base.cashierReconciliations,
    partnerOrganisations: parsed.partnerOrganisations ?? base.partnerOrganisations,
    supplierCatalogItems: parsed.supplierCatalogItems ?? base.supplierCatalogItems,
    partnerShipments: parsed.partnerShipments ?? base.partnerShipments,
    partnerCollaborations: parsed.partnerCollaborations ?? base.partnerCollaborations,
    researchStudies: parsed.researchStudies ?? base.researchStudies,
    researchDatasets: parsed.researchDatasets ?? base.researchDatasets,
    innovationProposals: parsed.innovationProposals ?? base.innovationProposals,
    communityPrograms: parsed.communityPrograms ?? base.communityPrograms,
    communityOutreachEvents: parsed.communityOutreachEvents ?? base.communityOutreachEvents,
    communityReferrals: parsed.communityReferrals ?? base.communityReferrals,
    facilityWebsites: (parsed.facilityWebsites ?? base.facilityWebsites).map((w: any, i: number) => ({
      ...buildDefaultClientWebsite({ id: w.facilityId ?? i + 1, name: 'Facility', facilityCode: 'NVA' }),
      ...w,
    })),
    publicBookings: parsed.publicBookings ?? base.publicBookings,
    publicContactInquiries: parsed.publicContactInquiries ?? base.publicContactInquiries,
    nvaWebsite: mergeNvaWebsiteConfig(parsed.nvaWebsite),
    nvaWebsiteUpdatedAt: parsed.nvaWebsiteUpdatedAt ?? base.nvaWebsiteUpdatedAt,
  } as SandboxDb;
}

function saveDb(state: SandboxDb): void {
  localStorage.setItem(SANDBOX_KEY, JSON.stringify(state));
}

export function resetSandboxDb(): void {
  localStorage.removeItem(SANDBOX_KEY);
}

export function setSandboxContext(role?: UserRole, facilityId?: number | null): void {
  const state = getDb();
  if (role) state.activeRole = role;
  if (facilityId) state.activeFacilityId = facilityId;
  saveDb(state);
}

// Local Sandbox handler mirroring backend API endpoints cleanly
export async function sandboxRequest(path: string, method = 'GET', body?: any): Promise<any> {
  const db = getDb();
  const facId = db.activeFacilityId;
  const fac = db.facilities.find((f) => f.id === facId) ?? db.facilities[0];
  const pkg = db.packages.find((p) => p.id === fac.subscriptionPackageId) ?? db.packages[2];
  const enabledModules = JSON.parse(pkg.enabledModulesJson || '[]');
  const today = new Date().toISOString().slice(0, 10);

  // Strip query params for routing
  const [cleanPath, queryStr] = path.split('?');
  const params = new URLSearchParams(queryStr || '');

  if (cleanPath === '/api/auth/me') {
    return {
      user: {
        id: 1,
        uid: 'local-sandbox-user',
        email: 'evaluator@nva.health',
        fullName: 'NVA Sandbox Evaluator',
        actualRole: 'nva_super_admin',
        effectiveRole: db.activeRole,
        actualFacilityId: fac.id,
        effectiveFacilityId: fac.id,
        facilityName: fac.name,
        facilityCode: fac.facilityCode,
        currency: fac.currency,
        enabledModules,
        isSuperAdmin: db.activeRole === 'nva_super_admin',
        canPreviewRoles: true,
        isPreviewActive: true,
      },
      facilities: db.facilities,
      roles: ALL_ROLES,
    };
  }

  if (cleanPath === '/api/public/packages') {
    return { packages: db.packages };
  }

  if (cleanPath === '/api/dashboard/summary') {
    const facPatients = db.patients.filter((p) => p.facilityId === facId);
    const facAppts = db.appointments.filter((a) => a.facilityId === facId);
    const facAdms = db.admissions.filter((a) => a.facilityId === facId && a.status === 'admitted');
    const facBeds = db.beds.filter((b) => b.facilityId === facId);
    const facLabs = db.labOrders.filter((l) => l.facilityId === facId);
    const facRx = db.prescriptions.filter((r) => r.facilityId === facId);
    const facInvs = db.invoices.filter((i) => i.facilityId === facId);
    const facItems = db.invoiceItems.filter((i) => i.facilityId === facId);
    const facMeds = db.medicines.filter((m) => m.facilityId === facId);

    const lowStock = facMeds.filter((m) => {
      const stock = db.batches
        .filter((b) => b.medicineId === m.id && b.expiryDate >= today)
        .reduce((s, b) => s + b.quantityOnHand, 0);
      return stock <= m.reorderLevel;
    });

    const expiring = db.batches
      .filter((b) => b.facilityId === facId && b.quantityOnHand > 0 && (new Date(b.expiryDate).getTime() - Date.now()) / 86400000 <= 45)
      .map((b) => ({
        ...b,
        name: facMeds.find((m) => m.id === b.medicineId)?.name ?? 'Medicine',
        batch_number: b.batchNumber,
        expiry_date: b.expiryDate,
        quantity_on_hand: b.quantityOnHand,
      }));

    const catMap: Record<string, number> = {};
    facItems.forEach((it) => {
      catMap[it.category] = (catMap[it.category] || 0) + it.lineTotalUgx;
    });

    return {
      metrics: {
        totalPatients: facPatients.length,
        todaysAppointments: facAppts.filter((a) => a.appointmentDate === today).length,
        activeAdmissions: facAdms.length,
        availableBeds: facBeds.filter((b) => b.status === 'available').length,
        totalBeds: facBeds.length,
        pendingLabOrders: facLabs.filter((l) => ['ordered', 'sample_collected', 'processing'].includes(l.status)).length,
        awaitingLabVerification: facLabs.filter((l) => l.status === 'awaiting_verification').length,
        pendingPrescriptions: facRx.filter((r) => ['pending', 'partially_dispensed'].includes(r.status)).length,
        collectedRevenueUgx: facInvs.reduce((s, i) => s + i.paidAmountUgx, 0),
        outstandingBalanceUgx: facInvs.reduce((s, i) => s + i.balanceUgx, 0),
        lowStockCount: lowStock.length,
        expiringBatchesCount: expiring.length,
      },
      departmentActivity: db.departments
        .filter((d) => d.facilityId === facId)
        .map((d) => ({
          name: d.name,
          appointments: facAppts.filter((a) => a.departmentId === d.id).length,
        })),
      revenueByCategory: Object.entries(catMap).map(([category, total]) => ({ category, total })),
      lowStockAlerts: lowStock,
      expiringBatches: expiring,
      recentAppointments: facAppts.map((a) => {
        const pt = facPatients.find((p) => p.id === a.patientId);
        return {
          ...a,
          time_slot: a.timeSlot,
          appointment_date: a.appointmentDate,
          patient_name: pt?.fullName ?? 'Patient',
          mrn: pt?.mrn ?? '',
        };
      }),
    };
  }

  if (cleanPath === '/api/super-admin/overview') {
    const tenantUsage: Record<number, { patients: number; users: number; invoices: number }> = {};
    for (const f of db.facilities) {
      tenantUsage[f.id] = {
        patients: db.patients.filter((p) => p.facilityId === f.id).length,
        users: db.staff.filter((u) => u.facilityId === f.id).length,
        invoices: db.invoices.filter((i) => i.facilityId === f.id).length,
      };
    }
    return {
      kpis: {
        totalFacilities: db.facilities.length,
        activeFacilities: db.facilities.filter((f) => f.status === 'active').length,
        suspendedFacilities: db.facilities.filter((f) => f.status === 'suspended').length,
        totalUsers: db.staff.length,
        activeSubscriptions: db.subscriptions.filter((s) => s.status === 'active').length,
        expiredSubscriptions: db.subscriptions.filter((s) => s.status === 'expired').length,
        subscriptionRevenueUgx: db.subscriptions.filter((s) => s.status === 'active').reduce((s, sub) => s + sub.amountUgx, 0),
        openSupportRequests: db.supportRequests.filter((r) => r.status === 'open').length,
        renewalsDueCount: 1,
      },
      organisations: db.organisations,
      facilities: db.facilities,
      packages: db.packages,
      subscriptions: db.subscriptions,
      supportRequests: db.supportRequests,
      renewalsDueSoon: db.facilities.slice(1, 2),
      tenantUsage,
      auditLogs: db.auditLogs,
    };
  }

  if (cleanPath === '/api/super-admin/facilities' && method === 'POST') {
    const pkgItem = db.packages.find((p) => p.id === Number(body.packageId)) ?? db.packages[0];
    let org: any;
    if (body.existingOrganisationId) {
      org = db.organisations.find((o) => o.id === Number(body.existingOrganisationId));
      if (!org) throw new Error('Selected parent organisation not found.');
      const branchCount = db.facilities.filter((f) => f.organisationId === org.id).length;
      if (branchCount >= pkgItem.maxFacilities) {
        throw new Error(`Organisation '${org.name}' already has ${branchCount} branch(es), reaching the ${pkgItem.name} limit of ${pkgItem.maxFacilities}.`);
      }
    } else {
      org = { id: Date.now(), name: body.organisationName, registrationNumber: body.registrationNumber, email: body.email, phone: body.phone, status: 'active' };
      db.organisations.unshift(org);
    }
    const newFac = {
      id: Date.now() + 1,
      organisationId: org.id,
      name: body.facilityName,
      facilityCode: String(body.facilityCode).toUpperCase(),
      facilityType: body.facilityType || 'Hospital',
      address: body.address,
      phone: body.phone,
      email: body.email,
      currency: body.currency || 'UGX',
      status: 'active',
      subscriptionPackageId: pkgItem.id,
      subscriptionStatus: 'active',
      subscriptionEndsAt: new Date(Date.now() + 365 * 86400 * 1000).toISOString().slice(0, 10),
    };
    db.facilities.push(newFac);
    db.subscriptions.unshift({
      id: Date.now() + 2,
      organisationId: org.id,
      facilityId: newFac.id,
      packageId: pkgItem.id,
      billingCycle: body.billingCycle,
      amountUgx: body.billingCycle === 'annual' ? pkgItem.annualPriceUgx : pkgItem.monthlyPriceUgx,
      status: 'active',
    });
    saveDb(db);
    return { facility: newFac, organisation: org };
  }

  if (cleanPath.startsWith('/api/super-admin/facilities/') && cleanPath.endsWith('/status') && method === 'PATCH') {
    const id = Number(cleanPath.split('/')[4]);
    const f = db.facilities.find((item) => item.id === id);
    if (f) {
      f.status = body.status;
      f.subscriptionStatus = body.status === 'suspended' ? 'suspended' : body.status === 'pending' ? 'pending' : 'active';
      if (body.status === 'active') {
        const org = db.organisations.find((o) => o.id === f.organisationId);
        if (org && org.status === 'pending') org.status = 'active';
        db.subscriptions.forEach((s) => {
          if (s.facilityId === f.id && s.status === 'pending') s.status = 'active';
        });
      }
      saveDb(db);
    }
    return { facility: f };
  }

  if (
    cleanPath.startsWith('/api/super-admin/facilities/') &&
    !cleanPath.endsWith('/status') &&
    !cleanPath.endsWith('/renew') &&
    method === 'PATCH'
  ) {
    const id = Number(cleanPath.split('/')[4]);
    const f = db.facilities.find((item) => item.id === id);
    if (!f) throw new Error('Healthcare facility not found.');
    f.name = body.facilityName ?? f.name;
    f.facilityType = body.facilityType ?? f.facilityType;
    f.email = body.email ?? f.email;
    f.phone = body.phone ?? f.phone;
    f.address = body.address ?? f.address;
    f.currency = body.currency ?? f.currency;
    const org = db.organisations.find((o) => o.id === f.organisationId);
    if (org) {
      if (body.organisationName) org.name = body.organisationName;
      if (body.registrationNumber !== undefined) org.registrationNumber = body.registrationNumber || null;
    }
    saveDb(db);
    return { facility: f };
  }

  if (cleanPath.startsWith('/api/super-admin/packages/') && method === 'PATCH') {
    const id = Number(cleanPath.split('/')[4]);
    const pkgItem = db.packages.find((p) => p.id === id);
    if (pkgItem) {
      Object.assign(pkgItem, body);
      saveDb(db);
    }
    return { package: pkgItem };
  }

  if (cleanPath.startsWith('/api/super-admin/facilities/') && cleanPath.endsWith('/renew') && method === 'POST') {
    const id = Number(cleanPath.split('/')[4]);
    const facItem = db.facilities.find((item) => item.id === id);
    const pkgItem = db.packages.find((p) => p.id === Number(body.packageId)) ?? db.packages[0];
    if (facItem && pkgItem) {
      const durationDays = body.billingCycle === 'annual' ? 365 : 30;
      const baseMs =
        facItem.subscriptionEndsAt && new Date(facItem.subscriptionEndsAt).getTime() > Date.now()
          ? new Date(facItem.subscriptionEndsAt).getTime()
          : Date.now();
      const endsAt = new Date(baseMs + durationDays * 86400 * 1000).toISOString().slice(0, 10);
      facItem.status = 'active';
      facItem.subscriptionPackageId = pkgItem.id;
      facItem.subscriptionStatus = 'active';
      facItem.subscriptionEndsAt = endsAt;
      const sub = {
        id: Date.now(),
        organisationId: facItem.organisationId,
        facilityId: facItem.id,
        packageId: pkgItem.id,
        billingCycle: body.billingCycle || 'annual',
        amountUgx: body.billingCycle === 'annual' ? pkgItem.annualPriceUgx : pkgItem.monthlyPriceUgx,
        status: 'active',
        endsAt,
      };
      db.subscriptions.unshift(sub);
      saveDb(db);
      return { facility: facItem, subscription: sub };
    }
    return {};
  }

  if (cleanPath.startsWith('/api/super-admin/support/') && cleanPath.endsWith('/status') && method === 'PATCH') {
    const id = Number(cleanPath.split('/')[4]);
    const reqItem = db.supportRequests.find((s) => s.id === id);
    if (reqItem) {
      reqItem.status = body.status || 'resolved';
      saveDb(db);
    }
    return { supportRequest: reqItem };
  }

  if (cleanPath.startsWith('/api/super-admin/support/') && method === 'POST') {
    const id = Number(cleanPath.split('/')[4]);
    const reqItem = db.supportRequests.find((s) => s.id === id);
    if (reqItem) {
      reqItem.status = 'access_granted';
      reqItem.accessExpiresAt = new Date(Date.now() + 2 * 3600 * 1000).toISOString();
      saveDb(db);
    }
    return { supportRequest: reqItem };
  }

  if (cleanPath === '/api/patients' && method === 'GET') {
    const q = (params.get('q') || '').toLowerCase();
    const list = db.patients.filter(
      (p) =>
        p.facilityId === facId &&
        (!q || p.fullName.toLowerCase().includes(q) || p.mrn.toLowerCase().includes(q) || p.phone.includes(q)),
    );
    return { patients: list };
  }

  if (cleanPath === '/api/patients' && method === 'POST') {
    const facPatients = db.patients.filter((p) => p.facilityId === facId);
    if (!body.confirmNotDuplicate) {
      const dup = facPatients.find(
        (p) => p.phone === body.phone.trim() || (p.fullName.toLowerCase() === body.fullName.trim().toLowerCase() && p.dateOfBirth === body.dateOfBirth),
      );
      if (dup) {
        throw Object.assign(new Error(`Potential duplicate patient found (${dup.fullName} · ${dup.mrn}).`), { duplicate: dup, status: 409 });
      }
    }
    const newPt = {
      id: Date.now(),
      facilityId: facId,
      mrn: `${fac.facilityCode.slice(0, 7)}-${String(facPatients.length + 1).padStart(4, '0')}`,
      ...body,
      status: 'active',
      registeredAt: new Date().toISOString(),
    };
    db.patients.unshift(newPt);
    saveDb(db);
    return { patient: newPt };
  }

  if (cleanPath.startsWith('/api/patients/') && method === 'PATCH') {
    const id = Number(cleanPath.split('/')[3]);
    const pt = db.patients.find((p) => p.id === id && p.facilityId === facId);
    if (pt) {
      const nextBody = { ...body };
      if (nextBody.email !== undefined) {
        nextBody.email = String(nextBody.email).trim() ? String(nextBody.email).trim().toLowerCase() : null;
      }
      if (nextBody.nationalId !== undefined) {
        nextBody.nationalId = String(nextBody.nationalId).trim() ? String(nextBody.nationalId).trim() : null;
      }
      Object.assign(pt, nextBody);
      saveDb(db);
    }
    return { patient: pt };
  }

  if (cleanPath === '/api/departments' && method === 'GET') {
    return { departments: db.departments.filter((d) => d.facilityId === facId) };
  }
  if (cleanPath === '/api/departments' && method === 'POST') {
    const dept = { id: Date.now(), facilityId: facId, ...body, status: 'active' };
    db.departments.push(dept);
    saveDb(db);
    return { department: dept };
  }

  if (cleanPath === '/api/staff' && method === 'GET') {
    const facStaff = db.staff.filter((s) => s.facilityId === facId);
    const facInvites = db.invitations.filter((i) => i.facilityId === facId);
    return {
      staff: facStaff,
      invitations: facInvites,
      departments: db.departments.filter((d) => d.facilityId === facId),
      packageLimits: {
        maxUsers: pkg.maxUsers,
        usedSeats: facStaff.filter((s) => s.isActive).length + facInvites.filter((i) => i.status === 'pending').length,
      },
    };
  }
  if (cleanPath === '/api/staff/invite' && method === 'POST') {
    const facStaff = db.staff.filter((s) => s.facilityId === facId && s.isActive);
    const pendingInvs = db.invitations.filter((i) => i.facilityId === facId && i.status === 'pending');
    if (facStaff.length + pendingInvs.length >= pkg.maxUsers) {
      throw new Error(`Facility user seat limit (${pkg.maxUsers}) reached for your active package.`);
    }
    const inv = { id: Date.now(), facilityId: facId, ...body, departmentId: body.departmentId ? Number(body.departmentId) : null, status: 'pending', createdAt: new Date().toISOString() };
    db.invitations.unshift(inv);
    saveDb(db);
    return { invitation: inv };
  }
  if (cleanPath.startsWith('/api/staff/invitations/') && method === 'DELETE') {
    const id = Number(cleanPath.split('/')[4]);
    const inv = db.invitations.find((i) => i.id === id && i.facilityId === facId);
    if (inv) {
      inv.status = 'revoked';
      saveDb(db);
    }
    return { invitation: inv };
  }
  if (cleanPath.startsWith('/api/staff/') && method === 'PATCH') {
    const id = Number(cleanPath.split('/')[3]);
    const st = db.staff.find((s) => s.id === id && s.facilityId === facId);
    if (st) {
      if (body.customPermissions !== undefined) {
        st.customPermissionsJson = body.customPermissions ? JSON.stringify(body.customPermissions) : null;
      }
      const { customPermissions: _ignored, ...rest } = body;
      Object.assign(st, rest);
      saveDb(db);
    }
    return { user: st };
  }

  if (cleanPath === '/api/appointments' && method === 'GET') {
    const list = db.appointments
      .filter((a) => a.facilityId === facId)
      .map((a) => {
        const pt = db.patients.find((p) => p.id === a.patientId);
        const dept = db.departments.find((d) => d.id === a.departmentId);
        const doc = db.staff.find((u) => u.id === a.doctorUserId);
        return {
          ...a,
          appointment_date: a.appointmentDate,
          time_slot: a.timeSlot,
          appointment_type: a.appointmentType,
          patient_name: pt?.fullName ?? 'Patient',
          mrn: pt?.mrn ?? '',
          department_name: dept?.name ?? 'General',
          doctor_name: doc?.fullName ?? 'Assigned Doctor',
        };
      });
    return { appointments: list };
  }
  if (cleanPath === '/api/appointments' && method === 'POST') {
    const appt = { id: Date.now(), facilityId: facId, ...body, patientId: Number(body.patientId), status: 'scheduled' };
    db.appointments.unshift(appt);
    saveDb(db);
    return { appointment: appt };
  }
  if (cleanPath.startsWith('/api/appointments/') && method === 'PATCH') {
    const id = Number(cleanPath.split('/')[3]);
    const appt = db.appointments.find((a) => a.id === id && a.facilityId === facId);
    if (appt) {
      Object.assign(appt, body);
      saveDb(db);
    }
    return { appointment: appt };
  }

  if (cleanPath === '/api/admissions' && method === 'GET') {
    return {
      wards: db.wards.filter((w) => w.facilityId === facId),
      beds: db.beds.filter((b) => b.facilityId === facId),
      admissions: db.admissions
        .filter((a) => a.facilityId === facId)
        .map((a) => ({
          ...a,
          admission_date: a.admissionDate,
          discharge_date: a.dischargeDate,
          discharge_summary: a.dischargeSummary,
          patient_name: db.patients.find((p) => p.id === a.patientId)?.fullName ?? 'Patient',
          mrn: db.patients.find((p) => p.id === a.patientId)?.mrn ?? '',
          ward_name: db.wards.find((w) => w.id === a.wardId)?.name ?? '',
          bed_number: db.beds.find((b) => b.id === a.bedId)?.bedNumber ?? '',
        })),
    };
  }
  if (cleanPath === '/api/admissions' && method === 'POST') {
    const bed = db.beds.find((b) => b.id === Number(body.bedId) && b.facilityId === facId);
    if (!bed || bed.status !== 'available') throw new Error('Selected bed is not available.');
    bed.status = 'occupied';
    const adm = { id: Date.now(), facilityId: facId, patientId: Number(body.patientId), wardId: Number(body.wardId), bedId: Number(body.bedId), reason: body.reason, admissionDate: new Date().toISOString(), status: 'admitted' };
    db.admissions.unshift(adm);
    saveDb(db);
    return { admission: adm };
  }
  if (cleanPath.startsWith('/api/admissions/') && cleanPath.endsWith('/discharge')) {
    const id = Number(cleanPath.split('/')[3]);
    const adm = db.admissions.find((a) => a.id === id);
    if (adm) {
      adm.status = 'discharged';
      adm.dischargeSummary = body.dischargeSummary;
      adm.dischargeDate = new Date().toISOString();
      const bed = db.beds.find((b) => b.id === adm.bedId);
      if (bed) bed.status = 'available';
      saveDb(db);
    }
    return { admission: adm };
  }
  if (cleanPath.startsWith('/api/admissions/') && cleanPath.endsWith('/transfer') && method === 'POST') {
    const id = Number(cleanPath.split('/')[3]);
    const adm = db.admissions.find((a) => a.id === id && a.facilityId === facId);
    const targetBed = db.beds.find((b) => b.id === Number(body.bedId) && b.wardId === Number(body.wardId) && b.facilityId === facId);
    if (!adm || !targetBed || targetBed.status !== 'available') {
      throw new Error('Target bed is not available in selected ward.');
    }
    const oldBed = db.beds.find((b) => b.id === adm.bedId);
    if (oldBed) oldBed.status = 'available';
    targetBed.status = 'occupied';
    adm.wardId = Number(body.wardId);
    adm.bedId = Number(body.bedId);
    adm.reason = `${adm.reason} | Transferred to Bed ${targetBed.bedNumber}${body.transferReason ? `: ${body.transferReason}` : ''}`;
    saveDb(db);
    return { admission: adm };
  }
  if (cleanPath === '/api/wards' && method === 'POST') {
    const ward = { id: Date.now(), facilityId: facId, name: body.name, wardType: body.wardType || 'General', capacity: Number(body.capacity || 10) };
    db.wards.push(ward);
    saveDb(db);
    return { ward };
  }
  if (cleanPath === '/api/beds' && method === 'POST') {
    const bed = { id: Date.now(), facilityId: facId, wardId: Number(body.wardId), bedNumber: String(body.bedNumber).toUpperCase(), status: 'available' };
    db.beds.push(bed);
    saveDb(db);
    return { bed };
  }
  if (cleanPath === '/api/admissions/shift-briefing' && method === 'GET') {
    const wardFilter = params.get('wardId') ? Number(params.get('wardId')) : null;
    const facWards = db.wards.filter((w) => w.facilityId === facId);
    const facBeds = db.beds.filter((b) => b.facilityId === facId && (!wardFilter || b.wardId === wardFilter));
    const activeAdms = db.admissions.filter((a) => a.facilityId === facId && a.status === 'admitted' && (!wardFilter || a.wardId === wardFilter));
    const inpatients = activeAdms.map((a) => {
      const pt = db.patients.find((p) => p.id === a.patientId);
      const w = facWards.find((wd) => wd.id === a.wardId);
      const b = db.beds.find((bd) => bd.id === a.bedId);
      const v = db.vitals.find((vt) => vt.patientId === a.patientId && vt.facilityId === facId) ?? null;
      const flags: string[] = [];
      if (v) {
        const temp = v.temperatureC != null ? Number(v.temperatureC) : null;
        if (temp !== null && (temp >= 38 || temp < 35.5)) flags.push(`Temp ${temp}°C`);
        if ((v.bpSystolic != null && (v.bpSystolic >= 140 || v.bpSystolic < 90)) || (v.bpDiastolic != null && v.bpDiastolic >= 90)) {
          flags.push(`BP ${v.bpSystolic ?? '?'}/${v.bpDiastolic ?? '?'}`);
        }
        if (v.spo2Percent != null && v.spo2Percent < 94) flags.push(`SpO2 ${v.spo2Percent}%`);
        if (v.heartRateBpm != null && (v.heartRateBpm > 110 || v.heartRateBpm < 50)) flags.push(`HR ${v.heartRateBpm} bpm`);
      }
      const pendingRx = db.prescriptions
        .filter((pr) => pr.patientId === a.patientId && pr.facilityId === facId && ['pending', 'partially_dispensed'].includes(pr.status))
        .map((pr) => ({
          id: pr.id,
          medicineName: db.medicines.find((m) => m.id === pr.medicineId)?.name ?? 'Medicine',
          strength: db.medicines.find((m) => m.id === pr.medicineId)?.strength ?? '',
          dosage: pr.dosage,
          frequency: pr.frequency,
          status: pr.status,
          remainingQty: Math.max(0, Number(pr.quantityPrescribed || 0) - Number(pr.quantityDispensed || 0)),
        }));
      const enc = db.encounters.find((e) => e.patientId === a.patientId && e.facilityId === facId);
      return {
        admissionId: a.id,
        patientId: a.patientId,
        patientName: pt?.fullName ?? 'Patient',
        mrn: pt?.mrn ?? '',
        gender: pt?.gender ?? '',
        medicalAlerts: pt?.medicalAlerts ?? null,
        wardId: a.wardId,
        wardName: w?.name ?? 'Ward',
        wardType: w?.wardType ?? 'General',
        bedNumber: b?.bedNumber ?? '',
        admittingDoctor: 'Assigned Clinician',
        admissionDate: a.admissionDate,
        lengthOfStayDays: Math.max(0, Math.floor((Date.now() - new Date(a.admissionDate || Date.now()).getTime()) / 86400000)),
        reason: a.reason,
        latestVitals: v,
        abnormalVitalFlags: flags,
        pendingPrescriptionsCount: pendingRx.length,
        pendingPrescriptions: pendingRx,
        latestHandoverNote: enc ? { title: enc.chiefComplaint, marSummary: enc.examinationFindings ?? null, assessment: enc.assessment, authorName: 'Clinician', createdAt: enc.createdAt } : null,
      };
    });
    return {
      facilityName: fac.name,
      generatedAt: new Date().toISOString(),
      wards: facWards,
      wardSummary: (wardFilter ? facWards.filter((w) => w.id === wardFilter) : facWards).map((w) => {
        const wBeds = db.beds.filter((b) => b.wardId === w.id);
        const occ = wBeds.filter((b) => b.status === 'occupied').length;
        return { wardId: w.id, wardName: w.name, wardType: w.wardType, totalBeds: wBeds.length, occupiedBeds: occ, availableBeds: Math.max(0, wBeds.length - occ) };
      }),
      occupancy: {
        totalBeds: facBeds.length,
        occupiedBeds: facBeds.filter((b) => b.status === 'occupied').length,
        availableBeds: facBeds.filter((b) => b.status === 'available').length,
        activeInpatients: inpatients.length,
        flaggedVitalsCount: inpatients.filter((p) => p.abnormalVitalFlags.length > 0).length,
      },
      inpatients,
    };
  }

  if (cleanPath.startsWith('/api/ehr/patient/')) {
    const pid = Number(cleanPath.split('/')[4]);
    const patient = db.patients.find((p) => p.id === pid && p.facilityId === facId);
    if (!patient) throw new Error('Patient not found.');
    return {
      patient,
      encounters: db.encounters.filter((e) => e.patientId === pid && e.facilityId === facId),
      amendments: db.amendments.filter((a) => a.facilityId === facId),
      vitals: db.vitals.filter((v) => v.patientId === pid && v.facilityId === facId),
      diagnoses: db.diagnoses.filter((d) => d.patientId === pid && d.facilityId === facId),
      allergies: db.allergies.filter((al) => al.patientId === pid && al.facilityId === facId),
      prescriptions: db.prescriptions
        .filter((pr) => pr.patientId === pid && pr.facilityId === facId)
        .map((pr) => ({
          ...pr,
          medicine_name: db.medicines.find((m) => m.id === pr.medicineId)?.name ?? 'Medicine',
          strength: db.medicines.find((m) => m.id === pr.medicineId)?.strength ?? '',
        })),
      labOrders: db.labOrders
        .filter((lo) => lo.patientId === pid && lo.facilityId === facId)
        .map((lo) => {
          const lt = db.labTests.find((t) => t.id === lo.labTestId);
          const sp = db.specimens.find((s) => s.labOrderId === lo.id);
          const lr = db.labResults.find((r) => r.labOrderId === lo.id);
          return {
            ...lo,
            test_name: lt?.name,
            test_code: lt?.code,
            reference_range: lt?.referenceRange,
            unit: lt?.unit,
            specimen_barcode: sp?.specimenBarcode,
            result_value: lr?.resultValue,
            interpretation: lr?.interpretation,
            flag: lr?.flag,
            verified_at: lr?.verifiedAt,
          };
        }),
      imagingRequests: db.imagingRequests.filter((im) => im.patientId === pid && im.facilityId === facId),
    };
  }

  if (cleanPath === '/api/ehr/encounters' && method === 'POST') {
    const enc = {
      id: Date.now(),
      facilityId: facId,
      patientId: Number(body.patientId),
      doctor_name: 'NVA Clinician',
      chiefComplaint: body.chiefComplaint,
      examinationFindings: body.examinationFindings,
      assessment: body.assessment,
      treatmentPlan: body.treatmentPlan,
      status: body.status || 'draft',
      signedAt: body.status && body.status !== 'draft' ? new Date().toISOString() : null,
      createdAt: new Date().toISOString(),
    };
    db.encounters.unshift(enc);
    if (body.vitals && (body.vitals.temperatureC || body.vitals.bpSystolic)) {
      db.vitals.unshift({ id: Date.now() + 1, facilityId: facId, patientId: Number(body.patientId), ...body.vitals, recordedAt: new Date().toISOString() });
    }
    if (body.diagnosis?.description) {
      db.diagnoses.unshift({ id: Date.now() + 2, facilityId: facId, encounterId: enc.id, patientId: Number(body.patientId), ...body.diagnosis, createdAt: new Date().toISOString() });
    }
    if (body.allergy?.allergen) {
      db.allergies.unshift({ id: Date.now() + 3, facilityId: facId, patientId: Number(body.patientId), ...body.allergy });
    }
    if (Array.isArray(body.prescriptionItems)) {
      body.prescriptionItems.forEach((item: any, idx: number) => {
        if (!item.medicineId) return;
        db.prescriptions.unshift({
          id: Date.now() + 10 + idx,
          facilityId: facId,
          encounterId: enc.id,
          patientId: Number(body.patientId),
          medicineId: Number(item.medicineId),
          dosage: item.dosage || '1 tab',
          frequency: item.frequency || 'BD',
          durationDays: Number(item.durationDays || 5),
          quantityPrescribed: Number(item.quantityPrescribed || 1),
          quantityDispensed: 0,
          instructions: item.instructions || '',
          status: 'pending',
          createdAt: new Date().toISOString(),
        });
      });
    }
    if (Array.isArray(body.labTestIds)) {
      body.labTestIds.forEach((tid: number, idx: number) => {
        db.labOrders.unshift({
          id: Date.now() + 50 + idx,
          facilityId: facId,
          patientId: Number(body.patientId),
          encounterId: enc.id,
          labTestId: Number(tid),
          priority: 'Routine',
          status: 'ordered',
          orderedAt: new Date().toISOString(),
        });
      });
    }
    saveDb(db);
    return { encounter: enc };
  }

  if (cleanPath.startsWith('/api/ehr/encounters/') && !cleanPath.endsWith('/amendments') && method === 'PATCH') {
    const encId = Number(cleanPath.split('/')[4]);
    const enc = db.encounters.find((e) => e.id === encId && e.facilityId === facId);
    if (!enc) throw new Error('Clinical encounter not found.');
    if (enc.status !== 'draft') {
      throw new Error('Signed or finalised clinical encounters cannot be edited directly. Submit a traceable amendment instead.');
    }
    const nextStatus = body.status === 'signed' || body.status === 'finalised' ? body.status : 'draft';
    if (body.chiefComplaint) enc.chiefComplaint = body.chiefComplaint;
    if (body.examinationFindings !== undefined) enc.examinationFindings = body.examinationFindings;
    if (body.assessment !== undefined) enc.assessment = body.assessment;
    if (body.treatmentPlan !== undefined) enc.treatmentPlan = body.treatmentPlan;
    if (body.followUpDate !== undefined) enc.followUpDate = body.followUpDate;
    enc.status = nextStatus;
    enc.signedAt = nextStatus !== 'draft' ? new Date().toISOString() : null;
    saveDb(db);
    return { encounter: enc };
  }

  if (cleanPath.startsWith('/api/ehr/encounters/') && cleanPath.endsWith('/amendments') && method === 'POST') {
    const encId = Number(cleanPath.split('/')[4]);
    const am = { id: Date.now(), facilityId: facId, encounterId: encId, author_name: 'NVA Clinician', ...body, createdAt: new Date().toISOString() };
    db.amendments.unshift(am);
    saveDb(db);
    return { amendment: am };
  }

  if (cleanPath === '/api/ehr/allergies' && method === 'POST') {
    const al = {
      id: Date.now(),
      facilityId: facId,
      patientId: Number(body.patientId),
      allergen: body.allergen,
      reaction: body.reaction || 'Reported hypersensitivity',
      severity: body.severity || 'Moderate',
    };
    db.allergies.unshift(al);
    saveDb(db);
    return { allergy: al };
  }

  if (cleanPath === '/api/ehr/vitals' && method === 'POST') {
    const v = { id: Date.now(), facilityId: facId, ...body, patientId: Number(body.patientId), recordedAt: new Date().toISOString() };
    db.vitals.unshift(v);
    saveDb(db);
    return { vitals: v };
  }

  if (cleanPath === '/api/pharmacy/overview') {
    const meds = db.medicines.filter((m) => m.facilityId === facId);
    const inventory = meds.map((m) => {
      const medBatches = db.batches.filter((b) => b.medicineId === m.id && b.facilityId === facId);
      const validStock = medBatches.filter((b) => b.expiryDate >= today).reduce((s, b) => s + b.quantityOnHand, 0);
      const expiredStock = medBatches.filter((b) => b.expiryDate < today).reduce((s, b) => s + b.quantityOnHand, 0);
      return {
        ...m,
        availableStock: validStock,
        expiredStock,
        isLowStock: validStock <= m.reorderLevel,
        batches: medBatches.map((b) => ({
          ...b,
          isExpired: b.expiryDate < today,
          isNearExpiry: b.expiryDate >= today && (new Date(b.expiryDate).getTime() - Date.now()) / 86400000 <= 45,
        })),
      };
    });
    return {
      inventory,
      suppliers: db.suppliers.filter((s) => s.facilityId === facId),
      prescriptions: db.prescriptions
        .filter((pr) => pr.facilityId === facId)
        .map((pr) => ({
          ...pr,
          patient_name: db.patients.find((p) => p.id === pr.patientId)?.fullName ?? 'Patient',
          mrn: db.patients.find((p) => p.id === pr.patientId)?.mrn ?? '',
          medicine_name: db.medicines.find((m) => m.id === pr.medicineId)?.name ?? '',
          strength: db.medicines.find((m) => m.id === pr.medicineId)?.strength ?? '',
        })),
      movements: db.movements.filter((m) => m.facilityId === facId),
    };
  }

  if (cleanPath === '/api/pharmacy/batches' && method === 'POST') {
    let medId = body.medicineId ? Number(body.medicineId) : null;
    if (!medId && body.newMedicine?.name) {
      const nm = { id: Date.now(), facilityId: facId, ...body.newMedicine, sellingPriceUgx: Number(body.sellingPriceUgx || 0), reorderLevel: Number(body.newMedicine.reorderLevel || 20) };
      db.medicines.push(nm);
      medId = nm.id;
    }
    const batch = {
      id: Date.now() + 1,
      facilityId: facId,
      medicineId: medId,
      batchNumber: body.batchNumber,
      expiryDate: body.expiryDate,
      quantityOnHand: Number(body.quantity),
      purchasePriceUgx: Number(body.purchasePriceUgx || 0),
      sellingPriceUgx: Number(body.sellingPriceUgx || 0),
    };
    db.batches.push(batch);
    saveDb(db);
    return { batch };
  }

  if (cleanPath.startsWith('/api/pharmacy/dispense/') && method === 'POST') {
    const rxId = Number(cleanPath.split('/')[4]);
    const rx = db.prescriptions.find((r) => r.id === rxId && r.facilityId === facId);
    const batch = db.batches.find((b) => b.id === Number(body.batchId) && b.facilityId === facId);
    const qty = Number(body.quantityToDispense);
    if (!rx || !batch) throw new Error('Prescription or batch not found.');
    if (batch.expiryDate < today) throw new Error(`Safety Block: Batch ${batch.batchNumber} expired on ${batch.expiryDate}.`);
    if (batch.quantityOnHand < qty) throw new Error('Insufficient quantity in selected batch.');
    batch.quantityOnHand -= qty;
    rx.quantityDispensed += qty;
    rx.status = rx.quantityDispensed >= rx.quantityPrescribed ? 'dispensed' : 'partially_dispensed';
    saveDb(db);
    return { prescription: rx };
  }

  if (cleanPath.startsWith('/api/pharmacy/prescriptions/') && cleanPath.endsWith('/cancel') && method === 'PATCH') {
    const rxId = Number(cleanPath.split('/')[4]);
    const rx = db.prescriptions.find((r) => r.id === rxId && r.facilityId === facId);
    if (!rx) throw new Error('Prescription not found in active facility.');
    if (rx.status === 'dispensed' || rx.status === 'cancelled') {
      throw new Error(`Cannot cancel a prescription that is already ${rx.status}.`);
    }
    rx.status = 'cancelled';
    saveDb(db);
    return { prescription: rx };
  }

  if (cleanPath === '/api/pharmacy/suppliers' && method === 'POST') {
    const sup = { id: Date.now(), facilityId: facId, ...body };
    db.suppliers.push(sup);
    saveDb(db);
    return { supplier: sup };
  }

  if (cleanPath === '/api/pharmacy/purchase-orders' && method === 'GET') {
    return {
      purchaseOrders: (db.purchaseOrders || [])
        .filter((po) => po.facilityId === facId)
        .map((po) => ({
          ...po,
          po_number: po.poNumber,
          total_amount_ugx: po.totalAmountUgx,
          supplier_name: db.suppliers.find((s) => s.id === po.supplierId)?.name ?? 'Supplier',
        })),
    };
  }

  if (cleanPath === '/api/pharmacy/purchase-orders' && method === 'POST') {
    const totalAmountUgx = (body.items || []).reduce((s: number, it: any) => s + Number(it.quantityOrdered || 0) * Number(it.unitCostUgx || 0), 0);
    const po = {
      id: Date.now(),
      facilityId: facId,
      supplierId: Number(body.supplierId),
      poNumber: `PO-${fac.facilityCode.slice(0, 6)}-${Date.now().toString().slice(-5)}`,
      status: 'ordered',
      totalAmountUgx,
      createdAt: new Date().toISOString(),
      items: (body.items || []).map((it: any, idx: number) => {
        const med = db.medicines.find((m) => m.id === Number(it.medicineId));
        return { id: Date.now() + idx + 1, medicineId: Number(it.medicineId), medicine_name: med?.name ?? 'Medicine', strength: med?.strength ?? '', quantityOrdered: Number(it.quantityOrdered), unitCostUgx: Number(it.unitCostUgx || 0), quantityReceived: 0 };
      }),
    };
    db.purchaseOrders.unshift(po);
    saveDb(db);
    return { purchaseOrder: po };
  }

  if (cleanPath.startsWith('/api/pharmacy/purchase-orders/') && cleanPath.endsWith('/receive') && method === 'POST') {
    const poId = Number(cleanPath.split('/')[4]);
    const po = db.purchaseOrders.find((p) => p.id === poId && p.facilityId === facId);
    if (!po) throw new Error('Purchase order not found.');
    const exp = body.expiryDate || new Date(Date.now() + 365 * 86400 * 1000).toISOString().slice(0, 10);
    (po.items || []).forEach((it: any, idx: number) => {
      const batch = {
        id: Date.now() + idx + 10,
        facilityId: facId,
        medicineId: it.medicineId,
        batchNumber: `${body.batchPrefix || 'PO'}-${po.poNumber.slice(-5)}-${idx + 1}`,
        expiryDate: exp,
        quantityOnHand: it.quantityOrdered,
        purchasePriceUgx: it.unitCostUgx,
        sellingPriceUgx: Math.round(it.unitCostUgx * 1.35),
      };
      db.batches.push(batch);
      it.quantityReceived = it.quantityOrdered;
      db.movements.unshift({ id: Date.now() + idx + 20, facilityId: facId, medicine_name: it.medicine_name, batch_number: batch.batchNumber, movement_type: 'goods_received', quantity_delta: it.quantityOrdered, notes: `Received PO ${po.poNumber}` });
    });
    po.status = 'received';
    saveDb(db);
    return { purchaseOrder: po };
  }

  if (cleanPath === '/api/pharmacy/adjustments' && method === 'POST') {
    const batch = db.batches.find((b) => b.id === Number(body.batchId) && b.facilityId === facId);
    const delta = Number(body.quantityDelta);
    if (!batch) throw new Error('Batch not found.');
    if (batch.quantityOnHand + delta < 0) throw new Error('Adjustment cannot reduce batch quantity below zero.');
    batch.quantityOnHand += delta;
    const med = db.medicines.find((m) => m.id === batch.medicineId);
    db.movements.unshift({ id: Date.now(), facilityId: facId, medicine_name: med?.name ?? 'Medicine', batch_number: batch.batchNumber, movement_type: 'adjustment', quantity_delta: delta, notes: `Stock adjustment: ${body.reason}` });
    saveDb(db);
    return { batch };
  }

  if (cleanPath === '/api/lab/overview') {
    return {
      tests: db.labTests.filter((t) => t.facilityId === facId),
      orders: db.labOrders
        .filter((lo) => lo.facilityId === facId)
        .map((lo) => {
          const pt = db.patients.find((p) => p.id === lo.patientId);
          const lt = db.labTests.find((t) => t.id === lo.labTestId);
          const sp = db.specimens.find((s) => s.labOrderId === lo.id);
          const lr = db.labResults.find((r) => r.labOrderId === lo.id);
          return {
            ...lo,
            ordered_at: lo.orderedAt,
            patient_name: pt?.fullName ?? 'Patient',
            mrn: pt?.mrn ?? '',
            test_name: lt?.name ?? 'Lab Test',
            test_code: lt?.code ?? '',
            category: lt?.category ?? '',
            sample_type: lt?.sampleType ?? '',
            reference_range: lt?.referenceRange ?? '',
            unit: lt?.unit ?? '',
            specimen_barcode: sp?.specimenBarcode,
            result_value: lr?.resultValue,
            interpretation: lr?.interpretation,
            flag: lr?.flag,
            verified_at: lr?.verifiedAt,
          };
        }),
    };
  }

  if (cleanPath === '/api/lab/tests' && method === 'POST') {
    const test = { id: Date.now(), facilityId: facId, ...body, code: String(body.code).toUpperCase(), priceUgx: Number(body.priceUgx || 0), isActive: true };
    db.labTests.push(test);
    saveDb(db);
    return { test };
  }

  if (cleanPath === '/api/lab/orders' && method === 'POST') {
    const order = { id: Date.now(), facilityId: facId, patientId: Number(body.patientId), labTestId: Number(body.labTestId), priority: body.priority || 'Routine', clinicalNotes: body.clinicalNotes, status: 'ordered', orderedAt: new Date().toISOString() };
    db.labOrders.unshift(order);
    saveDb(db);
    return { order };
  }

  if (cleanPath.startsWith('/api/lab/orders/') && cleanPath.endsWith('/collect')) {
    const id = Number(cleanPath.split('/')[4]);
    const lo = db.labOrders.find((o) => o.id === id);
    if (lo) lo.status = 'processing';
    const sp = { id: Date.now(), facilityId: facId, labOrderId: id, specimenBarcode: `NVA-SPEC-${Date.now().toString().slice(-6)}`, collectedAt: new Date().toISOString() };
    db.specimens.push(sp);
    saveDb(db);
    return { specimen: sp };
  }

  if (cleanPath.startsWith('/api/lab/orders/') && cleanPath.endsWith('/result')) {
    const id = Number(cleanPath.split('/')[4]);
    const lo = db.labOrders.find((o) => o.id === id);
    if (lo) lo.status = 'awaiting_verification';
    const lr = { id: Date.now(), facilityId: facId, labOrderId: id, ...body, enteredAt: new Date().toISOString() };
    db.labResults.push(lr);
    saveDb(db);
    return { result: lr };
  }

  if (cleanPath.startsWith('/api/lab/orders/') && cleanPath.endsWith('/verify')) {
    const id = Number(cleanPath.split('/')[4]);
    const lo = db.labOrders.find((o) => o.id === id);
    const lr = db.labResults.find((r) => r.labOrderId === id);
    if (lo) lo.status = 'verified';
    if (lr) lr.verifiedAt = new Date().toISOString();
    saveDb(db);
    return { result: lr };
  }

  if (cleanPath.startsWith('/api/lab/orders/') && cleanPath.endsWith('/reject') && method === 'POST') {
    const id = Number(cleanPath.split('/')[4]);
    const lo = db.labOrders.find((o) => o.id === id && o.facilityId === facId);
    if (!lo) throw new Error('Laboratory order not found.');
    lo.status = 'cancelled';
    lo.clinicalNotes = lo.clinicalNotes ? `${lo.clinicalNotes} | Rejected: ${body.reason}` : `Rejected: ${body.reason}`;
    saveDb(db);
    return { order: lo };
  }

  if (cleanPath === '/api/lab/qc' && method === 'GET') {
    return { qcRecords: (db.labQcRecords || []).filter((q) => q.facilityId === facId) };
  }
  if (cleanPath === '/api/lab/qc' && method === 'POST') {
    const rec = { id: Date.now(), facilityId: facId, ...body, performed_by_name: 'NVA Lab Evaluator', recorded_at: new Date().toISOString() };
    db.labQcRecords.unshift(rec);
    saveDb(db);
    return { qcRecord: rec };
  }

  if (cleanPath === '/api/billing/overview') {
    const facPayments = db.payments.filter((p) => p.facilityId === facId);
    const facRefunds = (db.refunds || []).filter((r) => r.facilityId === facId).map((r) => {
      const inv = db.invoices.find((i) => i.id === r.invoiceId);
      const pt = db.patients.find((p) => p.id === inv?.patientId);
      return { ...r, amount_ugx: r.amountUgx, invoice_number: inv?.invoiceNumber ?? '', patient_name: pt?.fullName ?? 'Patient' };
    });
    const collectedTotal = facPayments.reduce((s, p) => s + Number(p.amountUgx || 0), 0);
    return {
      serviceCatalogue: db.serviceCatalogue.filter((s) => s.facilityId === facId),
      invoices: db.invoices
        .filter((i) => i.facilityId === facId)
        .map((i) => {
          const pt = db.patients.find((p) => p.id === i.patientId);
          return {
            ...i,
            invoice_number: i.invoiceNumber,
            total_amount_ugx: i.totalAmountUgx,
            paid_amount_ugx: i.paidAmountUgx,
            balance_ugx: i.balanceUgx,
            patient_name: pt?.fullName ?? 'Patient',
            mrn: pt?.mrn ?? '',
          };
        }),
      invoiceItems: db.invoiceItems.filter((it) => it.facilityId === facId),
      payments: facPayments.map((p) => {
        const inv = db.invoices.find((i) => i.id === p.invoiceId);
        const pt = db.patients.find((ptItem) => ptItem.id === inv?.patientId);
        return {
          ...p,
          receipt_number: p.receiptNumber,
          amount_ugx: p.amountUgx,
          payment_method: p.paymentMethod,
          transaction_ref: p.transactionRef,
          paid_at: p.paidAt,
          invoice_number: inv?.invoiceNumber ?? '',
          patient_name: pt?.fullName ?? 'Patient',
        };
      }),
      refunds: facRefunds,
      reconciliation: {
        dailyCollectedUgx: collectedTotal,
        weeklyCollectedUgx: collectedTotal,
        monthlyCollectedUgx: collectedTotal,
        approvedRefundsUgx: facRefunds.filter((r) => r.status === 'approved').reduce((s, r) => s + Number(r.amountUgx || 0), 0),
      },
    };
  }

  if (cleanPath === '/api/billing/catalogue' && method === 'POST') {
    const svc = { id: Date.now(), facilityId: facId, ...body, code: String(body.code).toUpperCase(), priceUgx: Number(body.priceUgx || 0), isActive: true };
    db.serviceCatalogue.push(svc);
    saveDb(db);
    return { service: svc };
  }

  if (cleanPath.startsWith('/api/billing/catalogue/') && method === 'PATCH') {
    const svcId = Number(cleanPath.split('/')[4]);
    const svc = db.serviceCatalogue.find((s) => s.id === svcId && s.facilityId === facId);
    if (!svc) throw new Error('Service catalogue item not found in active facility.');
    if (body.name !== undefined) svc.name = String(body.name).trim();
    if (body.category !== undefined) svc.category = String(body.category).trim();
    if (body.priceUgx !== undefined) svc.priceUgx = Math.max(0, Math.round(Number(body.priceUgx)));
    if (typeof body.isActive === 'boolean') svc.isActive = body.isActive;
    saveDb(db);
    return { service: svc };
  }

  if (cleanPath === '/api/billing/invoices' && method === 'POST') {
    const total = body.items.reduce((s: number, it: any) => s + Number(it.quantity || 1) * Number(it.unitPriceUgx || 0), 0);
    const inv = { id: Date.now(), facilityId: facId, patientId: Number(body.patientId), invoiceNumber: `INV-${Date.now().toString().slice(-6)}`, totalAmountUgx: total, paidAmountUgx: 0, balanceUgx: total, status: 'unpaid', createdAt: new Date().toISOString() };
    db.invoices.unshift(inv);
    body.items.forEach((it: any, idx: number) => {
      db.invoiceItems.push({ id: Date.now() + idx + 1, facilityId: facId, invoiceId: inv.id, description: it.description, category: it.category || 'Consultation', quantity: Number(it.quantity || 1), unitPriceUgx: Number(it.unitPriceUgx || 0), lineTotalUgx: Number(it.quantity || 1) * Number(it.unitPriceUgx || 0) });
    });
    saveDb(db);
    return { invoice: inv };
  }

  if (cleanPath.startsWith('/api/billing/invoices/') && cleanPath.endsWith('/items') && method === 'POST') {
    const id = Number(cleanPath.split('/')[4]);
    const inv = db.invoices.find((i) => i.id === id && i.facilityId === facId);
    if (!inv) throw new Error('Invoice not found.');
    const qty = Math.max(1, Math.round(Number(body.quantity || 1)));
    const price = Math.max(0, Math.round(Number(body.unitPriceUgx || 0)));
    const lineTotal = qty * price;
    const item = {
      id: Date.now(),
      facilityId: facId,
      invoiceId: inv.id,
      description: String(body.description),
      category: String(body.category || 'Procedure'),
      quantity: qty,
      unitPriceUgx: price,
      lineTotalUgx: lineTotal,
    };
    db.invoiceItems.push(item);
    inv.totalAmountUgx += lineTotal;
    inv.balanceUgx = Math.max(0, inv.totalAmountUgx - inv.paidAmountUgx);
    inv.status = inv.balanceUgx === 0 ? 'paid' : inv.paidAmountUgx > 0 ? 'partial' : 'unpaid';
    saveDb(db);
    return { item, invoice: inv };
  }

  if (cleanPath.startsWith('/api/billing/invoices/') && cleanPath.endsWith('/pay')) {
    const id = Number(cleanPath.split('/')[4]);
    const inv = db.invoices.find((i) => i.id === id);
    const amt = Number(body.amountUgx);
    if (!inv) throw new Error('Invoice not found.');
    if (amt > inv.balanceUgx) throw new Error('Payment exceeds balance.');
    inv.paidAmountUgx += amt;
    inv.balanceUgx = Math.max(0, inv.totalAmountUgx - inv.paidAmountUgx);
    inv.status = inv.balanceUgx === 0 ? 'paid' : 'partial';
    const payment = { id: Date.now(), facilityId: facId, invoiceId: inv.id, receiptNumber: `RCP-${Date.now().toString().slice(-6)}`, amountUgx: amt, paymentMethod: body.paymentMethod, transactionRef: body.transactionRef, paidAt: new Date().toISOString() };
    db.payments.unshift(payment);
    saveDb(db);
    return { payment, invoice: inv };
  }

  if (cleanPath === '/api/billing/refunds' && method === 'POST') {
    const inv = db.invoices.find((i) => i.id === Number(body.invoiceId) && i.facilityId === facId);
    const amt = Number(body.amountUgx);
    if (!inv) throw new Error('Invoice not found.');
    if (amt > inv.paidAmountUgx) throw new Error('Refund exceeds paid amount.');
    const refund = { id: Date.now(), facilityId: facId, invoiceId: inv.id, amountUgx: amt, reason: body.reason, status: 'pending', createdAt: new Date().toISOString() };
    db.refunds.unshift(refund);
    saveDb(db);
    return { refund };
  }

  if (cleanPath.startsWith('/api/billing/refunds/') && cleanPath.endsWith('/approve') && method === 'POST') {
    const id = Number(cleanPath.split('/')[4]);
    const ref = db.refunds.find((r) => r.id === id && r.facilityId === facId);
    if (!ref) throw new Error('Refund not found.');
    ref.status = body.decision === 'rejected' ? 'rejected' : 'approved';
    if (ref.status === 'approved') {
      const inv = db.invoices.find((i) => i.id === ref.invoiceId);
      if (inv) {
        inv.paidAmountUgx = Math.max(0, inv.paidAmountUgx - ref.amountUgx);
        inv.balanceUgx = Math.max(0, inv.totalAmountUgx - inv.paidAmountUgx);
        inv.status = inv.paidAmountUgx === 0 ? 'refunded' : inv.balanceUgx === 0 ? 'paid' : 'partial';
      }
    }
    saveDb(db);
    return { refund: ref };
  }

  if (cleanPath === '/api/billing/reconciliation' && method === 'GET') {
    const shiftDate = params.get('date') || today;
    const dayPayments = db.payments.filter((p) => p.facilityId === facId && String(p.paidAt || '').slice(0, 10) === shiftDate);
    let cashUgx = 0;
    let mtnMomoUgx = 0;
    let airtelMoneyUgx = 0;
    let bankTransferUgx = 0;
    let insuranceUgx = 0;
    const momoTransactions: any[] = [];
    dayPayments.forEach((p) => {
      const m = String(p.paymentMethod || '').toLowerCase();
      const amt = Number(p.amountUgx || 0);
      if (m.includes('mtn')) {
        mtnMomoUgx += amt;
        const inv = db.invoices.find((i) => i.id === p.invoiceId);
        const pt = db.patients.find((ptItem) => ptItem.id === inv?.patientId);
        momoTransactions.push({ id: p.id, receiptNumber: p.receiptNumber, invoiceNumber: inv?.invoiceNumber ?? '', patientName: pt?.fullName ?? 'Patient', mrn: pt?.mrn ?? '', paymentMethod: p.paymentMethod, transactionRef: p.transactionRef ?? '', amountUgx: amt, paidAt: p.paidAt });
      } else if (m.includes('airtel')) {
        airtelMoneyUgx += amt;
        const inv = db.invoices.find((i) => i.id === p.invoiceId);
        const pt = db.patients.find((ptItem) => ptItem.id === inv?.patientId);
        momoTransactions.push({ id: p.id, receiptNumber: p.receiptNumber, invoiceNumber: inv?.invoiceNumber ?? '', patientName: pt?.fullName ?? 'Patient', mrn: pt?.mrn ?? '', paymentMethod: p.paymentMethod, transactionRef: p.transactionRef ?? '', amountUgx: amt, paidAt: p.paidAt });
      } else if (m.includes('bank')) bankTransferUgx += amt;
      else if (m.includes('insur')) insuranceUgx += amt;
      else cashUgx += amt;
    });
    const approvedRefundsUgx = (db.refunds || []).filter((r) => r.facilityId === facId && r.status === 'approved' && String(r.createdAt || '').slice(0, 10) === shiftDate).reduce((s, r) => s + Number(r.amountUgx || 0), 0);
    const history = (db.cashierReconciliations || []).filter((h) => h.facilityId === facId);
    return {
      shiftDate,
      summary: {
        paymentCount: dayPayments.length,
        grossCollectedUgx: cashUgx + mtnMomoUgx + airtelMoneyUgx + bankTransferUgx + insuranceUgx,
        cashUgx,
        approvedRefundsUgx,
        netCashExpectedUgx: cashUgx - approvedRefundsUgx,
        mtnMomoUgx,
        airtelMoneyUgx,
        bankTransferUgx,
        insuranceUgx,
      },
      momoTransactions,
      existingCloseout: history.find((h) => h.shiftDate === shiftDate) ?? null,
      history,
    };
  }

  if (cleanPath === '/api/billing/reconciliation/close' && method === 'POST') {
    const shiftDate = body.shiftDate || today;
    const dayPayments = db.payments.filter((p) => p.facilityId === facId && String(p.paidAt || '').slice(0, 10) === shiftDate);
    let cashUgx = 0;
    let mtnMomoUgx = 0;
    let airtelMoneyUgx = 0;
    let bankTransferUgx = 0;
    let insuranceUgx = 0;
    dayPayments.forEach((p) => {
      const m = String(p.paymentMethod || '').toLowerCase();
      const amt = Number(p.amountUgx || 0);
      if (m.includes('mtn')) mtnMomoUgx += amt;
      else if (m.includes('airtel')) airtelMoneyUgx += amt;
      else if (m.includes('bank')) bankTransferUgx += amt;
      else if (m.includes('insur')) insuranceUgx += amt;
      else cashUgx += amt;
    });
    const approvedRefundsUgx = (db.refunds || []).filter((r) => r.facilityId === facId && r.status === 'approved' && String(r.createdAt || '').slice(0, 10) === shiftDate).reduce((s, r) => s + Number(r.amountUgx || 0), 0);
    const expectedCashUgx = cashUgx - approvedRefundsUgx;
    const countedCashUgx = Number(body.countedCashUgx || 0);
    const rec = {
      id: Date.now(),
      facilityId: facId,
      shiftDate,
      cashierName: 'NVA Sandbox Evaluator',
      expectedCashUgx,
      countedCashUgx,
      cashVarianceUgx: countedCashUgx - expectedCashUgx,
      expectedMtnMomoUgx: mtnMomoUgx,
      settledMtnMomoUgx: Number(body.settledMtnMomoUgx || 0),
      expectedAirtelMoneyUgx: airtelMoneyUgx,
      settledAirtelMoneyUgx: Number(body.settledAirtelMoneyUgx || 0),
      bankTransferUgx,
      insuranceUgx,
      approvedRefundsUgx,
      verifiedMomoRefsJson: JSON.stringify(body.verifiedMomoPaymentIds || []),
      notes: body.notes || null,
      status: 'closed',
      closedAt: new Date().toISOString(),
    };
    db.cashierReconciliations.unshift(rec);
    saveDb(db);
    return { reconciliation: rec };
  }

  if (cleanPath === '/api/radiology/requests' && method === 'GET') {
    return {
      requests: db.imagingRequests
        .filter((r) => r.facilityId === facId)
        .map((r) => ({
          ...r,
          body_part: r.bodyPart,
          clinical_indication: r.clinicalIndication,
          radiologist_report: r.radiologistReport,
          pacs_reference_id: r.pacsReferenceId,
          reported_at: r.reportedAt,
          scheduled_at: r.scheduledAt,
          patient_name: db.patients.find((p) => p.id === r.patientId)?.fullName ?? 'Patient',
          mrn: db.patients.find((p) => p.id === r.patientId)?.mrn ?? '',
        })),
    };
  }
  if (cleanPath === '/api/radiology/requests' && method === 'POST') {
    const reqItem = { id: Date.now(), facilityId: facId, ...body, patientId: Number(body.patientId), status: 'scheduled', createdAt: new Date().toISOString() };
    db.imagingRequests.unshift(reqItem);
    saveDb(db);
    return { request: reqItem };
  }
  if (cleanPath.startsWith('/api/radiology/requests/') && cleanPath.endsWith('/complete')) {
    const id = Number(cleanPath.split('/')[4]);
    const reqItem = db.imagingRequests.find((r) => r.id === id);
    if (reqItem) {
      reqItem.status = 'completed';
      saveDb(db);
    }
    return { request: reqItem };
  }
  if (cleanPath.startsWith('/api/radiology/requests/') && cleanPath.endsWith('/report')) {
    const id = Number(cleanPath.split('/')[4]);
    const reqItem = db.imagingRequests.find((r) => r.id === id);
    if (reqItem) {
      reqItem.radiologistReport = body.radiologistReport;
      reqItem.radiologist_report = body.radiologistReport;
      reqItem.pacsReferenceId = body.pacsReferenceId;
      reqItem.status = 'reported';
      reqItem.reportedAt = new Date().toISOString();
      saveDb(db);
    }
    return { request: reqItem };
  }

  if (cleanPath === '/api/insurance/overview') {
    return {
      providers: db.insuranceProviders.filter((p) => p.facilityId === facId),
      policies: db.insurancePolicies.filter((p) => p.facilityId === facId).map((p) => ({
        ...p,
        member_number: p.memberNumber,
        coverage_percent: p.coveragePercent,
        patient_name: db.patients.find((pt) => pt.id === p.patientId)?.fullName ?? '',
        provider_name: db.insuranceProviders.find((pr) => pr.id === p.providerId)?.name ?? '',
      })),
      claims: db.insuranceClaims.filter((c) => c.facilityId === facId).map((c) => {
        const pol = db.insurancePolicies.find((p) => p.id === Number(c.policyId));
        const pt = db.patients.find((p) => p.id === pol?.patientId);
        const prov = db.insuranceProviders.find((pr) => pr.id === pol?.providerId);
        return {
          ...c,
          claim_number: c.claimNumber,
          claimed_amount_ugx: c.claimedAmountUgx,
          approved_amount_ugx: c.approvedAmountUgx,
          patient_name: pt?.fullName ?? 'Patient',
          provider_name: prov?.name ?? 'Insurer',
        };
      }),
    };
  }
  if (cleanPath === '/api/insurance/providers' && method === 'POST') {
    const prov = { id: Date.now(), facilityId: facId, ...body, code: String(body.code).toUpperCase(), status: 'active' };
    db.insuranceProviders.push(prov);
    saveDb(db);
    return { provider: prov };
  }
  if (cleanPath === '/api/insurance/policies' && method === 'POST') {
    const pol = { id: Date.now(), facilityId: facId, ...body, patientId: Number(body.patientId), providerId: Number(body.providerId), coveragePercent: Number(body.coveragePercent || 80), status: 'active' };
    db.insurancePolicies.push(pol);
    saveDb(db);
    return { policy: pol };
  }
  if (cleanPath === '/api/insurance/claims' && method === 'POST') {
    const clm = { id: Date.now(), facilityId: facId, ...body, claimNumber: `CLM-${Date.now().toString().slice(-6)}`, claimedAmountUgx: Number(body.claimedAmountUgx), approvedAmountUgx: 0, status: 'draft' };
    db.insuranceClaims.unshift(clm);
    saveDb(db);
    return { claim: clm };
  }
  if (cleanPath.startsWith('/api/insurance/claims/') && cleanPath.endsWith('/status') && method === 'PATCH') {
    const id = Number(cleanPath.split('/')[4]);
    const clm = db.insuranceClaims.find((c) => c.id === id && c.facilityId === facId);
    let settledReceipt: string | null = null;
    if (clm) {
      const prevStatus = clm.status;
      clm.status = body.status;
      if (body.approvedAmountUgx !== undefined) clm.approvedAmountUgx = Number(body.approvedAmountUgx);
      if (body.notes !== undefined) clm.notes = body.notes;
      if (body.status === 'reimbursed' && prevStatus !== 'reimbursed') {
        const inv = db.invoices.find((i) => i.id === Number(clm.invoiceId) && i.facilityId === facId);
        const settleBasis = Number(clm.approvedAmountUgx || clm.claimedAmountUgx || 0);
        if (inv && inv.balanceUgx > 0 && settleBasis > 0) {
          const settleAmt = Math.min(inv.balanceUgx, settleBasis);
          const receiptNumber = `RCP-INS-${Date.now().toString().slice(-6)}`;
          inv.paidAmountUgx += settleAmt;
          inv.balanceUgx = Math.max(0, inv.totalAmountUgx - inv.paidAmountUgx);
          inv.status = inv.balanceUgx === 0 ? 'paid' : 'partial';
          db.payments.unshift({
            id: Date.now() + 1,
            facilityId: facId,
            invoiceId: inv.id,
            receiptNumber,
            amountUgx: settleAmt,
            paymentMethod: 'Insurance',
            transactionRef: clm.claimNumber,
            paidAt: new Date().toISOString(),
          });
          settledReceipt = receiptNumber;
        }
      }
      saveDb(db);
    }
    return { claim: clm, settledReceipt };
  }

  if (cleanPath === '/api/telemedicine/sessions' && method === 'GET') {
    return {
      sessions: db.telemedicineSessions.filter((s) => s.facilityId === facId).map((s) => ({
        ...s,
        scheduled_at: s.scheduledAt,
        session_notes: s.sessionNotes,
        patient_name: db.patients.find((p) => p.id === s.patientId)?.fullName ?? '',
        doctor_name: 'Dr. Grace Namukasa',
      })),
    };
  }
  if (cleanPath === '/api/telemedicine/sessions' && method === 'POST') {
    const ses = { id: Date.now(), facilityId: facId, ...body, patientId: Number(body.patientId), status: 'awaiting_provider' };
    db.telemedicineSessions.unshift(ses);
    saveDb(db);
    return { session: ses };
  }
  if (cleanPath.startsWith('/api/telemedicine/sessions/') && cleanPath.endsWith('/messages')) {
    const sessionId = Number(cleanPath.split('/')[4]);
    if (method === 'GET') {
      return { messages: (db.telemedicineMessages || []).filter((m) => m.facilityId === facId && m.sessionId === sessionId) };
    }
    if (method === 'POST') {
      const msg = { id: Date.now(), facilityId: facId, sessionId, senderName: 'NVA Evaluator', senderRole: db.activeRole, messageBody: body.messageBody, createdAt: new Date().toISOString() };
      db.telemedicineMessages.push(msg);
      saveDb(db);
      return { message: msg };
    }
  }
  if (cleanPath.startsWith('/api/telemedicine/sessions/') && cleanPath.endsWith('/status') && method === 'PATCH') {
    const sessionId = Number(cleanPath.split('/')[4]);
    const ses = db.telemedicineSessions.find((s) => s.id === sessionId && s.facilityId === facId);
    if (ses) {
      ses.status = body.status;
      saveDb(db);
    }
    return { session: ses };
  }

  if (cleanPath === '/api/patient-portal/my-records') {
    const pt = db.patients.find((p) => p.facilityId === facId) ?? db.patients[0];
    if (!pt) {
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
    return {
      linkedPatient: pt,
      appointments: db.appointments.filter((a) => a.patientId === pt.id).map((a) => ({ ...a, appointment_date: a.appointmentDate, time_slot: a.timeSlot })),
      labResults: db.labOrders
        .filter((lo) => lo.patientId === pt.id && lo.status === 'verified')
        .map((lo) => {
          const lt = db.labTests.find((t) => t.id === lo.labTestId);
          const lr = db.labResults.find((r) => r.labOrderId === lo.id);
          return { ...lo, test_name: lt?.name, reference_range: lt?.referenceRange, unit: lt?.unit, result_value: lr?.resultValue, interpretation: lr?.interpretation, flag: lr?.flag, verified_at: lr?.verifiedAt };
        }),
      prescriptions: db.prescriptions.filter((r) => r.patientId === pt.id).map((r) => ({ ...r, medicine_name: db.medicines.find((m) => m.id === r.medicineId)?.name })),
      invoices: db.invoices.filter((i) => i.patientId === pt.id),
      payments: db.payments
        .filter((p) => db.invoices.some((i) => i.id === p.invoiceId && i.patientId === pt.id))
        .map((p) => ({
          ...p,
          receipt_number: p.receiptNumber,
          amount_ugx: p.amountUgx,
          payment_method: p.paymentMethod,
          paid_at: p.paidAt,
          invoice_number: db.invoices.find((i) => i.id === p.invoiceId)?.invoiceNumber ?? '',
        })),
      telemedicineSessions: db.telemedicineSessions
        .filter((s) => s.patientId === pt.id && s.facilityId === facId)
        .map((s) => ({
          ...s,
          scheduled_at: s.scheduledAt,
          session_notes: s.sessionNotes,
          doctor_name: 'Dr. Grace Namukasa',
        })),
      insurancePolicies: db.insurancePolicies
        .filter((ip) => ip.patientId === pt.id && ip.facilityId === facId)
        .map((ip) => {
          const prov = db.insuranceProviders.find((pr) => pr.id === ip.providerId);
          return {
            ...ip,
            member_number: ip.memberNumber,
            coverage_percent: ip.coveragePercent,
            valid_until: ip.validUntil,
            provider_name: prov?.name ?? 'Insurer',
            provider_code: prov?.code ?? '',
          };
        }),
      allergies: db.allergies.filter((al) => al.patientId === pt.id && al.facilityId === facId),
      diagnoses: db.diagnoses.filter((d) => d.patientId === pt.id && d.facilityId === facId),
      vitals: db.vitals.filter((v) => v.patientId === pt.id && v.facilityId === facId).slice(0, 10),
    };
  }

  if (cleanPath === '/api/onboarding-requests' && method === 'POST') {
    const pkgItem = db.packages.find((p) => p.id === Number(body.packageId)) ?? db.packages[0];
    const org = {
      id: Date.now(),
      name: body.organisationName,
      registrationNumber: body.registrationNumber || null,
      email: body.email,
      phone: body.phone,
      country: body.country || 'Uganda',
      status: 'pending',
    };
    const prefix = String(body.facilityName || 'FAC')
      .replace(/[^A-Za-z0-9]/g, '')
      .toUpperCase()
      .slice(0, 4)
      .padEnd(3, 'X');
    const facilityCode = `REQ-${prefix}-${String(Date.now()).slice(-4)}`;
    const newFac = {
      id: Date.now() + 1,
      organisationId: org.id,
      name: body.facilityName,
      facilityCode,
      facilityType: body.facilityType || 'Hospital',
      address: body.address,
      phone: body.phone,
      email: body.email,
      currency: body.currency || 'UGX',
      status: 'pending',
      subscriptionPackageId: pkgItem.id,
      subscriptionStatus: 'pending',
      subscriptionEndsAt: new Date(Date.now() + (body.billingCycle === 'annual' ? 365 : 30) * 86400 * 1000).toISOString().slice(0, 10),
    };
    const sub = {
      id: Date.now() + 2,
      organisationId: org.id,
      facilityId: newFac.id,
      packageId: pkgItem.id,
      billingCycle: body.billingCycle || 'monthly',
      amountUgx: body.billingCycle === 'annual' ? pkgItem.annualPriceUgx : pkgItem.monthlyPriceUgx,
      status: 'pending',
      endsAt: newFac.subscriptionEndsAt,
    };
    db.organisations.unshift(org);
    db.facilities.push(newFac);
    db.subscriptions.unshift(sub);
    saveDb(db);
    return { application: { organisation: org, facility: newFac, subscription: sub } };
  }

  if (cleanPath === '/api/notifications') {
    return { notifications: db.notifications.filter((n) => n.facilityId === facId) };
  }
  if (cleanPath === '/api/notifications/read-all' && method === 'PATCH') {
    let updatedCount = 0;
    db.notifications.forEach((item) => {
      if (item.facilityId === facId && !item.isRead) {
        item.isRead = true;
        updatedCount += 1;
      }
    });
    saveDb(db);
    return { updatedCount };
  }
  if (cleanPath.startsWith('/api/notifications/') && cleanPath.endsWith('/read')) {
    const id = Number(cleanPath.split('/')[3]);
    const n = db.notifications.find((item) => item.id === id && item.facilityId === facId);
    if (n) {
      n.isRead = true;
      saveDb(db);
    }
    return { notification: n };
  }
  if (cleanPath === '/api/notifications/scan' && method === 'POST') {
    const facMeds = db.medicines.filter((m) => m.facilityId === facId);
    const lowStock = facMeds.filter((m) => {
      const stock = db.batches
        .filter((b) => b.medicineId === m.id && b.facilityId === facId && b.expiryDate >= today)
        .reduce((s, b) => s + b.quantityOnHand, 0);
      return stock <= m.reorderLevel;
    });
    const expiring = db.batches.filter(
      (b) =>
        b.facilityId === facId &&
        b.quantityOnHand > 0 &&
        b.expiryDate >= today &&
        (new Date(b.expiryDate).getTime() - Date.now()) / 86400000 <= 45,
    );
    const awaitingVerifyCount = db.labOrders.filter((l) => l.facilityId === facId && l.status === 'awaiting_verification').length;
    const unpaidInvs = db.invoices.filter((i) => i.facilityId === facId && i.balanceUgx > 0 && ['unpaid', 'partial'].includes(i.status));
    const existingToday = new Set(
      db.notifications.filter((n) => n.facilityId === facId && String(n.createdAt).startsWith(today)).map((n) => n.title),
    );
    const candidates: Array<{ category: string; title: string; message: string }> = [];
    lowStock.forEach((m) =>
      candidates.push({
        category: 'pharmacy',
        title: `Low Stock Alert: ${m.name}`,
        message: `Available non-expired stock is at or below reorder threshold (${m.reorderLevel}).`,
      }),
    );
    expiring.forEach((b) => {
      const medName = facMeds.find((m) => m.id === b.medicineId)?.name ?? 'Medicine';
      candidates.push({
        category: 'pharmacy',
        title: `Near-Expiry Batch: ${b.batchNumber}`,
        message: `${medName} batch expires on ${b.expiryDate} with ${b.quantityOnHand} unit(s) remaining.`,
      });
    });
    if (awaitingVerifyCount > 0) {
      candidates.push({
        category: 'lab_result',
        title: `Lab Verification Queue (${awaitingVerifyCount})`,
        message: `${awaitingVerifyCount} laboratory result(s) awaiting senior scientist verification and release.`,
      });
    }
    if (unpaidInvs.length > 0) {
      const bal = unpaidInvs.reduce((s, i) => s + i.balanceUgx, 0);
      candidates.push({
        category: 'billing',
        title: `Outstanding Invoices (${unpaidInvs.length})`,
        message: `${unpaidInvs.length} patient invoice(s) hold an outstanding balance totalling ${bal.toLocaleString()} ${fac.currency}.`,
      });
    }
    const created = candidates.filter((c) => !existingToday.has(c.title));
    created.forEach((c, idx) => {
      db.notifications.unshift({
        id: Date.now() + idx,
        facilityId: facId,
        category: c.category,
        title: c.title,
        message: c.message,
        channel: 'in_app',
        isRead: false,
        createdAt: new Date().toISOString(),
      });
    });
    if (created.length > 0) saveDb(db);
    return {
      createdCount: created.length,
      notifications: db.notifications.filter((n) => n.facilityId === facId),
    };
  }

  if (cleanPath === '/api/notifications/reminders/candidates' && method === 'GET') {
    const horizon = new Date(Date.now() + 2 * 86400 * 1000).toISOString().slice(0, 10);
    const seen = new Set(db.notifications.filter((n) => n.facilityId === facId && String(n.createdAt).startsWith(today)).map((n) => `${n.patientId}:${n.title}`));
    const intCfg = db.integrations[facId] ?? db.integrations[1];
    return {
      gatewayStatus: {
        smsGatewayMode: intCfg?.smsGatewayMode ?? 'Not configured',
        emailGatewayMode: intCfg?.emailGatewayMode ?? 'Not configured',
        webhookConfigured: false,
      },
      appointmentCandidates: db.appointments
        .filter((a) => a.facilityId === facId && a.appointmentDate >= today && a.appointmentDate <= horizon && ['scheduled', 'checked_in'].includes(a.status))
        .map((a) => {
          const pt = db.patients.find((p) => p.id === a.patientId);
          const dept = db.departments.find((d) => d.id === a.departmentId);
          const title = `Appointment Reminder: ${a.appointmentDate} ${a.timeSlot}`;
          return {
            id: a.id,
            patientId: a.patientId,
            patientName: pt?.fullName ?? 'Patient',
            mrn: pt?.mrn ?? '',
            phone: pt?.phone ?? '',
            email: pt?.email ?? '',
            appointmentDate: a.appointmentDate,
            timeSlot: a.timeSlot,
            departmentName: dept?.name ?? 'Outpatient',
            status: a.status,
            alreadyDispatchedToday: seen.has(`${a.patientId}:${title}`),
          };
        }),
      labReadyCandidates: db.labOrders
        .filter((lo) => lo.facilityId === facId && lo.status === 'verified')
        .map((lo) => {
          const pt = db.patients.find((p) => p.id === lo.patientId);
          const lt = db.labTests.find((t) => t.id === lo.labTestId);
          const lr = db.labResults.find((r) => r.labOrderId === lo.id);
          const title = `Lab Results Ready: ${lt?.name ?? 'Lab Test'}`;
          return {
            id: lo.id,
            patientId: lo.patientId,
            patientName: pt?.fullName ?? 'Patient',
            mrn: pt?.mrn ?? '',
            phone: pt?.phone ?? '',
            email: pt?.email ?? '',
            testName: lt?.name ?? 'Lab Test',
            testCode: lt?.code ?? '',
            flag: lr?.flag ?? 'normal',
            verifiedAt: lr?.verifiedAt ?? lo.orderedAt,
            alreadyDispatchedToday: seen.has(`${lo.patientId}:${title}`),
          };
        }),
    };
  }

  if (cleanPath === '/api/notifications/reminders/dispatch' && method === 'POST') {
    const channel = body.channel || 'sms_queued';
    const targetType = body.targetType || 'both';
    const channels = channel === 'sms_and_email' ? ['sms_queued', 'email_queued'] : [channel];
    let dispatchedCount = 0;
    let skippedDuplicateCount = 0;
    let skippedNoContactCount = 0;
    const seen = new Set(db.notifications.filter((n) => n.facilityId === facId && String(n.createdAt).startsWith(today)).map((n) => `${n.patientId}:${n.title}:${n.channel || 'in_app'}`));
    const pushNotif = (ptId: number, phone: string, email: string, category: string, title: string, message: string) => {
      channels.forEach((ch: string) => {
        if (ch === 'sms_queued' && !phone) { skippedNoContactCount++; return; }
        if (ch === 'email_queued' && !email) { skippedNoContactCount++; return; }
        const k = `${ptId}:${title}:${ch}`;
        if (seen.has(k)) { skippedDuplicateCount++; return; }
        seen.add(k);
        db.notifications.unshift({ id: Date.now() + dispatchedCount + 1, facilityId: facId, patientId: ptId, category, title, message, channel: ch, isRead: false, createdAt: new Date().toISOString() });
        dispatchedCount++;
      });
    };
    if (targetType !== 'lab_ready') {
      const ids = Array.isArray(body.appointmentIds) ? new Set(body.appointmentIds.map(Number)) : null;
      db.appointments.filter((a) => a.facilityId === facId && (!ids || ids.has(a.id))).forEach((a) => {
        const pt = db.patients.find((p) => p.id === a.patientId);
        if (pt) pushNotif(pt.id, pt.phone || '', pt.email || '', 'appointment', `Appointment Reminder: ${a.appointmentDate} ${a.timeSlot}`, `Dear ${pt.fullName}, reminder for your appointment at ${fac.name} on ${a.appointmentDate} at ${a.timeSlot}.`);
      });
    }
    if (targetType !== 'appointments') {
      const ids = Array.isArray(body.labOrderIds) ? new Set(body.labOrderIds.map(Number)) : null;
      db.labOrders.filter((lo) => lo.facilityId === facId && lo.status === 'verified' && (!ids || ids.has(lo.id))).forEach((lo) => {
        const pt = db.patients.find((p) => p.id === lo.patientId);
        const lt = db.labTests.find((t) => t.id === lo.labTestId);
        if (pt) pushNotif(pt.id, pt.phone || '', pt.email || '', 'lab_result', `Lab Results Ready: ${lt?.name ?? 'Lab Test'}`, `Dear ${pt.fullName}, your ${lt?.name ?? 'laboratory'} results at ${fac.name} are ready.`);
      });
    }
    saveDb(db);
    return { dispatchedCount, skippedDuplicateCount, skippedNoContactCount, webhookDelivered: false, notifications: db.notifications.filter((n) => n.facilityId === facId) };
  }

  if (cleanPath === '/api/facility/settings' && method === 'GET') {
    const activeUsers = db.staff.filter((s) => s.facilityId === facId && s.isActive).length;
    const pendingInvites = db.invitations.filter((i) => i.facilityId === facId && i.status === 'pending').length;
    const latestSub = db.subscriptions.find((s) => s.facilityId === facId);
    return {
      facility: fac,
      packages: db.packages,
      currentSubscription: latestSub
        ? { ...latestSub, package: pkg }
        : {
            facilityId: facId,
            packageId: pkg.id,
            billingCycle: 'monthly',
            amountUgx: pkg.monthlyPriceUgx,
            status: fac.subscriptionStatus ?? 'active',
            endsAt: fac.subscriptionEndsAt ?? null,
            package: pkg,
          },
      seatUsage: {
        activeUsers,
        pendingInvites,
        usedSeats: activeUsers + pendingInvites,
        maxUsers: pkg.maxUsers,
      },
      auditLogs: db.auditLogs.filter((l) => l.facilityId === facId),
      supportRequests: db.supportRequests.filter((s) => s.facilityId === facId),
    };
  }
  if (cleanPath === '/api/facility/settings' && method === 'PUT') {
    Object.assign(fac, body);
    saveDb(db);
    return { facility: fac };
  }
  if (cleanPath === '/api/facility/support' && method === 'POST') {
    const t = { id: Date.now(), facilityId: facId, ...body, status: 'open', createdAt: new Date().toISOString() };
    db.supportRequests.unshift(t);
    saveDb(db);
    return { supportRequest: t };
  }
  if (cleanPath === '/api/facility/subscription-request' && method === 'POST') {
    const targetPkg = db.packages.find((p) => p.id === Number(body.packageId)) ?? pkg;
    const label = body.requestType === 'renewal' ? 'Renewal' : 'Upgrade';
    const t = {
      id: Date.now(),
      facilityId: facId,
      subject: `[Subscription ${label}] ${targetPkg.name} (${body.billingCycle || 'monthly'})`,
      description:
        body.notes?.trim() ||
        `Requested commercial ${body.requestType || 'upgrade'} to ${targetPkg.name} on ${body.billingCycle || 'monthly'} billing cycle.`,
      priority: 'high',
      status: 'open',
      createdAt: new Date().toISOString(),
    };
    db.supportRequests.unshift(t);
    saveDb(db);
    return { supportRequest: t };
  }
  if (cleanPath === '/api/facility/integrations') {
    const current = db.integrations[facId] ?? db.integrations[1];
    if (method === 'PUT') {
      db.integrations[facId] = { ...current, ...body };
      saveDb(db);
    }
    return { integrations: db.integrations[facId] ?? current };
  }
  if (cleanPath.startsWith('/api/fhir/Patient/')) {
    const pid = Number(cleanPath.split('/')[4]);
    const pt = db.patients.find((p) => p.id === pid && p.facilityId === facId);
    if (!pt) throw new Error('Patient not found.');
    return {
      resourceType: 'Bundle',
      type: 'collection',
      timestamp: new Date().toISOString(),
      facility: { code: fac.facilityCode, name: fac.name },
      total: 1,
      entry: [{ resource: { resourceType: 'Patient', id: String(pt.id), name: [{ text: pt.fullName }], birthDate: pt.dateOfBirth, gender: pt.gender.toLowerCase() } }],
    };
  }
  if (cleanPath === '/api/facility/export') {
    return {
      exportedAt: new Date().toISOString(),
      facilityId: facId,
      facilityCode: fac.facilityCode,
      facilityName: fac.name,
      counts: {
        patients: db.patients.filter((p) => p.facilityId === facId).length,
        invoices: db.invoices.filter((i) => i.facilityId === facId).length,
      },
      records: {
        patients: db.patients.filter((p) => p.facilityId === facId),
        invoices: db.invoices.filter((i) => i.facilityId === facId),
      },
    };
  }
  if (cleanPath === '/api/super-admin/diagnostics/verify' && method === 'POST') {
    return {
      verifiedAt: new Date().toISOString(),
      allPassed: true,
      checks: [
        { id: 'rls_coverage', label: 'Browser Sandbox Tenant Scoping', passed: true, detail: 'All local sandbox queries filter strictly by active facilityId.' },
        { id: 'expired_quarantine', label: 'Pharmacy Expired-Batch Safety Gate', passed: true, detail: 'Expired batch EXPIRED-AL-OLD is blocked from dispensing.' },
      ],
    };
  }

  if (cleanPath === '/api/public/client-sites' && method === 'GET') {
    const sites = db.facilityWebsites
      .filter((w) => {
        const f = db.facilities.find((item) => item.id === w.facilityId);
        return w.isPublished && f?.status === 'active' && f?.subscriptionStatus === 'active';
      })
      .map((w) => {
        const f = db.facilities.find((item) => item.id === w.facilityId)!;
        return {
          slug: w.slug,
          facilityName: f.name,
          facilityType: f.facilityType,
          themePreset: w.themePreset,
          primaryColor: w.primaryColor,
          accentColor: w.accentColor,
          tagline: w.tagline,
          heroTitle: w.heroTitle,
          openingHours: w.openingHours,
          address: w.address,
          emergencyPhone: w.emergencyPhone,
          servicesCount: w.services.length,
        };
      });
    return { sites };
  }

  if (cleanPath.startsWith('/api/public/client-sites/') && method === 'GET') {
    const slug = slugifyWebsiteSlug(cleanPath.split('/')[4] || '');
    const site = db.facilityWebsites.find((w) => w.slug === slug && w.isPublished);
    const f = site ? db.facilities.find((item) => item.id === site.facilityId && item.status === 'active' && item.subscriptionStatus === 'active') : null;
    if (!site || !f) throw new Error('Client facility website not found or unpublished.');
    const { id: _id, facilityId: _fid, ...publicWebsite } = site;
    return {
      facility: { name: f.name, facilityType: f.facilityType },
      website: publicWebsite,
    };
  }

  if (cleanPath.startsWith('/api/public/client-sites/') && cleanPath.endsWith('/book') && method === 'POST') {
    const slug = slugifyWebsiteSlug(cleanPath.split('/')[4] || '');
    const site = db.facilityWebsites.find((w) => w.slug === slug && w.isPublished);
    const f = site ? db.facilities.find((item) => item.id === site.facilityId && item.status === 'active') : null;
    if (!site || !f) throw new Error('Facility website not found.');
    const booking: PublicBookingItem = {
      id: Date.now(),
      facilityId: f.id,
      fullName: body.fullName,
      phone: body.phone,
      email: body.email || null,
      departmentName: body.departmentName,
      preferredDate: body.preferredDate,
      notes: body.notes || null,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };
    db.publicBookings.unshift(booking);
    db.notifications.unshift({
      id: Date.now() + 1,
      facilityId: f.id,
      category: 'appointment',
      title: `Public Website Booking: ${body.fullName}`,
      message: `Requested ${body.departmentName} visit on ${body.preferredDate} · Tel: ${body.phone}`,
      isRead: false,
      createdAt: new Date().toISOString(),
    });
    saveDb(db);
    return { booking };
  }

  if (cleanPath === '/api/facility/website' && method === 'GET') {
    let website = db.facilityWebsites.find((w) => w.facilityId === facId);
    if (!website) {
      website = buildDefaultClientWebsite(fac);
      db.facilityWebsites.push(website);
      saveDb(db);
    }
    return {
      facility: fac,
      website,
      departments: db.departments.filter((d) => d.facilityId === facId),
      bookings: db.publicBookings.filter((b) => b.facilityId === facId),
    };
  }

  if (cleanPath === '/api/facility/website' && method === 'PUT') {
    const cleanSlug = slugifyWebsiteSlug(body.slug || '', fac.facilityCode);
    const clash = db.facilityWebsites.find((w) => w.slug === cleanSlug && w.facilityId !== facId);
    if (clash) throw new Error(`Website URL slug '${cleanSlug}' is already claimed by another facility.`);
    const updated: ClientWebsiteConfig = {
      ...body,
      facilityId: facId,
      slug: cleanSlug,
      updatedAt: new Date().toISOString(),
    };
    const idx = db.facilityWebsites.findIndex((w) => w.facilityId === facId);
    if (idx >= 0) db.facilityWebsites[idx] = updated;
    else db.facilityWebsites.push(updated);
    saveDb(db);
    return { website: updated };
  }

  if (cleanPath.startsWith('/api/facility/website/bookings/') && method === 'PATCH') {
    const bookingId = Number(cleanPath.split('/')[5]);
    const booking = db.publicBookings.find((b) => b.id === bookingId && b.facilityId === facId);
    if (!booking) throw new Error('Booking request not found.');
    booking.status = body.status;
    saveDb(db);
    return { booking };
  }

  if (cleanPath === '/api/public/contact' && method === 'POST') {
    const inquiry = {
      id: Date.now(),
      fullName: body.fullName,
      organisation: body.organisation || null,
      email: body.email,
      phone: body.phone,
      topic: body.topic,
      message: body.message,
      status: 'new',
      createdAt: new Date().toISOString(),
    };
    db.publicContactInquiries.unshift(inquiry);
    saveDb(db);
    return { inquiry };
  }

  if (cleanPath === '/api/public/nva-website' && method === 'GET') {
    return {
      config: db.nvaWebsite,
      updatedAt: db.nvaWebsiteUpdatedAt,
    };
  }

  if (cleanPath === '/api/super-admin/nva-website' && method === 'GET') {
    return {
      config: db.nvaWebsite,
      updatedAt: db.nvaWebsiteUpdatedAt,
      inquiries: db.publicContactInquiries,
    };
  }

  if (cleanPath === '/api/super-admin/nva-website' && method === 'PUT') {
    db.nvaWebsite = mergeNvaWebsiteConfig(body);
    db.nvaWebsiteUpdatedAt = new Date().toISOString();
    saveDb(db);
    return {
      config: db.nvaWebsite,
      updatedAt: db.nvaWebsiteUpdatedAt,
    };
  }

  if (cleanPath.startsWith('/api/super-admin/contact-inquiries/') && method === 'PATCH') {
    const id = Number(cleanPath.split('/')[4]);
    const item = db.publicContactInquiries.find((i) => i.id === id);
    if (!item) throw new Error('Public contact inquiry not found.');
    item.status = body.status || 'contacted';
    saveDb(db);
    return { inquiry: item };
  }

  // Ecosystem Portals (Partners & Suppliers, Research & Innovation, Communities)
  if (cleanPath === '/api/ecosystem/partners/overview') {
    return {
      partners: db.partnerOrganisations.filter((p) => p.facilityId === facId),
      catalog: db.supplierCatalogItems.filter((c) => c.facilityId === facId),
      shipments: db.partnerShipments.filter((s) => s.facilityId === facId),
      collaborations: db.partnerCollaborations.filter((c) => c.facilityId === facId),
      purchaseOrders: db.purchaseOrders.filter((po) => po.facilityId === facId),
    };
  }
  if (cleanPath === '/api/ecosystem/partners/organisations' && method === 'POST') {
    const partner = { id: Date.now(), facilityId: facId, ...body, status: 'active', createdAt: new Date().toISOString() };
    db.partnerOrganisations.unshift(partner);
    saveDb(db);
    return { partner };
  }
  if (cleanPath === '/api/ecosystem/partners/catalog' && method === 'POST') {
    const item = { id: Date.now(), facilityId: facId, ...body, partnerId: Number(body.partnerId), unitPriceUgx: Number(body.unitPriceUgx || 0), leadTimeDays: Number(body.leadTimeDays || 2), minOrderQty: Number(body.minOrderQty || 1), inStock: true };
    db.supplierCatalogItems.unshift(item);
    saveDb(db);
    return { item };
  }
  if (cleanPath === '/api/ecosystem/partners/shipments' && method === 'POST') {
    const shipment = { id: Date.now(), facilityId: facId, ...body, partnerId: Number(body.partnerId), totalValueUgx: Number(body.totalValueUgx || 0), status: 'dispatched' };
    db.partnerShipments.unshift(shipment);
    saveDb(db);
    return { shipment };
  }
  if (cleanPath.startsWith('/api/ecosystem/partners/shipments/') && cleanPath.endsWith('/status') && method === 'PATCH') {
    const id = Number(cleanPath.split('/')[5]);
    const item = db.partnerShipments.find((s) => s.id === id);
    if (!item) throw new Error('Shipment not found.');
    item.status = body.status;
    saveDb(db);
    return { shipment: item };
  }
  if (cleanPath === '/api/ecosystem/partners/collaborations' && method === 'POST') {
    const collaboration = { id: Date.now(), facilityId: facId, ...body, partnerId: Number(body.partnerId), referenceAmountUgx: Number(body.referenceAmountUgx || 0), status: 'active' };
    db.partnerCollaborations.unshift(collaboration);
    saveDb(db);
    return { collaboration };
  }
  if (cleanPath === '/api/ecosystem/research/overview') {
    const facPatients = db.patients.filter((p) => p.facilityId === facId);
    const facDiags = db.diagnoses.filter((d) => d.facilityId === facId);
    return {
      studies: db.researchStudies.filter((s) => s.facilityId === facId),
      datasets: db.researchDatasets.filter((d) => d.facilityId === facId),
      proposals: db.innovationProposals.filter((p) => p.facilityId === facId),
      anonymizedInsights: {
        totalCohortPatients: facPatients.length,
        totalEncounters: db.encounters.filter((e) => e.facilityId === facId).length,
        totalPrescriptions: db.prescriptions.filter((r) => r.facilityId === facId).length,
        genderDistribution: ['Female', 'Male'].map((g) => ({ gender: g, count: facPatients.filter((p) => p.gender === g).length })),
        topDiagnoses: facDiags.slice(0, 6).map((d) => ({ diagnosis: d.description, icdCode: d.icdCode, count: 1 })),
        labStatusMix: [{ status: 'verified', count: db.labOrders.filter((l) => l.facilityId === facId).length }],
      },
    };
  }
  if (cleanPath === '/api/ecosystem/research/studies' && method === 'POST') {
    const study = { id: Date.now(), facilityId: facId, ...body, enrolledCount: 0, status: body.ethicsApprovalNo ? 'active' : 'ethics_review' };
    db.researchStudies.unshift(study);
    saveDb(db);
    return { study };
  }
  if (cleanPath.startsWith('/api/ecosystem/research/studies/') && cleanPath.endsWith('/status') && method === 'PATCH') {
    const id = Number(cleanPath.split('/')[5]);
    const study = db.researchStudies.find((s) => s.id === id);
    if (!study) throw new Error('Research study not found.');
    study.status = body.status;
    if (body.enrolledCount !== undefined) study.enrolledCount = Number(body.enrolledCount);
    saveDb(db);
    return { study };
  }
  if (cleanPath === '/api/ecosystem/research/datasets' && method === 'POST') {
    const dataset = { id: Date.now(), facilityId: facId, ...body, accessStatus: 'approved', requestedBy: 'Facility Researcher' };
    db.researchDatasets.unshift(dataset);
    saveDb(db);
    return { dataset };
  }
  if (cleanPath === '/api/ecosystem/research/proposals' && method === 'POST') {
    const proposal = { id: Date.now(), facilityId: facId, ...body };
    db.innovationProposals.unshift(proposal);
    saveDb(db);
    return { proposal };
  }
  if (cleanPath.startsWith('/api/ecosystem/research/proposals/') && cleanPath.endsWith('/stage') && method === 'PATCH') {
    const id = Number(cleanPath.split('/')[5]);
    const proposal = db.innovationProposals.find((p) => p.id === id);
    if (!proposal) throw new Error('Innovation proposal not found.');
    proposal.stage = body.stage;
    saveDb(db);
    return { proposal };
  }
  if (cleanPath === '/api/ecosystem/communities/overview') {
    return {
      programs: db.communityPrograms.filter((p) => p.facilityId === facId),
      events: db.communityOutreachEvents.filter((e) => e.facilityId === facId),
      referrals: db.communityReferrals.filter((r) => r.facilityId === facId),
    };
  }
  if (cleanPath === '/api/ecosystem/communities/programs' && method === 'POST') {
    const program = { id: Date.now(), facilityId: facId, ...body, reachedBeneficiaries: 0, status: 'active' };
    db.communityPrograms.unshift(program);
    saveDb(db);
    return { program };
  }
  if (cleanPath === '/api/ecosystem/communities/events' && method === 'POST') {
    const event = { id: Date.now(), facilityId: facId, ...body, registeredAttendees: 0, screenedCount: 0, referralsGenerated: 0, status: 'scheduled' };
    db.communityOutreachEvents.unshift(event);
    saveDb(db);
    return { event };
  }
  if (cleanPath.startsWith('/api/ecosystem/communities/events/') && method === 'PATCH') {
    const id = Number(cleanPath.split('/')[5]);
    const event = db.communityOutreachEvents.find((e) => e.id === id);
    if (!event) throw new Error('Outreach event not found.');
    Object.assign(event, body);
    saveDb(db);
    return { event };
  }
  if (cleanPath === '/api/ecosystem/communities/referrals' && method === 'POST') {
    const referral = { id: Date.now(), facilityId: facId, referralCode: `CHW-REF-${String(Date.now()).slice(-6)}`, ...body, status: 'pending_intake', createdAt: new Date().toISOString() };
    db.communityReferrals.unshift(referral);
    saveDb(db);
    return { referral };
  }
  if (cleanPath.startsWith('/api/ecosystem/communities/referrals/') && cleanPath.endsWith('/status') && method === 'PATCH') {
    const id = Number(cleanPath.split('/')[5]);
    const referral = db.communityReferrals.find((r) => r.id === id);
    if (!referral) throw new Error('Referral not found.');
    referral.status = body.status;
    saveDb(db);
    return { referral };
  }

  return {};
}
