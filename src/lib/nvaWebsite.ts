import type { SceneFocusKey } from '../components/three/NvaHealthcareScene.tsx';

export type CapabilityIconKey = 'building' | 'stethoscope' | 'shield' | 'globe';
export type SuiteIconKey = 'activity' | 'pill' | 'flask' | 'credit_card' | 'globe';
export type NvaTestimonialCategory = 'Hospitals' | 'Clinics' | 'Pharmacy & Lab';
export type SocialPlatformKey =
  | 'facebook'
  | 'x'
  | 'instagram'
  | 'linkedin'
  | 'tiktok'
  | 'youtube'
  | 'whatsapp'
  | 'telegram'
  | 'threads'
  | 'other';

export interface NvaSocialLinkItem {
  id: string;
  platform: SocialPlatformKey;
  label: string;
  handle: string;
  url: string;
  enabled: boolean;
}

export interface NvaHeroStat {
  value: string;
  label: string;
}

export interface NvaCapabilityItem {
  iconKey: CapabilityIconKey;
  title: string;
  desc: string;
}

export interface NvaSuiteModuleItem {
  key: string;
  sceneKey: SceneFocusKey;
  iconKey: SuiteIconKey;
  label: string;
  headline: string;
  summary: string;
  outcomes: string[];
}

export interface NvaDeploymentServiceItem {
  title: string;
  desc: string;
}

export interface NvaAboutPillarItem {
  title: string;
  desc: string;
}

export interface NvaTestimonialItem {
  id: number;
  category: NvaTestimonialCategory;
  facility: string;
  author: string;
  role: string;
  quote: string;
  metric: string;
}

export interface NvaPublicWebsiteConfig {
  announcementBanner: string;
  heroKicker: string;
  heroTitle: string;
  heroSubtitle: string;
  heroStats: NvaHeroStat[];
  capabilities: NvaCapabilityItem[];
  networkKicker: string;
  networkHeadline: string;
  networkBody: string;

  servicesKicker: string;
  servicesTitle: string;
  servicesSubtitle: string;
  suiteModules: NvaSuiteModuleItem[];
  deploymentTitle: string;
  deploymentServices: NvaDeploymentServiceItem[];

  aboutKicker: string;
  aboutTitle: string;
  aboutLead: string;
  aboutBody: string;
  aboutPillars: NvaAboutPillarItem[];
  aboutCtaTitle: string;
  aboutCtaSubtitle: string;

  testimonialsKicker: string;
  testimonialsTitle: string;
  testimonialsSubtitle: string;
  testimonials: NvaTestimonialItem[];

  clientsKicker: string;
  clientsTitle: string;
  clientsSubtitle: string;

  licensingKicker: string;
  licensingTitle: string;
  licensingSubtitle: string;

  contactKicker: string;
  contactTitle: string;
  contactSubtitle: string;
  officeName: string;
  contactPhone: string;
  contactEmail: string;
  slaWindow: string;

  footerTagline: string;
  footerSubtext: string;
  socialLinks: NvaSocialLinkItem[];
}

export const DEFAULT_NVA_PUBLIC_WEBSITE: NvaPublicWebsiteConfig = {
  announcementBanner: '',
  heroKicker: 'NVA Digital Health Solutions · Innovative. Connected. Healthier Uganda.',
  heroTitle: 'Modern hospital software and branded patient websites on one connected core.',
  heroSubtitle:
    'Unify outpatient triage, electronic health records, batch-safe pharmacy dispensing, barcoded laboratory diagnostics, UGX billing, and public patient websites in one secure healthcare platform.',
  heroStats: [
    { value: 'Same-Day', label: 'Triage to Lab Release' },
    { value: 'Zero Expiry', label: 'Protected Pharmacy Safety' },
    { value: 'Live Portals', label: 'Branded Patient Websites' },
  ],
  capabilities: [
    {
      iconKey: 'building',
      title: 'Private Facility Workspaces',
      desc: 'Independent clinics and multi-branch hospitals keep patient charts, stock ledgers, and billing strictly separated by facility.',
    },
    {
      iconKey: 'stethoscope',
      title: 'Signed Clinical Records',
      desc: 'Record triage vitals, diagnoses, and signed clinical assessments with complete medical traceability across visits.',
    },
    {
      iconKey: 'shield',
      title: 'Medicine & Lab Safety',
      desc: 'Blocks expired medicine dispensing automatically and tracks laboratory samples from barcode collection to verified release.',
    },
    {
      iconKey: 'globe',
      title: 'Public Hospital Websites',
      desc: 'Participating clinics and hospitals publish custom public websites with care services, clinic hours, specialists, and online booking.',
    },
  ],
  networkKicker: 'Connected Healthcare Network',
  networkHeadline: 'Built for Ugandan clinics, diagnostic labs, pharmacies, and hospital networks.',
  networkBody:
    'Every clinical department works on coordinated patient records while each participating healthcare facility maintains its own public website with clinic specialists, patient stories, and online appointment booking.',

  servicesKicker: 'NVA Software & Implementation Services',
  servicesTitle: 'Complete Clinical, Operational & Patient Engagement Suite',
  servicesSubtitle:
    'Select any module below to inspect how NVA standardizes care quality, prevents medication & specimen errors, and equips subscribed facilities with custom public websites.',
  suiteModules: [
    {
      key: 'ehr',
      sceneKey: 'ehr',
      iconKey: 'activity',
      label: 'Outpatient & Signed EHR',
      headline: 'Structured triage vitals, ICD diagnoses, and legally signed clinical encounters.',
      summary:
        'Physicians review longitudinal patient allergies, nursing triage observations, and signed SOAP assessments while triggering laboratory panels and prescriptions without retyping patient details.',
      outcomes: [
        'Immutable encounter sign-off with timestamped amendments',
        'Automated allergy alerts linked directly to dispensing',
        'HL7 FHIR R4 patient bundle export for seamless referrals',
      ],
    },
    {
      key: 'pharmacy',
      sceneKey: 'pharmacy',
      iconKey: 'pill',
      label: 'Pharmacy & Batch Safety',
      headline: 'FEFO inventory management with hard blocks against expired medicine dispensing.',
      summary:
        'Pharmacists dispense against verified doctor prescriptions using First-Expired-First-Out stock rules, purchase order receiving, and automated 45-day near-expiry & reorder alerts.',
      outcomes: [
        'Zero expired-batch dispensing with real-time safety checks',
        'Supplier purchase orders with goods-received stock ledger',
        'Automated low-stock and near-expiry operational alerts',
      ],
    },
    {
      key: 'laboratory',
      sceneKey: 'lab',
      iconKey: 'flask',
      label: 'Barcoded Lab & QC',
      headline: 'Specimen barcode chain-of-custody, analyzer QC logs, and scientist verification.',
      summary:
        'Track samples from phlebotomy barcode collection through bench processing, daily hematology/chemistry QC validation, and verified release to clinicians and patient portals.',
      outcomes: [
        'Dual-step technician entry and senior scientist verification',
        'Daily analyzer QC pass/fail audit history',
        'Instant release of verified reports to clinicians & patients',
      ],
    },
    {
      key: 'billing',
      sceneKey: 'core',
      iconKey: 'credit_card',
      label: 'UGX Billing & Insurance',
      headline: 'Itemized invoicing, Mobile Money reference capture, refunds, and insurer claims.',
      summary:
        'Consolidate consultation fees, diagnostic tests, ward bed nights, and pharmacy charges onto itemized UGX invoices with insurer policy coverage tracking and audited refunds.',
      outcomes: [
        'Official printable patient receipts & daily reconciliation CSVs',
        'Corporate insurance coverage & claims submission ledger',
        'Approval-gated refund workflow with full financial audit trail',
      ],
    },
    {
      key: 'websites',
      sceneKey: 'websites',
      iconKey: 'globe',
      label: 'Client Website Studio',
      headline: 'Every onboarded hospital receives its own customizable public website and booking desk.',
      summary:
        'Subscribed facilities publish branded hospital websites with their colors, care team, operating hours, announcements, testimonials, and live patient appointment booking linked to their reception queue.',
      outcomes: [
        'Curated healthcare themes & custom brand color studio',
        'One-click import of active hospital departments & services',
        'Live public appointment requests routed to facility alerts',
      ],
    },
  ],
  deploymentTitle: 'Deployment & Institutional Support Services',
  deploymentServices: [
    {
      title: 'Data Migration & Branch Onboarding',
      desc: 'Structured import of patient MRN registers, service tariff catalogues, insurer rate cards, and opening pharmacy batch balances.',
    },
    {
      title: 'Role-Based Clinical Staff Training',
      desc: 'On-site and remote training workshops tailored for medical officers, nurses, lab technologists, pharmacists, and billing cashiers.',
    },
    {
      title: 'HL7 FHIR, PACS & Mobile Money Setup',
      desc: 'Guided credential configuration for SMS/email alerts, DICOM PACS imaging bridges, and institutional payment reconciliation.',
    },
  ],

  aboutKicker: 'About NVA Digital Health Solutions',
  aboutTitle: 'Engineering dependable digital infrastructure for East African healthcare institutions.',
  aboutLead:
    'NVA Digital Health Solutions was created to eliminate fragmented paper charts, stock losses, delayed diagnostic handoffs, and disconnected billing across clinics and hospitals in Uganda and East Africa.',
  aboutBody:
    'Our platform pairs clinical safety safeguards—such as dedicated facility privacy isolation, signed clinical encounters, and expired-medicine protections—with public-facing hospital websites that help care providers build lasting trust with patients and families.',
  aboutPillars: [
    {
      title: 'Clinical Safety First',
      desc: 'Every medication order cross-checks recorded allergies, earliest-expiry batch validity, and prescribing clinician verification before dispensing.',
    },
    {
      title: 'Strict Facility Privacy',
      desc: 'Independent clinics and multi-branch healthcare groups operate in strictly private workspaces with zero cross-facility record exposure.',
    },
    {
      title: 'Full Care Accountability',
      desc: 'Every clinical assessment, lab verification sign-off, and prescription release carries clear clinician attribution and medical traceability.',
    },
  ],
  aboutCtaTitle: 'Ready to digitize your hospital or medical centre?',
  aboutCtaSubtitle:
    'Compare transparent UGX licensing packages or speak directly with our Kampala healthcare implementation team.',

  testimonialsKicker: 'Clinical & Operational Outcomes',
  testimonialsTitle: 'Trusted by Hospital Directors, Clinicians & Pharmacists',
  testimonialsSubtitle:
    'Real operational results from healthcare facilities running NVA Digital Health Solutions across Uganda.',
  testimonials: [
    {
      id: 1,
      category: 'Hospitals',
      facility: 'Kampala Central Medical Centre',
      author: 'Dr. Grace Namukasa',
      role: 'Medical Director · Kololo, Kampala',
      quote:
        'Before NVA, our outpatient clinic, laboratory, and dispensary maintained three separate ledgers. Today, triage vitals, signed doctor notes, barcoded CBC orders, and UAP insurance claims flow through one record—cutting patient turnaround time by 42%.',
      metric: '42% Faster Patient Turnaround',
    },
    {
      id: 2,
      category: 'Clinics',
      facility: 'Entebbe Lakeside Clinic',
      author: 'Dr. Ivan Ssewanyana',
      role: 'Lead Physician · Portal Road, Entebbe',
      quote:
        'Launching our own branded clinic website directly inside NVA transformed patient intake. Travellers and families check our operating hours, read patient stories, and request appointments online that connect straight to our reception team.',
      metric: '3.1x Online Booking Inquiries',
    },
    {
      id: 3,
      category: 'Pharmacy & Lab',
      facility: 'Kampala Central Pharmacy Wing',
      author: 'Sarah Kigozi, BPharm',
      role: 'Chief Pharmacist · Kampala',
      quote:
        'Earliest-expiry batch selection and the automated expired-medicine dispensing guard give our pharmacy team total confidence during peak evening clinics. Reorder alerts warn us weeks before stockouts occur.',
      metric: '0 Expired Batch Dispenses',
    },
    {
      id: 4,
      category: 'Pharmacy & Lab',
      facility: 'Kampala Central Laboratory',
      author: 'Robert Mugisha, MLS',
      role: 'Head Laboratory Scientist · Kampala',
      quote:
        'Barcode tracking from phlebotomy collection to dual-step senior scientist verification eliminated misplaced paper slips. Doctors and patients see verified results the moment we sign off.',
      metric: 'Under 30 Min Lab Release',
    },
    {
      id: 5,
      category: 'Hospitals',
      facility: 'Nile Valley Health Group',
      author: 'Catherine Nabukenya',
      role: 'Hospital Finance & Operations Lead',
      quote:
        'Dedicated branch isolation allowed us to coordinate branch budgets, corporate insurer claims, and itemized UGX cash reconciliation cleanly across every clinical unit.',
      metric: '100% Itemized UGX Billing',
    },
  ],

  clientsKicker: 'Participating Healthcare Directory',
  clientsTitle: 'Partner Clinics, Hospitals & Diagnostic Centres',
  clientsSubtitle:
    'Explore active healthcare facilities using NVA Digital Health Solutions. Visit any partner website to view clinical services, opening hours, specialists, and online appointment booking.',

  licensingKicker: 'Institutional Subscriptions',
  licensingTitle: 'Hospital & Clinic Licensing Plans',
  licensingSubtitle:
    'Transparent monthly and annual UGX plans designed for single clinics, medical centres, and multi-branch hospital networks.',

  contactKicker: 'Contact NVA Digital Health Solutions',
  contactTitle: 'Speak with our Kampala Healthcare Implementation Team',
  contactSubtitle:
    'Schedule a hospital walkthrough, inquire about branch onboarding, or request technical integration documentation.',
  officeName: 'Kampala Digital Health Hub, Kololo, Uganda',
  contactPhone: '+256 414 550 100',
  contactEmail: 'implementations@nva.health',
  slaWindow: 'Mon – Sat · 07:30 – 20:00 EAT (24/7 Urgent Hospital Support)',

  footerTagline: 'NVA Digital Health Solutions · Better Care. Healthier Tomorrow.',
  footerSubtext: 'Connected Healthcare Software & Patient Engagement Websites',
  socialLinks: [
    { id: 'social-facebook', platform: 'facebook', label: 'Facebook', handle: '@NVADigitalHealth', url: '', enabled: true },
    { id: 'social-x', platform: 'x', label: 'X / Twitter', handle: '@NVAHealthUG', url: '', enabled: true },
    { id: 'social-instagram', platform: 'instagram', label: 'Instagram', handle: '@nvadigitalhealth', url: '', enabled: true },
    { id: 'social-linkedin', platform: 'linkedin', label: 'LinkedIn', handle: 'NVA Digital Health Solutions', url: '', enabled: true },
    { id: 'social-tiktok', platform: 'tiktok', label: 'TikTok', handle: '@nvadigitalhealth', url: '', enabled: true },
    { id: 'social-youtube', platform: 'youtube', label: 'YouTube', handle: 'NVA Health TV', url: '', enabled: true },
    { id: 'social-whatsapp', platform: 'whatsapp', label: 'WhatsApp', handle: '+256 414 550 100', url: '', enabled: true },
    { id: 'social-telegram', platform: 'telegram', label: 'Telegram', handle: '@NVAHealthChannel', url: '', enabled: true },
    { id: 'social-threads', platform: 'threads', label: 'Threads', handle: '@nvadigitalhealth', url: '', enabled: true },
  ],
};

export interface NvaFaqItem {
  id: string;
  audience: 'Hospitals & Clinics' | 'Pharmacy & Lab' | 'Patients & Families';
  question: string;
  answer: string;
}

export interface NvaCaseStudyItem {
  id: string;
  sector: 'Outpatient Hospital' | 'Diagnostic Laboratory' | 'Community Pharmacy';
  title: string;
  facility: string;
  location: string;
  timeframe: string;
  impactMetric: string;
  summary: string;
  highlights: string[];
}

export const NVA_PUBLIC_FAQS: NvaFaqItem[] = [
  {
    id: 'faq-onboarding',
    audience: 'Hospitals & Clinics',
    question: 'How long does it take to launch NVA Digital Health Solutions at our clinic or hospital?',
    answer:
      'Single clinics and diagnostic centres typically complete registration, department setup, tariff loading, and staff orientation within 2 to 5 business days. Multi-branch hospitals receive guided data migration and phased departmental rollout.',
  },
  {
    id: 'faq-website',
    audience: 'Hospitals & Clinics',
    question: 'Does our hospital receive its own public website and online appointment booking page?',
    answer:
      'Yes. Every participating facility gets a branded multi-page public website featuring its own colors, opening hours, doctor profiles, patient testimonials, and online appointment request form routed directly to reception.',
  },
  {
    id: 'faq-billing',
    audience: 'Hospitals & Clinics',
    question: 'How are UGX payments, Mobile Money, and medical insurance claims handled?',
    answer:
      'Consultations, laboratory investigations, prescriptions, and ward charges combine onto a single itemized UGX invoice with support for cash, Mobile Money references, card payments, and corporate or insurance billing splits.',
  },
  {
    id: 'faq-pharmacy',
    audience: 'Pharmacy & Lab',
    question: 'How does NVA prevent expired medicines or dispensing errors in busy pharmacies?',
    answer:
      'NVA enforces First-Expired-First-Out (FEFO) batch selection, automatically blocks dispensing from any expired stock batch, cross-checks patient allergies, and alerts pharmacists weeks before items hit expiry or low-stock thresholds.',
  },
  {
    id: 'faq-lab',
    audience: 'Pharmacy & Lab',
    question: 'How do laboratory sample barcodes and result verification work?',
    answer:
      'Every lab order receives a unique barcode label from sample collection through bench testing. Results go through technician entry and senior scientist verification before being released to the ordering doctor and patient.',
  },
  {
    id: 'faq-patient-portal',
    audience: 'Patients & Families',
    question: 'Can patients view verified lab results, prescriptions, and upcoming visits online?',
    answer:
      'Yes. Verified patients can sign in to view confirmed appointments, join scheduled video consultations, download verified laboratory reports, check active prescriptions, and review receipts.',
  },
  {
    id: 'faq-patient-booking',
    audience: 'Patients & Families',
    question: 'How do I book an appointment at a participating clinic or hospital?',
    answer:
      'Visit our Partner Facilities directory, select a clinic or hospital near you, and submit an appointment request directly on their website with your preferred department and visit date.',
  },
];

export const NVA_PUBLIC_CASE_STUDIES: NvaCaseStudyItem[] = [
  {
    id: 'case-kampala-central',
    sector: 'Outpatient Hospital',
    title: 'Connecting triage, laboratory diagnostics, and insurance billing across 6 outpatient departments',
    facility: 'Kampala Central Medical Centre',
    location: 'Kololo, Kampala',
    timeframe: '90-Day Deployment Outcome',
    impactMetric: '42% Faster Visit Turnaround',
    summary:
      'Replaced three disconnected paper and spreadsheet workflows with unified electronic triage, direct laboratory order routing, and single-desk UGX & insurance checkout.',
    highlights: [
      'Clinicians review verified lab panels in under 30 minutes from specimen intake',
      'Automated allergy alerts visible during both prescribing and pharmacy dispensing',
      'Unified corporate insurer claim preparation reduced billing queries at discharge',
    ],
  },
  {
    id: 'case-pharmacy-safety',
    sector: 'Community Pharmacy',
    title: 'Eliminating stock expiry write-offs through batch-tracked FEFO dispensing and early alerts',
    facility: 'Central Dispensary & Maternal Wing',
    location: 'Kampala & Wakiso',
    timeframe: '6-Month Pharmacy Audit',
    impactMetric: '0 Expired Batch Dispenses',
    summary:
      'Implemented barcode-aware batch inventory with 45-day near-expiry monitoring and direct goods-received purchase order reconciliation.',
    highlights: [
      'Automatic system lock prevents dispensing from expired medication batches',
      'Earliest-expiry batches prioritized automatically at the dispensing counter',
      'Daily closing stock valuation reports reduced manual counting hours by half',
    ],
  },
  {
    id: 'case-entebbe-digital',
    sector: 'Diagnostic Laboratory',
    title: 'Growing patient bookings and diagnostic trust with a branded clinic website and online intake',
    facility: 'Entebbe Lakeside Clinic',
    location: 'Portal Road, Entebbe',
    timeframe: 'First 4 Months Live',
    impactMetric: '3.1x Online Patient Inquiries',
    summary:
      'Launched a branded multi-page clinic website displaying consultation schedules, diagnostic services, and real-time online appointment requests.',
    highlights: [
      'Families and travellers inspect live operating hours and emergency contacts 24/7',
      'Direct service selection pre-fills outpatient and laboratory booking requests',
      'Verified diagnostic results shared rapidly with patients and referring doctors',
    ],
  },
];

export function mergeNvaWebsiteConfig(raw: unknown): NvaPublicWebsiteConfig {
  if (!raw || typeof raw !== 'object') {
    return DEFAULT_NVA_PUBLIC_WEBSITE;
  }
  const obj = raw as Partial<NvaPublicWebsiteConfig>;
  return {
    ...DEFAULT_NVA_PUBLIC_WEBSITE,
    ...obj,
    heroStats:
      Array.isArray(obj.heroStats) && obj.heroStats.length > 0
        ? obj.heroStats
        : DEFAULT_NVA_PUBLIC_WEBSITE.heroStats,
    capabilities:
      Array.isArray(obj.capabilities) && obj.capabilities.length > 0
        ? obj.capabilities
        : DEFAULT_NVA_PUBLIC_WEBSITE.capabilities,
    suiteModules:
      Array.isArray(obj.suiteModules) && obj.suiteModules.length > 0
        ? obj.suiteModules
        : DEFAULT_NVA_PUBLIC_WEBSITE.suiteModules,
    deploymentServices:
      Array.isArray(obj.deploymentServices) && obj.deploymentServices.length > 0
        ? obj.deploymentServices
        : DEFAULT_NVA_PUBLIC_WEBSITE.deploymentServices,
    aboutPillars:
      Array.isArray(obj.aboutPillars) && obj.aboutPillars.length > 0
        ? obj.aboutPillars
        : DEFAULT_NVA_PUBLIC_WEBSITE.aboutPillars,
    testimonials:
      Array.isArray(obj.testimonials) && obj.testimonials.length > 0
        ? obj.testimonials
        : DEFAULT_NVA_PUBLIC_WEBSITE.testimonials,
    socialLinks:
      Array.isArray(obj.socialLinks) && obj.socialLinks.length > 0
        ? obj.socialLinks
        : DEFAULT_NVA_PUBLIC_WEBSITE.socialLinks,
  };
}

function scrubAdminTerms(text: string): string {
  return text
    .replace(/\bPostgreSQL\s+RLS\s+Isolated\b/gi, 'Private Facility Workspaces')
    .replace(/\bPostgreSQL\s+Multi-Tenancy\b/gi, 'Private Facility Workspaces')
    .replace(/\bMulti-Tenant\s+PostgreSQL\b/gi, 'Connected Digital')
    .replace(/\bPostgreSQL\s+Row-Level\s+Security\b/gi, 'dedicated facility privacy isolation')
    .replace(/\bMulti-tenant\s+Row-Level\s+Security\b/gi, 'Dedicated branch isolation')
    .replace(/\bRow-Level\s+Security(\s+policies)?\b/gi, 'Dedicated privacy controls')
    .replace(/\bNVA\s+Super\s+Administrator\b/gi, 'participating care providers')
    .replace(/\bSuper\s+Administrator\b/gi, 'healthcare onboarding team')
    .replace(/\bstrictly isolated PostgreSQL platform\b/gi, 'secure healthcare platform')
    .replace(/\benforced at database level\b/gi, 'with real-time clinical safety checks')
    .replace(/\b34 Tables\b/gi, 'Same-Day')
    .replace(/\b14 Roles\b/gi, 'Zero Expiry');
}

export function sanitizePublicWebsiteConfig(cfg: NvaPublicWebsiteConfig): NvaPublicWebsiteConfig {
  return {
    ...cfg,
    heroTitle: scrubAdminTerms(cfg.heroTitle),
    heroSubtitle: scrubAdminTerms(cfg.heroSubtitle),
    heroStats: cfg.heroStats.map((s) => ({
      value: scrubAdminTerms(s.value),
      label: scrubAdminTerms(s.label),
    })),
    capabilities: cfg.capabilities.map((c) => ({
      ...c,
      title: scrubAdminTerms(c.title),
      desc: scrubAdminTerms(c.desc),
    })),
    aboutLead: scrubAdminTerms(cfg.aboutLead),
    aboutBody: scrubAdminTerms(cfg.aboutBody),
    aboutPillars: cfg.aboutPillars.map((p) => ({
      title: scrubAdminTerms(p.title),
      desc: scrubAdminTerms(p.desc),
    })),
    clientsSubtitle: scrubAdminTerms(cfg.clientsSubtitle),
    footerSubtext: scrubAdminTerms(cfg.footerSubtext),
  };
}

