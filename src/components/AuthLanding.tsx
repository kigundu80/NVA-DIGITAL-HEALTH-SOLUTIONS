import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import {
  Activity,
  ArrowRight,
  BookOpen,
  Building2,
  CalendarCheck2,
  CheckCircle2,
  ChevronDown,
  ClipboardCheck,
  Compass,
  Cpu,
  CreditCard,
  ExternalLink,
  FileCheck2,
  FileText,
  FlaskConical,
  Globe,
  Handshake,
  Headphones,
  HeartHandshake,
  HeartPulse,
  HelpCircle,
  Layers,
  Lightbulb,
  Lock,
  Mail,
  MapPin,
  Menu,
  Microscope,
  Moon,
  Phone,
  Pill,
  Quote,
  ShieldCheck,
  Star,
  Stethoscope,
  Sun,
  Target,
  Users,
  Video,
  X,
} from 'lucide-react';
import {
  Banner,
  Button,
  Field,
  NVA_HERO_URL,
  NVA_LAB_URL,
  NVA_LOGO_URL,
  NVA_PHARMACY_URL,
  NVA_TELEMED_URL,
  ProgressBar,
  SearchFilterBar,
  SegmentedTabs,
  Surface,
  inputClass,
} from './ui/Primitives.tsx';
import { NvaHealthcareScene, type SceneFocusKey } from './three/NvaHealthcareScene.tsx';
import {
  CONSTRUCTION_STAGES,
  HOSPITAL_DEPARTMENTS,
  HospitalConstructionScene,
} from './three/HospitalConstructionScene.tsx';
import {
  ECOSYSTEM_NODES,
  EcosystemNetworkScene,
} from './three/EcosystemNetworkScene.tsx';
import { InteractiveNvaEcosystem } from './InteractiveNvaEcosystem.tsx';
import { GlobalAmbient3DBackground } from './three/GlobalAmbient3DBackground.tsx';
import { PublicSoftwareShowcase } from './PublicSoftwareShowcase.tsx';
import { formatUgx } from '../lib/roles.ts';
import { resolveApiUrl } from '../lib/api.ts';
import { useTheme } from '../lib/theme.ts';
import {
  DEFAULT_NVA_PUBLIC_WEBSITE,
  NVA_PUBLIC_CASE_STUDIES,
  NVA_PUBLIC_FAQS,
  mergeNvaWebsiteConfig,
  sanitizePublicWebsiteConfig,
  type CapabilityIconKey,
  type NvaPublicWebsiteConfig,
  type SocialPlatformKey,
  type SuiteIconKey,
} from '../lib/nvaWebsite.ts';

const NVA_ANIMATED_LOGO_URL = `${import.meta.env.BASE_URL}assets/aistudio/nva_logo_2461363e_2461363e.png`;

function normalizeExternalUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const candidate = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
  } catch {
    return null;
  }
  return null;
}

function SocialPlatformIcon({ platform, className = 'h-3.5 w-3.5' }: { platform: SocialPlatformKey; className?: string }) {
  switch (platform) {
    case 'facebook':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M13.5 22v-8h2.7l.4-3h-3.1V9.1c0-.9.3-1.5 1.6-1.5h1.6V4.9c-.3 0-1.3-.1-2.4-.1-2.4 0-4 1.4-4 4.1V11H7.5v3h2.8v8h3.2z" />
        </svg>
      );
    case 'x':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
        </svg>
      );
    case 'instagram':
      return (
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
          <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
          <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
          <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
        </svg>
      );
    case 'linkedin':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M6.94 5a2 2 0 1 1-4-.002 2 2 0 0 1 4 .002zM7 8.48H3V21h4V8.48zm6.32 0H9.34V21h3.94v-6.57c0-3.66 4.77-4 4.77 0V21H22v-7.93c0-6.17-7.06-5.94-8.72-2.91l.04-1.68z" />
        </svg>
      );
    case 'tiktok':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64 2.93 2.93 0 0 1 .88.13V9.4a6.84 6.84 0 0 0-1-.05A6.33 6.33 0 0 0 5 20.1a6.34 6.34 0 0 0 10.86-4.43v-7a8.16 8.16 0 0 0 4.77 1.52v-3.4a4.85 4.85 0 0 1-1-.1z" />
        </svg>
      );
    case 'youtube':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.5 12 3.5 12 3.5s-7.5 0-9.4.6A3 3 0 0 0 .5 6.2C0 8.1 0 12 0 12s0 3.9.5 5.8a3 3 0 0 0 2.1 2.1c1.9.6 9.4.6 9.4.6s7.5 0 9.4-.6a3 3 0 0 0 2.1-2.1c.5-1.9.5-5.8.5-5.8s0-3.9-.5-5.8zM9.6 15.6V8.4l6.3 3.6-6.3 3.6z" />
        </svg>
      );
    case 'whatsapp':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2zm5.7 14.2c-.2.7-1.4 1.3-1.9 1.4-.5.1-1.1.2-3.7-.9-3.1-1.3-5.1-4.5-5.2-4.7-.1-.2-1.2-1.6-1.2-3.1s.8-2.2 1-2.5c.3-.3.6-.4.8-.4h.6c.2 0 .5-.1.7.5.2.6.9 2.2 1 2.4.1.2.1.4 0 .6-.1.2-.2.4-.4.6-.2.2-.4.4-.5.6-.2.2-.4.4-.2.7.2.4.9 1.5 2 2.4 1.4 1.2 2.5 1.6 2.9 1.8.4.2.6.1.8-.1.2-.3 1-1.1 1.2-1.5.3-.4.5-.3.8-.2.4.1 2.2 1 2.6 1.2.4.2.6.3.7.5.1.2.1.9-.1 1.6z" />
        </svg>
      );
    case 'telegram':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M21.9 3.6c.3-.9-.5-1.7-1.4-1.3L2.2 9.4c-1 .4-.9 1.8.1 2.1l4.6 1.4 1.8 5.6c.3.9 1.4 1.1 2 .4l2.6-2.7 4.9 3.6c.8.6 1.9.1 2.1-.8L21.9 3.6zM8.5 12.1l9.2-5.8-7.4 6.8-.3 3.2-1.5-4.2z" />
        </svg>
      );
    case 'threads':
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M12.2 2C6.5 2 2.5 5.9 2.5 12s4 10 9.7 10c4.8 0 7.9-2.5 8.8-6.4h-2.5c-.7 2.6-2.9 4.2-6.2 4.2-4.2 0-7.2-3.1-7.2-7.8s3-7.8 7.2-7.8c3.8 0 6.3 2.2 6.8 5.4.2 1.7-.4 2.9-1.5 3.1-.8.2-1.4-.3-1.4-1.3V8h-2.3v1.2c-.7-.8-1.7-1.3-2.9-1.3-2.3 0-4 1.8-4 4.2 0 2.5 1.7 4.2 4 4.2 1.4 0 2.5-.6 3.2-1.6.5 1.1 1.6 1.6 3 1.4 2.5-.3 3.9-2.4 3.6-5.5C20.3 5.3 16.9 2 12.2 2zm-.9 12c-1.2 0-2-.9-2-2.1s.8-2.1 2-2.1 2 .9 2 2.1-.8 2.1-2 2.1z" />
        </svg>
      );
    default:
      return <Globe className={className} />;
  }
}

const SOCIAL_PILL_COLOR_CLASSES: Record<SocialPlatformKey, { idleHover: string; selected: string }> = {
  facebook: {
    idleHover:
      'hover:bg-[#1877F2] hover:text-white hover:border-[#1877F2] dark:hover:bg-[#1877F2] dark:hover:text-white dark:hover:border-[#1877F2]',
    selected:
      'bg-[#1877F2] text-white border-[#1877F2] ring-2 ring-[#1877F2]/35 dark:bg-[#1877F2] dark:text-white dark:border-[#1877F2]',
  },
  x: {
    idleHover:
      'hover:bg-[#0F1419] hover:text-white hover:border-[#0F1419] dark:hover:bg-[#1D9BF0] dark:hover:text-white dark:hover:border-[#1D9BF0]',
    selected:
      'bg-[#0F1419] text-white border-[#0F1419] ring-2 ring-[#0F1419]/30 dark:bg-[#1D9BF0] dark:text-white dark:border-[#1D9BF0]',
  },
  instagram: {
    idleHover:
      'hover:bg-[#E1306C] hover:text-white hover:border-[#E1306C] dark:hover:bg-[#E1306C] dark:hover:text-white dark:hover:border-[#E1306C]',
    selected:
      'bg-gradient-to-r from-[#833AB4] via-[#E1306C] to-[#F77737] text-white border-transparent ring-2 ring-[#E1306C]/35',
  },
  linkedin: {
    idleHover:
      'hover:bg-[#0A66C2] hover:text-white hover:border-[#0A66C2] dark:hover:bg-[#0A66C2] dark:hover:text-white dark:hover:border-[#0A66C2]',
    selected:
      'bg-[#0A66C2] text-white border-[#0A66C2] ring-2 ring-[#0A66C2]/35 dark:bg-[#0A66C2] dark:text-white dark:border-[#0A66C2]',
  },
  tiktok: {
    idleHover:
      'hover:bg-[#FE2C55] hover:text-white hover:border-[#FE2C55] dark:hover:bg-[#FE2C55] dark:hover:text-white dark:hover:border-[#FE2C55]',
    selected:
      'bg-[#111827] text-white border-[#FE2C55] ring-2 ring-[#FE2C55]/40 dark:bg-[#FE2C55] dark:text-white dark:border-[#FE2C55]',
  },
  youtube: {
    idleHover:
      'hover:bg-[#DC2626] hover:text-white hover:border-[#DC2626] dark:hover:bg-[#DC2626] dark:hover:text-white dark:hover:border-[#DC2626]',
    selected:
      'bg-[#DC2626] text-white border-[#DC2626] ring-2 ring-[#DC2626]/35 dark:bg-[#DC2626] dark:text-white dark:border-[#DC2626]',
  },
  whatsapp: {
    idleHover:
      'hover:bg-[#16A34A] hover:text-white hover:border-[#16A34A] dark:hover:bg-[#16A34A] dark:hover:text-white dark:hover:border-[#16A34A]',
    selected:
      'bg-[#16A34A] text-white border-[#16A34A] ring-2 ring-[#16A34A]/35 dark:bg-[#16A34A] dark:text-white dark:border-[#16A34A]',
  },
  telegram: {
    idleHover:
      'hover:bg-[#0284C7] hover:text-white hover:border-[#0284C7] dark:hover:bg-[#0284C7] dark:hover:text-white dark:hover:border-[#0284C7]',
    selected:
      'bg-[#0284C7] text-white border-[#0284C7] ring-2 ring-[#0284C7]/35 dark:bg-[#0284C7] dark:text-white dark:border-[#0284C7]',
  },
  threads: {
    idleHover:
      'hover:bg-[#18181B] hover:text-white hover:border-[#18181B] dark:hover:bg-[#398653] dark:hover:text-white dark:hover:border-[#398653]',
    selected:
      'bg-[#18181B] text-white border-[#18181B] ring-2 ring-[#398653]/35 dark:bg-[#398653] dark:text-white dark:border-[#398653]',
  },
  other: {
    idleHover:
      'hover:bg-[#123F30] hover:text-white hover:border-[#123F30] dark:hover:bg-[#2EA861] dark:hover:text-white dark:hover:border-[#2EA861]',
    selected:
      'bg-[#123F30] text-white border-[#123F30] ring-2 ring-[#398653]/35 dark:bg-[#2EA861] dark:text-white dark:border-[#2EA861]',
  },
};

export type NvaPageKey =
  | 'home'
  | 'services'
  | 'technology'
  | 'ecosystem'
  | 'communities'
  | 'care'
  | 'trust'
  | 'clients'
  | 'cases'
  | 'testimonials'
  | 'insights'
  | 'about'
  | 'licensing'
  | 'faqs'
  | 'contact';

const VALID_PAGES: NvaPageKey[] = [
  'home',
  'services',
  'technology',
  'ecosystem',
  'communities',
  'care',
  'trust',
  'clients',
  'cases',
  'testimonials',
  'insights',
  'about',
  'licensing',
  'faqs',
  'contact',
];

const STORYTELLING_STEPS = [
  {
    index: '01',
    title: 'Healthcare Challenges',
    summary:
      'Paper charts, disconnected departments, manual stock ledgers, and slow diagnostic handoffs stretch clinical teams and delay patient care.',
  },
  {
    index: '02',
    title: 'Digital Opportunity',
    summary:
      'Modern connected health systems give hospitals, clinics, and laboratories a single reliable source of truth from arrival through follow-up.',
  },
  {
    index: '03',
    title: 'NVA Software Solutions',
    summary:
      'Purpose-built modules unite registration, signed EHR notes, LIMS barcoding, FEFO pharmacy safety, UGX billing, and branded portals.',
  },
  {
    index: '04',
    title: 'Connected Health Systems',
    summary:
      'Clinicians, pharmacists, lab scientists, administrators, suppliers, and patients coordinate smoothly across dedicated role-scoped workspaces.',
  },
  {
    index: '05',
    title: 'Advancing Healthcare Delivery',
    summary:
      'Clearer workflows support safer clinical decisions, transparent billing, stronger inventory control, and more responsive community health care.',
  },
];

interface InsightArticle {
  id: string;
  category: 'Digital Health' | 'Clinical Safety' | 'Hospital Operations' | 'Architecture';
  title: string;
  summary: string;
  readTime: string;
  body: string[];
}

const INSIGHT_ARTICLES: InsightArticle[] = [
  {
    id: 'paper-to-connected-care',
    category: 'Hospital Operations',
    title: 'Planning a Phased Transition From Paper Records to Digital Hospital Workflows',
    summary:
      'A practical roadmap helping outpatient clinics and medical centres digitize intake, consultations, labs, and pharmacy without disrupting patient care.',
    readTime: '6 min guide',
    body: [
      'Successful hospital digitization starts with mapping real patient movement across reception, triage, consultation rooms, diagnostics, pharmacy, and billing before configuring software screens.',
      'Running a phased rollout—beginning with patient registration, appointment queues, and service catalogs before activating full clinician sign-off and lab ordering—gives teams confidence while protecting daily outpatient flow.',
      'Assigning a champion in each department ensures practical feedback reaches implementation leads quickly, turning day-to-day operational nuances into cleaner, safer digital routines.',
    ],
  },
  {
    id: 'fefo-pharmacy-safety',
    category: 'Clinical Safety',
    title: 'Why Batch Traceability & FEFO Rotation Matter in Modern Facility Pharmacies',
    summary:
      'How structured First-Expired, First-Out (FEFO) workflows protect patients from expired stock and give store managers clearer replenishment visibility.',
    readTime: '5 min brief',
    body: [
      'Manual bin cards make it difficult to spot approaching expiry dates across busy dispensary counters and secondary ward stores, increasing both safety risk and preventable wastage.',
      'Connecting prescriptions directly to batch-level stock records allows dispensing teams to prioritize the earliest-expiring valid lot automatically while keeping full traceability to supplier receipts.',
      'When inventory deductions happen at the moment of dispensing, leadership receives timely reorder signals grounded in actual consumption rather than end-of-month guesswork.',
    ],
  },
  {
    id: 'dual-verified-lims',
    category: 'Clinical Safety',
    title: 'Strengthening Diagnostic Trust Through Specimen Barcoding & Quality Review',
    summary:
      'Key workflow checkpoints that connect physician orders to specimen collection, bench processing, senior verification, and clinician result release.',
    readTime: '5 min guide',
    body: [
      'Handwritten laboratory slips introduce avoidable transcription errors at the very moment clinical decisions depend on precision. Digital order entry eliminates duplicate requests and anchors each specimen to the patient chart.',
      'A dedicated quality-control review step separates initial technical entry from final senior sign-off, ensuring unexpected values are verified before appearing on the clinician workspace.',
      'Direct result publication closes the loop quickly so physicians can adjust treatment plans promptly during the same outpatient visit or follow-up consultation.',
    ],
  },
  {
    id: 'interoperable-health-foundations',
    category: 'Architecture',
    title: 'Designing Role-Based, Privacy-First Health Information Systems',
    summary:
      'Architectural principles for separating public hospital websites, internal clinical workspaces, and facility-scoped patient medical records.',
    readTime: '7 min overview',
    body: [
      'Healthcare institutions serve multiple audiences—patients exploring services online, clinicians documenting sensitive care, finance officers reconciling UGX receipts, and administrators governing permissions.',
      'Strict isolation between public-facing websites and authenticated internal workspaces ensures visitors can book appointments or browse departments freely without exposing operational dashboards.',
      'Scoped role permissions combined with clinician sign-off attribution keep medical records private to the treating facility while establishing a clear audit trail for institutional governance.',
    ],
  },
  {
    id: 'connected-community-health',
    category: 'Digital Health',
    title: 'Bridging Community Outreach Camps With Ongoing Hospital Care',
    summary:
      'How digital referral links help screening drives, maternal wellness clinics, and rural outreach teams connect patients to timely follow-up.',
    readTime: '4 min brief',
    body: [
      'Community outreach events reach families who may not regularly visit urban medical centres. Capturing structured screening notes and contact details prevents vital referrals from slipping through the cracks.',
      'When outreach coordinators share schedules and follow-up pathways with participating hospitals and clinics, patients experience smoother continuity between preventive camps and specialist diagnostics.',
      'Over time, anonymized outreach summaries help healthcare institutions understand regional health priorities and plan future screening programs responsibly.',
    ],
  },
  {
    id: 'transparent-ugx-billing',
    category: 'Hospital Operations',
    title: 'Connecting Clinical Service Orders Directly to Itemized UGX Billing & Claims',
    summary:
      'Eliminating manual charge sheets by synchronizing consultations, diagnostics, and dispensed items straight into patient statements.',
    readTime: '5 min guide',
    body: [
      'When billing teams rely on paper slips carried between departments, legitimate services go unrecorded while families face confusing end-of-visit charges.',
      'Tying the facility service catalog directly to clinical orders, lab tests, and dispensed prescriptions produces transparent itemized UGX statements automatically as care is delivered.',
      'Clear separation between cashier collections, pending balances, and insurance claim documentation simplifies shift reconciliation and speeds up institutional reporting.',
    ],
  },
];

interface PublicPackage {
  id: number;
  name: string;
  description: string;
  monthlyPriceUgx: number;
  annualPriceUgx: number;
  maxUsers: number;
  maxFacilities: number;
}

interface PublicClientSiteSummary {
  slug: string;
  facilityName: string;
  facilityType: string;
  themePreset: string;
  primaryColor: string;
  accentColor: string;
  tagline: string;
  heroTitle: string;
  openingHours: string;
  address: string;
  emergencyPhone: string;
  servicesCount: number;
}

interface PublicEcosystemData {
  communityPrograms: Array<{
    id: number;
    programCode: string;
    title: string;
    category: string;
    districtRegion: string;
    targetBeneficiaries: number;
    reachedBeneficiaries: number;
    status: string;
    summary: string;
  }>;
  outreachEvents: Array<{
    id: number;
    title: string;
    location: string;
    eventDate: string;
    timeWindow: string;
    status: string;
  }>;
  publicStudies: Array<{
    id: number;
    studyCode: string;
    title: string;
    domain: string;
    status: string;
    summary: string;
  }>;
  activePartnersCount: number;
}

type EcosystemPortalKey =
  | 'patients'
  | 'providers'
  | 'organisations'
  | 'partners'
  | 'researchers'
  | 'communities';

const CAPABILITY_ICONS: Record<CapabilityIconKey, React.ComponentType<{ className?: string }>> = {
  building: Building2,
  stethoscope: Stethoscope,
  shield: ShieldCheck,
  globe: Globe,
};

const SUITE_ICONS: Record<SuiteIconKey, React.ComponentType<{ className?: string }>> = {
  activity: Activity,
  pill: Pill,
  flask: FlaskConical,
  credit_card: CreditCard,
  globe: Globe,
};

function getInitialNvaPage(): NvaPageKey {
  try {
    const p = new URLSearchParams(window.location.search).get('page') as NvaPageKey | null;
    if (p && VALID_PAGES.includes(p)) {
      return p;
    }
  } catch {
    // ignore
  }
  return 'home';
}

function PublicImageFrame({
  src,
  alt,
  fallbackTitle,
  className = 'h-64',
}: {
  src: string;
  alt: string;
  fallbackTitle: string;
  className?: string;
}) {
  const [failed, setFailed] = useState(false);

  return (
    <div
      className={`relative overflow-hidden rounded-xl border border-[#C7D0CC] dark:border-[#26463A] bg-[#DCE9E1] dark:bg-[#143326] ${className}`}
    >
      {!failed ? (
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover"
        />
      ) : (
        <div className="w-full h-full flex flex-col items-center justify-center p-6 text-center bg-gradient-to-br from-[#123F30] to-[#398653] text-white">
          <HeartPulse className="h-8 w-8 mb-2 opacity-85" />
          <div className="font-display text-sm font-semibold">{fallbackTitle}</div>
        </div>
      )}
    </div>
  );
}

export function AuthLanding({
  onGoogleSignIn,
  onOpenClientSite,
  authLoading,
  authError,
  previewOverride,
}: {
  onGoogleSignIn: () => void;
  onOpenClientSite: (slug: string) => void;
  authLoading: boolean;
  authError: string | null;
  previewOverride?: NvaPublicWebsiteConfig;
}) {
  const [page, setPage] = useState<NvaPageKey>(() => (previewOverride ? 'home' : getInitialNvaPage()));
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedSocialId, setSelectedSocialId] = useState<string | null>(null);
  const { isDark, toggleTheme } = useTheme();

  // Brief non-blocking brand intro veil (skipped in preview & prefers-reduced-motion)
  const [showIntroVeil, setShowIntroVeil] = useState(() => {
    if (previewOverride) return false;
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return false;
    }
    return true;
  });

  useEffect(() => {
    if (!showIntroVeil) return;
    const id = window.setTimeout(() => setShowIntroVeil(false), 480);
    return () => window.clearTimeout(id);
  }, [showIntroVeil]);

  // Scroll-driven 7-stage 3D hospital construction state
  const heroSectionRef = useRef<HTMLElement | null>(null);
  const [heroScrollSync, setHeroScrollSync] = useState(true);
  const [heroScrollProgress, setHeroScrollProgress] = useState<number>(0.18);
  const [activeConstructionProgress, setActiveConstructionProgress] = useState<number>(0.18);

  // Interactive 3D Ecosystem Hub & Hospital Explorer selection state
  const [selectedEcosystemNodeId, setSelectedEcosystemNodeId] = useState<string>(ECOSYSTEM_NODES[0].id);
  const [selectedHospitalDeptKey, setSelectedHospitalDeptKey] = useState<string>(HOSPITAL_DEPARTMENTS[0].key);

  // Insights page filter & reader state
  const [insightCategory, setInsightCategory] = useState<
    'All' | 'Digital Health' | 'Clinical Safety' | 'Hospital Operations' | 'Architecture'
  >('All');
  const [activeInsightId, setActiveInsightId] = useState<string | null>(null);

  const [siteConfig, setSiteConfig] = useState<NvaPublicWebsiteConfig>(
    () => previewOverride ?? DEFAULT_NVA_PUBLIC_WEBSITE,
  );
  const [packages, setPackages] = useState<PublicPackage[]>([]);
  const [clientSites, setClientSites] = useState<PublicClientSiteSummary[]>([]);
  const [ecosystemData, setEcosystemData] = useState<PublicEcosystemData>({
    communityPrograms: [],
    outreachEvents: [],
    publicStudies: [],
    activePartnersCount: 0,
  });
  const [selectedEcosystemPortal, setSelectedEcosystemPortal] = useState<EcosystemPortalKey>('patients');
  const [communitySearch, setCommunitySearch] = useState('');
  const [communityCategoryFilter, setCommunityCategoryFilter] = useState<string>('All');
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'annual'>('monthly');
  const [sceneFocus, setSceneFocus] = useState<SceneFocusKey>('core');
  const [activeSuiteKey, setActiveSuiteKey] = useState<string>('ehr');
  const [testimonialFilter, setTestimonialFilter] = useState<'All' | 'Hospitals' | 'Clinics' | 'Pharmacy & Lab'>('All');

  // Partner Facilities Directory filters
  const [facilitySearch, setFacilitySearch] = useState('');
  const [facilityTypeFilter, setFacilityTypeFilter] = useState<'all' | 'hospital' | 'clinic' | 'other'>('all');

  // Case Studies filters
  const [caseFilter, setCaseFilter] = useState<'All' | 'Outpatient Hospital' | 'Diagnostic Laboratory' | 'Community Pharmacy'>('All');

  // FAQs filters & accordion
  const [faqSearch, setFaqSearch] = useState('');
  const [faqAudience, setFaqAudience] = useState<'All' | 'Hospitals & Clinics' | 'Pharmacy & Lab' | 'Patients & Families'>('All');
  const [openFaqId, setOpenFaqId] = useState<string>(NVA_PUBLIC_FAQS[0]?.id ?? '');

  useEffect(() => {
    if (page !== 'home' || !heroScrollSync) return;
    let raf = 0;
    const onScroll = () => {
      if (raf) return;
      raf = window.requestAnimationFrame(() => {
        raf = 0;
        const el = heroSectionRef.current;
        if (!el) return;
        const rect = el.getBoundingClientRect();
        const travel = Math.max(rect.height * 0.85, 360);
        const scrolled = Math.max(0, -rect.top);
        const p = Math.min(1, Math.max(0.08, scrolled / travel));
        setHeroScrollProgress(p);
        setActiveConstructionProgress(p);
      });
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, [page, heroScrollSync]);

  // Public Contact Form State
  const [contactForm, setContactForm] = useState({
    fullName: '',
    organisation: '',
    email: '',
    phone: '',
    topic: 'Product Demo & Licensing',
    message: '',
  });
  const [contactSubmitting, setContactSubmitting] = useState(false);
  const [contactError, setContactError] = useState<string | null>(null);
  const [contactSuccess, setContactSuccess] = useState<string | null>(null);

  const navigatePage = (nextPage: NvaPageKey, presetTopic?: string, ecosystemFocus?: EcosystemPortalKey) => {
    if (presetTopic) {
      setContactForm((prev) => ({ ...prev, topic: presetTopic }));
    }
    if (ecosystemFocus) {
      setSelectedEcosystemPortal(ecosystemFocus);
    }
    setPage(nextPage);
    setMobileMenuOpen(false);
    if (!previewOverride) {
      try {
        const url = new URL(window.location.href);
        if (nextPage === 'home') url.searchParams.delete('page');
        else url.searchParams.set('page', nextPage);
        window.history.replaceState({}, '', url.toString());
      } catch {
        // ignore
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  useEffect(() => {
    if (previewOverride) {
      setSiteConfig(sanitizePublicWebsiteConfig(previewOverride));
      return;
    }
    fetch(resolveApiUrl('/api/public/nva-website'))
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((data) => {
        if (data?.config) setSiteConfig(sanitizePublicWebsiteConfig(mergeNvaWebsiteConfig(data.config)));
      })
      .catch(() => setSiteConfig(DEFAULT_NVA_PUBLIC_WEBSITE));
  }, [previewOverride]);

  useEffect(() => {
    fetch(resolveApiUrl('/api/public/packages'))
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((data) => {
        if (Array.isArray(data.packages)) setPackages(data.packages);
      })
      .catch(() => setPackages([]));

    fetch(resolveApiUrl('/api/public/client-sites'))
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((data) => {
        if (Array.isArray(data.sites)) setClientSites(data.sites);
      })
      .catch(() => setClientSites([]));

    fetch(resolveApiUrl('/api/public/ecosystem'))
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((data) => {
        if (data && typeof data === 'object') {
          setEcosystemData({
            communityPrograms: Array.isArray(data.communityPrograms) ? data.communityPrograms : [],
            outreachEvents: Array.isArray(data.outreachEvents) ? data.outreachEvents : [],
            publicStudies: Array.isArray(data.publicStudies) ? data.publicStudies : [],
            activePartnersCount: Number(data.activePartnersCount || 0),
          });
        }
      })
      .catch(() => {
        // keep safe empty defaults
      });
  }, []);

  const submitContactInquiry = async (e: React.FormEvent) => {
    e.preventDefault();
    setContactSubmitting(true);
    setContactError(null);
    setContactSuccess(null);
    try {
      const res = await fetch(resolveApiUrl('/api/public/contact'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(contactForm),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(payload.error || 'Unable to send contact inquiry.');
      }
      setContactSuccess(
        `Thank you, ${contactForm.fullName}. Inquiry #${payload.inquiry?.id ?? 'LOGGED'} has been routed to our Kampala Healthcare Implementation Desk. We will reach out on ${contactForm.phone} or ${contactForm.email}.`,
      );
      setContactForm({
        fullName: '',
        organisation: '',
        email: '',
        phone: '',
        topic: 'Product Demo & Licensing',
        message: '',
      });
    } catch (err: any) {
      setContactError(err.message || 'Unable to send contact inquiry.');
    } finally {
      setContactSubmitting(false);
    }
  };

  const suiteModules = siteConfig.suiteModules;
  const activeSuite = suiteModules.find((m) => m.key === activeSuiteKey) ?? suiteModules[0];
  const ActiveSuiteIcon = activeSuite ? (SUITE_ICONS[activeSuite.iconKey] ?? Activity) : Activity;
  const allTestimonials = siteConfig.testimonials;
  const filteredTestimonials =
    testimonialFilter === 'All'
      ? allTestimonials
      : allTestimonials.filter((t) => t.category === testimonialFilter);

  const filteredClientSites = useMemo(() => {
    const q = facilitySearch.trim().toLowerCase();
    return clientSites.filter((s) => {
      const ft = (s.facilityType || '').toLowerCase();
      if (facilityTypeFilter === 'hospital' && !ft.includes('hospital') && !ft.includes('medical')) {
        return false;
      }
      if (facilityTypeFilter === 'clinic' && !ft.includes('clinic')) {
        return false;
      }
      if (
        facilityTypeFilter === 'other' &&
        (ft.includes('hospital') || ft.includes('medical') || ft.includes('clinic'))
      ) {
        return false;
      }
      if (!q) return true;
      return (
        s.facilityName.toLowerCase().includes(q) ||
        s.address.toLowerCase().includes(q) ||
        s.facilityType.toLowerCase().includes(q) ||
        s.tagline.toLowerCase().includes(q)
      );
    });
  }, [clientSites, facilitySearch, facilityTypeFilter]);

  const filteredCases = useMemo(() => {
    return caseFilter === 'All'
      ? NVA_PUBLIC_CASE_STUDIES
      : NVA_PUBLIC_CASE_STUDIES.filter((c) => c.sector === caseFilter);
  }, [caseFilter]);

  const filteredFaqs = useMemo(() => {
    const q = faqSearch.trim().toLowerCase();
    return NVA_PUBLIC_FAQS.filter((item) => {
      if (faqAudience !== 'All' && item.audience !== faqAudience) return false;
      if (!q) return true;
      return item.question.toLowerCase().includes(q) || item.answer.toLowerCase().includes(q);
    });
  }, [faqAudience, faqSearch]);

  const ecosystemPortalsList = useMemo(
    () => [
      {
        key: 'patients' as EcosystemPortalKey,
        title: 'Patients & Public',
        subtitle: 'Better access to healthcare services.',
        icon: Users,
        accent: 'bg-[#123F30] text-white',
        summary:
          'Online appointment booking across participating hospitals, telehealth video consultations, verified lab result access, active prescriptions, and itemized UGX billing statements.',
        highlights: [
          'Browse participating clinics and request appointments online',
          'Access verified diagnostic reports and medication schedules',
          'Connect directly with community health drives and clinic follow-ups',
        ],
        primaryLabel: 'Explore Patient Care',
        onPrimary: () => navigatePage('care'),
        secondaryLabel: 'Sign In to Patient Portal',
        onSecondary: onGoogleSignIn,
        metric: `${clientSites.length} Active Clinics`,
      },
      {
        key: 'providers' as EcosystemPortalKey,
        title: 'Healthcare Providers',
        subtitle: 'Improved tools for quality care.',
        icon: Stethoscope,
        accent: 'bg-[#398653] text-white',
        summary:
          'Dedicated clinical workspaces for doctors, nurses, laboratory scientists, pharmacists, and radiologists with triage vitals, signed SOAP EHR notes, barcoded diagnostics, and FEFO safety.',
        highlights: [
          'Structured triage vitals, allergy alerts, and signed clinical encounters',
          'Direct lab barcode worklists and senior scientist result verification',
          'Automated expired-medicine dispensing blocks and batch tracking',
        ],
        primaryLabel: 'Explore Clinical Suite',
        onPrimary: () => navigatePage('services'),
        secondaryLabel: 'Provider Portal Sign In',
        onSecondary: onGoogleSignIn,
        metric: 'EHR · LIMS · Pharmacy',
      },
      {
        key: 'organisations' as EcosystemPortalKey,
        title: 'Healthcare Organisations',
        subtitle: 'Efficient management and coordination.',
        icon: Building2,
        accent: 'bg-[#0F766E] text-white',
        summary:
          'Centralized management for hospital directors, managers, finance teams, and insurance officers overseeing multi-branch operations, staff permissions, UGX billing, and branded hospital websites.',
        highlights: [
          'Private multi-branch facility workspaces with role-based permissions',
          'UGX invoicing, Mobile Money tracking, insurer claims, and financial reports',
          'Integrated hospital website studio connected to live reception queues',
        ],
        primaryLabel: 'View Licensing Plans',
        onPrimary: () => navigatePage('licensing'),
        secondaryLabel: 'Request Facility Demo',
        onSecondary: () => navigatePage('contact', 'Hospital Migration & Onboarding'),
        metric: `${packages.length || 4} Licensing Tiers`,
      },
      {
        key: 'partners' as EcosystemPortalKey,
        title: 'Partners & Suppliers',
        subtitle: 'Collaboration for better healthcare.',
        icon: Handshake,
        accent: 'bg-[#123F30] text-white',
        summary:
          'Dedicated supplier and technical partner collaboration portal for verified medicine catalogues, reagent supply schedules, dispatch tracking, SLA compliance, and joint contracts.',
        highlights: [
          'Publish approved medical & reagent supply catalogues with lead-time SLAs',
          'Coordinate purchase order dispatches and cold-chain shipment tracking',
          'Manage technical, diagnostic, and pharmaceutical partner agreements',
        ],
        primaryLabel: 'Collaborate as a Partner',
        onPrimary: () => navigatePage('contact', 'Partners & Suppliers Collaboration'),
        secondaryLabel: 'Open Partners Portal',
        onSecondary: onGoogleSignIn,
        metric: `${ecosystemData.activePartnersCount} Verified Partners`,
      },
      {
        key: 'researchers' as EcosystemPortalKey,
        title: 'Researchers & Innovators',
        subtitle: 'Advancing healthcare through innovation.',
        icon: Microscope,
        accent: 'bg-[#398653] text-white',
        summary:
          'IRB-governed clinical research and digital health innovation hub providing privacy-safe, de-identified aggregate insights, clinical outcome datasets, and sandbox innovation pilots.',
        highlights: [
          'Manage IRB-approved observational and public health research protocols',
          'Export privacy-safe aggregate clinical analytics without patient PII',
          'Propose and pilot digital health workflows with participating clinics',
        ],
        primaryLabel: 'Propose Research Pilot',
        onPrimary: () => navigatePage('contact', 'Research & Innovation Partnership'),
        secondaryLabel: 'Open Research Portal',
        onSecondary: onGoogleSignIn,
        metric: `${ecosystemData.publicStudies.length} Active Studies`,
      },
      {
        key: 'communities' as EcosystemPortalKey,
        title: 'Communities',
        subtitle: 'Healthier and stronger communities.',
        icon: HeartHandshake,
        accent: 'bg-[#0F766E] text-white',
        summary:
          'Public health outreach coordination connecting immunization camps, maternal screening drives, nutrition education, and community health worker (CHW) referrals directly to partner clinics.',
        highlights: [
          'Track outreach campaigns and beneficiary reach across Ugandan districts',
          'Discover upcoming mobile screening and vaccination health camps',
          'Connect community health worker referrals to hospital appointment desks',
        ],
        primaryLabel: 'View Community Programs',
        onPrimary: () => navigatePage('communities'),
        secondaryLabel: 'Coordinator Sign In',
        onSecondary: onGoogleSignIn,
        metric: `${ecosystemData.communityPrograms.length} Health Programs`,
      },
    ],
    [clientSites.length, packages.length, ecosystemData, onGoogleSignIn],
  );

  const communityCategories = useMemo(() => {
    const cats = Array.from(
      new Set(ecosystemData.communityPrograms.map((p) => p.category).filter(Boolean)),
    );
    return ['All', ...cats];
  }, [ecosystemData.communityPrograms]);

  const filteredCommunityPrograms = useMemo(() => {
    const q = communitySearch.trim().toLowerCase();
    return ecosystemData.communityPrograms.filter((p) => {
      if (communityCategoryFilter !== 'All' && p.category !== communityCategoryFilter) return false;
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.districtRegion.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q) ||
        p.summary.toLowerCase().includes(q)
      );
    });
  }, [ecosystemData.communityPrograms, communityCategoryFilter, communitySearch]);

  const activeSocialLinks = useMemo(
    () => (siteConfig.socialLinks ?? []).filter((s) => s.enabled !== false),
    [siteConfig.socialLinks],
  );

  const selectedSocialItem = useMemo(
    () => activeSocialLinks.find((s) => s.id === selectedSocialId) ?? null,
    [activeSocialLinks, selectedSocialId],
  );

  const filteredInsights = useMemo(() => {
    return insightCategory === 'All'
      ? INSIGHT_ARTICLES
      : INSIGHT_ARTICLES.filter((a) => a.category === insightCategory);
  }, [insightCategory]);

  const activeInsight = useMemo(
    () => INSIGHT_ARTICLES.find((a) => a.id === activeInsightId) ?? null,
    [activeInsightId],
  );

  const activeEcosystemNode = useMemo(
    () => ECOSYSTEM_NODES.find((n) => n.id === selectedEcosystemNodeId) ?? ECOSYSTEM_NODES[0],
    [selectedEcosystemNodeId],
  );

  const activeHospitalDept = useMemo(
    () => HOSPITAL_DEPARTMENTS.find((d) => d.key === selectedHospitalDeptKey) ?? HOSPITAL_DEPARTMENTS[0],
    [selectedHospitalDeptKey],
  );

  const currentConstructionStage = useMemo(() => {
    let stage = CONSTRUCTION_STAGES[0];
    for (const s of CONSTRUCTION_STAGES) {
      if (activeConstructionProgress >= s.progress - 0.08) stage = s;
    }
    return stage;
  }, [activeConstructionProgress]);

  // Header navigation buttons linked directly to every primary public page
  const topNavItems: Array<{ key: NvaPageKey; label: string; activeGroup?: NvaPageKey[] }> = [
    { key: 'home', label: 'Home', activeGroup: ['home'] },
    { key: 'services', label: 'Solutions', activeGroup: ['services', 'trust'] },
    { key: 'technology', label: '3D Explorer', activeGroup: ['technology'] },
    { key: 'ecosystem', label: 'Ecosystem', activeGroup: ['ecosystem'] },
    { key: 'communities', label: 'Communities', activeGroup: ['communities'] },
    { key: 'care', label: 'Care', activeGroup: ['care'] },
    { key: 'clients', label: 'Facilities', activeGroup: ['clients'] },
    { key: 'insights', label: 'Insights', activeGroup: ['insights'] },
    { key: 'licensing', label: 'Plans', activeGroup: ['licensing'] },
    { key: 'about', label: 'About', activeGroup: ['about', 'cases', 'testimonials', 'faqs'] },
    { key: 'contact', label: 'Contact', activeGroup: ['contact'] },
  ];

  // Quick sub-page explorer bar shown cleanly inside subpages so every public page is 1 click away
  const subExplorerPages: Array<{ key: NvaPageKey; label: string }> = [
    { key: 'technology', label: '3D Hospital Explorer' },
    { key: 'ecosystem', label: 'NVA Ecosystem' },
    { key: 'communities', label: 'Communities' },
    { key: 'services', label: 'Solutions' },
    { key: 'care', label: 'Patient Care' },
    { key: 'trust', label: 'Safety & Privacy' },
    { key: 'clients', label: 'Facilities' },
    { key: 'insights', label: 'Insights' },
    { key: 'cases', label: 'Case Studies' },
    { key: 'testimonials', label: 'Testimonials' },
    { key: 'licensing', label: 'Plans' },
    { key: 'about', label: 'About Us' },
    { key: 'faqs', label: 'FAQs' },
    { key: 'contact', label: 'Contact' },
  ];

  return (
    <MotionConfig reducedMotion="user">
      {/* Brief Non-Blocking Brand Intro Veil */}
      <AnimatePresence>
        {showIntroVeil && (
          <motion.div
            key="nva-intro-veil"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.35, ease: 'easeOut' }}
            className="pointer-events-none fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#F3F7F4] dark:bg-[#060D0A]"
            aria-hidden="true"
          >
            <div className="flex flex-col items-center gap-4">
              <div className="rounded-2xl bg-white p-4 shadow-lg border border-[#C7D0CC]/60">
                <img
                  src={NVA_ANIMATED_LOGO_URL}
                  alt=""
                  className="h-14 sm:h-16 w-auto object-contain"
                />
              </div>
              <div className="h-0.5 w-28 overflow-hidden rounded-full bg-[#DCE9E1] dark:bg-[#163B2D]">
                <div className="h-full w-full bg-[#398653] dark:bg-[#6EE7A8] animate-pulse" />
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Persistent Global Immersive 3D Background across all public website pages */}
      <GlobalAmbient3DBackground activePage={page} isDark={isDark} />

      <div className="relative z-10 min-h-screen overflow-x-hidden bg-transparent text-[#24332C] dark:text-[#F2FBF6] flex flex-col">
        {/* Responsive Top Navigation Header */}
        <header className="bg-white/90 dark:bg-[#0C1713]/90 backdrop-blur-md border-b border-[#C7D0CC]/85 dark:border-[#26463A]/85 sticky top-0 z-30">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex items-center justify-between gap-3 xl:gap-5">
            <button
              type="button"
              onClick={() => navigatePage('home')}
              className="flex items-center whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#398653] rounded-lg dark:bg-white dark:px-2 dark:py-1"
              aria-label="NVA Digital Health Solutions Home"
            >
              <img
                src={NVA_LOGO_URL}
                alt="NVA Digital Health Solutions"
                referrerPolicy="no-referrer"
                className="h-8 sm:h-9 w-auto object-contain bg-white"
              />
            </button>

            <nav
              className="hidden xl:flex items-center gap-1 text-xs font-medium text-[#55665E] dark:text-[#B4C8BE]"
              aria-label="Primary website navigation"
            >
              {topNavItems.map((item) => {
                const isActive =
                  page === item.key || (item.activeGroup ? item.activeGroup.includes(page) : false);
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => navigatePage(item.key)}
                    className={`whitespace-nowrap shrink-0 transition-all duration-150 cursor-pointer rounded-full px-3 py-1.5 ${
                      isActive
                        ? 'bg-[#123F30] dark:bg-[#2EA861] text-white font-semibold shadow-xs'
                        : 'hover:bg-[#DCE9E1] dark:hover:bg-[#143326] hover:text-[#123F30] dark:hover:text-[#ECFDF5]'
                    }`}
                  >
                    {item.label}
                  </button>
                );
              })}
            </nav>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={toggleTheme}
                aria-pressed={isDark}
                aria-label={isDark ? 'Switch to Day Shift light theme' : 'Switch to Night Shift dark theme'}
                title={isDark ? 'Day Shift Light Mode' : 'Night Shift Dark Mode'}
                className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-full border border-[#C7D0CC] dark:border-[#26463A] bg-[#F3F7F4] dark:bg-[#101F1A] text-[#123F30] dark:text-[#F2FBF6] hover:bg-[#DCE9E1] dark:hover:bg-[#163B2D] text-xs font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#398653]"
              >
                {isDark ? (
                  <Sun className="h-3.5 w-3.5 text-[#FBBF24] shrink-0" />
                ) : (
                  <Moon className="h-3.5 w-3.5 text-[#123F30] dark:text-[#ECFDF5] shrink-0" />
                )}
                <span className="hidden sm:inline">{isDark ? 'Day' : 'Night'}</span>
              </button>
              <button
                type="button"
                onClick={() => setMobileMenuOpen((v) => !v)}
                className="xl:hidden p-2 rounded-lg border border-[#C7D0CC] dark:border-[#26463A] text-[#24332C] dark:text-[#F2FBF6] cursor-pointer"
                aria-label="Toggle navigation menu"
              >
                {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
              </button>
              <Button onClick={onGoogleSignIn} disabled={authLoading} size="sm" className="rounded-full">
                {authLoading ? 'Signing in...' : 'Sign In'}
              </Button>
            </div>
          </div>

          {/* Mobile & Tablet Drawer Navigation */}
          {mobileMenuOpen && (
            <div className="xl:hidden border-t border-[#C7D0CC] dark:border-[#26463A] bg-white dark:bg-[#0C1713] px-4 sm:px-6 py-3 flex flex-wrap gap-2">
              {[{ key: 'home' as NvaPageKey, label: 'Home' }, ...subExplorerPages].map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => navigatePage(item.key)}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium cursor-pointer whitespace-nowrap shrink-0 transition-colors ${
                    page === item.key
                      ? 'bg-[#123F30] dark:bg-[#2EA861] text-white'
                      : 'bg-[#F3F7F4] dark:bg-[#0B1511] text-[#24332C] dark:text-[#F2FBF6] hover:bg-[#DCE9E1] dark:hover:bg-[#143326]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          )}
        </header>

        {siteConfig.announcementBanner?.trim() && (
          <div className="bg-[#123F30] text-white text-xs py-2 px-4 sm:px-6 text-center font-medium">
            {siteConfig.announcementBanner}
          </div>
        )}

        {/* Secondary Page Navigation Strip for effortless exploration of all public pages */}
        {page !== 'home' && (
          <div className="bg-white/90 dark:bg-[#0C1713]/90 border-b border-[#C7D0CC] dark:border-[#26463A]">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2.5 flex items-center gap-1.5 overflow-x-auto">
              <button
                type="button"
                onClick={() => navigatePage('home')}
                className="px-2.5 py-1 rounded-full text-xs font-medium text-[#55665E] dark:text-[#B4C8BE] hover:text-[#123F30] dark:hover:text-[#6EE7A8] hover:bg-[#F3F7F4] dark:hover:bg-[#142B22] whitespace-nowrap shrink-0 cursor-pointer"
              >
                Home
              </button>
              <span className="text-[#C7D0CC] dark:text-[#3A5F50] text-xs">/</span>
              {subExplorerPages.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => navigatePage(item.key)}
                  className={`px-3 py-1 rounded-full text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    page === item.key
                      ? 'bg-[#DCE9E1] dark:bg-[#143326] text-[#123F30] dark:text-[#ECFDF5] font-semibold'
                      : 'text-[#55665E] dark:text-[#B4C8BE] hover:text-[#123F30] dark:hover:text-[#6EE7A8] hover:bg-[#F3F7F4] dark:hover:bg-[#142B22]'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        )}

        <main className="relative z-10 flex-1">
          {authError && (
            <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-6">
              <Banner type="error" message={authError} />
            </div>
          )}

          <AnimatePresence mode="wait">
            {/* ─── PAGE 1: HOME ─────────────────────────────────────────────── */}
            {page === 'home' && (
              <motion.div
                key="page-home"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22 }}
              >
                {/* Hero Split with Continuous Animated NVA Logo Background & Cinematic 3D Hospital Construction */}
                <section ref={heroSectionRef} className="relative overflow-hidden">
                  {/* Ambient Continuous Loop NVA Logo Background */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none select-none absolute inset-0 overflow-hidden bg-gradient-to-br from-[#DCE9E1]/55 via-transparent to-[#398653]/12 dark:from-[#0E281D]/65 dark:via-transparent dark:to-[#2EA861]/10"
                  >
                    <div className="absolute inset-0 flex items-center justify-center">
                      <div className="nva-hero-ring-spin w-[420px] h-[420px] sm:w-[620px] sm:h-[620px] rounded-full border border-dashed border-[#398653]/20 dark:border-[#6EE7A8]/18" />
                    </div>
                    <div className="absolute inset-0 flex items-center justify-center">
                      <img
                        src={NVA_ANIMATED_LOGO_URL}
                        alt=""
                        referrerPolicy="no-referrer"
                        className="nva-hero-logo-loop w-[340px] sm:w-[540px] lg:w-[680px] max-w-[92vw] h-auto object-contain [mask-image:radial-gradient(ellipse_at_center,black_46%,transparent_80%)] mix-blend-multiply dark:mix-blend-normal dark:rounded-3xl dark:bg-white/95 dark:p-6"
                      />
                    </div>
                    <div className="hidden md:flex absolute -top-10 -right-12 items-center justify-center">
                      <img
                        src={NVA_ANIMATED_LOGO_URL}
                        alt=""
                        referrerPolicy="no-referrer"
                        className="nva-hero-logo-float w-[300px] lg:w-[380px] h-auto object-contain [mask-image:radial-gradient(ellipse_at_center,black_40%,transparent_75%)] mix-blend-multiply dark:mix-blend-normal dark:rounded-3xl dark:bg-white/90 dark:p-4"
                      />
                    </div>
                  </div>

                  <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-10 lg:py-12">
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-7 items-stretch">
                      <div className="lg:col-span-5 flex flex-col justify-between bg-white/90 dark:bg-[#0C1713]/90 backdrop-blur-sm border border-[#C7D0CC] dark:border-[#26463A] rounded-2xl p-6 sm:p-8 shadow-[0_8px_30px_rgba(18,63,48,0.08)] dark:shadow-[0_8px_30px_rgba(0,0,0,0.45)]">
                        <div>
                          <p className="text-xs font-semibold text-[#398653] dark:text-[#6EE7A8] tracking-wide">
                            {siteConfig.heroKicker}
                          </p>
                          <h1
                            className="font-display text-2xl sm:text-3xl lg:text-[2.15rem] font-bold text-[#123F30] dark:text-[#ECFDF5] mt-3 leading-tight"
                            style={{ textWrap: 'balance' }}
                          >
                            {siteConfig.heroTitle}
                          </h1>
                          <p className="text-sm sm:text-[15px] text-[#55665E] dark:text-[#B4C8BE] mt-4 leading-relaxed">
                            {siteConfig.heroSubtitle}
                          </p>

                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-3 mt-6 pt-5 border-t border-[#C7D0CC]/80 dark:border-[#26463A]/80">
                            {siteConfig.heroStats.map((st, idx) => (
                              <div key={`${st.value}-${idx}`}>
                                <div
                                  className={`font-mono tabular-nums text-lg font-bold ${
                                    idx === 1 ? 'text-[#398653] dark:text-[#6EE7A8]' : 'text-[#123F30] dark:text-[#ECFDF5]'
                                  }`}
                                >
                                  {st.value}
                                </div>
                                <div className="text-[11px] text-[#55665E] dark:text-[#B4C8BE]">{st.label}</div>
                              </div>
                            ))}
                          </div>
                        </div>

                        <div className="mt-7 pt-5 border-t border-[#C7D0CC] dark:border-[#26463A] space-y-3.5">
                          <div className="flex flex-wrap items-center gap-2.5">
                            <Button onClick={() => navigatePage('contact')}>
                              Request Guided Demo
                              <ArrowRight className="h-4 w-4" />
                            </Button>
                            <Button variant="outline" onClick={() => navigatePage('technology')}>
                              3D Hospital Explorer
                            </Button>
                          </div>
                          <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-xs text-[#398653] dark:text-[#6EE7A8] font-medium">
                            <button type="button" onClick={() => navigatePage('ecosystem')} className="hover:underline cursor-pointer">
                              The NVA Ecosystem
                            </button>
                            <span aria-hidden="true" className="text-[#C7D0CC] dark:text-[#3A5F50]">·</span>
                            <button type="button" onClick={() => navigatePage('services')} className="hover:underline cursor-pointer">
                              Clinical Suite
                            </button>
                            <span aria-hidden="true" className="text-[#C7D0CC] dark:text-[#3A5F50]">·</span>
                            <button type="button" onClick={() => navigatePage('insights')} className="hover:underline cursor-pointer">
                              Insights
                            </button>
                            <span aria-hidden="true" className="text-[#C7D0CC] dark:text-[#3A5F50]">·</span>
                            <button type="button" onClick={() => navigatePage('licensing')} className="hover:underline cursor-pointer">
                              Plans
                            </button>
                          </div>
                        </div>
                      </div>

                      <div className="lg:col-span-7 flex flex-col gap-2.5">
                        <div className="rounded-2xl overflow-hidden border border-[#123F30]/20 dark:border-[#6EE7A8]/25 shadow-2xl">
                          <HospitalConstructionScene
                            mode="construction"
                            externalProgress={heroScrollSync ? heroScrollProgress : undefined}
                            onProgressChange={(p) => setActiveConstructionProgress(p)}
                            heightClass="h-[380px] sm:h-[450px] lg:h-[490px]"
                          />
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 rounded-xl bg-white/88 dark:bg-[#0C1713]/88 border border-[#C7D0CC] dark:border-[#26463A] text-[11px] text-[#24332C] dark:text-[#CBE2D6]">
                          <div className="min-w-0 truncate">
                            <span className="font-semibold text-[#123F30] dark:text-[#6EE7A8]">
                              {currentConstructionStage.title}
                            </span>
                            <span className="hidden sm:inline text-[#55665E] dark:text-[#95B3A6] ml-2">
                              — {heroScrollSync ? 'Scroll page to advance build stages' : 'Interactive stage mode'}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => setHeroScrollSync((v) => !v)}
                            className="shrink-0 font-semibold text-[#398653] dark:text-[#6EE7A8] hover:underline cursor-pointer"
                          >
                            {heroScrollSync ? 'Unlock Auto-Play' : 'Sync With Scroll'}
                          </button>
                        </div>
                      </div>
                    </div>

                  {/* 4-Column Capability Strip */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-8">
                    {siteConfig.capabilities.map((item, idx) => {
                      const Icon = CAPABILITY_ICONS[item.iconKey] ?? ShieldCheck;
                      const isForest = idx === 0;
                      const isLeaf = idx === 2;
                      return (
                        <div
                          key={`${item.title}-${idx}`}
                          className={`rounded-xl border p-5 h-full flex flex-col justify-between transition-colors ${
                            isForest
                              ? 'bg-[#123F30] border-[#123F30] text-white'
                              : isLeaf
                                ? 'bg-[#DCE9E1] dark:bg-[#143326] border-[#398653]/30 text-[#123F30] dark:text-[#ECFDF5]'
                                : 'bg-white dark:bg-[#0C1713] border-[#C7D0CC] dark:border-[#26463A] text-[#24332C] dark:text-[#F2FBF6]'
                          }`}
                        >
                          <div>
                            <div
                              className={`h-9 w-9 rounded-lg flex items-center justify-center ${
                                isForest
                                  ? 'bg-white/15 text-white'
                                  : isLeaf
                                    ? 'bg-white dark:bg-[#0C1713] text-[#123F30] dark:text-[#ECFDF5]'
                                    : 'bg-[#F3F7F4] dark:bg-[#0B1511] text-[#398653] dark:text-[#6EE7A8] border border-[#C7D0CC] dark:border-[#26463A]'
                              }`}
                            >
                              <Icon className="h-4 w-4" />
                            </div>
                            <h2
                              className={`font-display text-sm font-semibold mt-3.5 ${
                                isForest ? 'text-white' : 'text-[#123F30] dark:text-[#ECFDF5]'
                              }`}
                            >
                              {item.title}
                            </h2>
                            <p
                              className={`text-xs mt-1.5 leading-relaxed ${
                                isForest ? 'text-[#DCE9E1]/90' : 'text-[#55665E] dark:text-[#B4C8BE]'
                              }`}
                            >
                              {item.desc}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  </div>
                </section>

                {/* 5-Step Digital Healthcare Visual Storytelling Band */}
                <motion.section
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.15 }}
                  transition={{ duration: 0.35 }}
                  className="max-w-7xl mx-auto px-4 sm:px-6 pb-12"
                >
                  <div className="rounded-2xl border border-[#123F30]/15 dark:border-[#6EE7A8]/20 bg-white/90 dark:bg-[#0C1713]/90 backdrop-blur-xs p-6 sm:p-8 shadow-sm">
                    <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3 mb-6">
                      <div>
                        <p className="text-xs font-semibold text-[#398653] dark:text-[#6EE7A8] tracking-wide">
                          From Fragmentation to Connected Care
                        </p>
                        <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#123F30] dark:text-[#ECFDF5] mt-1">
                          How NVA Transforms Healthcare Operations
                        </h2>
                      </div>
                      <Button variant="outline" size="sm" onClick={() => navigatePage('technology')}>
                        Inspect 3D Facility
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
                      {STORYTELLING_STEPS.map((step, i) => (
                        <div
                          key={step.index}
                          className={`rounded-xl border p-4 flex flex-col gap-2 transition-colors ${
                            i === 2
                              ? 'bg-[#123F30] border-[#123F30] text-white'
                              : 'bg-[#F3F7F4]/80 dark:bg-[#0B1712] border-[#C7D0CC]/80 dark:border-[#26463A] text-[#24332C] dark:text-[#ECFDF5]'
                          }`}
                        >
                          <div
                            className={`font-mono text-xs font-bold tabular-nums ${
                              i === 2 ? 'text-[#6EE7A8]' : 'text-[#398653] dark:text-[#6EE7A8]'
                            }`}
                          >
                            Step {step.index}
                          </div>
                          <h3
                            className={`font-display text-sm font-bold leading-snug ${
                              i === 2 ? 'text-white' : 'text-[#123F30] dark:text-[#ECFDF5]'
                            }`}
                          >
                            {step.title}
                          </h3>
                          <p
                            className={`text-xs leading-relaxed ${
                              i === 2 ? 'text-[#DCE9E1]/90' : 'text-[#55665E] dark:text-[#B4C8BE]'
                            }`}
                          >
                            {step.summary}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>
                </motion.section>

                {/* Futuristic Illustrative Software Showcase */}
                <motion.section
                  initial={{ opacity: 0, y: 18 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true, amount: 0.12 }}
                  transition={{ duration: 0.35 }}
                  className="max-w-7xl mx-auto px-4 sm:px-6 pb-14"
                >
                  <div className="mb-6">
                    <p className="text-xs font-semibold text-[#398653] dark:text-[#6EE7A8] tracking-wide">
                      Intelligent Healthcare Software Presentation
                    </p>
                    <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#123F30] dark:text-[#ECFDF5] mt-1">
                      Inside the NVA Digital Health Suite
                    </h2>
                  </div>
                  <PublicSoftwareShowcase
                    onExploreSuite={() => navigatePage('services')}
                    onRequestDemo={(topic) => navigatePage('contact', topic || 'Product Demo & Licensing')}
                  />
                </motion.section>

                {/* Clinical Care Journeys Showcase (Generated Healthcare Photography) */}
                <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-12">
                  <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4 mb-6">
                    <div>
                      <p className="text-xs font-semibold text-[#398653] dark:text-[#6EE7A8]">Built for Clinicians & Families</p>
                      <h2 className="font-display text-2xl font-bold text-[#123F30] dark:text-[#ECFDF5] mt-1">
                        Connected Care From Consultation to Pharmacy Counter
                      </h2>
                    </div>
                    <Button variant="outline" size="sm" onClick={() => navigatePage('care')}>
                      Explore Patient Care
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                    <Surface className="overflow-hidden flex flex-col justify-between">
                      <div>
                        <PublicImageFrame
                          src={NVA_TELEMED_URL}
                          alt="East African physician conducting an online video consultation"
                          fallbackTitle="Video & Outpatient Care"
                          className="h-52 rounded-none border-0 border-b border-[#C7D0CC] dark:border-[#26463A]"
                        />
                        <div className="p-5">
                          <div className="text-xs font-medium text-[#398653] dark:text-[#6EE7A8]">01. Consultations & Telehealth</div>
                          <h3 className="font-display text-base font-bold text-[#123F30] dark:text-[#ECFDF5] mt-1">
                            In-Clinic & Video Physician Visits
                          </h3>
                          <p className="text-xs text-[#55665E] dark:text-[#B4C8BE] mt-1.5 leading-relaxed">
                            Patients book appointments online and connect with licensed clinicians who review medical history, vitals, and allergies in one place.
                          </p>
                        </div>
                      </div>
                      <div className="px-5 pb-5">
                        <button
                          type="button"
                          onClick={() => navigatePage('care')}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#123F30] dark:text-[#ECFDF5] hover:text-[#398653] cursor-pointer"
                        >
                          See Patient Experience <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </Surface>

                    <Surface className="overflow-hidden flex flex-col justify-between">
                      <div>
                        <PublicImageFrame
                          src={NVA_LAB_URL}
                          alt="Medical laboratory scientist inspecting blood tubes beside diagnostic analyzer"
                          fallbackTitle="Verified Laboratory Diagnostics"
                          className="h-52 rounded-none border-0 border-b border-[#C7D0CC] dark:border-[#26463A]"
                        />
                        <div className="p-5">
                          <div className="text-xs font-medium text-[#398653] dark:text-[#6EE7A8]">02. Barcoded Diagnostics</div>
                          <h3 className="font-display text-base font-bold text-[#123F30] dark:text-[#ECFDF5] mt-1">
                            Quality-Checked Laboratory Release
                          </h3>
                          <p className="text-xs text-[#55665E] dark:text-[#B4C8BE] mt-1.5 leading-relaxed">
                            Barcoded samples progress cleanly from phlebotomy to senior scientist verification, delivering trusted results directly to doctors and patients.
                          </p>
                        </div>
                      </div>
                      <div className="px-5 pb-5">
                        <button
                          type="button"
                          onClick={() => navigatePage('trust')}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#123F30] dark:text-[#ECFDF5] hover:text-[#398653] cursor-pointer"
                        >
                          Review Safety Standards <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </Surface>

                    <Surface className="overflow-hidden flex flex-col justify-between">
                      <div>
                        <PublicImageFrame
                          src={NVA_PHARMACY_URL}
                          alt="Pharmacist dispensing sealed prescription medication to a patient"
                          fallbackTitle="Protected Pharmacy Dispensing"
                          className="h-52 rounded-none border-0 border-b border-[#C7D0CC] dark:border-[#26463A]"
                        />
                        <div className="p-5">
                          <div className="text-xs font-medium text-[#398653] dark:text-[#6EE7A8]">03. Safe Dispensing</div>
                          <h3 className="font-display text-base font-bold text-[#123F30] dark:text-[#ECFDF5] mt-1">
                            Batch-Safe Pharmacy & Stock Protection
                          </h3>
                          <p className="text-xs text-[#55665E] dark:text-[#B4C8BE] mt-1.5 leading-relaxed">
                            Automated earliest-expiry batch checks and expired-medicine safeguards protect every patient prescription at the pharmacy counter.
                          </p>
                        </div>
                      </div>
                      <div className="px-5 pb-5">
                        <button
                          type="button"
                          onClick={() => navigatePage('cases')}
                          className="inline-flex items-center gap-1 text-xs font-semibold text-[#123F30] dark:text-[#ECFDF5] hover:text-[#398653] cursor-pointer"
                        >
                          Read Facility Case Studies <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </Surface>
                  </div>
                </section>

                {/* THE NVA ECOSYSTEM — Interactive 3D Radial Hub (6 Connected Stakeholder Domains) */}
                <section className="max-w-7xl mx-auto px-4 sm:px-6 pb-14">
                  <InteractiveNvaEcosystem
                    showStoryBridge
                    selectedDomain={selectedEcosystemPortal}
                    onSelectDomain={(key) => {
                      if (key) setSelectedEcosystemPortal(key);
                    }}
                    onNavigate={(targetPage, topic) => navigatePage(targetPage, topic)}
                    onSignIn={onGoogleSignIn}
                    onOpen3dHospital={() => navigatePage('technology')}
                    liveMetrics={{
                      activeClinics: clientSites.length,
                      licensingTiers: packages.length || 4,
                      verifiedPartners: ecosystemData.activePartnersCount,
                      activeStudies: ecosystemData.publicStudies.length,
                      communityPrograms: ecosystemData.communityPrograms.length,
                      outreachEvents: ecosystemData.outreachEvents.length,
                    }}
                  />
                </section>

                {/* Home Quick Preview: Connected Network */}
                <section className="bg-white/82 dark:bg-[#0C1713]/82 backdrop-blur-sm border-y border-[#C7D0CC]/80 dark:border-[#26463A]/80 py-12">
                  <div className="max-w-7xl mx-auto px-4 sm:px-6 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                    <div className="lg:col-span-6 space-y-4">
                      <p className="text-xs font-semibold text-[#398653] dark:text-[#6EE7A8]">{siteConfig.networkKicker}</p>
                      <h2 className="font-display text-2xl font-bold text-[#123F30] dark:text-[#ECFDF5]">
                        {siteConfig.networkHeadline}
                      </h2>
                      <p className="text-sm text-[#55665E] dark:text-[#B4C8BE] leading-relaxed">
                        {siteConfig.networkBody}
                      </p>
                      <div className="flex flex-wrap gap-3 pt-2">
                        <Button size="sm" onClick={() => navigatePage('clients')}>
                          Explore Partner Facilities
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Button>
                        <Button variant="outline" size="sm" onClick={() => navigatePage('testimonials')}>
                          Read Customer Stories
                        </Button>
                      </div>
                    </div>

                    <div className="lg:col-span-6">
                      <PublicImageFrame
                        src={NVA_HERO_URL}
                        alt="Modern East African medical centre reception and clinical care wing"
                        fallbackTitle="NVA Partner Medical Centre"
                        className="h-[290px]"
                      />
                    </div>
                  </div>
                </section>

                {/* Home Proof Strip: Featured Case Impact & Conversion */}
                <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
                  <div className="bg-[#123F30] text-white rounded-xl p-7 sm:p-9 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
                    <div className="lg:col-span-8 space-y-2">
                      <p className="text-xs font-semibold text-[#DCE9E1]">Proven Across East African Facilities</p>
                      <h2 className="font-display text-2xl font-bold text-white">
                        Ready to connect your clinical care, diagnostics, pharmacy, and patient booking?
                      </h2>
                      <p className="text-sm text-[#DCE9E1]/85 max-w-2xl">
                        Compare transparent UGX licensing packages, inspect clinical safety guarantees, or book a live institutional walkthrough with our Kampala team.
                      </p>
                    </div>
                    <div className="lg:col-span-4 flex flex-wrap lg:justify-end gap-3">
                      <Button variant="secondary" onClick={() => navigatePage('licensing')}>
                        View Licensing Plans
                      </Button>
                      <button
                        type="button"
                        onClick={() => navigatePage('contact')}
                        className="px-4 py-2 rounded-lg text-sm font-medium bg-white text-[#123F30] hover:bg-[#DCE9E1] dark:bg-[#6EE7A8] dark:text-[#060D0A] dark:hover:bg-[#52D993] transition-colors cursor-pointer whitespace-nowrap"
                      >
                        Schedule Walkthrough
                      </button>
                    </div>
                  </div>
                </section>
              </motion.div>
            )}

            {/* ─── PAGE 2: SOLUTIONS & CLINICAL SERVICES ───────────────────── */}
            {page === 'services' && (
              <motion.div
                key="page-services"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22 }}
              >
                <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-10">
                  <div className="bg-white dark:bg-[#0C1713] border border-[#C7D0CC] dark:border-[#26463A] rounded-xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
                    <div className="max-w-3xl">
                      <p className="text-xs font-semibold text-[#398653] dark:text-[#6EE7A8]">{siteConfig.servicesKicker}</p>
                      <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#123F30] dark:text-[#ECFDF5] mt-2">
                        {siteConfig.servicesTitle}
                      </h1>
                      <p className="text-sm sm:text-base text-[#55665E] dark:text-[#B4C8BE] mt-2 leading-relaxed">
                        {siteConfig.servicesSubtitle}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                      <Button size="sm" onClick={() => navigatePage('licensing')}>
                        Compare Plans
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => navigatePage('contact', 'Product Demo & Licensing')}>
                        Request Guided Demo
                      </Button>
                    </div>
                  </div>

                  {/* Interactive Module Tabs */}
                  <div className="flex flex-wrap items-center gap-2">
                    {suiteModules.map((mod) => {
                      const Icon = SUITE_ICONS[mod.iconKey] ?? Activity;
                      const active = mod.key === activeSuite?.key;
                      return (
                        <button
                          key={mod.key}
                          type="button"
                          onClick={() => {
                            setActiveSuiteKey(mod.key);
                            setSceneFocus(mod.sceneKey);
                          }}
                          className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-all whitespace-nowrap shrink-0 cursor-pointer ${
                            active
                              ? 'bg-[#123F30] text-white'
                              : 'bg-white dark:bg-[#0C1713] border border-[#C7D0CC] dark:border-[#26463A] text-[#24332C] dark:text-[#F2FBF6] hover:border-[#398653] dark:hover:border-[#6EE7A8]'
                          }`}
                        >
                          <Icon className="h-3.5 w-3.5" />
                          <span>{mod.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {activeSuite && (
                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
                      <div className="lg:col-span-6 rounded-xl border border-[#C7D0CC] dark:border-[#26463A] bg-white dark:bg-[#0C1713] p-6 sm:p-8 flex flex-col justify-between">
                        <AnimatePresence mode="wait">
                          <motion.div
                            key={activeSuite.key}
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0, y: -8 }}
                            transition={{ duration: 0.22 }}
                            className="space-y-4"
                          >
                            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#398653] dark:text-[#6EE7A8]">
                              <ActiveSuiteIcon className="h-4 w-4" />
                              <span>{activeSuite.label}</span>
                            </div>
                            <h2 className="font-display text-2xl font-bold text-[#123F30] dark:text-[#ECFDF5] leading-snug">
                              {activeSuite.headline}
                            </h2>
                            <p className="text-sm text-[#55665E] dark:text-[#B4C8BE] leading-relaxed">{activeSuite.summary}</p>
                            <ul className="space-y-2.5 pt-2">
                              {activeSuite.outcomes.map((outcome) => (
                                <li key={outcome} className="flex items-start gap-2.5 text-sm text-[#24332C] dark:text-[#F2FBF6]">
                                  <ShieldCheck className="h-4 w-4 text-[#398653] dark:text-[#6EE7A8] shrink-0 mt-0.5" />
                                  <span>{outcome}</span>
                                </li>
                              ))}
                            </ul>
                          </motion.div>
                        </AnimatePresence>

                        <div className="mt-6 pt-5 border-t border-[#C7D0CC] dark:border-[#26463A] grid grid-cols-2 sm:grid-cols-4 gap-3">
                          {[
                            { step: '01. Intake', text: 'Structured registration & triage' },
                            { step: '02. Care', text: 'Signed notes & digital orders' },
                            { step: '03. Fulfil', text: 'Barcoded lab & safe pharmacy' },
                            { step: '04. Revenue', text: 'UGX billing, claims & portal' },
                          ].map((s) => (
                            <div key={s.step}>
                              <div className="font-display text-xs font-bold text-[#123F30] dark:text-[#ECFDF5]">{s.step}</div>
                              <div className="text-[11px] text-[#55665E] dark:text-[#B4C8BE] mt-0.5">{s.text}</div>
                            </div>
                          ))}
                        </div>
                      </div>

                      <div className="lg:col-span-6">
                        <NvaHealthcareScene
                          activeChapter={sceneFocus}
                          onSelectChapter={(key) => setSceneFocus(key)}
                        />
                      </div>
                    </div>
                  )}

                  {/* Implementation & Support Services */}
                  <div>
                    <h2 className="font-display text-xl font-bold text-[#123F30] dark:text-[#ECFDF5]">
                      {siteConfig.deploymentTitle}
                    </h2>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-4">
                      {siteConfig.deploymentServices.map((srv, idx) => (
                        <Surface key={`${srv.title}-${idx}`} className="p-5">
                          <div className="text-xs font-mono font-semibold text-[#398653] dark:text-[#6EE7A8]">0{idx + 1}.</div>
                          <h3 className="font-display text-sm font-bold text-[#123F30] dark:text-[#ECFDF5] mt-1">{srv.title}</h3>
                          <p className="text-xs text-[#55665E] dark:text-[#B4C8BE] mt-1.5 leading-relaxed">{srv.desc}</p>
                        </Surface>
                      ))}
                    </div>
                  </div>
                  {/* Interactive Illustrative Software Concept Showcase */}
                  <div className="pt-4 border-t border-[#C7D0CC] dark:border-[#26463A] space-y-5">
                    <div>
                      <p className="text-xs font-semibold text-[#398653] dark:text-[#6EE7A8]">
                        Visual Interface Preview
                      </p>
                      <h2 className="font-display text-2xl font-bold text-[#123F30] dark:text-[#ECFDF5] mt-1">
                        Explore Illustrative Software Concepts
                      </h2>
                    </div>
                    <PublicSoftwareShowcase
                      compact
                      onRequestDemo={(topic) => navigatePage('contact', topic || 'Product Demo & Licensing')}
                    />
                  </div>
                </section>
              </motion.div>
            )}

            {/* ─── NEW PAGE: HEALTHCARE TECHNOLOGY & 3D HOSPITAL EXPLORER ──── */}
            {page === 'technology' && (
              <motion.div
                key="page-technology"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22 }}
              >
                <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-10">
                  <div className="bg-white dark:bg-[#0C1713] border border-[#C7D0CC] dark:border-[#26463A] rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
                    <div className="max-w-3xl">
                      <p className="text-xs font-semibold text-[#398653] dark:text-[#6EE7A8] inline-flex items-center gap-1.5">
                        <Compass className="h-3.5 w-3.5" />
                        Interactive 3D Digital Hospital Explorer
                      </p>
                      <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#123F30] dark:text-[#ECFDF5] mt-2">
                        Explore How NVA Connects Every Wing of a Modern Medical Centre
                      </h1>
                      <p className="text-sm sm:text-base text-[#55665E] dark:text-[#B4C8BE] mt-2 leading-relaxed">
                        Rotate, zoom, and select glowing department markers inside the 3D hospital model to inspect how NVA software supports reception, triage, consultations, diagnostics, pharmacy, wards, and finance.
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2.5 shrink-0">
                      <Button size="sm" onClick={() => navigatePage('contact', 'Product Demo & Licensing')}>
                        Book Guided Walkthrough
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => navigatePage('services')}>
                        Clinical Suite
                      </Button>
                    </div>
                  </div>

                  {/* Interactive 3D Hospital Wing Explorer + Active Wing Inspector */}
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                    <div className="lg:col-span-8 rounded-2xl overflow-hidden border border-[#123F30]/20 dark:border-[#6EE7A8]/25 shadow-2xl">
                      <HospitalConstructionScene
                        mode="explorer"
                        selectedDepartment={selectedHospitalDeptKey}
                        onSelectDepartment={(key) => setSelectedHospitalDeptKey(key)}
                        heightClass="h-[420px] sm:h-[500px]"
                      />
                    </div>

                    <Surface className="lg:col-span-4 p-6 flex flex-col justify-between gap-5">
                      <div className="space-y-3.5">
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-semibold text-[#398653] dark:text-[#6EE7A8]">
                            {activeHospitalDept.floor}
                          </span>
                          <span className="font-mono text-[11px] text-[#55665E] dark:text-[#B4C8BE]">
                            3D Wing View
                          </span>
                        </div>
                        <h2 className="font-display text-2xl font-bold text-[#123F30] dark:text-[#ECFDF5]">
                          {activeHospitalDept.label}
                        </h2>
                        <div className="rounded-lg bg-[#DCE9E1]/65 dark:bg-[#143326]/70 border border-[#398653]/25 px-3 py-2 text-xs font-semibold text-[#123F30] dark:text-[#6EE7A8]">
                          Connected Module: {activeHospitalDept.module}
                        </div>
                        <p className="text-sm text-[#55665E] dark:text-[#B4C8BE] leading-relaxed">
                          {activeHospitalDept.summary}
                        </p>
                        <ul className="space-y-2 pt-1">
                          {activeHospitalDept.capabilities.map((cap) => (
                            <li key={cap} className="flex items-start gap-2 text-xs text-[#24332C] dark:text-[#ECFDF5]">
                              <CheckCircle2 className="h-3.5 w-3.5 text-[#398653] dark:text-[#6EE7A8] shrink-0 mt-0.5" />
                              <span>{cap}</span>
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="pt-4 border-t border-[#C7D0CC] dark:border-[#26463A] flex flex-wrap gap-2">
                        <Button size="sm" onClick={() => navigatePage('contact', `Department Demo: ${activeHospitalDept.label}`)}>
                          Discuss This Wing
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </Surface>
                  </div>

                  {/* Clickable Department Selector Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                    {HOSPITAL_DEPARTMENTS.map((dept) => {
                      const isActive = dept.key === selectedHospitalDeptKey;
                      return (
                        <button
                          key={dept.key}
                          type="button"
                          onClick={() => setSelectedHospitalDeptKey(dept.key)}
                          className={`text-left rounded-xl border p-4 transition-all cursor-pointer ${
                            isActive
                              ? 'bg-[#123F30] border-[#123F30] text-white shadow-md'
                              : 'bg-white dark:bg-[#0C1713] border-[#C7D0CC] dark:border-[#26463A] text-[#24332C] dark:text-[#ECFDF5] hover:border-[#398653] dark:hover:border-[#6EE7A8]'
                          }`}
                        >
                          <div
                            className={`text-[11px] font-medium ${
                              isActive ? 'text-[#6EE7A8]' : 'text-[#398653] dark:text-[#6EE7A8]'
                            }`}
                          >
                            {dept.floor}
                          </div>
                          <div className="font-display text-sm font-bold mt-1">{dept.label}</div>
                          <div
                            className={`text-xs mt-1 leading-snug ${
                              isActive ? 'text-[#DCE9E1]/85' : 'text-[#55665E] dark:text-[#B4C8BE]'
                            }`}
                          >
                            {dept.module}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {/* Architecture Principles Strip */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                    {[
                      {
                        icon: Lock,
                        title: 'Facility Privacy by Design',
                        desc: 'Each healthcare institution operates in an isolated workspace keeping clinical records strictly scoped to authorized staff.',
                      },
                      {
                        icon: ShieldCheck,
                        title: 'Granular Role-Based Access',
                        desc: 'Receptionists, nurses, physicians, pharmacists, lab scientists, and administrators access only the workflows required for their duties.',
                      },
                      {
                        icon: Cpu,
                        title: 'Interoperable Digital Foundations',
                        desc: 'Clean structured records and API-ready architecture prepared for future diagnostic device and regional health exchange connections.',
                      },
                    ].map((principle) => {
                      const Icon = principle.icon;
                      return (
                        <Surface key={principle.title} className="p-6 space-y-2.5">
                          <div className="h-9 w-9 rounded-lg bg-[#DCE9E1] dark:bg-[#143326] text-[#123F30] dark:text-[#6EE7A8] flex items-center justify-center">
                            <Icon className="h-4 w-4" />
                          </div>
                          <h3 className="font-display text-base font-bold text-[#123F30] dark:text-[#ECFDF5]">
                            {principle.title}
                          </h3>
                          <p className="text-xs text-[#55665E] dark:text-[#B4C8BE] leading-relaxed">
                            {principle.desc}
                          </p>
                        </Surface>
                      );
                    })}
                  </div>
                </section>
              </motion.div>
            )}

            {/* ─── PAGE: THE NVA ECOSYSTEM (6 CONNECTED PORTALS HUB) ─────────── */}
            {page === 'ecosystem' && (
              <motion.div
                key="page-ecosystem"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22 }}
              >
                <section className="max-w-7xl mx-auto px-4 sm:px-6 py-10 sm:py-12 space-y-12">
                  {/* Signature Interactive 3D Radial NVA Ecosystem */}
                  <InteractiveNvaEcosystem
                    showStoryBridge
                    selectedDomain={selectedEcosystemPortal}
                    onSelectDomain={(key) => {
                      if (key) setSelectedEcosystemPortal(key);
                    }}
                    onNavigate={(targetPage, topic) => navigatePage(targetPage, topic)}
                    onSignIn={onGoogleSignIn}
                    onOpen3dHospital={() => navigatePage('technology')}
                    liveMetrics={{
                      activeClinics: clientSites.length,
                      licensingTiers: packages.length || 4,
                      verifiedPartners: ecosystemData.activePartnersCount,
                      activeStudies: ecosystemData.publicStudies.length,
                      communityPrograms: ecosystemData.communityPrograms.length,
                      outreachEvents: ecosystemData.outreachEvents.length,
                    }}
                  />

                  {/* Interactive 12-Module 3D Software Constellation */}
                  <div className="space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
                      <div>
                        <p className="text-xs font-semibold text-[#398653] dark:text-[#6EE7A8]">
                          Inside the Central NVA Platform
                        </p>
                        <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#123F30] dark:text-[#ECFDF5] mt-1">
                          Explore the 12 Connected Software Modules
                        </h2>
                      </div>
                      <div className="flex flex-wrap gap-2.5 shrink-0">
                        <Button variant="outline" size="sm" onClick={() => navigatePage('technology')}>
                          <Building2 className="h-3.5 w-3.5" />
                          3D Hospital Explorer
                        </Button>
                        <Button size="sm" onClick={onGoogleSignIn} disabled={authLoading}>
                          Sign In to Portal
                        </Button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
                      <div className="lg:col-span-8">
                        <EcosystemNetworkScene
                          selectedNodeId={selectedEcosystemNodeId}
                          onSelectNode={(id) => setSelectedEcosystemNodeId(id)}
                          heightClass="h-[380px] sm:h-[440px]"
                        />
                      </div>
                      <Surface className="lg:col-span-4 p-6 flex flex-col justify-between gap-4">
                        <div className="space-y-3">
                          <div className="flex items-center gap-2 text-xs font-semibold text-[#398653] dark:text-[#6EE7A8]">
                            <Layers className="h-4 w-4 shrink-0" />
                            <span>
                              {activeEcosystemNode.ring === 'clinical' ? 'Clinical Core' : 'Operations & Portals'}
                            </span>
                          </div>
                          <h3 className="font-display text-xl font-bold text-[#123F30] dark:text-[#ECFDF5]">
                            {activeEcosystemNode.label}
                          </h3>
                          <p className="text-xs sm:text-sm text-[#55665E] dark:text-[#B4C8BE] leading-relaxed">
                            {activeEcosystemNode.summary}
                          </p>
                          <ul className="space-y-2 pt-1">
                            {activeEcosystemNode.capabilities.map((cap) => (
                              <li key={cap} className="flex items-center gap-2 text-xs text-[#24332C] dark:text-[#ECFDF5]">
                                <CheckCircle2 className="h-3.5 w-3.5 text-[#398653] dark:text-[#6EE7A8] shrink-0" />
                                <span>{cap}</span>
                              </li>
                            ))}
                          </ul>
                        </div>
                        <Button
                          size="sm"
                          onClick={() => navigatePage((activeEcosystemNode.targetPage as NvaPageKey) || 'services')}
                        >
                          Open Related Section
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Button>
                      </Surface>
                    </div>
                  </div>

                      {/* Public Research & Partner Network Live Highlights */}
                      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                        <Surface className="lg:col-span-7 p-6 space-y-4">
                          <div className="flex items-center justify-between gap-3">
                            <div>
                              <div className="text-xs font-semibold text-[#398653] dark:text-[#6EE7A8]">Researchers &amp; Innovators</div>
                              <h2 className="font-display text-xl font-bold text-[#123F30] dark:text-[#ECFDF5]">
                                Approved Clinical Research &amp; Public Health Studies
                              </h2>
                            </div>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => navigatePage('contact', 'Research & Innovation Partnership')}
                            >
                              Propose Study
                            </Button>
                          </div>

                          {ecosystemData.publicStudies.length > 0 ? (
                            <div className="space-y-3">
                              {ecosystemData.publicStudies.map((study) => (
                                <div
                                  key={study.id}
                                  className="p-4 rounded-xl border border-[#C7D0CC] dark:border-[#26463A] bg-[#F3F7F4]/60 dark:bg-[#0E1E18]/60 space-y-1.5"
                                >
                                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                                    <span className="font-mono font-bold text-[#123F30] dark:text-[#ECFDF5]">
                                      {study.studyCode} · {study.domain}
                                    </span>
                                    <span className="px-2 py-0.5 rounded-md bg-[#DCE9E1] dark:bg-[#143326] text-[#123F30] dark:text-[#ECFDF5] font-semibold capitalize">
                                      {study.status}
                                    </span>
                                  </div>
                                  <div className="font-display text-sm font-bold text-[#123F30] dark:text-[#ECFDF5]">
                                    {study.title}
                                  </div>
                                  <p className="text-xs text-[#55665E] dark:text-[#B4C8BE] leading-relaxed">{study.summary}</p>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <p className="text-xs text-[#55665E] dark:text-[#B4C8BE]">
                              De-identified clinical outcome studies and digital health sandbox pilots are coordinated inside the Researchers &amp; Innovators Portal.
                            </p>
                          )}
                        </Surface>

                        <Surface className="lg:col-span-5 p-6 flex flex-col justify-between space-y-5 bg-[#123F30] text-white border-[#123F30]">
                          <div className="space-y-3">
                            <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#DCE9E1]">
                              <Handshake className="h-4 w-4" />
                              <span>Partners &amp; Suppliers Network</span>
                            </div>
                            <h2 className="font-display text-2xl font-bold text-white">
                              {ecosystemData.activePartnersCount} Verified Healthcare Suppliers &amp; Technical Partners
                            </h2>
                            <p className="text-xs sm:text-sm text-[#DCE9E1]/85 leading-relaxed">
                              Pharmaceutical distributors, laboratory reagent manufacturers, diagnostic imaging vendors, and NGOs collaborate directly with NVA clinics on batch-tracked procurement and guaranteed cold-chain delivery SLAs.
                            </p>
                            <div className="grid grid-cols-2 gap-3 pt-2">
                              <div className="rounded-lg bg-white/10 p-3">
                                <div className="font-mono text-lg font-bold text-white">
                                  {ecosystemData.communityPrograms.length}
                                </div>
                                <div className="text-[11px] text-[#DCE9E1]/85">Community Drives</div>
                              </div>
                              <div className="rounded-lg bg-white/10 p-3">
                                <div className="font-mono text-lg font-bold text-white">
                                  {ecosystemData.outreachEvents.length}
                                </div>
                                <div className="text-[11px] text-[#DCE9E1]/85">Scheduled Health Camps</div>
                              </div>
                            </div>
                          </div>

                          <div className="flex flex-wrap gap-2.5 pt-2 border-t border-white/15">
                            <Button
                              variant="secondary"
                              size="sm"
                              onClick={() => navigatePage('contact', 'Partners & Suppliers Collaboration')}
                            >
                              Apply as Supply Partner
                            </Button>
                            <button
                              type="button"
                              onClick={() => navigatePage('communities')}
                              className="px-3.5 py-2 rounded-lg text-xs font-semibold bg-white text-[#123F30] hover:bg-[#DCE9E1] dark:bg-[#6EE7A8] dark:text-[#060D0A] dark:hover:bg-[#52D993] transition-colors cursor-pointer"
                            >
                              View Community Drives
                            </button>
                          </div>
                        </Surface>
                      </div>
                    </section>
              </motion.div>
            )}

            {/* ─── PAGE: COMMUNITIES & PUBLIC HEALTH OUTREACH ──────────────── */}
            {page === 'communities' && (
              <motion.div
                key="page-communities"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22 }}
              >
                <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-10">
                  <div className="bg-white dark:bg-[#0C1713] border border-[#C7D0CC] dark:border-[#26463A] rounded-xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
                    <div className="max-w-3xl">
                      <p className="text-xs font-semibold text-[#398653] dark:text-[#6EE7A8]">
                        NVA Communities Portal · Healthier and Stronger Communities
                      </p>
                      <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#123F30] dark:text-[#ECFDF5] mt-2">
                        Community Health Drives, Mobile Camps &amp; Preventive Screening
                      </h1>
                      <p className="text-sm sm:text-base text-[#55665E] dark:text-[#B4C8BE] mt-2 leading-relaxed">
                        Connecting public immunization campaigns, maternal health screenings, and rural outreach clinics directly to hospital appointments and verified laboratory care.
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2.5 shrink-0">
                      <Button variant="outline" size="sm" onClick={() => navigatePage('clients')}>
                        Find Partner Clinics
                      </Button>
                      <Button size="sm" onClick={() => navigatePage('contact', 'Community Health Outreach')}>
                        Partner on Outreach
                      </Button>
                    </div>
                  </div>

                  {/* Active Public Health Programs */}
                  <div className="space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
                      <div>
                        <h2 className="font-display text-2xl font-bold text-[#123F30] dark:text-[#ECFDF5]">
                          Active Community Health Programs
                        </h2>
                        <p className="text-xs sm:text-sm text-[#55665E] dark:text-[#B4C8BE] mt-0.5">
                          Live district outreach campaigns coordinated with participating NVA clinics.
                        </p>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {communityCategories.map((cat) => (
                          <button
                            key={cat}
                            type="button"
                            onClick={() => setCommunityCategoryFilter(cat)}
                            className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-colors ${
                              communityCategoryFilter === cat
                                ? 'bg-[#123F30] text-white'
                                : 'bg-white dark:bg-[#0C1713] border border-[#C7D0CC] dark:border-[#26463A] text-[#24332C] dark:text-[#F2FBF6] hover:border-[#398653] dark:hover:border-[#6EE7A8]'
                            }`}
                          >
                            {cat}
                          </button>
                        ))}
                      </div>
                    </div>

                    <SearchFilterBar
                      search={communitySearch}
                      onSearchChange={setCommunitySearch}
                      placeholder="Search outreach campaign by title, district, or health focus..."
                      onReset={
                        communitySearch || communityCategoryFilter !== 'All'
                          ? () => {
                              setCommunitySearch('');
                              setCommunityCategoryFilter('All');
                            }
                          : undefined
                      }
                    />

                    {filteredCommunityPrograms.length > 0 ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
                        {filteredCommunityPrograms.map((prog) => (
                          <Surface key={prog.id} className="p-5 flex flex-col justify-between space-y-4">
                            <div className="space-y-2.5">
                              <div className="flex items-center justify-between gap-2 text-xs">
                                <span className="font-mono font-bold text-[#398653] dark:text-[#6EE7A8]">{prog.programCode}</span>
                                <span className="px-2 py-0.5 rounded-md bg-[#DCE9E1] dark:bg-[#143326] text-[#123F30] dark:text-[#ECFDF5] font-semibold capitalize">
                                  {prog.status}
                                </span>
                              </div>
                              <h3 className="font-display text-base font-bold text-[#123F30] dark:text-[#ECFDF5]">
                                {prog.title}
                              </h3>
                              <div className="text-xs text-[#55665E] dark:text-[#B4C8BE]">
                                {prog.category} · {prog.districtRegion}
                              </div>
                              <p className="text-xs text-[#24332C] dark:text-[#F2FBF6] leading-relaxed">{prog.summary}</p>
                            </div>
                            <div className="space-y-2 pt-2 border-t border-[#C7D0CC]/70 dark:border-[#26463A]/70">
                              <ProgressBar
                                label={`Beneficiaries Reached (${prog.reachedBeneficiaries.toLocaleString()} / ${prog.targetBeneficiaries.toLocaleString()})`}
                                value={prog.reachedBeneficiaries}
                                max={Math.max(prog.targetBeneficiaries, 1)}
                              />
                            </div>
                          </Surface>
                        ))}
                      </div>
                    ) : (
                      <Surface className="p-6 text-xs text-[#55665E] dark:text-[#B4C8BE]">
                        No community health programs match your current filter. Clear filters or contact our Community Outreach Desk to launch a new district drive.
                      </Surface>
                    )}
                  </div>

                  {/* Upcoming Field Outreach Events */}
                  <Surface className="p-6 space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                      <div>
                        <h2 className="font-display text-xl font-bold text-[#123F30] dark:text-[#ECFDF5]">
                          Scheduled Community Outreach Camps
                        </h2>
                        <p className="text-xs text-[#55665E] dark:text-[#B4C8BE] mt-0.5">
                          Open public screening, maternal wellness, and vaccination sessions
                        </p>
                      </div>
                      <Button size="sm" onClick={() => navigatePage('clients')}>
                        Book Clinic Follow-Up
                      </Button>
                    </div>

                    {ecosystemData.outreachEvents.length > 0 ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {ecosystemData.outreachEvents.map((ev) => (
                          <div
                            key={ev.id}
                            className="p-4 rounded-xl border border-[#C7D0CC] dark:border-[#26463A] bg-[#F3F7F4]/60 dark:bg-[#0E1E18]/60 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                          >
                            <div className="space-y-1">
                              <div className="font-display text-sm font-bold text-[#123F30] dark:text-[#ECFDF5]">{ev.title}</div>
                              <div className="text-xs text-[#55665E] dark:text-[#B4C8BE] flex flex-wrap items-center gap-2">
                                <span className="inline-flex items-center gap-1">
                                  <MapPin className="h-3.5 w-3.5 text-[#398653] dark:text-[#6EE7A8]" />
                                  {ev.location}
                                </span>
                                <span>·</span>
                                <span className="font-mono">{ev.eventDate} ({ev.timeWindow})</span>
                              </div>
                            </div>
                            <span className="px-2.5 py-1 rounded-md bg-[#DCE9E1] dark:bg-[#143326] text-[#123F30] dark:text-[#ECFDF5] text-xs font-semibold capitalize self-start sm:self-center">
                              {ev.status}
                            </span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="text-xs text-[#55665E] dark:text-[#B4C8BE]">
                        Upcoming outreach camp dates are published here by participating community coordinators.
                      </p>
                    )}
                  </Surface>
                </section>
              </motion.div>
            )}

            {/* ─── PAGE 3: PATIENT CARE & TELEHEALTH (NEW PUBLIC PAGE) ─────── */}
            {page === 'care' && (
              <motion.div
                key="page-care"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22 }}
              >
                <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-10">
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
                    <div className="lg:col-span-6 bg-white dark:bg-[#0C1713] border border-[#C7D0CC] dark:border-[#26463A] rounded-xl p-7 sm:p-8 flex flex-col justify-between">
                      <div>
                        <p className="text-xs font-semibold text-[#398653] dark:text-[#6EE7A8]">
                          For Patients & Families
                        </p>
                        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#123F30] dark:text-[#ECFDF5] mt-2 leading-tight">
                          Seamless clinical care, online appointments, and personal health records.
                        </h1>
                        <p className="text-sm sm:text-base text-[#55665E] dark:text-[#B4C8BE] mt-3 leading-relaxed">
                          Healthcare facilities connected to NVA Digital Health Solutions give patients faster intake, verified diagnostic turnaround, safe prescription dispensing, and convenient follow-up access.
                        </p>
                      </div>

                      <div className="mt-6 pt-5 border-t border-[#C7D0CC] dark:border-[#26463A] flex flex-wrap gap-3">
                        <Button size="sm" onClick={() => navigatePage('clients')}>
                          <Building2 className="h-3.5 w-3.5" />
                          Browse Partner Clinics
                        </Button>
                        <Button variant="outline" size="sm" onClick={onGoogleSignIn} disabled={authLoading}>
                          Sign In to Patient Portal
                        </Button>
                      </div>
                    </div>

                    <div className="lg:col-span-6">
                      <PublicImageFrame
                        src={NVA_TELEMED_URL}
                        alt="Doctor smiling during an online video telemedicine visit"
                        fallbackTitle="Telemedicine & Patient Care"
                        className="h-full min-h-[290px]"
                      />
                    </div>
                  </div>

                  {/* 4 Patient Journey Highlights */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    {[
                      {
                        icon: CalendarCheck2,
                        step: '01. Book Online',
                        title: 'Direct Facility Scheduling',
                        desc: 'Choose a participating clinic or hospital, pick your clinical department, and request an appointment from any phone or computer.',
                      },
                      {
                        icon: Video,
                        step: '02. Video & In-Person',
                        title: 'Connected Consultations',
                        desc: 'Attend outpatient clinic visits or scheduled remote video follow-ups with clinicians who have your allergies and vitals ready.',
                      },
                      {
                        icon: FlaskConical,
                        step: '03. Diagnostic Speed',
                        title: 'Verified Lab Results',
                        desc: 'Samples tracked with barcoded precision are verified by laboratory scientists and shared promptly with you and your physician.',
                      },
                      {
                        icon: Pill,
                        step: '04. Medication Safety',
                        title: 'Safe Dispensing & Receipts',
                        desc: 'Receive clearly labelled prescriptions, allergy-checked medications, and transparent itemized UGX care receipts.',
                      },
                    ].map((card) => {
                      const Icon = card.icon;
                      return (
                        <Surface key={card.step} className="p-5 space-y-2.5">
                          <div className="flex items-center justify-between">
                            <span className="text-xs font-mono font-semibold text-[#398653] dark:text-[#6EE7A8]">{card.step}</span>
                            <Icon className="h-4 w-4 text-[#123F30] dark:text-[#ECFDF5]" />
                          </div>
                          <h2 className="font-display text-sm font-bold text-[#123F30] dark:text-[#ECFDF5]">{card.title}</h2>
                          <p className="text-xs text-[#55665E] dark:text-[#B4C8BE] leading-relaxed">{card.desc}</p>
                        </Surface>
                      );
                    })}
                  </div>

                  {/* Dual Care Visual Showcase */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                    <Surface className="p-6 flex flex-col sm:flex-row gap-5 items-center">
                      <PublicImageFrame
                        src={NVA_LAB_URL}
                        alt="Clinical laboratory specialist verifying diagnostic samples"
                        fallbackTitle="Diagnostic Assurance"
                        className="w-full sm:w-48 h-44 shrink-0"
                      />
                      <div className="space-y-2">
                        <div className="text-xs font-semibold text-[#398653] dark:text-[#6EE7A8]">Diagnostics & Imaging</div>
                        <h3 className="font-display text-lg font-bold text-[#123F30] dark:text-[#ECFDF5]">
                          Zero Lost Slips or Duplicate Blood Draws
                        </h3>
                        <p className="text-xs sm:text-sm text-[#55665E] dark:text-[#B4C8BE] leading-relaxed">
                          Digital ordering connects your doctor’s consultation straight to the laboratory bench, eliminating handwritten requisition errors and speeding up accurate treatment.
                        </p>
                      </div>
                    </Surface>

                    <Surface className="p-6 flex flex-col sm:flex-row gap-5 items-center">
                      <PublicImageFrame
                        src={NVA_PHARMACY_URL}
                        alt="Pharmacist handing verified medicines to a patient"
                        fallbackTitle="Pharmacy Counter"
                        className="w-full sm:w-48 h-44 shrink-0"
                      />
                      <div className="space-y-2">
                        <div className="text-xs font-semibold text-[#398653] dark:text-[#6EE7A8]">Pharmacy & Refill Care</div>
                        <h3 className="font-display text-lg font-bold text-[#123F30] dark:text-[#ECFDF5]">
                          Allergy Screening & Verified Batch Safety
                        </h3>
                        <p className="text-xs sm:text-sm text-[#55665E] dark:text-[#B4C8BE] leading-relaxed">
                          Pharmacists verify every active medicine against your documented allergies and batch expiry dates before dispensing at the counter.
                        </p>
                      </div>
                    </Surface>
                  </div>
                </section>
              </motion.div>
            )}

            {/* ─── PAGE 4: SAFETY, PRIVACY & CLINICAL TRUST (NEW PUBLIC PAGE) */}
            {page === 'trust' && (
              <motion.div
                key="page-trust"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22 }}
              >
                <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-10">
                  <div className="bg-white dark:bg-[#0C1713] border border-[#C7D0CC] dark:border-[#26463A] rounded-xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
                    <div className="max-w-3xl">
                      <p className="text-xs font-semibold text-[#398653] dark:text-[#6EE7A8]">
                        Patient Privacy & Clinical Quality Assurance
                      </p>
                      <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#123F30] dark:text-[#ECFDF5] mt-2">
                        Designed around patient safety, confidential medical records, and accountable care.
                      </h1>
                      <p className="text-sm sm:text-base text-[#55665E] dark:text-[#B4C8BE] mt-2 leading-relaxed">
                        Every workflow in NVA Digital Health Solutions incorporates clinical guardrails that protect patients from dispensing errors, safeguard confidential medical charts, and verify diagnostic quality.
                      </p>
                    </div>
                    <Button size="sm" onClick={() => navigatePage('contact', 'HL7 FHIR / PACS Integration')}>
                      Ask Compliance Questions
                    </Button>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                    {[
                      {
                        icon: Lock,
                        title: 'Strict Facility Privacy',
                        desc: 'Patient medical files remain completely private to the treating hospital or clinic group unless an authorized clinical referral is initiated.',
                      },
                      {
                        icon: Pill,
                        title: 'Expired-Stock Dispense Guard',
                        desc: 'Pharmacy teams are automatically prevented from issuing expired medicine batches and notified early when stock nears reorder thresholds.',
                      },
                      {
                        icon: ClipboardCheck,
                        title: 'Dual-Verified Lab Results',
                        desc: 'Diagnostic tests require both technical entry and qualified senior laboratory scientist sign-off before release to physicians and patients.',
                      },
                      {
                        icon: FileCheck2,
                        title: 'Signed Clinical Notes',
                        desc: 'Completed consultations capture clinician attribution and time of sign-off so patient treatment histories remain reliable across future visits.',
                      },
                    ].map((pillar) => {
                      const Icon = pillar.icon;
                      return (
                        <Surface key={pillar.title} className="p-5 space-y-3">
                          <div className="h-9 w-9 rounded-lg bg-[#DCE9E1] dark:bg-[#143326] text-[#123F30] dark:text-[#ECFDF5] flex items-center justify-center">
                            <Icon className="h-4 w-4" />
                          </div>
                          <h2 className="font-display text-sm font-bold text-[#123F30] dark:text-[#ECFDF5]">{pillar.title}</h2>
                          <p className="text-xs text-[#55665E] dark:text-[#B4C8BE] leading-relaxed">{pillar.desc}</p>
                        </Surface>
                      );
                    })}
                  </div>

                  <Surface className="p-6 sm:p-8 space-y-5">
                    <div>
                      <h2 className="font-display text-xl font-bold text-[#123F30] dark:text-[#ECFDF5]">
                        Departmental Clinical Safeguards
                      </h2>
                      <p className="text-xs sm:text-sm text-[#55665E] dark:text-[#B4C8BE] mt-1">
                        How NVA upholds care standards across every clinical touchpoint.
                      </p>
                    </div>
                    <div className="overflow-x-auto border border-[#C7D0CC] dark:border-[#26463A] rounded-xl">
                      <table className="w-full text-left border-collapse text-xs sm:text-sm">
                        <thead>
                          <tr className="bg-[#123F30] text-white text-xs font-semibold">
                            <th className="py-3 px-4">Care Domain</th>
                            <th className="py-3 px-4">Built-In Protection</th>
                            <th className="py-3 px-4">Outcome for Patients & Providers</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#C7D0CC]/70 dark:divide-[#26463A]/70 bg-white dark:bg-[#0C1713]">
                          <tr>
                            <td className="py-3.5 px-4 font-semibold text-[#123F30] dark:text-[#ECFDF5]">Outpatient Triage & EHR</td>
                            <td className="py-3.5 px-4 text-[#24332C] dark:text-[#F2FBF6]">Allergy banners & duplicate-patient screening</td>
                            <td className="py-3.5 px-4 text-[#55665E] dark:text-[#B4C8BE]">Prevents fragmented medical files and highlights critical drug sensitivities</td>
                          </tr>
                          <tr>
                            <td className="py-3.5 px-4 font-semibold text-[#123F30] dark:text-[#ECFDF5]">Pharmacy & Inventory</td>
                            <td className="py-3.5 px-4 text-[#24332C] dark:text-[#F2FBF6]">Earliest-expiry selection & expired batch block</td>
                            <td className="py-3.5 px-4 text-[#55665E] dark:text-[#B4C8BE]">Ensures safe, potent medications and lowers clinic stock wastage</td>
                          </tr>
                          <tr>
                            <td className="py-3.5 px-4 font-semibold text-[#123F30] dark:text-[#ECFDF5]">Clinical Laboratory</td>
                            <td className="py-3.5 px-4 text-[#24332C] dark:text-[#F2FBF6]">Sample barcode chain & analyzer QC tracking</td>
                            <td className="py-3.5 px-4 text-[#55665E] dark:text-[#B4C8BE]">Eliminates sample mix-ups and ensures calibrated diagnostic accuracy</td>
                          </tr>
                          <tr>
                            <td className="py-3.5 px-4 font-semibold text-[#123F30] dark:text-[#ECFDF5]">Patient Billing & Claims</td>
                            <td className="py-3.5 px-4 text-[#24332C] dark:text-[#F2FBF6]">Itemized UGX tariffs & documented payment receipts</td>
                            <td className="py-3.5 px-4 text-[#55665E] dark:text-[#B4C8BE]">Provides transparent pricing clarity for families and insurance partners</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </Surface>
                </section>
              </motion.div>
            )}

            {/* ─── PAGE 5: PARTICIPATING HEALTHCARE FACILITIES DIRECTORY ────── */}
            {page === 'clients' && (
              <motion.div
                key="page-clients"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22 }}
              >
                <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-8">
                  <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
                    <div className="max-w-2xl">
                      <p className="text-xs font-semibold text-[#398653] dark:text-[#6EE7A8]">
                        {siteConfig.clientsKicker}
                      </p>
                      <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#123F30] dark:text-[#ECFDF5] mt-2">
                        {siteConfig.clientsTitle}
                      </h1>
                      <p className="text-sm text-[#55665E] dark:text-[#B4C8BE] mt-1.5">
                        {siteConfig.clientsSubtitle}
                      </p>
                    </div>
                    <Button variant="outline" size="sm" onClick={() => navigatePage('contact', 'Hospital Migration & Onboarding')}>
                      List Your Facility
                    </Button>
                  </div>

                  <div className="space-y-4">
                    <SegmentedTabs
                      value={facilityTypeFilter}
                      onChange={(v) => setFacilityTypeFilter(v as typeof facilityTypeFilter)}
                      options={[
                        { value: 'all', label: 'All Care Centres', count: clientSites.length },
                        {
                          value: 'hospital',
                          label: 'Hospitals & Medical Centres',
                          count: clientSites.filter((s) => {
                            const ft = (s.facilityType || '').toLowerCase();
                            return ft.includes('hospital') || ft.includes('medical');
                          }).length,
                        },
                        {
                          value: 'clinic',
                          label: 'Clinics',
                          count: clientSites.filter((s) => (s.facilityType || '').toLowerCase().includes('clinic')).length,
                        },
                        {
                          value: 'other',
                          label: 'Labs & Pharmacies',
                          count: clientSites.filter((s) => {
                            const ft = (s.facilityType || '').toLowerCase();
                            return !ft.includes('hospital') && !ft.includes('medical') && !ft.includes('clinic');
                          }).length,
                        },
                      ]}
                    />

                    <SearchFilterBar
                      search={facilitySearch}
                      onSearchChange={setFacilitySearch}
                      placeholder="Search hospital, clinic, city, or specialty..."
                      onReset={
                        facilitySearch || facilityTypeFilter !== 'all'
                          ? () => {
                              setFacilitySearch('');
                              setFacilityTypeFilter('all');
                            }
                          : undefined
                      }
                    />
                  </div>

                  {filteredClientSites.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {filteredClientSites.map((site) => (
                        <div
                          key={site.slug}
                          className="bg-white dark:bg-[#0C1713] border border-[#C7D0CC] dark:border-[#26463A] rounded-xl overflow-hidden flex flex-col justify-between shadow-[0_1px_2px_rgba(18,63,48,0.04)]"
                        >
                          <div>
                            <div
                              className="px-6 py-4 text-white flex items-center justify-between gap-4"
                              style={{
                                background: `linear-gradient(120deg, ${site.primaryColor} 0%, ${site.accentColor} 140%)`,
                              }}
                            >
                              <div className="min-w-0">
                                <div className="text-[11px] text-white/80">
                                  {site.facilityType}
                                </div>
                                <h2 className="font-display text-lg font-bold text-white truncate">
                                  {site.facilityName}
                                </h2>
                              </div>
                              <Globe className="h-4 w-4 text-white/80 shrink-0" />
                            </div>

                            <div className="p-6 space-y-3">
                              <div className="text-xs font-semibold" style={{ color: site.accentColor }}>
                                {site.tagline}
                              </div>
                              <p className="font-display text-sm font-semibold text-[#24332C] dark:text-[#F2FBF6] leading-snug">
                                {site.heroTitle}
                              </p>
                              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-[#C7D0CC]/80 dark:border-[#26463A]/80 text-xs text-[#55665E] dark:text-[#B4C8BE]">
                                <div>
                                  <div className="font-medium text-[#24332C] dark:text-[#F2FBF6]">Operating Hours</div>
                                  <div className="truncate">{site.openingHours}</div>
                                </div>
                                <div>
                                  <div className="font-medium text-[#24332C] dark:text-[#F2FBF6]">Location</div>
                                  <div className="truncate">{site.address}</div>
                                </div>
                              </div>
                            </div>
                          </div>

                          <div className="px-6 pb-5 flex items-center justify-between gap-3">
                            <span className="font-mono text-[11px] text-[#55665E] dark:text-[#B4C8BE] tabular-nums">
                              {site.servicesCount} Care Services · Online Booking
                            </span>
                            <Button
                              size="sm"
                              onClick={() => onOpenClientSite(site.slug)}
                              style={{ backgroundColor: site.primaryColor, borderColor: site.primaryColor }}
                            >
                              Visit Website
                              <ExternalLink className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <Surface className="p-6 text-xs text-[#55665E] dark:text-[#B4C8BE]">
                      No published healthcare facilities match your current filter. Try clearing search filters or contact our team to onboard your clinic.
                    </Surface>
                  )}
                </section>
              </motion.div>
            )}

            {/* ─── PAGE 6: CASE STUDIES & CLINICAL IMPACT (NEW PUBLIC PAGE) ── */}
            {page === 'cases' && (
              <motion.div
                key="page-cases"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22 }}
              >
                <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-8">
                  <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
                    <div className="max-w-2xl">
                      <p className="text-xs font-semibold text-[#398653] dark:text-[#6EE7A8]">Clinical Case Studies & Outcomes</p>
                      <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#123F30] dark:text-[#ECFDF5] mt-2">
                        Measurable improvements across clinics, laboratories, and pharmacies.
                      </h1>
                      <p className="text-sm text-[#55665E] dark:text-[#B4C8BE] mt-1.5">
                        Inspect how Ugandan care teams reduced waiting times, eliminated stock expiry losses, and scaled patient bookings.
                      </p>
                    </div>
                    <Button variant="outline" size="sm" onClick={() => navigatePage('testimonials')}>
                      Read Clinician Testimonials
                    </Button>
                  </div>

                  <SegmentedTabs
                    value={caseFilter}
                    onChange={(v) => setCaseFilter(v as typeof caseFilter)}
                    options={[
                      { value: 'All', label: 'All Sectors', count: NVA_PUBLIC_CASE_STUDIES.length },
                      {
                        value: 'Outpatient Hospital',
                        label: 'Outpatient Hospitals',
                        count: NVA_PUBLIC_CASE_STUDIES.filter((c) => c.sector === 'Outpatient Hospital').length,
                      },
                      {
                        value: 'Diagnostic Laboratory',
                        label: 'Diagnostic Labs',
                        count: NVA_PUBLIC_CASE_STUDIES.filter((c) => c.sector === 'Diagnostic Laboratory').length,
                      },
                      {
                        value: 'Community Pharmacy',
                        label: 'Pharmacies',
                        count: NVA_PUBLIC_CASE_STUDIES.filter((c) => c.sector === 'Community Pharmacy').length,
                      },
                    ]}
                  />

                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {filteredCases.map((item) => (
                      <Surface key={item.id} className="p-6 flex flex-col justify-between space-y-5">
                        <div className="space-y-3">
                          <div className="flex items-center gap-2 text-xs text-[#55665E] dark:text-[#B4C8BE]">
                            <span className="font-semibold text-[#398653] dark:text-[#6EE7A8]">{item.sector}</span>
                            <span aria-hidden="true">·</span>
                            <span>{item.timeframe}</span>
                          </div>
                          <h2 className="font-display text-lg font-bold text-[#123F30] dark:text-[#ECFDF5] leading-snug">
                            {item.title}
                          </h2>
                          <div className="rounded-lg bg-[#DCE9E1]/65 dark:bg-[#143326]/65 border border-[#398653]/20 px-3.5 py-2.5">
                            <div className="font-mono tabular-nums text-base font-bold text-[#123F30] dark:text-[#ECFDF5]">
                              {item.impactMetric}
                            </div>
                            <div className="text-[11px] text-[#55665E] dark:text-[#B4C8BE]">
                              {item.facility} · {item.location}
                            </div>
                          </div>
                          <p className="text-xs sm:text-sm text-[#55665E] dark:text-[#B4C8BE] leading-relaxed">{item.summary}</p>
                          <ul className="space-y-2 pt-1">
                            {item.highlights.map((h) => (
                              <li key={h} className="flex items-start gap-2 text-xs text-[#24332C] dark:text-[#F2FBF6]">
                                <CheckCircle2 className="h-3.5 w-3.5 text-[#398653] dark:text-[#6EE7A8] shrink-0 mt-0.5" />
                                <span>{h}</span>
                              </li>
                            ))}
                          </ul>
                        </div>

                        <div className="pt-4 border-t border-[#C7D0CC] dark:border-[#26463A]">
                          <Button
                            variant="outline"
                            size="sm"
                            className="w-full"
                            onClick={() => navigatePage('contact', 'Hospital Migration & Onboarding')}
                          >
                            Request Similar Rollout
                            <ArrowRight className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </Surface>
                    ))}
                  </div>
                </section>
              </motion.div>
            )}

            {/* ─── PAGE 7: TESTIMONIALS ─────────────────────────────────────── */}
            {page === 'testimonials' && (
              <motion.div
                key="page-testimonials"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22 }}
              >
                <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-8">
                  <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
                    <div className="max-w-2xl">
                      <p className="text-xs font-semibold text-[#398653] dark:text-[#6EE7A8]">{siteConfig.testimonialsKicker}</p>
                      <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#123F30] dark:text-[#ECFDF5] mt-2">
                        {siteConfig.testimonialsTitle}
                      </h1>
                      <p className="text-sm text-[#55665E] dark:text-[#B4C8BE] mt-1.5">
                        {siteConfig.testimonialsSubtitle}
                      </p>
                    </div>

                    <SegmentedTabs
                      value={testimonialFilter}
                      onChange={(v) => setTestimonialFilter(v as typeof testimonialFilter)}
                      options={[
                        { value: 'All', label: 'All Stories', count: allTestimonials.length },
                        { value: 'Hospitals', label: 'Hospitals', count: allTestimonials.filter((t) => t.category === 'Hospitals').length },
                        { value: 'Clinics', label: 'Clinics', count: allTestimonials.filter((t) => t.category === 'Clinics').length },
                        { value: 'Pharmacy & Lab', label: 'Pharmacy & Lab', count: allTestimonials.filter((t) => t.category === 'Pharmacy & Lab').length },
                      ]}
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredTestimonials.map((item) => (
                      <Surface key={item.id} className="p-6 flex flex-col justify-between">
                        <div>
                          <div className="flex items-center justify-between gap-2">
                            <Quote className="h-5 w-5 text-[#398653] dark:text-[#6EE7A8]" />
                            <div className="flex items-center gap-0.5 text-[#D97706] dark:text-[#FCD34D]" aria-label="5 out of 5 rating">
                              {[1, 2, 3, 4, 5].map((n) => (
                                <Star key={n} className="h-3.5 w-3.5 fill-current" />
                              ))}
                            </div>
                          </div>
                          <p className="text-sm text-[#24332C] dark:text-[#F2FBF6] mt-4 leading-relaxed">
                            “{item.quote}”
                          </p>
                        </div>

                        <div className="mt-6 pt-4 border-t border-[#C7D0CC] dark:border-[#26463A]">
                          <div className="font-mono tabular-nums text-xs font-semibold text-[#398653] dark:text-[#6EE7A8]">
                            {item.metric}
                          </div>
                          <div className="font-display text-sm font-bold text-[#123F30] dark:text-[#ECFDF5] mt-1">
                            {item.author}
                          </div>
                          <div className="text-xs text-[#55665E] dark:text-[#B4C8BE]">
                            {item.role} · {item.facility}
                          </div>
                        </div>
                      </Surface>
                    ))}
                  </div>
                </section>
              </motion.div>
            )}

            {/* ─── NEW PAGE: RESOURCES & INSIGHTS ──────────────────────────── */}
            {page === 'insights' && (
              <motion.div
                key="page-insights"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22 }}
              >
                <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-8">
                  <div className="bg-white dark:bg-[#0C1713] border border-[#C7D0CC] dark:border-[#26463A] rounded-2xl p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-6">
                    <div className="max-w-3xl">
                      <p className="text-xs font-semibold text-[#398653] dark:text-[#6EE7A8] inline-flex items-center gap-1.5">
                        <FileText className="h-3.5 w-3.5" />
                        Resources &amp; Digital Health Insights
                      </p>
                      <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#123F30] dark:text-[#ECFDF5] mt-2">
                        Guides, Clinical Safety Briefs &amp; Hospital Digitization Perspectives
                      </h1>
                      <p className="text-sm sm:text-base text-[#55665E] dark:text-[#B4C8BE] mt-2 leading-relaxed">
                        Practical reading for medical directors, clinicians, pharmacists, laboratory scientists, and administrators planning connected healthcare systems.
                      </p>
                    </div>
                    <Button size="sm" onClick={() => navigatePage('contact')}>
                      Request Briefing
                    </Button>
                  </div>

                  <SegmentedTabs
                    value={insightCategory}
                    onChange={(v) => setInsightCategory(v as typeof insightCategory)}
                    options={[
                      { value: 'All', label: 'All Articles', count: INSIGHT_ARTICLES.length },
                      {
                        value: 'Hospital Operations',
                        label: 'Operations',
                        count: INSIGHT_ARTICLES.filter((a) => a.category === 'Hospital Operations').length,
                      },
                      {
                        value: 'Clinical Safety',
                        label: 'Clinical Safety',
                        count: INSIGHT_ARTICLES.filter((a) => a.category === 'Clinical Safety').length,
                      },
                      {
                        value: 'Digital Health',
                        label: 'Digital Health',
                        count: INSIGHT_ARTICLES.filter((a) => a.category === 'Digital Health').length,
                      },
                      {
                        value: 'Architecture',
                        label: 'Architecture',
                        count: INSIGHT_ARTICLES.filter((a) => a.category === 'Architecture').length,
                      },
                    ]}
                  />

                  <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                    {filteredInsights.map((article) => (
                      <Surface key={article.id} className="p-6 flex flex-col justify-between gap-4 hover:border-[#398653] dark:hover:border-[#6EE7A8] transition-colors">
                        <div className="space-y-3">
                          <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-semibold text-[#398653] dark:text-[#6EE7A8]">
                              {article.category}
                            </span>
                            <span className="text-[#55665E] dark:text-[#B4C8BE]">{article.readTime}</span>
                          </div>
                          <h2 className="font-display text-lg font-bold text-[#123F30] dark:text-[#ECFDF5] leading-snug">
                            {article.title}
                          </h2>
                          <p className="text-xs sm:text-sm text-[#55665E] dark:text-[#B4C8BE] leading-relaxed">
                            {article.summary}
                          </p>
                        </div>
                        <div className="pt-3 border-t border-[#C7D0CC]/70 dark:border-[#26463A]/70">
                          <button
                            type="button"
                            onClick={() => setActiveInsightId(article.id)}
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#123F30] dark:text-[#6EE7A8] hover:underline cursor-pointer"
                          >
                            Read Article <ArrowRight className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </Surface>
                    ))}
                  </div>

                  {/* Article Reader Panel */}
                  <AnimatePresence>
                    {activeInsight && (
                      <motion.div
                        key={activeInsight.id}
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 8 }}
                        transition={{ duration: 0.2 }}
                        className="rounded-2xl border border-[#398653]/35 bg-white dark:bg-[#0C1713] p-6 sm:p-8 shadow-xl space-y-4"
                      >
                        <div className="flex items-start justify-between gap-4">
                          <div>
                            <div className="text-xs font-semibold text-[#398653] dark:text-[#6EE7A8]">
                              {activeInsight.category} · {activeInsight.readTime}
                            </div>
                            <h2 className="font-display text-2xl font-bold text-[#123F30] dark:text-[#ECFDF5] mt-1">
                              {activeInsight.title}
                            </h2>
                          </div>
                          <button
                            type="button"
                            onClick={() => setActiveInsightId(null)}
                            className="p-2 rounded-lg border border-[#C7D0CC] dark:border-[#26463A] text-[#24332C] dark:text-[#ECFDF5] hover:bg-[#F3F7F4] dark:hover:bg-[#143326] cursor-pointer"
                            aria-label="Close article reader"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                        <div className="space-y-3.5 text-sm text-[#24332C] dark:text-[#D5EAE0] leading-relaxed max-w-4xl">
                          {activeInsight.body.map((para, i) => (
                            <p key={i}>{para}</p>
                          ))}
                        </div>
                        <div className="pt-4 border-t border-[#C7D0CC] dark:border-[#26463A] flex flex-wrap gap-3">
                          <Button size="sm" onClick={() => navigatePage('contact', `Discussion: ${activeInsight.category}`)}>
                            Speak With Our Team
                            <ArrowRight className="h-3.5 w-3.5" />
                          </Button>
                          <Button variant="outline" size="sm" onClick={() => setActiveInsightId(null)}>
                            Close Reader
                          </Button>
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </section>
              </motion.div>
            )}

            {/* ─── PAGE 8: ABOUT US ─────────────────────────────────────────── */}
            {page === 'about' && (
              <motion.div
                key="page-about"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22 }}
              >
                <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-10">
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                    <div className="lg:col-span-7 space-y-4">
                      <p className="text-xs font-semibold text-[#398653] dark:text-[#6EE7A8]">{siteConfig.aboutKicker}</p>
                      <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#123F30] dark:text-[#ECFDF5] leading-tight">
                        {siteConfig.aboutTitle}
                      </h1>
                      <p className="text-sm sm:text-base text-[#55665E] dark:text-[#B4C8BE] leading-relaxed">
                        {siteConfig.aboutLead}
                      </p>
                      <p className="text-sm text-[#55665E] dark:text-[#B4C8BE] leading-relaxed">
                        {siteConfig.aboutBody}
                      </p>
                    </div>
                    <div className="lg:col-span-5">
                      <PublicImageFrame
                        src={NVA_HERO_URL}
                        alt="NVA Digital Health partner clinical facility"
                        fallbackTitle="NVA Digital Health Solutions"
                        className="h-[300px]"
                      />
                    </div>
                  </div>

                  {/* Vision, Mission & Engineering Philosophy */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                    <Surface className="p-6 bg-[#123F30] text-white border-[#123F30] space-y-2">
                      <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#6EE7A8]">
                        <Target className="h-4 w-4" />
                        <span>Our Mission</span>
                      </div>
                      <h2 className="font-display text-lg font-bold text-white">
                        Modern Digital Foundations for Healthcare Delivery
                      </h2>
                      <p className="text-xs sm:text-sm text-[#DCE9E1]/90 leading-relaxed">
                        Equip hospitals, clinics, laboratories, and pharmacies with reliable, thoughtfully designed software that unifies clinical care, diagnostic accuracy, safe dispensing, and transparent facility administration.
                      </p>
                    </Surface>
                    <Surface className="p-6 space-y-2 border-[#398653]/30">
                      <div className="inline-flex items-center gap-2 text-xs font-semibold text-[#398653] dark:text-[#6EE7A8]">
                        <Lightbulb className="h-4 w-4" />
                        <span>Our Vision</span>
                      </div>
                      <h2 className="font-display text-lg font-bold text-[#123F30] dark:text-[#ECFDF5]">
                        Connected Ecosystems. Stronger Health Systems.
                      </h2>
                      <p className="text-xs sm:text-sm text-[#55665E] dark:text-[#B4C8BE] leading-relaxed">
                        Build a future where patients, healthcare providers, institutions, suppliers, researchers, and communities work together seamlessly through secure, intuitive digital health platforms.
                      </p>
                    </Surface>
                  </div>

                  {/* Core Pillars */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                    {siteConfig.aboutPillars.map((pillar, idx) => (
                      <Surface key={`${pillar.title}-${idx}`} className="p-6">
                        <ShieldCheck className="h-5 w-5 text-[#398653] dark:text-[#6EE7A8]" />
                        <h2 className="font-display text-base font-bold text-[#123F30] dark:text-[#ECFDF5] mt-3">{pillar.title}</h2>
                        <p className="text-xs text-[#55665E] dark:text-[#B4C8BE] mt-2 leading-relaxed">{pillar.desc}</p>
                      </Surface>
                    ))}
                  </div>

                  <Surface className="p-6 sm:p-8 bg-[#DCE9E1]/55 dark:bg-[#143326]/55 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div className="max-w-2xl">
                      <h2 className="font-display text-lg font-bold text-[#123F30] dark:text-[#ECFDF5]">
                        {siteConfig.aboutCtaTitle}
                      </h2>
                      <p className="text-xs sm:text-sm text-[#24332C] dark:text-[#F2FBF6] mt-1">
                        {siteConfig.aboutCtaSubtitle}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2 shrink-0">
                      <Button size="sm" onClick={() => navigatePage('licensing')}>
                        View Licensing
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => navigatePage('contact')}>
                        Contact Us
                      </Button>
                    </div>
                  </Surface>
                </section>
              </motion.div>
            )}

            {/* ─── PAGE 9: COMMERCIAL LICENSING PLANS ──────────────────────── */}
            {page === 'licensing' && (
              <motion.div
                key="page-licensing"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22 }}
              >
                <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-8">
                  <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
                    <div>
                      <p className="text-xs font-semibold text-[#398653] dark:text-[#6EE7A8]">{siteConfig.licensingKicker}</p>
                      <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#123F30] dark:text-[#ECFDF5] mt-2">
                        {siteConfig.licensingTitle}
                      </h1>
                      <p className="text-sm text-[#55665E] dark:text-[#B4C8BE] mt-1">
                        {siteConfig.licensingSubtitle}
                      </p>
                    </div>
                    <SegmentedTabs
                      value={billingCycle}
                      onChange={(v) => setBillingCycle(v as 'monthly' | 'annual')}
                      options={[
                        { value: 'monthly', label: 'Monthly Billing' },
                        { value: 'annual', label: 'Annual Billing' },
                      ]}
                    />
                  </div>

                  {packages.length > 0 ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
                      {packages.map((pkg, idx) => {
                        const featured = idx === 1;
                        return (
                          <div
                            key={pkg.id}
                            className={`rounded-xl border p-6 flex flex-col justify-between ${
                              featured
                                ? 'bg-[#123F30] border-[#123F30] text-white'
                                : 'bg-white dark:bg-[#0C1713] border-[#C7D0CC] dark:border-[#26463A] text-[#24332C] dark:text-[#F2FBF6]'
                            }`}
                          >
                            <div>
                              <h2
                                className={`font-display text-base font-bold ${
                                  featured ? 'text-white' : 'text-[#123F30] dark:text-[#ECFDF5]'
                                }`}
                              >
                                {pkg.name}
                              </h2>
                              <p
                                className={`text-xs mt-1.5 leading-relaxed ${
                                  featured ? 'text-[#DCE9E1]/85' : 'text-[#55665E] dark:text-[#B4C8BE]'
                                }`}
                              >
                                {pkg.description}
                              </p>
                              <div
                                className={`mt-4 pt-4 border-t ${
                                  featured ? 'border-white/20' : 'border-[#C7D0CC] dark:border-[#26463A]'
                                }`}
                              >
                                <div
                                  className={`font-mono tabular-nums text-xl font-bold ${
                                    featured ? 'text-white' : 'text-[#123F30] dark:text-[#ECFDF5]'
                                  }`}
                                >
                                  {formatUgx(billingCycle === 'annual' ? pkg.annualPriceUgx : pkg.monthlyPriceUgx)}
                                </div>
                                <div className={`text-xs ${featured ? 'text-[#DCE9E1]/80' : 'text-[#55665E] dark:text-[#B4C8BE]'}`}>
                                  {billingCycle === 'annual' ? 'per year' : 'per month'}
                                </div>
                              </div>
                              <ul
                                className={`mt-4 space-y-2 text-xs ${
                                  featured ? 'text-[#DCE9E1]' : 'text-[#24332C] dark:text-[#F2FBF6]'
                                }`}
                              >
                                <li className="flex items-center gap-2">
                                  <CheckCircle2 className={`h-3.5 w-3.5 shrink-0 ${featured ? 'text-[#6EE7B7]' : 'text-[#398653] dark:text-[#6EE7A8]'}`} />
                                  <span>Up to {pkg.maxUsers} clinical & operations seats</span>
                                </li>
                                <li className="flex items-center gap-2">
                                  <CheckCircle2 className={`h-3.5 w-3.5 shrink-0 ${featured ? 'text-[#6EE7B7]' : 'text-[#398653] dark:text-[#6EE7A8]'}`} />
                                  <span>Up to {pkg.maxFacilities} facility branch(es)</span>
                                </li>
                                <li className="flex items-center gap-2">
                                  <CheckCircle2 className={`h-3.5 w-3.5 shrink-0 ${featured ? 'text-[#6EE7B7]' : 'text-[#398653] dark:text-[#6EE7A8]'}`} />
                                  <span>Branded hospital website & booking included</span>
                                </li>
                              </ul>
                            </div>
                            <Button
                              variant={featured ? 'secondary' : 'outline'}
                              size="sm"
                              className="mt-6 w-full"
                              onClick={() => navigatePage('contact', 'Product Demo & Licensing')}
                            >
                              Request {pkg.name}
                            </Button>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <Surface className="p-6 text-xs text-[#55665E] dark:text-[#B4C8BE]">
                      Contact our Kampala implementation team to review custom hospital or multi-clinic licensing tiers.
                    </Surface>
                  )}

                  <Surface className="p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                    <div>
                      <h2 className="font-display text-base font-bold text-[#123F30] dark:text-[#ECFDF5]">
                        Questions about branch rollout, staff training, or migration?
                      </h2>
                      <p className="text-xs text-[#55665E] dark:text-[#B4C8BE] mt-1">
                        Read our implementation FAQs or speak directly with a specialist.
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button variant="outline" size="sm" onClick={() => navigatePage('faqs')}>
                        Read FAQs
                      </Button>
                      <Button size="sm" onClick={() => navigatePage('contact')}>
                        Contact Sales Desk
                      </Button>
                    </div>
                  </Surface>
                </section>
              </motion.div>
            )}

            {/* ─── PAGE 10: FREQUENTLY ASKED QUESTIONS (NEW PUBLIC PAGE) ───── */}
            {page === 'faqs' && (
              <motion.div
                key="page-faqs"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22 }}
              >
                <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-8">
                  <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-4">
                    <div className="max-w-2xl">
                      <p className="text-xs font-semibold text-[#398653] dark:text-[#6EE7A8]">Help & Onboarding Guide</p>
                      <h1 className="font-display text-3xl sm:text-4xl font-bold text-[#123F30] dark:text-[#ECFDF5] mt-2">
                        Frequently Asked Questions
                      </h1>
                      <p className="text-sm text-[#55665E] dark:text-[#B4C8BE] mt-1.5">
                        Clear answers for hospital directors, pharmacists, diagnostic labs, and patients using NVA partner clinics.
                      </p>
                    </div>
                    <Button size="sm" onClick={() => navigatePage('contact')}>
                      Ask Our Team Directly
                    </Button>
                  </div>

                  <div className="space-y-4">
                    <SegmentedTabs
                      value={faqAudience}
                      onChange={(v) => setFaqAudience(v as typeof faqAudience)}
                      options={[
                        { value: 'All', label: 'All Topics', count: NVA_PUBLIC_FAQS.length },
                        {
                          value: 'Hospitals & Clinics',
                          label: 'Hospitals & Clinics',
                          count: NVA_PUBLIC_FAQS.filter((f) => f.audience === 'Hospitals & Clinics').length,
                        },
                        {
                          value: 'Pharmacy & Lab',
                          label: 'Pharmacy & Lab',
                          count: NVA_PUBLIC_FAQS.filter((f) => f.audience === 'Pharmacy & Lab').length,
                        },
                        {
                          value: 'Patients & Families',
                          label: 'Patients & Families',
                          count: NVA_PUBLIC_FAQS.filter((f) => f.audience === 'Patients & Families').length,
                        },
                      ]}
                    />

                    <SearchFilterBar
                      search={faqSearch}
                      onSearchChange={setFaqSearch}
                      placeholder="Search questions about onboarding, pharmacy safety, lab results, or patient portal..."
                      onReset={
                        faqSearch || faqAudience !== 'All'
                          ? () => {
                              setFaqSearch('');
                              setFaqAudience('All');
                            }
                          : undefined
                      }
                    />
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                    <div className="lg:col-span-8 space-y-3">
                      {filteredFaqs.length > 0 ? (
                        filteredFaqs.map((faq) => {
                          const isOpen = openFaqId === faq.id;
                          return (
                            <Surface key={faq.id} className="overflow-hidden">
                              <button
                                type="button"
                                onClick={() => setOpenFaqId(isOpen ? '' : faq.id)}
                                className="w-full px-5 py-4 flex items-center justify-between gap-4 text-left cursor-pointer hover:bg-[#F3F7F4]/70 dark:hover:bg-[#142B22]/70 transition-colors"
                              >
                                <div className="min-w-0">
                                  <div className="text-[11px] font-medium text-[#398653] dark:text-[#6EE7A8]">{faq.audience}</div>
                                  <div className="font-display text-sm sm:text-base font-semibold text-[#123F30] dark:text-[#ECFDF5] mt-0.5">
                                    {faq.question}
                                  </div>
                                </div>
                                <ChevronDown
                                  className={`h-4 w-4 text-[#55665E] dark:text-[#B4C8BE] shrink-0 transition-transform ${
                                    isOpen ? 'rotate-180 text-[#123F30] dark:text-[#ECFDF5]' : ''
                                  }`}
                                />
                              </button>
                              {isOpen && (
                                <div className="px-5 pb-4 pt-1 text-xs sm:text-sm text-[#55665E] dark:text-[#B4C8BE] leading-relaxed border-t border-[#C7D0CC]/60 dark:border-[#26463A]/60">
                                  {faq.answer}
                                </div>
                              )}
                            </Surface>
                          );
                        })
                      ) : (
                        <Surface className="p-6 text-xs text-[#55665E] dark:text-[#B4C8BE]">
                          No matching questions found. Please contact our Kampala implementation desk for specific guidance.
                        </Surface>
                      )}
                    </div>

                    <Surface className="lg:col-span-4 p-6 space-y-4">
                      <div className="flex items-center gap-2 text-xs font-semibold text-[#398653] dark:text-[#6EE7A8]">
                        <BookOpen className="h-4 w-4" />
                        <span>5-Day Facility Go-Live Path</span>
                      </div>
                      <h2 className="font-display text-lg font-bold text-[#123F30] dark:text-[#ECFDF5]">
                        How Facilities Launch With NVA
                      </h2>
                      <div className="space-y-3 pt-1">
                        {[
                          { day: 'Day 1', label: 'Facility profile, clinical departments, and UGX service tariff setup' },
                          { day: 'Days 2–3', label: 'Staff orientation across reception, triage, physicians, lab, pharmacy, and billing' },
                          { day: 'Days 4–5', label: 'Public facility website launch and monitored live outpatient go-live' },
                        ].map((step) => (
                          <div key={step.day} className="pb-3 border-b border-[#C7D0CC]/60 dark:border-[#26463A]/60 last:border-b-0 last:pb-0">
                            <div className="font-mono text-xs font-bold text-[#123F30] dark:text-[#ECFDF5]">{step.day}</div>
                            <div className="text-xs text-[#55665E] dark:text-[#B4C8BE] mt-0.5 leading-relaxed">{step.label}</div>
                          </div>
                        ))}
                      </div>
                      <Button size="sm" className="w-full" onClick={() => navigatePage('contact')}>
                        Book Onboarding Call
                      </Button>
                    </Surface>
                  </div>
                </section>
              </motion.div>
            )}

            {/* ─── PAGE 11: CONTACT US ──────────────────────────────────────── */}
            {page === 'contact' && (
              <motion.div
                key="page-contact"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22 }}
              >
                <section className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
                  <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
                    <div className="lg:col-span-5 space-y-5">
                      <div>
                        <p className="text-xs font-semibold text-[#398653] dark:text-[#6EE7A8]">{siteConfig.contactKicker}</p>
                        <h1 className="font-display text-3xl font-bold text-[#123F30] dark:text-[#ECFDF5] mt-2">
                          {siteConfig.contactTitle}
                        </h1>
                        <p className="text-sm text-[#55665E] dark:text-[#B4C8BE] mt-2 leading-relaxed">
                          {siteConfig.contactSubtitle}
                        </p>
                      </div>

                      <Surface className="p-6 space-y-4">
                        <div className="flex items-start gap-3">
                          <MapPin className="h-4 w-4 text-[#398653] dark:text-[#6EE7A8] mt-0.5 shrink-0" />
                          <div className="text-xs sm:text-sm">
                            <div className="font-semibold text-[#123F30] dark:text-[#ECFDF5]">Head Office</div>
                            <div className="text-[#55665E] dark:text-[#B4C8BE]">{siteConfig.officeName}</div>
                          </div>
                        </div>
                        <div className="flex items-start gap-3">
                          <Phone className="h-4 w-4 text-[#398653] dark:text-[#6EE7A8] mt-0.5 shrink-0" />
                          <div className="text-xs sm:text-sm">
                            <div className="font-semibold text-[#123F30] dark:text-[#ECFDF5]">Commercial & Support Desk</div>
                            <div className="font-mono text-[#24332C] dark:text-[#F2FBF6]">{siteConfig.contactPhone}</div>
                          </div>
                        </div>
                        <div className="flex items-start gap-3">
                          <Mail className="h-4 w-4 text-[#398653] dark:text-[#6EE7A8] mt-0.5 shrink-0" />
                          <div className="text-xs sm:text-sm">
                            <div className="font-semibold text-[#123F30] dark:text-[#ECFDF5]">Institutional Inquiries</div>
                            <div className="text-[#55665E] dark:text-[#B4C8BE]">{siteConfig.contactEmail}</div>
                          </div>
                        </div>
                        <div className="flex items-start gap-3">
                          <Headphones className="h-4 w-4 text-[#398653] dark:text-[#6EE7A8] mt-0.5 shrink-0" />
                          <div className="text-xs sm:text-sm">
                            <div className="font-semibold text-[#123F30] dark:text-[#ECFDF5]">Support Hours</div>
                            <div className="text-[#55665E] dark:text-[#B4C8BE]">{siteConfig.slaWindow}</div>
                          </div>
                        </div>
                      </Surface>

                      <Surface className="p-5 bg-[#DCE9E1]/50 dark:bg-[#143326]/50 flex items-center justify-between gap-3">
                        <div className="flex items-center gap-2.5 text-xs">
                          <HelpCircle className="h-4 w-4 text-[#123F30] dark:text-[#ECFDF5] shrink-0" />
                          <span className="text-[#24332C] dark:text-[#F2FBF6]">Looking for quick onboarding answers?</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => navigatePage('faqs')}
                          className="text-xs font-semibold text-[#123F30] dark:text-[#ECFDF5] hover:underline whitespace-nowrap cursor-pointer"
                        >
                          View FAQs
                        </button>
                      </Surface>
                    </div>

                    <div className="lg:col-span-7">
                      <Surface className="p-6 sm:p-8">
                        <h2 className="font-display text-xl font-bold text-[#123F30] dark:text-[#ECFDF5]">
                          Send an Inquiry or Request a Live Demo
                        </h2>
                        <p className="text-xs text-[#55665E] dark:text-[#B4C8BE] mt-1">
                          Submit your details and our healthcare onboarding specialist will respond within one business day.
                        </p>

                        {contactSuccess && (
                          <div className="mt-4">
                            <Banner type="success" message={contactSuccess} onDismiss={() => setContactSuccess(null)} />
                          </div>
                        )}
                        {contactError && (
                          <div className="mt-4">
                            <Banner type="error" message={contactError} onDismiss={() => setContactError(null)} />
                          </div>
                        )}

                        <form onSubmit={submitContactInquiry} className="mt-5 space-y-4">
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <Field label="Your Full Name" required>
                              <input
                                required
                                className={inputClass}
                                value={contactForm.fullName}
                                onChange={(e) => setContactForm({ ...contactForm, fullName: e.target.value })}
                                placeholder="e.g. Dr. Samuel Mukasa"
                              />
                            </Field>
                            <Field label="Hospital / Clinic Name">
                              <input
                                className={inputClass}
                                value={contactForm.organisation}
                                onChange={(e) => setContactForm({ ...contactForm, organisation: e.target.value })}
                                placeholder="e.g. Victoria Medical Centre"
                              />
                            </Field>
                            <Field label="Work Email" required>
                              <input
                                type="email"
                                required
                                className={inputClass}
                                value={contactForm.email}
                                onChange={(e) => setContactForm({ ...contactForm, email: e.target.value })}
                                placeholder="name@facility.org"
                              />
                            </Field>
                            <Field label="Phone / WhatsApp" required>
                              <input
                                required
                                className={inputClass}
                                value={contactForm.phone}
                                onChange={(e) => setContactForm({ ...contactForm, phone: e.target.value })}
                                placeholder="+256 7..."
                              />
                            </Field>
                          </div>

                          <Field label="Inquiry Topic" required>
                            <select
                              className={inputClass}
                              value={contactForm.topic}
                              onChange={(e) => setContactForm({ ...contactForm, topic: e.target.value })}
                            >
                              <option value="Product Demo & Licensing">Product Demo & Licensing</option>
                              <option value="Hospital Migration & Onboarding">Hospital Migration & Onboarding</option>
                              <option value="Partners & Suppliers Collaboration">Partners & Suppliers Collaboration</option>
                              <option value="Research & Innovation Partnership">Research & Innovation Partnership</option>
                              <option value="Community Health Outreach">Community Health Outreach</option>
                              <option value="Client Website Studio Inquiry">Client Website Studio Inquiry</option>
                              <option value="HL7 FHIR / PACS Integration">HL7 FHIR / PACS Integration</option>
                            </select>
                          </Field>

                          <Field label="How can our team assist your facility?" required>
                            <textarea
                              rows={4}
                              required
                              className={inputClass}
                              value={contactForm.message}
                              onChange={(e) => setContactForm({ ...contactForm, message: e.target.value })}
                              placeholder="Tell us about your bed capacity, outpatient volume, or timeline..."
                            />
                          </Field>

                          <div className="flex justify-end">
                            <Button type="submit" disabled={contactSubmitting}>
                              <CheckCircle2 className="h-4 w-4" />
                              {contactSubmitting ? 'Sending Inquiry...' : 'Submit Inquiry'}
                            </Button>
                          </div>
                        </form>
                      </Surface>
                    </div>
                  </div>
                </section>
              </motion.div>
            )}
          </AnimatePresence>
        </main>

        {/* Quiet Structured Multi-Column Public Footer with Social Media Pill Strip */}
        <footer className="relative z-10 bg-white/90 dark:bg-[#0C1713]/90 backdrop-blur-sm border-t border-[#C7D0CC]/85 dark:border-[#26463A]/85 py-10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8 text-xs text-[#55665E] dark:text-[#B4C8BE]">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-8">
              <div className="sm:col-span-2 lg:col-span-5 space-y-2.5">
                <div className="font-display text-sm font-bold text-[#123F30] dark:text-[#ECFDF5]">
                  {siteConfig.footerTagline}
                </div>
                <p className="leading-relaxed max-w-sm">{siteConfig.footerSubtext}</p>
                <div className="pt-1 font-mono text-[11px] text-[#24332C] dark:text-[#F2FBF6]">
                  {siteConfig.officeName} · {siteConfig.contactPhone}
                </div>
              </div>

              <div className="lg:col-span-3 space-y-2">
                <div className="font-semibold text-[#123F30] dark:text-[#ECFDF5]">Ecosystem &amp; Care</div>
                <div className="flex flex-col items-start gap-1.5">
                  <button type="button" onClick={() => navigatePage('ecosystem')} className="hover:text-[#398653] dark:hover:text-[#6EE7A8] cursor-pointer">
                    The NVA Ecosystem (6 Portals)
                  </button>
                  <button type="button" onClick={() => navigatePage('communities')} className="hover:text-[#398653] dark:hover:text-[#6EE7A8] cursor-pointer">
                    Communities &amp; Outreach Drives
                  </button>
                  <button type="button" onClick={() => navigatePage('services')} className="hover:text-[#398653] dark:hover:text-[#6EE7A8] cursor-pointer">
                    Clinical Suite &amp; Solutions
                  </button>
                  <button type="button" onClick={() => navigatePage('care')} className="hover:text-[#398653] dark:hover:text-[#6EE7A8] cursor-pointer">
                    Patient Care &amp; Telehealth
                  </button>
                  <button type="button" onClick={() => navigatePage('clients')} className="hover:text-[#398653] dark:hover:text-[#6EE7A8] cursor-pointer">
                    Partner Facilities Directory
                  </button>
                </div>
              </div>

              <div className="lg:col-span-2 space-y-2">
                <div className="font-semibold text-[#123F30] dark:text-[#ECFDF5]">Resources</div>
                <div className="flex flex-col items-start gap-1.5">
                  <button type="button" onClick={() => navigatePage('technology')} className="hover:text-[#398653] dark:hover:text-[#6EE7A8] cursor-pointer">
                    3D Hospital Explorer
                  </button>
                  <button type="button" onClick={() => navigatePage('insights')} className="hover:text-[#398653] dark:hover:text-[#6EE7A8] cursor-pointer">
                    Insights &amp; Guides
                  </button>
                  <button type="button" onClick={() => navigatePage('cases')} className="hover:text-[#398653] dark:hover:text-[#6EE7A8] cursor-pointer">
                    Case Studies
                  </button>
                  <button type="button" onClick={() => navigatePage('testimonials')} className="hover:text-[#398653] dark:hover:text-[#6EE7A8] cursor-pointer">
                    Testimonials
                  </button>
                  <button type="button" onClick={() => navigatePage('trust')} className="hover:text-[#398653] dark:hover:text-[#6EE7A8] cursor-pointer">
                    Safety &amp; Privacy
                  </button>
                  <button type="button" onClick={() => navigatePage('faqs')} className="hover:text-[#398653] dark:hover:text-[#6EE7A8] cursor-pointer">
                    FAQs &amp; Onboarding
                  </button>
                </div>
              </div>

              <div className="lg:col-span-2 space-y-2">
                <div className="font-semibold text-[#123F30] dark:text-[#ECFDF5]">Company</div>
                <div className="flex flex-col items-start gap-1.5">
                  <button type="button" onClick={() => navigatePage('about')} className="hover:text-[#398653] dark:hover:text-[#6EE7A8] cursor-pointer">
                    About Us
                  </button>
                  <button type="button" onClick={() => navigatePage('licensing')} className="hover:text-[#398653] dark:hover:text-[#6EE7A8] cursor-pointer">
                    Licensing Plans
                  </button>
                  <button type="button" onClick={() => navigatePage('contact')} className="hover:text-[#398653] dark:hover:text-[#6EE7A8] cursor-pointer">
                    Contact Us
                  </button>
                </div>
              </div>
            </div>

            {/* Social Media Pill Buttons Bar */}
            {activeSocialLinks.length > 0 && (
              <div className="pt-6 border-t border-[#C7D0CC]/80 dark:border-[#26463A]/80 space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <div>
                    <div className="font-display text-xs font-bold text-[#123F30] dark:text-[#ECFDF5]">
                      Connect With NVA Digital Health Solutions
                    </div>
                    <p className="text-[11px] text-[#55665E] dark:text-[#B4C8BE]">
                      Follow our clinical updates, community health drives, and platform announcements.
                    </p>
                  </div>
                  {selectedSocialItem && (
                    <div className="inline-flex flex-wrap items-center gap-2 text-[11px] bg-[#F3F7F4] dark:bg-[#0E1E18] border border-[#C7D0CC] dark:border-[#26463A] rounded-full px-3.5 py-1.5">
                      <span className="font-semibold text-[#123F30] dark:text-[#6EE7A8]">
                        {selectedSocialItem.label}
                      </span>
                      {selectedSocialItem.handle && (
                        <span className="text-[#55665E] dark:text-[#B4C8BE]">
                          {selectedSocialItem.handle}
                        </span>
                      )}
                      {normalizeExternalUrl(selectedSocialItem.url) ? (
                        <a
                          href={normalizeExternalUrl(selectedSocialItem.url)!}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-semibold text-[#398653] dark:text-[#6EE7A8] hover:underline"
                        >
                          Open Profile
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      ) : (
                        <span className="text-[#55665E] dark:text-[#B4C8BE]">
                          · Profile link coming soon
                        </span>
                      )}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  {activeSocialLinks.map((item) => {
                    const isSelected = selectedSocialId === item.id;
                    const palette =
                      SOCIAL_PILL_COLOR_CLASSES[item.platform] ?? SOCIAL_PILL_COLOR_CLASSES.other;
                    const safeUrl = normalizeExternalUrl(item.url);
                    const sharedPillClasses = `inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-semibold border whitespace-nowrap shrink-0 transition-all duration-200 cursor-pointer hover:-translate-y-0.5 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#398653] ${
                      isSelected
                        ? `${palette.selected} shadow-md -translate-y-0.5`
                        : `bg-[#F3F7F4] dark:bg-[#0E1E18] text-[#123F30] dark:text-[#ECFDF5] border-[#C7D0CC] dark:border-[#26463A] ${palette.idleHover}`
                    }`;

                    if (safeUrl) {
                      return (
                        <a
                          key={item.id}
                          href={safeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => setSelectedSocialId(item.id)}
                          aria-label={`${item.label} (${item.handle || 'Official Profile'})`}
                          className={sharedPillClasses}
                        >
                          <SocialPlatformIcon platform={item.platform} className="h-3.5 w-3.5 shrink-0" />
                          <span>{item.label}</span>
                          <ExternalLink className="h-3 w-3 opacity-80 shrink-0" />
                        </a>
                      );
                    }

                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() =>
                          setSelectedSocialId((prev) => (prev === item.id ? null : item.id))
                        }
                        aria-pressed={isSelected}
                        aria-label={`${item.label} ${item.handle ? `(${item.handle})` : ''}`}
                        className={sharedPillClasses}
                      >
                        <SocialPlatformIcon platform={item.platform} className="h-3.5 w-3.5 shrink-0" />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </footer>
      </div>
    </MotionConfig>
  );
}
