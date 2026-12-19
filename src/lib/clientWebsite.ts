export type ThemePresetKey =
  | 'emerald_trust'
  | 'nile_navy'
  | 'savanna_slate'
  | 'warm_clinical';

export interface WebsiteServiceItem {
  title: string;
  description: string;
  departmentCode: string;
}

export interface WebsiteHighlightItem {
  label: string;
  value: string;
}

export interface WebsiteDoctorItem {
  name: string;
  specialty: string;
  schedule: string;
}

export interface WebsiteTestimonialItem {
  patientName: string;
  serviceVisited: string;
  quote: string;
  rating: number;
}

export interface ClientWebsiteTheme {
  key: ThemePresetKey;
  label: string;
  description: string;
  primaryColor: string;
  accentColor: string;
  softBg: string;
}

export const WEBSITE_THEMES: Record<ThemePresetKey, ClientWebsiteTheme> = {
  emerald_trust: {
    key: 'emerald_trust',
    label: 'Emerald Trust',
    description: 'Deep forest green and botanical emerald for flagship hospitals.',
    primaryColor: '#123F30',
    accentColor: '#398653',
    softBg: '#DCE9E1',
  },
  nile_navy: {
    key: 'nile_navy',
    label: 'Nile Navy',
    description: 'Authoritative deep slate navy and teal-blue for specialist centres.',
    primaryColor: '#0F2942',
    accentColor: '#1D6FA5',
    softBg: '#E3EEF7',
  },
  savanna_slate: {
    key: 'savanna_slate',
    label: 'Savanna Slate',
    description: 'Clean architectural charcoal with muted sage accents.',
    primaryColor: '#1F2D2B',
    accentColor: '#2E7D6B',
    softBg: '#E4ECEA',
  },
  warm_clinical: {
    key: 'warm_clinical',
    label: 'Warm Terracotta Clinical',
    description: 'Community clinic warmth pairing deep plum-slate with copper.',
    primaryColor: '#2E232A',
    accentColor: '#B45309',
    softBg: '#F6ECE4',
  },
};

export interface ClientWebsiteConfig {
  id?: number;
  facilityId: number;
  slug: string;
  isPublished: boolean;
  themePreset: ThemePresetKey;
  primaryColor: string;
  accentColor: string;
  tagline: string;
  heroTitle: string;
  heroSubtitle: string;
  aboutTitle: string;
  aboutText: string;
  missionStatement: string;
  services: WebsiteServiceItem[];
  highlights: WebsiteHighlightItem[];
  doctors: WebsiteDoctorItem[];
  testimonials: WebsiteTestimonialItem[];
  announcementText: string;
  openingHours: string;
  emergencyPhone: string;
  contactEmail: string;
  address: string;
  directionsNote: string;
  showAppointmentForm: boolean;
  updatedAt?: string;
}

export interface PublicBookingItem {
  id: number;
  facilityId: number;
  fullName: string;
  phone: string;
  email: string | null;
  departmentName: string;
  preferredDate: string;
  notes: string | null;
  status: 'pending' | 'contacted' | 'scheduled' | 'archived';
  createdAt: string;
}

export function slugifyWebsiteSlug(input: string, fallbackCode = 'clinic'): string {
  const cleaned = input
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 48);
  if (cleaned.length >= 3) return cleaned;
  return fallbackCode.toLowerCase().replace(/[^a-z0-9-]+/g, '-');
}

export function buildDefaultClientWebsite(fac: {
  id: number;
  name: string;
  facilityCode: string;
  facilityType?: string;
  address?: string | null;
  phone?: string | null;
  email?: string | null;
}): ClientWebsiteConfig {
  const isClinic = (fac.facilityType || '').toLowerCase().includes('clinic');
  const slug = slugifyWebsiteSlug(fac.name, fac.facilityCode);
  return {
    facilityId: fac.id,
    slug,
    isPublished: true,
    themePreset: isClinic ? 'nile_navy' : 'emerald_trust',
    primaryColor: isClinic ? WEBSITE_THEMES.nile_navy.primaryColor : WEBSITE_THEMES.emerald_trust.primaryColor,
    accentColor: isClinic ? WEBSITE_THEMES.nile_navy.accentColor : WEBSITE_THEMES.emerald_trust.accentColor,
    tagline: `${fac.facilityType || 'Healthcare Facility'} · Connected to NVA Digital Health`,
    heroTitle: `Compassionate, coordinated care at ${fac.name}`,
    heroSubtitle:
      'Same-day outpatient consultations, digital laboratory diagnostics, safe pharmacy dispensing, and specialist care connected on one unified clinical record.',
    aboutTitle: `About ${fac.name}`,
    aboutText: `${fac.name} delivers evidence-based outpatient and diagnostic services backed by licensed clinicians, verified laboratory quality control, and digital patient records powered by NVA Digital Health Solutions.`,
    missionStatement: `Deliver safe, attentive, and accountable healthcare to every family served by ${fac.name}.`,
    services: [
      {
        title: 'Outpatient & Family Medicine',
        description: 'Walk-in and scheduled consultations with vitals triage and electronic follow-up care plans.',
        departmentCode: 'OPD',
      },
      {
        title: 'Clinical Laboratory & Diagnostics',
        description: 'Barcoded specimen collection with rapid turnaround for hematology, malaria, and biochemistry panels.',
        departmentCode: 'LAB',
      },
      {
        title: 'Licensed Pharmacy & Dispensary',
        description: 'Batch-verified essential medicines with automated allergy and expiry safety checks.',
        departmentCode: 'PHM',
      },
      {
        title: isClinic ? 'Maternal & Preventive Care' : 'Inpatient Wards & Emergency Care',
        description: isClinic
          ? 'Antenatal screening, childhood immunization guidance, and chronic disease management.'
          : '24/7 physician coverage, monitored inpatient beds, and rapid specialist referral coordination.',
        departmentCode: isClinic ? 'MCH' : 'IPD',
      },
    ],
    highlights: [
      { label: 'Facility Classification', value: fac.facilityType || 'Hospital' },
      { label: 'Care Availability', value: isClinic ? 'Mon–Sun Extended Hours' : '24/7 Emergency & OPD' },
      { label: 'Digital Records', value: 'NVA Connected EHR' },
    ],
    doctors: [
      {
        name: 'Clinical Leadership Team',
        specialty: 'General & Internal Medicine',
        schedule: 'Mon – Sat · 08:00 – 18:00',
      },
    ],
    testimonials: [
      {
        patientName: 'Sarah N.',
        serviceVisited: 'Outpatient Consultation & Lab',
        quote: `Registration and vitals triage at ${fac.name} took under ten minutes, and my verified laboratory results were ready during the same visit.`,
        rating: 5,
      },
      {
        patientName: 'David K.',
        serviceVisited: 'Pharmacy & Follow-up Care',
        quote: 'Clear prescriptions, itemized UGX billing receipts, and attentive clinicians who review allergies before dispensing.',
        rating: 5,
      },
    ],
    announcementText: 'Online consultation requests are open. Same-day triage available for urgent outpatient visits.',
    openingHours: isClinic ? 'Mon – Sun · 07:30 – 20:00' : 'Open 24 Hours · OPD 07:00 – 20:00',
    emergencyPhone: fac.phone || '+256 414 550 101',
    contactEmail: fac.email || 'care@nva.health',
    address: fac.address || 'Kampala, Uganda',
    directionsNote: 'Walk-in triage desk and patient drop-off bay located at the main reception entrance.',
    showAppointmentForm: true,
  };
}

export function safeJsonParseArray<T>(raw: string | null | undefined, fallback: T[]): T[] {
  if (!raw) return fallback;
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : fallback;
  } catch {
    return fallback;
  }
}
