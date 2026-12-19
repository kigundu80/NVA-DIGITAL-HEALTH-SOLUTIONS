import { db } from './index.ts';
import {
  admissions,
  allergies,
  ambulanceFleet,
  appointments,
  auditLogs,
  backupLogs,
  beds,
  bloodInventoryUnits,
  clinicalEncounters,
  communityOutreachEvents,
  communityPrograms,
  communityReferrals,
  departments,
  diagnoses,
  facilities,
  facilityWebsites,
  hospitalAssets,
  imagingRequests,
  immunizationRecords,
  innovationProposals,
  insuranceClaims,
  insurancePolicies,
  insuranceProviders,
  invoiceItems,
  invoices,
  labOrders,
  labResults,
  labTests,
  maternityRecords,
  medicineBatches,
  medicines,
  notifications,
  nursingNotes,
  operatingTheatres,
  organisations,
  partnerCollaborations,
  partnerOrganisations,
  partnerShipments,
  patients,
  payments,
  prescriptions,
  publicBookings,
  researchDatasets,
  researchStudies,
  serviceCatalogue,
  socialMediaAccounts,
  specimens,
  staffShifts,
  stockMovements,
  storageDocuments,
  storageQuotas,
  subscriptionPackages,
  subscriptions,
  supplierCatalogItems,
  suppliers,
  supportRequests,
  telemedicineSessions,
  triageAssessments,
  users,
  vitalSigns,
  wards,
} from './schema.ts';
import { ensureTenantRlsPolicies, withTenantDb } from './tenant.ts';
import { slugifyWebsiteSlug } from '../lib/clientWebsite.ts';

let seedPromise: Promise<void> | null = null;

export async function ensureSeedData(): Promise<void> {
  if (!seedPromise) {
    seedPromise = runSeed().catch((err) => {
      seedPromise = null;
      console.error('Seed initialization failed:', err);
    });
  }
  return seedPromise;
}

async function ensureClientWebsitesSeeded(): Promise<void> {
  const existingSites = await db.select({ id: facilityWebsites.id }).from(facilityWebsites).limit(1);
  if (existingSites.length > 0) return;

  const activeFacilities = await db.select().from(facilities).orderBy(facilities.id);
  if (activeFacilities.length === 0) return;

  for (let i = 0; i < activeFacilities.length; i++) {
    const f = activeFacilities[i];
    const isFirst = i === 0;
    const isSecond = i === 1;
    const slug = isFirst
      ? 'kampala-central'
      : isSecond
        ? 'entebbe-lakeside'
        : slugifyWebsiteSlug(f.name, f.facilityCode);

    await db
      .insert(facilityWebsites)
      .values({
        facilityId: f.id,
        slug,
        isPublished: true,
        themePreset: isFirst ? 'emerald_trust' : isSecond ? 'nile_navy' : 'savanna_slate',
        primaryColor: isFirst ? '#123F30' : isSecond ? '#0F2942' : '#1F2D2B',
        accentColor: isFirst ? '#398653' : isSecond ? '#1D6FA5' : '#2E7D6B',
        tagline: isFirst
          ? 'Kololo Flagship Multi-Specialty Hospital · Kampala'
          : isSecond
            ? 'Lakeside Family Care & Rapid Diagnostics · Entebbe'
            : `${f.facilityType} · Powered by NVA Digital Health`,
        heroTitle: isFirst
          ? 'Trusted specialist care for Kampala families, 24 hours a day.'
          : isSecond
            ? 'Prompt outpatient & diagnostic medicine on Portal Road, Entebbe.'
            : `Coordinated modern healthcare at ${f.name}`,
        heroSubtitle: isFirst
          ? 'Board-certified physicians, barcoded ISO-grade clinical laboratory panels, maternity suites, and insurer-integrated billing connected on a single live record.'
          : isSecond
            ? 'Same-day family physician visits, antenatal clinics, accredited rapid laboratory testing, and verified pharmacy dispensing minutes from Entebbe Airport.'
            : 'Digital appointments, verified laboratory diagnostics, and coordinated pharmacy care powered by NVA Digital Health Solutions.',
        aboutTitle: `Welcome to ${f.name}`,
        aboutText: isFirst
          ? 'Located on Kololo Hill Drive, Kampala Central Medical Centre combines senior consultants across internal medicine, cardiology, pediatrics, and maternity with zero-wait digital triage and direct UAP/Jubilee insurance coordination.'
          : `${f.name} provides accessible primary care, preventive health checks, and reliable laboratory & dispensary services tailored to families, travellers, and corporate partners.`,
        missionStatement: isFirst
          ? 'Deliver specialist-led, compassionate hospital care to Kampala families with transparent digital records and zero diagnostic delay.'
          : 'Provide accessible, high-accuracy family medicine and rapid diagnostics to Entebbe residents and travellers every day.',
        servicesJson: JSON.stringify(
          isFirst
            ? [
                {
                  title: 'Outpatient & General Medicine',
                  description: 'Walk-in and scheduled consultations with vitals triage and senior physician review.',
                  departmentCode: 'OPD',
                },
                {
                  title: 'Internal Medicine & Cardiology',
                  description: 'Hypertension management, 12-lead ECG diagnostics, and chronic care follow-ups.',
                  departmentCode: 'MED',
                },
                {
                  title: 'Maternity & Pediatrics',
                  description: 'Antenatal clinics, Victoria Maternity Suite deliveries, and pediatric care.',
                  departmentCode: 'MAT',
                },
                {
                  title: '24/7 Laboratory & Dispensary',
                  description: 'Barcoded hematology, malaria smears, biochemistry, and batch-verified pharmacy.',
                  departmentCode: 'LAB',
                },
              ]
            : [
                {
                  title: 'Primary Care Clinic',
                  description: 'Same-day acute consultations, travel immunizations, and chronic condition reviews.',
                  departmentCode: 'PCC',
                },
                {
                  title: 'Diagnostics & Rapid Lab',
                  description: 'Malaria microscopy, blood sugar screening, CBC panels, and verified digital release.',
                  departmentCode: 'LAB',
                },
                {
                  title: 'Outpatient Pharmacy',
                  description: 'Quality-assured essential medicines with full allergen and batch safety checks.',
                  departmentCode: 'PHM',
                },
              ],
        ),
        highlightsJson: JSON.stringify(
          isFirst
            ? [
                { label: 'Emergency & Wards', value: '24/7 Coverage' },
                { label: 'Accredited Insurers', value: 'UAP & Jubilee Direct' },
                { label: 'Turnaround', value: '30-Min Digital Lab Results' },
              ]
            : [
                { label: 'Clinic Hours', value: '08:00 – 19:00 Daily' },
                { label: 'Diagnostics', value: 'On-Site Barcoded Lab' },
                { label: 'Portal Access', value: 'Instant Digital Records' },
              ],
        ),
        doctorsJson: JSON.stringify(
          isFirst
            ? [
                { name: 'Dr. Grace Namukasa', specialty: 'Head of Outpatient & General Medicine', schedule: 'Mon – Fri · 08:00 – 17:00' },
                { name: 'Dr. Samuel Okello', specialty: 'Consultant Physician & Cardiology', schedule: 'Mon, Wed, Fri · 09:00 – 16:00' },
                { name: 'Dr. Esther Nambi', specialty: 'Maternity & Pediatric Lead', schedule: 'Tue – Sat · 08:30 – 17:30' },
              ]
            : [
                { name: 'Dr. Ivan Ssewanyana', specialty: 'Medical Officer · Primary Care', schedule: 'Mon – Sat · 08:00 – 18:00' },
                { name: 'Diana Akello, MLS', specialty: 'Lead Laboratory Scientist', schedule: 'Mon – Sat · 08:00 – 18:00' },
              ],
        ),
        testimonialsJson: JSON.stringify(
          isFirst
            ? [
                {
                  patientName: 'Grace A.',
                  serviceVisited: 'Maternity & Pediatrics',
                  quote:
                    'Dr. Esther Nambi and the Victoria Maternity Suite nursing team supported us seamlessly from antenatal checkups to delivery, with all results ready digitally.',
                  rating: 5,
                },
                {
                  patientName: 'Ronald M.',
                  serviceVisited: 'Internal Medicine & Cardiology',
                  quote:
                    'My ECG, blood work, and follow-up medication were coordinated without walking between desks. The itemized UAP billing receipt was clear and transparent.',
                  rating: 5,
                },
                {
                  patientName: 'Miriam K.',
                  serviceVisited: '24/7 Clinical Laboratory',
                  quote:
                    'Sample barcode tracking gave us verified malaria and CBC lab results in under thirty minutes directly to our doctor.',
                  rating: 5,
                },
              ]
            : [
                {
                  patientName: 'Peter S.',
                  serviceVisited: 'Primary Care Clinic',
                  quote:
                    'Clean facility and prompt physician attention before my evening flight. The pharmacy verified my prescriptions in minutes.',
                  rating: 5,
                },
                {
                  patientName: 'Harriet N.',
                  serviceVisited: 'Diagnostics & Rapid Lab',
                  quote:
                    'Friendly laboratory staff and accurate wellness screening results without long hospital queues.',
                  rating: 5,
                },
              ],
        ),
        announcementText: isFirst
          ? 'Victoria Maternity Suite wellness checkups and UAP / Jubilee direct billing active daily.'
          : 'Walk-in rapid malaria, glucose, and CBC wellness screenings available with 30-minute turnaround.',
        openingHours: isFirst ? 'Open 24 Hours · Outpatient 07:00 – 20:00' : 'Mon – Sun · 08:00 – 19:00',
        emergencyPhone: f.phone || '+256 414 550 101',
        contactEmail: f.email || 'care@nva.health',
        address: f.address || 'Kampala, Uganda',
        directionsNote: isFirst
          ? 'Located on Plot 42 Kololo Hill Drive, 400m past Kololo Airstrip Roundabout. Dedicated 24/7 ambulance and patient parking bay at Gate A.'
          : 'Situated on Plot 11 Portal Road near Entebbe Botanical Gardens, 8 minutes from Entebbe International Airport.',
        showAppointmentForm: true,
      })
      .onConflictDoNothing();

    if (isFirst) {
      await withTenantDb(f.id, true, async (tx) => {
        await tx.insert(publicBookings).values({
          facilityId: f.id,
          fullName: 'Rebecca Namono',
          phone: '+256 772 614 820',
          email: 'rebecca.namono@example.ug',
          departmentName: 'Internal Medicine & Cardiology',
          preferredDate: new Date(Date.now() + 2 * 86400 * 1000).toISOString().slice(0, 10),
          notes: 'Requesting morning blood pressure and ECG follow-up appointment.',
          status: 'pending',
        });
      });
    }
  }
}

async function ensureEcosystemSeeded(): Promise<void> {
  await withTenantDb(null, true, async (tx) => {
    const existingPartners = await tx.select({ id: partnerOrganisations.id }).from(partnerOrganisations).limit(1);
    if (existingPartners.length > 0) return;

    const activeFacilities = await tx.select().from(facilities).orderBy(facilities.id);
    const fac1 = activeFacilities[0];
    if (!fac1) return;

    const todayStr = new Date().toISOString().slice(0, 10);
    const plus3Days = new Date(Date.now() + 3 * 86400 * 1000).toISOString().slice(0, 10);
    const plus7Days = new Date(Date.now() + 7 * 86400 * 1000).toISOString().slice(0, 10);

    // 1. Partners & Suppliers
    const [p1, p2, p3] = await tx
      .insert(partnerOrganisations)
      .values([
      {
        facilityId: fac1.id,
        name: 'Kampala Pharma Imports Ltd',
        partnerType: 'Pharmaceutical Supplier',
        registrationNo: 'NDA-SUP-4091',
        contactPerson: 'Patrick Ssemwogerere',
        email: 'supply@kampalapharma.ug',
        phone: '+256 772 800 911',
        country: 'Uganda',
        slaLeadDays: 2,
        paymentTerms: 'Net 30',
        status: 'active',
      },
      {
        facilityId: fac1.id,
        name: 'East Africa Diagnostics & Reagents Co.',
        partnerType: 'Diagnostic Partner',
        registrationNo: 'UNBS-LAB-2218',
        contactPerson: 'Beatrice Nantongo',
        email: 'orders@eadiagnostics.org',
        phone: '+256 701 442 190',
        country: 'Uganda',
        slaLeadDays: 3,
        paymentTerms: 'Net 15',
        status: 'active',
      },
      {
        facilityId: fac1.id,
        name: 'Victoria Cold-Chain Logistics',
        partnerType: 'NGO & Logistics',
        registrationNo: 'NVA-LOG-109',
        contactPerson: 'Samuel Kintu',
        email: 'dispatch@victoriacoldchain.ug',
        phone: '+256 782 310 540',
        country: 'Uganda',
        slaLeadDays: 1,
        paymentTerms: 'Contract SLA',
        status: 'active',
      },
    ])
    .returning();

    await tx.insert(supplierCatalogItems).values([
    {
      facilityId: fac1.id,
      partnerId: p1.id,
      itemCode: 'SUP-AMX-500',
      itemName: 'Amoxicillin 500mg Capsules (Box of 100)',
      category: 'Pharmaceuticals',
      unit: 'Box (100)',
      unitPriceUgx: 34000,
      leadTimeDays: 1,
      minOrderQty: 10,
      inStock: true,
    },
    {
      facilityId: fac1.id,
      partnerId: p1.id,
      itemCode: 'SUP-ACT-LA',
      itemName: 'Artemether-Lumefantrine 20/120mg (30 Packs)',
      category: 'Pharmaceuticals',
      unit: 'Carton',
      unitPriceUgx: 92000,
      leadTimeDays: 2,
      minOrderQty: 5,
      inStock: true,
    },
    {
      facilityId: fac1.id,
      partnerId: p2.id,
      itemCode: 'LAB-CBC-REA',
      itemName: '5-Part Hematology Analyzer Diluent & Lyse Kit',
      category: 'Lab Reagents',
      unit: 'Kit',
      unitPriceUgx: 480000,
      leadTimeDays: 3,
      minOrderQty: 2,
      inStock: true,
    },
    {
      facilityId: fac1.id,
      partnerId: p3.id,
      itemCode: 'CC-VAC-BOX',
      itemName: 'WHO PQS Solar Vaccine Carrier & Logger Rental',
      category: 'Cold Chain',
      unit: 'Unit / Month',
      unitPriceUgx: 160000,
      leadTimeDays: 1,
      minOrderQty: 1,
      inStock: true,
    },
  ]);

  await tx.insert(partnerShipments).values([
    {
      facilityId: fac1.id,
      partnerId: p1.id,
      trackingNumber: 'SHP-KPI-2026-881',
      itemsSummary: 'Amoxicillin 500mg (40 boxes), Paracetamol 500mg (60 boxes)',
      totalValueUgx: 2450000,
      dispatchDate: todayStr,
      expectedDeliveryDate: plus3Days,
      status: 'in_transit',
      notes: 'Temperature-monitored courier van en route to Kololo Pharmacy Store.',
    },
    {
      facilityId: fac1.id,
      partnerId: p2.id,
      trackingNumber: 'SHP-EAD-2026-304',
      itemsSummary: 'Hematology QC Controls & Malaria RDT Cartridges (500 tests)',
      totalValueUgx: 1890000,
      dispatchDate: todayStr,
      expectedDeliveryDate: todayStr,
      deliveredAt: new Date(),
      status: 'delivered',
      notes: 'Signed at Main Laboratory Receiving Bay.',
    },
  ]);

  await tx.insert(partnerCollaborations).values([
    {
      facilityId: fac1.id,
      partnerId: p1.id,
      title: '2026 Essential Medicines Framework Agreement',
      category: 'Supply Contract',
      referenceAmountUgx: 48000000,
      dueDate: plus7Days,
      status: 'active',
      notes: 'Guaranteed 48-hour emergency restock SLA with FEFO batch expiry minimum of 14 months.',
    },
    {
      facilityId: fac1.id,
      partnerId: p3.id,
      title: 'Kampala Immunization Cold-Chain Last-Mile Partnership',
      category: 'Cold-Chain SLA',
      referenceAmountUgx: 6400000,
      dueDate: plus7Days,
      status: 'active',
      notes: 'Continuous 2–8°C temperature telemetry for community vaccination outreach camps.',
    },
  ]);

  // 2. Researchers & Innovators
  const [study1, study2] = await tx
    .insert(researchStudies)
    .values([
      {
        facilityId: fac1.id,
        studyCode: 'NVA-IRB-2026-01',
        title: 'Early Antenatal Triage & Maternal Hemoglobin Outcomes in Urban Uganda',
        principalInvestigator: 'Dr. Esther Nambi',
        domain: 'Maternal Health',
        ethicsApprovalNo: 'UNCST-HS-4412',
        sampleSizeTarget: 450,
        enrolledCount: 284,
        status: 'active',
        startDate: '2026-02-01',
        endDate: '2026-12-31',
        summary: 'Prospective cohort tracking gestational hypertension and anemia interventions via structured EHR vitals.',
      },
      {
        facilityId: fac1.id,
        studyCode: 'NVA-IRB-2026-02',
        title: 'FEFO Batch Safety & Antibiotic Stewardship in Outpatient Clinics',
        principalInvestigator: 'Grace Nakitende, BPharm',
        domain: 'Pharmacy Outcomes',
        ethicsApprovalNo: 'UNCST-HS-4589',
        sampleSizeTarget: 1200,
        enrolledCount: 890,
        status: 'active',
        startDate: '2026-03-15',
        endDate: '2027-01-31',
        summary: 'Evaluating prescription turnaround and near-expiry waste reduction using automated NVA pharmacy alerts.',
      },
    ])
    .returning();

  await tx.insert(researchDatasets).values([
    {
      facilityId: fac1.id,
      studyId: study1.id,
      title: 'De-Identified Maternal Triage & CBC Trends (Q1–Q4)',
      sourceModule: 'EHR Encounters',
      anonymizationLevel: 'Aggregate K-Anonymous',
      recordCount: 284,
      accessStatus: 'approved',
      requestedBy: 'Dr. Esther Nambi',
    },
    {
      facilityId: fac1.id,
      studyId: study2.id,
      title: 'Antibiotic Dispensing & Stock Expiry Avoidance Cohort',
      sourceModule: 'Pharmacy FEFO',
      anonymizationLevel: 'De-Identified Cohort',
      recordCount: 890,
      accessStatus: 'approved',
      requestedBy: 'Grace Nakitende, BPharm',
    },
  ]);

  await tx.insert(innovationProposals).values([
    {
      facilityId: fac1.id,
      title: 'Automated Sepsis Early-Warning Vital Score (NEWS2)',
      proposerName: 'Dr. Grace Namukasa & NVA Clinical AI Lab',
      category: 'Clinical Decision Support',
      stage: 'clinical_pilot',
      impactScore: 94,
      description: 'Real-time nursing triage alert computed from temperature, SpO2, heart rate, and blood pressure trends.',
    },
    {
      facilityId: fac1.id,
      title: 'QR Barcode Point-of-Care Malaria & Typhoid Sync',
      proposerName: 'Robert Mugisha, MLS',
      category: 'Point-of-Care Lab',
      stage: 'sandbox',
      impactScore: 88,
      description: 'Direct mobile scan of rapid diagnostic cassettes into NVA LIMS verification queues.',
    },
  ]);

  // 3. Communities
  const [prog1, prog2] = await tx
    .insert(communityPrograms)
    .values([
      {
        facilityId: fac1.id,
        programCode: 'COMM-MAT-2026',
        title: 'Healthy Mothers & Safe Childhood Immunization Drive',
        category: 'Immunization',
        districtRegion: 'Kampala Central & Kawempe',
        coordinatorName: 'Sr. Florence Nabirye',
        targetBeneficiaries: 1500,
        reachedBeneficiaries: 1040,
        status: 'active',
        startDate: '2026-01-15',
        endDate: '2026-12-30',
        summary: 'Community health workers delivering antenatal education, growth monitoring, and routine childhood vaccines.',
      },
      {
        facilityId: fac1.id,
        programCode: 'COMM-NCD-2026',
        title: 'Community Hypertension, Diabetes & Malaria Screening',
        category: 'NCD Prevention',
        districtRegion: 'Nakawa & Makindye Division',
        coordinatorName: 'Josephine Namazzi, CHW',
        targetBeneficiaries: 2000,
        reachedBeneficiaries: 1320,
        status: 'active',
        startDate: '2026-03-01',
        endDate: '2026-12-20',
        summary: 'Mobile blood pressure, glucose, and rapid malaria screenings with direct digital referrals to NVA clinics.',
      },
    ])
    .returning();

  await tx.insert(communityOutreachEvents).values([
    {
      facilityId: fac1.id,
      programId: prog1.id,
      title: 'Kawempe Market Maternal & Child Wellness Camp',
      location: 'Kawempe Community Grounds, Kampala',
      eventDate: plus3Days,
      timeWindow: '08:30 - 15:30',
      leadChwName: 'Sr. Florence Nabirye',
      registeredAttendees: 185,
      screenedCount: 142,
      referralsGenerated: 14,
      status: 'scheduled',
    },
    {
      facilityId: fac1.id,
      programId: prog2.id,
      title: 'Nakawa Blood Pressure & Rapid Malaria Screening Day',
      location: 'Nakawa Division Youth Centre',
      eventDate: plus7Days,
      timeWindow: '09:00 - 16:00',
      leadChwName: 'Josephine Namazzi',
      registeredAttendees: 240,
      screenedCount: 210,
      referralsGenerated: 19,
      status: 'scheduled',
    },
  ]);

    await tx.insert(communityReferrals).values([
      {
        facilityId: fac1.id,
        programId: prog2.id,
        referralCode: 'CHW-REF-2026-01',
        villageParish: 'Bwaise II Parish, Kawempe',
        ageGroup: 'Adult (25-59)',
        urgency: 'Urgent',
        chiefComplaint: 'Elevated BP 172/106 mmHg during community market screening; needs physician review',
        chwName: 'Josephine Namazzi',
        status: 'pending_intake',
        notes: 'Referred for ECG and antihypertensive initiation at Kampala Central.',
      },
      {
        facilityId: fac1.id,
        programId: prog1.id,
        referralCode: 'CHW-REF-2026-02',
        villageParish: 'Kamwokya II Parish',
        ageGroup: 'Child (0-12)',
        urgency: 'Priority',
        chiefComplaint: 'Febrile illness + positive field malaria RDT; requires pediatric dosing verification',
        chwName: 'Sr. Florence Nabirye',
        status: 'booked',
        notes: 'Fast-tracked to Pediatric Outpatient Queue.',
      },
    ]);
  });
}

async function ensureHospitalExtensionsSeeded(): Promise<void> {
  await withTenantDb(null, true, async (tx) => {
    const existingQuota = await tx.select({ id: storageQuotas.id }).from(storageQuotas).limit(1);
    if (existingQuota.length > 0) return;

    const allFacilities = await tx.select().from(facilities).orderBy(facilities.id);
    const fac1 = allFacilities[0];
    if (!fac1) return;
    const fac2 = allFacilities[1];

    const fac1Depts = await tx
      .select()
      .from(departments)
      .orderBy(departments.id);
    const fac1Patients = await tx.select().from(patients).orderBy(patients.id);
    const fac1Users = await tx.select().from(users).orderBy(users.id);
    const firstPatient = fac1Patients.find((p) => p.facilityId === fac1.id) ?? null;
    const firstUser = fac1Users.find((u) => u.facilityId === fac1.id) ?? null;
    const firstDept = fac1Depts.find((d) => d.facilityId === fac1.id) ?? null;

    const todayStr = new Date().toISOString().slice(0, 10);
    const in30Days = new Date(Date.now() + 30 * 86400 * 1000).toISOString().slice(0, 10);
    const in180Days = new Date(Date.now() + 180 * 86400 * 1000).toISOString().slice(0, 10);
    const in7Years = new Date(Date.now() + 7 * 365 * 86400 * 1000).toISOString().slice(0, 10);

    // 1. Storage Quotas (per facility object storage registry)
    await tx
      .insert(storageQuotas)
      .values([
        {
          facilityId: fac1.id,
          storageProvider: 'firebase_storage',
          bucketName: 'peaceful-binder-x6t0w.firebasestorage.app',
          quotaBytes: 214748364800, // 200 GiB Enterprise
          usedBytes: 4285440,
          maxFileSizeBytes: 52428800,
          retentionYears: 7,
          encryptionStandard: 'AES-256-GCM',
        },
        ...(fac2
          ? [
              {
                facilityId: fac2.id,
                storageProvider: 'firebase_storage',
                bucketName: 'peaceful-binder-x6t0w.firebasestorage.app',
                quotaBytes: 107374182400, // 100 GiB Professional
                usedBytes: 1048576,
                maxFileSizeBytes: 26214400,
                retentionYears: 7,
                encryptionStandard: 'AES-256-GCM',
              },
            ]
          : []),
      ])
      .onConflictDoNothing();

    // 2. Sample Storage Document Metadata (no raw blobs stored in DB)
    await tx
      .insert(storageDocuments)
      .values([
        {
          facilityId: fac1.id,
          patientId: firstPatient?.id ?? null,
          uploadedByUserId: firstUser?.id ?? null,
          documentCode: 'DOC-KMC-LAB-001',
          title: 'Malaria Smear & RDT Verified Lab Report',
          category: 'lab_report',
          entityType: 'patient',
          entityId: firstPatient?.id ?? null,
          storageProvider: 'firebase_storage',
          bucketName: 'peaceful-binder-x6t0w.firebasestorage.app',
          objectPath: `facilities/${fac1.id}/lab_reports/malaria_rdt_sample.pdf`,
          fileName: 'malaria_rdt_sample.pdf',
          mimeType: 'application/pdf',
          fileSizeBytes: 245760,
          accessLevel: 'clinical_restricted',
          isEncrypted: true,
          retentionUntil: in7Years,
          status: 'active',
        },
        {
          facilityId: fac1.id,
          patientId: null,
          uploadedByUserId: firstUser?.id ?? null,
          documentCode: 'DOC-NVA-MEDIA-001',
          title: 'Official NVA Digital Health Solutions Logo Asset',
          category: 'facility_media',
          entityType: 'facility',
          entityId: fac1.id,
          storageProvider: 'firebase_storage',
          bucketName: 'peaceful-binder-x6t0w.firebasestorage.app',
          objectPath: 'public/brand/nva_logo_2461363e_2461363e.png',
          fileName: 'nva_logo_2461363e_2461363e.png',
          mimeType: 'image/png',
          fileSizeBytes: 184320,
          accessLevel: 'public_media',
          isEncrypted: false,
          retentionUntil: in7Years,
          status: 'active',
        },
      ])
      .onConflictDoNothing();

    // 3. Operating Theatres
    await tx.insert(operatingTheatres).values([
      {
        facilityId: fac1.id,
        theatreCode: 'OT-MAIN-01',
        name: 'Main General Surgical Theatre',
        theatreType: 'General',
        equipmentSummary: 'Drager anesthesia workstation, LED surgical lamps, C-arm ready',
        sterilizationStatus: 'ready',
        status: 'available',
      },
      {
        facilityId: fac1.id,
        theatreCode: 'OT-OBS-02',
        name: 'Maternity & Obstetric Theatre',
        theatreType: 'Obstetric',
        equipmentSummary: 'Neonatal resuscitation warmer, fetal monitor, suction unit',
        sterilizationStatus: 'ready',
        status: 'available',
      },
    ]);

    // 4. Ambulance Fleet
    await tx
      .insert(ambulanceFleet)
      .values([
        {
          facilityId: fac1.id,
          vehicleCode: 'AMB-KMC-01',
          plateNumber: 'UAZ 402N',
          vehicleType: 'ALS',
          equipmentSummary: 'Defibrillator, oxygen manifold, ventilator, spine board',
          assignedDriverName: 'Moses Katende',
          assignedParamedicName: 'Patrick Okot',
          lastKnownLocation: 'Kampala Central Ambulance Bay A',
          status: 'available',
        },
        {
          facilityId: fac1.id,
          vehicleCode: 'AMB-KMC-02',
          plateNumber: 'UBD 118K',
          vehicleType: 'BLS',
          equipmentSummary: 'Oxygen cylinders, trauma kit, airway pack',
          assignedDriverName: 'Isaac Lubega',
          assignedParamedicName: 'Rita Namuli',
          lastKnownLocation: 'Kampala Central Standby Gate',
          status: 'available',
        },
      ])
      .onConflictDoNothing();

    // 5. Blood Bank Units
    await tx
      .insert(bloodInventoryUnits)
      .values([
        {
          facilityId: fac1.id,
          unitBarcode: 'BLD-KMC-2026-O1',
          bloodGroup: 'O+',
          componentType: 'Whole Blood',
          volumeMl: 450,
          collectedDate: todayStr,
          expiryDate: in30Days,
          screeningStatus: 'cleared',
          storageUnit: 'Blood Fridge A · Rack 1',
          status: 'available',
        },
        {
          facilityId: fac1.id,
          unitBarcode: 'BLD-KMC-2026-ON',
          bloodGroup: 'O-',
          componentType: 'Packed RBC',
          volumeMl: 300,
          collectedDate: todayStr,
          expiryDate: in30Days,
          screeningStatus: 'cleared',
          storageUnit: 'Blood Fridge A · Emergency Slot',
          status: 'available',
        },
        {
          facilityId: fac1.id,
          unitBarcode: 'BLD-KMC-2026-A1',
          bloodGroup: 'A+',
          componentType: 'FFP',
          volumeMl: 250,
          collectedDate: todayStr,
          expiryDate: in180Days,
          screeningStatus: 'cleared',
          storageUnit: 'Plasma Freezer B',
          status: 'available',
        },
      ])
      .onConflictDoNothing();

    // 6. Biomedical Assets
    await tx
      .insert(hospitalAssets)
      .values([
        {
          facilityId: fac1.id,
          departmentId: firstDept?.id ?? null,
          assetTag: 'AST-KMC-CBC-01',
          name: '5-Part Automated Hematology Analyzer',
          category: 'Laboratory',
          manufacturer: 'Mindray',
          purchaseCostUgx: 38000000,
          nextMaintenanceDue: in180Days,
          condition: 'excellent',
          status: 'operational',
        },
        {
          facilityId: fac1.id,
          departmentId: firstDept?.id ?? null,
          assetTag: 'AST-KMC-XRAY-01',
          name: 'Digital Radiography X-Ray System',
          category: 'Diagnostic Imaging',
          manufacturer: 'Siemens Healthineers',
          purchaseCostUgx: 195000000,
          nextMaintenanceDue: in180Days,
          condition: 'good',
          status: 'operational',
        },
      ])
      .onConflictDoNothing();

    // 7. Sample Clinical Extension Records (when baseline patient exists)
    if (firstPatient) {
      await tx.insert(triageAssessments).values({
        facilityId: fac1.id,
        patientId: firstPatient.id,
        triagedByUserId: firstUser?.id ?? null,
        arrivalMode: 'walk_in',
        acuityLevel: 3,
        triageColor: 'yellow',
        chiefComplaint: 'Fever and headache for 3 days',
        painScore: 4,
        gcsScore: 15,
        temperatureC: '38.4',
        bpSystolic: 118,
        bpDiastolic: 76,
        heartRateBpm: 94,
        spo2Percent: 98,
        disposition: 'consultation',
        notes: 'Escalated promptly to Outpatient General Medicine.',
      });

      await tx.insert(nursingNotes).values({
        facilityId: fac1.id,
        patientId: firstPatient.id,
        authorUserId: firstUser?.id ?? null,
        shiftType: 'morning',
        category: 'handover',
        noteText: 'Patient comfortable, oral hydration encouraged, pending lab review.',
        flaggedForHandover: false,
      });

      await tx.insert(immunizationRecords).values({
        facilityId: fac1.id,
        patientId: firstPatient.id,
        administeredByUserId: firstUser?.id ?? null,
        vaccineName: 'Tetanus Toxoid (TT)',
        vaccineCode: 'WHO-TT-01',
        doseNumber: 1,
        batchNumber: 'TT-2026-B04',
        route: 'IM',
        injectionSite: 'Left Deltoid',
        administeredDate: todayStr,
        nextDueDate: in30Days,
      });

      await tx.insert(maternityRecords).values({
        facilityId: fac1.id,
        patientId: firstPatient.id,
        attendingClinicianId: firstUser?.id ?? null,
        gravida: 1,
        para: 0,
        bloodGroupRh: 'O+',
        ancVisitsCount: 2,
        status: 'antenatal',
      });
    }

    if (firstUser) {
      await tx.insert(staffShifts).values({
        facilityId: fac1.id,
        userId: firstUser.id,
        departmentId: firstDept?.id ?? null,
        shiftDate: todayStr,
        shiftType: 'morning',
        startTime: '08:00',
        endTime: '16:00',
        roleLabel: firstUser.role,
        status: 'active',
      });
    }

    // 8. Platform Backup Log Snapshot
    await tx
      .insert(backupLogs)
      .values({
        facilityId: null,
        backupCode: 'BKP-NVA-INIT-001',
        backupType: 'full_snapshot',
        storageTarget: 'gs://peaceful-binder-x6t0w.firebasestorage.app/backups/postgresql',
        sizeBytes: 0,
        retentionUntil: in7Years,
        triggeredBy: 'schema_initializer',
        status: 'completed',
        notes: 'Initial schema baseline verified across all 85 hospital & storage tables.',
        completedAt: new Date(),
      })
      .onConflictDoNothing();

    // 9. Default Corporate Social Media Account Records (editable by admin)
    const existingSocials = await tx.select({ id: socialMediaAccounts.id }).from(socialMediaAccounts).limit(1);
    if (existingSocials.length === 0) {
      await tx.insert(socialMediaAccounts).values([
        { facilityId: null, platform: 'facebook', label: 'Facebook', handle: '@NVADigitalHealth', url: '', displayOrder: 1, isEnabled: true },
        { facilityId: null, platform: 'x', label: 'X (Twitter)', handle: '@NVAHealthTech', url: '', displayOrder: 2, isEnabled: true },
        { facilityId: null, platform: 'instagram', label: 'Instagram', handle: '@nvadigitalhealth', url: '', displayOrder: 3, isEnabled: true },
        { facilityId: null, platform: 'linkedin', label: 'LinkedIn', handle: 'nva-digital-health', url: '', displayOrder: 4, isEnabled: true },
        { facilityId: null, platform: 'tiktok', label: 'TikTok', handle: '@nvadigitalhealth', url: '', displayOrder: 5, isEnabled: true },
        { facilityId: null, platform: 'youtube', label: 'YouTube', handle: '@NVADigitalHealth', url: '', displayOrder: 6, isEnabled: true },
        { facilityId: null, platform: 'whatsapp', label: 'WhatsApp', handle: '', url: '', displayOrder: 7, isEnabled: true },
      ]);
    }
  });
}

async function runSeed(): Promise<void> {
  await ensureTenantRlsPolicies();
  const existing = await db.select().from(subscriptionPackages).limit(1);
  if (existing.length > 0) {
    await ensureClientWebsitesSeeded();
    await ensureEcosystemSeeded();
    await ensureHospitalExtensionsSeeded();
    return;
  }

  console.log('Initializing NVA Digital Health Solutions commercial & synthetic clinical baseline...');

  // 1. Commercial Subscription Packages (no hardcoded prices in UI; driven from DB)
  const [basicPkg, proPkg, entPkg, customPkg] = await db
    .insert(subscriptionPackages)
    .values([
      {
        code: 'basic',
        name: 'NVA Basic',
        description: 'Essential clinic operations: Patient Registration, Scheduling, Outpatient EHR, and Billing.',
        monthlyPriceUgx: 450000,
        annualPriceUgx: 4800000,
        maxUsers: 15,
        maxFacilities: 1,
        enabledModulesJson: JSON.stringify([
          'dashboard',
          'patients',
          'appointments',
          'ehr',
          'billing',
          'reports',
          'notifications',
          'staff',
          'settings',
          'subscription',
          'support',
        ]),
      },
      {
        code: 'professional',
        name: 'NVA Professional',
        description: 'Complete medical centre suite with Admissions, Pharmacy Inventory, LIMS, and Patient Portal.',
        monthlyPriceUgx: 1150000,
        annualPriceUgx: 12000000,
        maxUsers: 75,
        maxFacilities: 2,
        enabledModulesJson: JSON.stringify([
          'dashboard',
          'patients',
          'appointments',
          'admissions',
          'ehr',
          'pharmacy',
          'laboratory',
          'billing',
          'reports',
          'notifications',
          'staff',
          'settings',
          'subscription',
          'support',
        ]),
      },
      {
        code: 'enterprise',
        name: 'NVA Enterprise',
        description: 'Multi-branch hospital suite including Radiology, Health Insurance Claims, Telemedicine, and Analytics.',
        monthlyPriceUgx: 2450000,
        annualPriceUgx: 26000000,
        maxUsers: 500,
        maxFacilities: 10,
        enabledModulesJson: JSON.stringify([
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
        ]),
      },
      {
        code: 'custom',
        name: 'NVA Custom',
        description: 'Tailored institutional licensing with custom module sets, HL7 FHIR / PACS integrations, and SLA.',
        monthlyPriceUgx: 3800000,
        annualPriceUgx: 40000000,
        maxUsers: 1000,
        maxFacilities: 25,
        enabledModulesJson: JSON.stringify([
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
        ]),
      },
    ])
    .returning();

  // 2. Two Independent Organisations & Facilities (to demonstrate multi-tenant isolation)
  const [org1, org2] = await db
    .insert(organisations)
    .values([
      {
        name: 'NVA Model Healthcare Group',
        registrationNumber: 'UG-MOH-HOSP-2026-014',
        email: 'admin@kampalacentral.nva.health',
        phone: '+256 414 550 100',
        country: 'Uganda',
        status: 'active',
      },
      {
        name: 'Lake Victoria Medical Network',
        registrationNumber: 'UG-MOH-CLIN-2026-089',
        email: 'operations@entebbelakeside.nva.health',
        phone: '+256 414 320 440',
        country: 'Uganda',
        status: 'active',
      },
    ])
    .returning();

  const nextYear = new Date(Date.now() + 330 * 86400 * 1000);
  const nextMonth = new Date(Date.now() + 22 * 86400 * 1000);

  const [fac1, fac2] = await db
    .insert(facilities)
    .values([
      {
        organisationId: org1.id,
        name: 'Kampala Central Medical Centre',
        facilityCode: 'NVA-KMC-01',
        facilityType: 'Hospital',
        address: 'Plot 42 Kololo Hill Drive, Kampala, Uganda',
        phone: '+256 414 550 101',
        email: 'care@kampalacentral.nva.health',
        currency: 'UGX',
        status: 'active',
        subscriptionPackageId: entPkg.id,
        subscriptionStatus: 'active',
        subscriptionEndsAt: nextYear,
      },
      {
        organisationId: org2.id,
        name: 'Entebbe Lakeside Clinic',
        facilityCode: 'NVA-ELC-02',
        facilityType: 'Clinic',
        address: 'Plot 11 Portal Road, Entebbe, Uganda',
        phone: '+256 414 320 445',
        email: 'desk@entebbelakeside.nva.health',
        currency: 'UGX',
        status: 'active',
        subscriptionPackageId: proPkg.id,
        subscriptionStatus: 'active',
        subscriptionEndsAt: nextMonth,
      },
    ])
    .returning();

  await db.insert(subscriptions).values([
    {
      organisationId: org1.id,
      facilityId: fac1.id,
      packageId: entPkg.id,
      billingCycle: 'annual',
      amountUgx: entPkg.annualPriceUgx,
      status: 'active',
      endsAt: nextYear,
    },
    {
      organisationId: org2.id,
      facilityId: fac2.id,
      packageId: proPkg.id,
      billingCycle: 'monthly',
      amountUgx: proPkg.monthlyPriceUgx,
      status: 'active',
      endsAt: nextMonth,
    },
  ]);

  // 3. Departments for Facility 1 & Facility 2
  const fac1Depts = await db
    .insert(departments)
    .values([
      { facilityId: fac1.id, name: 'Outpatient & General Medicine', code: 'OPD', headName: 'Dr. Grace Namukasa', operatingHours: '07:00 - 20:00' },
      { facilityId: fac1.id, name: 'Internal Medicine & Cardiology', code: 'MED', headName: 'Dr. Samuel Okello', operatingHours: '08:00 - 18:00' },
      { facilityId: fac1.id, name: 'Maternity & Pediatrics', code: 'MAT', headName: 'Dr. Esther Nambi', operatingHours: '24 Hours' },
      { facilityId: fac1.id, name: 'Clinical Laboratory', code: 'LAB', headName: 'Robert Mugisha', operatingHours: '24 Hours' },
      { facilityId: fac1.id, name: 'Pharmacy & Dispensary', code: 'PHM', headName: 'Sarah Kigozi', operatingHours: '24 Hours' },
    ])
    .returning();

  await db.insert(departments).values([
    { facilityId: fac2.id, name: 'Primary Care Clinic', code: 'PCC', headName: 'Dr. Ivan Ssewanyana', operatingHours: '08:00 - 19:00' },
    { facilityId: fac2.id, name: 'Diagnostics & Lab', code: 'LAB', headName: 'Diana Akello', operatingHours: '08:00 - 18:00' },
  ]);

  // 4. Synthetic Staff Profiles (for role directory & attribution)
  const seededStaff = await db
    .insert(users)
    .values([
      {
        uid: 'seed-doc-grace',
        email: 'grace.namukasa@kampalacentral.nva.health',
        fullName: 'Dr. Grace Namukasa',
        phone: '+256 772 100 201',
        facilityId: fac1.id,
        departmentId: fac1Depts[0].id,
        role: 'doctor',
        isActive: true,
        mfaEnabled: true,
      },
      {
        uid: 'seed-nurse-florence',
        email: 'florence.atwine@kampalacentral.nva.health',
        fullName: 'Nurse Florence Atwine',
        phone: '+256 772 100 202',
        facilityId: fac1.id,
        departmentId: fac1Depts[0].id,
        role: 'nurse',
        isActive: true,
      },
      {
        uid: 'seed-pharm-sarah',
        email: 'sarah.kigozi@kampalacentral.nva.health',
        fullName: 'Sarah Kigozi, BPharm',
        phone: '+256 772 100 203',
        facilityId: fac1.id,
        departmentId: fac1Depts[4].id,
        role: 'pharmacist',
        isActive: true,
      },
      {
        uid: 'seed-lab-robert',
        email: 'robert.mugisha@kampalacentral.nva.health',
        fullName: 'Robert Mugisha, MLS',
        phone: '+256 772 100 204',
        facilityId: fac1.id,
        departmentId: fac1Depts[3].id,
        role: 'lab_technician',
        isActive: true,
      },
      {
        uid: 'seed-fac2-ivan',
        email: 'ivan.ssewanyana@entebbelakeside.nva.health',
        fullName: 'Dr. Ivan Ssewanyana',
        phone: '+256 772 400 101',
        facilityId: fac2.id,
        role: 'doctor',
        isActive: true,
      },
    ])
    .returning();

  const docUser = seededStaff[0];
  const nurseUser = seededStaff[1];
  const pharmUser = seededStaff[2];
  const labUser = seededStaff[3];

  // 5. Tenant-scoped clinical, pharmacy, lab & billing synthetic data (under SuperAdmin RLS context)
  await withTenantDb(null, true, async (tx) => {
    const todayStr = new Date().toISOString().slice(0, 10);

    // Wards & Beds for Facility 1
    const [wardGen, wardMat] = await tx
      .insert(wards)
      .values([
        { facilityId: fac1.id, departmentId: fac1Depts[1].id, name: 'Rwenzori General Ward', wardType: 'General', capacity: 6 },
        { facilityId: fac1.id, departmentId: fac1Depts[2].id, name: 'Victoria Maternity Suite', wardType: 'Maternity', capacity: 4 },
      ])
      .returning();

    const fac1Beds = await tx
      .insert(beds)
      .values([
        { facilityId: fac1.id, wardId: wardGen.id, bedNumber: 'GEN-101', status: 'occupied' },
        { facilityId: fac1.id, wardId: wardGen.id, bedNumber: 'GEN-102', status: 'available' },
        { facilityId: fac1.id, wardId: wardGen.id, bedNumber: 'GEN-103', status: 'available' },
        { facilityId: fac1.id, wardId: wardMat.id, bedNumber: 'MAT-201', status: 'available' },
        { facilityId: fac1.id, wardId: wardMat.id, bedNumber: 'MAT-202', status: 'available' },
      ])
      .returning();

    // Synthetic Patients for Facility 1 + 1 Patient strictly isolated in Facility 2
    const [p1, p2, p3] = await tx
      .insert(patients)
      .values([
        {
          facilityId: fac1.id,
          mrn: 'NVA-KMC-0001',
          fullName: 'Brenda Nakato',
          dateOfBirth: '1991-04-14',
          gender: 'Female',
          phone: '+256 774 218 901',
          email: 'brenda.nakato@example.ug',
          address: 'Ntinda Stretcher Road, Kampala',
          emergencyContactName: 'Paul Kato',
          emergencyContactPhone: '+256 772 889 102',
          nextOfKin: 'Paul Kato (Brother)',
          medicalAlerts: 'Penicillin hypersensitivity',
          status: 'active',
        },
        {
          facilityId: fac1.id,
          mrn: 'NVA-KMC-0002',
          fullName: 'Moses Opio',
          dateOfBirth: '1978-09-22',
          gender: 'Male',
          phone: '+256 701 645 330',
          email: 'moses.opio@example.ug',
          address: 'Bugolobi Luthuli Avenue, Kampala',
          emergencyContactName: 'Beatrice Apio',
          emergencyContactPhone: '+256 702 119 420',
          nextOfKin: 'Beatrice Apio (Spouse)',
          medicalAlerts: 'Stage 2 Hypertension',
          status: 'admitted',
        },
        {
          facilityId: fac1.id,
          mrn: 'NVA-KMC-0003',
          fullName: 'Prossy Namusoke',
          dateOfBirth: '1996-11-03',
          gender: 'Female',
          phone: '+256 782 554 119',
          email: 'prossy.namusoke@example.ug',
          address: 'Najjera 2, Wakiso',
          emergencyContactName: 'James Ssenyonga',
          emergencyContactPhone: '+256 782 554 120',
          nextOfKin: 'James Ssenyonga (Spouse)',
          status: 'active',
        },
      ])
      .returning();

    await tx.insert(patients).values({
      facilityId: fac2.id,
      mrn: 'NVA-ELC-0001',
      fullName: 'Daniel Kiggundu (Entebbe Tenant)',
      dateOfBirth: '1985-06-19',
      gender: 'Male',
      phone: '+256 752 900 112',
      address: 'Katabi, Entebbe',
      status: 'active',
    });

    // Admission for Moses Opio
    await tx.insert(admissions).values({
      facilityId: fac1.id,
      patientId: p2.id,
      wardId: wardGen.id,
      bedId: fac1Beds[0].id,
      admittingDoctorId: docUser.id,
      reason: 'Hypertensive urgency monitoring and IV stabilization',
      status: 'admitted',
    });

    // Appointments
    const [appt1] = await tx
      .insert(appointments)
      .values([
        {
          facilityId: fac1.id,
          patientId: p1.id,
          departmentId: fac1Depts[0].id,
          doctorUserId: docUser.id,
          appointmentDate: todayStr,
          timeSlot: '09:30',
          appointmentType: 'Outpatient',
          reason: 'Persistent fever, headache, and malaise for 3 days',
          status: 'in_consultation',
        },
        {
          facilityId: fac1.id,
          patientId: p3.id,
          departmentId: fac1Depts[0].id,
          doctorUserId: docUser.id,
          appointmentDate: todayStr,
          timeSlot: '11:00',
          appointmentType: 'Follow-up',
          reason: 'Routine antenatal blood pressure & lab review',
          status: 'checked_in',
        },
      ])
      .returning();

    // Allergies & Vitals
    await tx.insert(allergies).values({
      facilityId: fac1.id,
      patientId: p1.id,
      allergen: 'Penicillin / Amoxicillin',
      reaction: 'Generalized urticaria',
      severity: 'Severe',
    });

    const [enc1] = await tx
      .insert(clinicalEncounters)
      .values({
        facilityId: fac1.id,
        patientId: p1.id,
        appointmentId: appt1.id,
        doctorUserId: docUser.id,
        chiefComplaint: '3-day history of intermittent fever, chills, and frontal headache.',
        examinationFindings: 'Febrile (38.4 C), mild pallor, clear chest auscultation, abdomen soft and non-tender.',
        assessment: 'Suspected acute uncomplicated malaria; rule out enteric fever.',
        treatmentPlan: 'Order Malaria RDT & CBC. Start oral Artemether-Lumefantrine if positive; Paracetamol for pyrexia.',
        followUpDate: new Date(Date.now() + 4 * 86400 * 1000).toISOString().slice(0, 10),
        status: 'signed',
        signedByUserId: docUser.id,
        signedAt: new Date(),
      })
      .returning();

    await tx.insert(vitalSigns).values({
      facilityId: fac1.id,
      patientId: p1.id,
      encounterId: enc1.id,
      recordedByUserId: nurseUser.id,
      temperatureC: '38.4',
      bpSystolic: 118,
      bpDiastolic: 76,
      heartRateBpm: 94,
      respiratoryRate: 18,
      spo2Percent: 98,
      weightKg: '63.5',
    });

    await tx.insert(diagnoses).values({
      facilityId: fac1.id,
      encounterId: enc1.id,
      patientId: p1.id,
      icdCode: 'B50.9',
      description: 'Plasmodium falciparum malaria, unspecified',
      diagnosisType: 'Primary',
    });

    // Suppliers, Medicines & Batches (including near-expiry and low-stock demonstration)
    const [sup1] = await tx
      .insert(suppliers)
      .values({
        facilityId: fac1.id,
        name: 'Joint Medical Store (JMS) Uganda',
        contactPerson: 'Martin Lubega',
        phone: '+256 414 510 098',
        email: 'orders@jms.example.ug',
        address: 'Nsambya, Kampala',
      })
      .returning();

    const [medAl, medPara, medAml] = await tx
      .insert(medicines)
      .values([
        {
          facilityId: fac1.id,
          name: 'Coartem (Artemether / Lumefantrine)',
          genericName: 'Artemether + Lumefantrine',
          brandName: 'Coartem 20/120mg',
          category: 'Antimalarial',
          strength: '20mg/120mg',
          dosageForm: 'Tablet (24-pack)',
          manufacturer: 'Novartis',
          reorderLevel: 30,
          storageLocation: 'Shelf A-04',
          sellingPriceUgx: 18000,
        },
        {
          facilityId: fac1.id,
          name: 'Paracetamol 500mg Tablets',
          genericName: 'Acetaminophen',
          brandName: 'Panadol',
          category: 'Analgesic / Antipyretic',
          strength: '500mg',
          dosageForm: 'Tablet',
          manufacturer: 'Kampala Pharmaceutical Industries',
          reorderLevel: 100,
          storageLocation: 'Shelf B-01',
          sellingPriceUgx: 500,
        },
        {
          facilityId: fac1.id,
          name: 'Amlodipine 10mg Tablets',
          genericName: 'Amlodipine Besylate',
          brandName: 'Norvasc',
          category: 'Antihypertensive',
          strength: '10mg',
          dosageForm: 'Tablet',
          manufacturer: 'CiplaQCIL',
          reorderLevel: 40,
          storageLocation: 'Shelf C-12',
          sellingPriceUgx: 1500,
        },
      ])
      .returning();

    const in20Days = new Date(Date.now() + 20 * 86400 * 1000).toISOString().slice(0, 10);
    const in18Months = new Date(Date.now() + 540 * 86400 * 1000).toISOString().slice(0, 10);
    const expiredLastMonth = new Date(Date.now() - 30 * 86400 * 1000).toISOString().slice(0, 10);

    const [batchAl, batchPara] = await tx
      .insert(medicineBatches)
      .values([
        {
          facilityId: fac1.id,
          medicineId: medAl.id,
          supplierId: sup1.id,
          batchNumber: 'JMS-AL-2026A',
          expiryDate: in18Months,
          quantityOnHand: 85,
          purchasePriceUgx: 12000,
          sellingPriceUgx: 18000,
        },
        {
          facilityId: fac1.id,
          medicineId: medPara.id,
          supplierId: sup1.id,
          batchNumber: 'KPI-PCM-992',
          expiryDate: in20Days, // Near expiry alert!
          quantityOnHand: 240,
          purchasePriceUgx: 200,
          sellingPriceUgx: 500,
        },
        {
          facilityId: fac1.id,
          medicineId: medAml.id,
          supplierId: sup1.id,
          batchNumber: 'CIPLA-AML-011',
          expiryDate: in18Months,
          quantityOnHand: 18, // Low stock alert (< 40 reorderLevel)!
          purchasePriceUgx: 900,
          sellingPriceUgx: 1500,
        },
        {
          facilityId: fac1.id,
          medicineId: medAl.id,
          supplierId: sup1.id,
          batchNumber: 'EXPIRED-AL-OLD',
          expiryDate: expiredLastMonth, // Blocked from normal dispensing!
          quantityOnHand: 6,
          purchasePriceUgx: 11000,
          sellingPriceUgx: 18000,
        },
      ])
      .returning();

    await tx.insert(stockMovements).values([
      {
        facilityId: fac1.id,
        medicineId: medAl.id,
        batchId: batchAl.id,
        movementType: 'goods_received',
        quantityDelta: 85,
        performedByUserId: pharmUser.id,
        notes: 'Initial opening stock intake from JMS',
      },
      {
        facilityId: fac1.id,
        medicineId: medPara.id,
        batchId: batchPara.id,
        movementType: 'goods_received',
        quantityDelta: 240,
        performedByUserId: pharmUser.id,
        notes: 'Initial opening stock intake',
      },
    ]);

    await tx.insert(prescriptions).values([
      {
        facilityId: fac1.id,
        encounterId: enc1.id,
        patientId: p1.id,
        doctorUserId: docUser.id,
        medicineId: medAl.id,
        dosage: '4 tablets',
        frequency: 'Twice daily (BD)',
        durationDays: 3,
        quantityPrescribed: 1,
        quantityDispensed: 0,
        instructions: 'Take after meals with fatty food or milk.',
        status: 'pending',
      },
      {
        facilityId: fac1.id,
        encounterId: enc1.id,
        patientId: p1.id,
        doctorUserId: docUser.id,
        medicineId: medPara.id,
        dosage: '1g (2 tablets)',
        frequency: 'Every 8 hours PRN',
        durationDays: 5,
        quantityPrescribed: 20,
        quantityDispensed: 0,
        instructions: 'For fever above 38.0 C.',
        status: 'pending',
      },
    ]);

    // Lab Tests, Orders, Specimens & Results
    const [testMal, testCbc, testBgluc] = await tx
      .insert(labTests)
      .values([
        {
          facilityId: fac1.id,
          code: 'LAB-MAL-RDT',
          name: 'Malaria Rapid Diagnostic Test & Blood Smear',
          category: 'Parasitology',
          sampleType: 'Whole Blood',
          referenceRange: 'Negative (No parasites seen)',
          unit: 'Qualitative',
          priceUgx: 15000,
        },
        {
          facilityId: fac1.id,
          code: 'LAB-CBC-01',
          name: 'Complete Blood Count (CBC)',
          category: 'Hematology',
          sampleType: 'EDTA Whole Blood',
          referenceRange: 'WBC 4.0-11.0 | Hb 12.0-16.0',
          unit: '10^9/L / g/dL',
          priceUgx: 35000,
        },
        {
          facilityId: fac1.id,
          code: 'LAB-FBS-01',
          name: 'Fasting Blood Glucose',
          category: 'Biochemistry',
          sampleType: 'Fluoride Oxalate Plasma',
          referenceRange: '3.9 - 5.6',
          unit: 'mmol/L',
          priceUgx: 18000,
        },
      ])
      .returning();

    const [orderMal, orderCbc] = await tx
      .insert(labOrders)
      .values([
        {
          facilityId: fac1.id,
          patientId: p1.id,
          encounterId: enc1.id,
          orderedByUserId: docUser.id,
          labTestId: testMal.id,
          priority: 'Urgent',
          clinicalNotes: 'Fever 38.4 C - check parasitaemia density',
          status: 'verified',
        },
        {
          facilityId: fac1.id,
          patientId: p1.id,
          encounterId: enc1.id,
          orderedByUserId: docUser.id,
          labTestId: testCbc.id,
          priority: 'Routine',
          clinicalNotes: 'Baseline Hb and WBC',
          status: 'awaiting_verification',
        },
      ])
      .returning();

    await tx.insert(specimens).values([
      {
        facilityId: fac1.id,
        labOrderId: orderMal.id,
        specimenBarcode: 'NVA-SPEC-10041',
        collectedByUserId: labUser.id,
        condition: 'Acceptable',
      },
      {
        facilityId: fac1.id,
        labOrderId: orderCbc.id,
        specimenBarcode: 'NVA-SPEC-10042',
        collectedByUserId: labUser.id,
        condition: 'Acceptable',
      },
    ]);

    await tx.insert(labResults).values([
      {
        facilityId: fac1.id,
        labOrderId: orderMal.id,
        resultValue: 'Positive — P. falciparum trophozoites (++)',
        interpretation: 'Confirmed acute malaria infection.',
        flag: 'abnormal',
        enteredByUserId: labUser.id,
        verifiedByUserId: labUser.id,
        verifiedAt: new Date(),
        remarks: 'Released to Dr. Grace Namukasa & Patient Portal',
      },
      {
        facilityId: fac1.id,
        labOrderId: orderCbc.id,
        resultValue: 'WBC 6.4 x10^9/L | Hb 11.4 g/dL | PLT 148 x10^9/L',
        interpretation: 'Mild borderline anemia; mild thrombocytopenia consistent with malaria.',
        flag: 'abnormal',
        enteredByUserId: labUser.id,
        remarks: 'Awaiting senior verifier sign-off',
      },
    ]);

    // Billing Service Catalogue, Invoice & Payment
    await tx.insert(serviceCatalogue).values([
      { facilityId: fac1.id, code: 'SRV-OPD-01', name: 'General Outpatient Consultation', category: 'Consultation', priceUgx: 50000 },
      { facilityId: fac1.id, code: 'SRV-SPEC-01', name: 'Specialist Physician Consultation', category: 'Consultation', priceUgx: 85000 },
      { facilityId: fac1.id, code: 'SRV-ADM-DAY', name: 'General Ward Bed Charge (Per Day)', category: 'Admission', priceUgx: 120000 },
      { facilityId: fac1.id, code: 'SRV-ECG-01', name: '12-Lead Resting ECG', category: 'Procedure', priceUgx: 65000 },
    ]);

    const [inv1] = await tx
      .insert(invoices)
      .values({
        facilityId: fac1.id,
        patientId: p1.id,
        invoiceNumber: 'INV-KMC-2026-001',
        totalAmountUgx: 100000,
        paidAmountUgx: 50000,
        balanceUgx: 50000,
        status: 'partial',
      })
      .returning();

    await tx.insert(invoiceItems).values([
      {
        facilityId: fac1.id,
        invoiceId: inv1.id,
        description: 'General Outpatient Consultation (Dr. Grace Namukasa)',
        category: 'Consultation',
        quantity: 1,
        unitPriceUgx: 50000,
        lineTotalUgx: 50000,
      },
      {
        facilityId: fac1.id,
        invoiceId: inv1.id,
        description: 'Malaria Rapid Diagnostic Test & Blood Smear',
        category: 'Laboratory',
        quantity: 1,
        unitPriceUgx: 15000,
        lineTotalUgx: 15000,
      },
      {
        facilityId: fac1.id,
        invoiceId: inv1.id,
        description: 'Complete Blood Count (CBC)',
        category: 'Laboratory',
        quantity: 1,
        unitPriceUgx: 35000,
        lineTotalUgx: 35000,
      },
    ]);

    await tx.insert(payments).values({
      facilityId: fac1.id,
      invoiceId: inv1.id,
      receiptNumber: 'RCP-KMC-2026-001',
      amountUgx: 50000,
      paymentMethod: 'Cash',
      transactionRef: 'DESK-1-001',
    });

    // Phase 6 Foundations: Insurance, Radiology, Telemedicine
    const [insUap] = await tx
      .insert(insuranceProviders)
      .values([
        { facilityId: fac1.id, name: 'UAP Old Mutual Health Uganda', code: 'UAP-UG', contactEmail: 'claims@uap.example.ug', contactPhone: '+256 414 332 700' },
        { facilityId: fac1.id, name: 'Jubilee Health Insurance', code: 'JUB-UG', contactEmail: 'medical@jubilee.example.ug', contactPhone: '+256 312 200 400' },
      ])
      .returning();

    const [pol1] = await tx
      .insert(insurancePolicies)
      .values({
        facilityId: fac1.id,
        patientId: p2.id,
        providerId: insUap.id,
        memberNumber: 'UAP-UG-884120',
        coveragePercent: 80,
        validUntil: '2027-12-31',
        status: 'active',
      })
      .returning();

    await tx.insert(imagingRequests).values({
      facilityId: fac1.id,
      patientId: p2.id,
      encounterId: null,
      requestedByUserId: docUser.id,
      modality: 'X-Ray',
      bodyPart: 'Chest PA View',
      clinicalIndication: 'Assess cardiothoracic ratio in hypertensive urgency',
      scheduledAt: todayStr,
      status: 'scheduled',
    });

    await tx.insert(telemedicineSessions).values({
      facilityId: fac1.id,
      patientId: p3.id,
      doctorUserId: docUser.id,
      scheduledAt: `${todayStr} 15:30`,
      status: 'awaiting_provider',
      sessionNotes: 'Antenatal follow-up video consultation scheduled (configure WebRTC / Daily / Twilio credentials in Facility Settings).',
    });

    const [inv2] = await tx
      .insert(invoices)
      .values({
        facilityId: fac1.id,
        patientId: p2.id,
        invoiceNumber: 'INV-KMC-2026-002',
        totalAmountUgx: 205000,
        paidAmountUgx: 0,
        balanceUgx: 205000,
        status: 'unpaid',
      })
      .returning();

    await tx.insert(invoiceItems).values([
      {
        facilityId: fac1.id,
        invoiceId: inv2.id,
        description: 'Specialist Physician Consultation',
        category: 'Consultation',
        quantity: 1,
        unitPriceUgx: 85000,
        lineTotalUgx: 85000,
      },
      {
        facilityId: fac1.id,
        invoiceId: inv2.id,
        description: 'General Ward Admission (Day 1)',
        category: 'Admission',
        quantity: 1,
        unitPriceUgx: 120000,
        lineTotalUgx: 120000,
      },
    ]);

    await tx.insert(insuranceClaims).values({
      facilityId: fac1.id,
      invoiceId: inv2.id,
      policyId: pol1.id,
      claimNumber: 'CLM-UAP-2026-001',
      claimedAmountUgx: 164000,
      approvedAmountUgx: 0,
      status: 'draft',
      notes: '80% covered under UAP corporate policy; awaiting insurer clearinghouse submission.',
    });
  });

  // Notifications & Support Request
  await db.insert(notifications).values([
    {
      facilityId: fac1.id,
      category: 'pharmacy',
      title: 'Low Stock Alert: Amlodipine 10mg',
      message: 'Stock quantity (18 tablets) is below the configured reorder level of 40.',
      channel: 'in_app',
    },
    {
      facilityId: fac1.id,
      category: 'pharmacy',
      title: 'Near-Expiry Batch Warning: KPI-PCM-992',
      message: 'Paracetamol 500mg batch KPI-PCM-992 expires within 21 days.',
      channel: 'in_app',
    },
    {
      facilityId: fac1.id,
      category: 'lab_result',
      title: 'Lab Result Awaiting Verification',
      message: 'Complete Blood Count (NVA-SPEC-10042) entered by Robert Mugisha requires sign-off.',
      channel: 'in_app',
    },
  ]);

  await db.insert(supportRequests).values({
    facilityId: fac2.id,
    subject: 'Enable Laboratory Barcode Printer Profile',
    description: 'Requesting temporary configuration assistance for Zebra specimen label dimensions.',
    priority: 'normal',
    status: 'open',
  });

  await db.insert(auditLogs).values({
    facilityId: fac1.id,
    actorEmail: 'system@nva.health',
    actorRole: 'nva_super_admin',
    action: 'PLATFORM_INITIALIZED',
    resourceType: 'system',
    details: 'Seeded commercial subscription packages, tenant facilities, and synthetic clinical workflows.',
  });

  await ensureClientWebsitesSeeded();
  await ensureEcosystemSeeded();
  await ensureHospitalExtensionsSeeded();
}
