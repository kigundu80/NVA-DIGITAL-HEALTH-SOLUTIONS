import React, { useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  RotateCcw,
  Sparkles,
  X,
} from 'lucide-react';
import { CentralEcosystemHub3D } from './three/CentralEcosystemHub3D.tsx';

export type StakeholderDomainKey =
  | 'patients'
  | 'providers'
  | 'organisations'
  | 'partners'
  | 'researchers'
  | 'communities';

export interface EcosystemLiveMetrics {
  activeClinics?: number;
  licensingTiers?: number;
  verifiedPartners?: number;
  activeStudies?: number;
  communityPrograms?: number;
  outreachEvents?: number;
}

interface StakeholderDomainSpec {
  key: StakeholderDomainKey;
  side: 'left' | 'right';
  row: 0 | 1 | 2;
  title: string;
  tagline: string;
  expandedDescription: string;
  capabilityNote: string;
  capabilities: string[];
  primaryLabel: string;
  secondaryLabel?: string;
  // Exact SVG coordinates inside viewBox="0 0 1200 540"
  pathD: string;
  nodeOuter: { cx: number; cy: number };
  nodeInner: { cx: number; cy: number };
}

const DOMAIN_SPECS: StakeholderDomainSpec[] = [
  {
    key: 'patients',
    side: 'left',
    row: 0,
    title: 'Patients & Public',
    tagline: 'Better access to healthcare services.',
    expandedDescription:
      'Connects patients and families to participating healthcare facilities with clearer access to healthcare information, appointment requests, diagnostic updates, and service discovery.',
    capabilityNote: 'Supported across participating NVA facility websites and patient portal workflows.',
    capabilities: [
      'Browse participating clinics and request appointments online',
      'View verified diagnostic reports and active medication schedules',
      'Connect with scheduled telehealth follow-ups and community outreach drives',
    ],
    primaryLabel: 'Explore Patient Care',
    secondaryLabel: 'Sign In to Patient Portal',
    pathD: 'M 380 96 L 424 96 L 486 168',
    nodeOuter: { cx: 380, cy: 96 },
    nodeInner: { cx: 486, cy: 168 },
  },
  {
    key: 'providers',
    side: 'left',
    row: 1,
    title: 'Healthcare Providers',
    tagline: 'Improved tools for quality care.',
    expandedDescription:
      'Equips doctors, nurses, laboratory scientists, pharmacists, and clinical personnel with structured workspaces designed for safer documentation and coordinated care delivery.',
    capabilityNote: 'Available through the NVA Clinical Suite.',
    capabilities: [
      'Triage vitals, allergy alerts, and signed clinical SOAP notes',
      'Barcoded laboratory worklists with senior result verification',
      'Batch-tracked pharmacy dispensing with expired-stock safeguards',
    ],
    primaryLabel: 'Explore Clinical Suite',
    secondaryLabel: 'Provider Portal Sign In',
    pathD: 'M 380 270 L 444 270',
    nodeOuter: { cx: 380, cy: 270 },
    nodeInner: { cx: 444, cy: 270 },
  },
  {
    key: 'organisations',
    side: 'left',
    row: 2,
    title: 'Healthcare Organisations',
    tagline: 'Efficient management and coordination.',
    expandedDescription:
      'Links hospitals, clinics, and medical centres to unified operational governance—extending the physical 3D healthcare centre into an integrated digital institution.',
    capabilityNote: 'Connected directly to the 3D Healthcare Centre experience and UGX licensing plans.',
    capabilities: [
      'Private facility workspaces with multi-branch role-based access control',
      'Itemized UGX billing, cashier receipts, and insurer claim coordination',
      'Branded hospital public websites connected to live reception booking',
    ],
    primaryLabel: 'Open 3D Hospital Explorer',
    secondaryLabel: 'View Licensing Plans',
    pathD: 'M 380 444 L 424 444 L 486 372',
    nodeOuter: { cx: 380, cy: 444 },
    nodeInner: { cx: 486, cy: 372 },
  },
  {
    key: 'partners',
    side: 'right',
    row: 0,
    title: 'Partners & Suppliers',
    tagline: 'Collaboration for better healthcare.',
    expandedDescription:
      'Provides a structured collaboration pathway connecting healthcare suppliers, medical equipment vendors, and technical partners with institutional care networks.',
    capabilityNote: 'Coordination workflows supported via the Partners & Suppliers portal.',
    capabilities: [
      'Coordinate approved medical and reagent supply catalogues',
      'Align procurement dispatches and delivery schedules with clinic stores',
      'Collaborate on technical and institutional healthcare partnerships',
    ],
    primaryLabel: 'Collaborate as a Partner',
    secondaryLabel: 'Open Partners Portal',
    pathD: 'M 820 96 L 776 96 L 714 168',
    nodeOuter: { cx: 820, cy: 96 },
    nodeInner: { cx: 714, cy: 168 },
  },
  {
    key: 'researchers',
    side: 'right',
    row: 1,
    title: 'Researchers & Innovators',
    tagline: 'Advancing healthcare through innovation.',
    expandedDescription:
      'Supports medical researchers and digital health innovators advancing better care through structured studies, responsible health information practices, and pilot collaboration.',
    capabilityNote: 'Research coordination and pilot inquiries are managed through the NVA Ecosystem.',
    capabilities: [
      'Coordinate approved public health and observational research studies',
      'Work with privacy-conscious aggregate operational summaries',
      'Propose digital healthcare workflow pilots with partner facilities',
    ],
    primaryLabel: 'Propose Research Pilot',
    secondaryLabel: 'Open Research Portal',
    pathD: 'M 820 270 L 756 270',
    nodeOuter: { cx: 820, cy: 270 },
    nodeInner: { cx: 756, cy: 270 },
  },
  {
    key: 'communities',
    side: 'right',
    row: 2,
    title: 'Communities',
    tagline: 'Healthier and stronger communities.',
    expandedDescription:
      'Extends digital healthcare beyond hospital walls to support community outreach programs, preventive screening drives, and stronger connections between families and clinics.',
    capabilityNote: 'Tracked inside the NVA Communities & Outreach section.',
    capabilities: [
      'Discover active district community health and immunization programs',
      'Track scheduled mobile screening and wellness outreach camps',
      'Support smoother follow-up referrals to participating local clinics',
    ],
    primaryLabel: 'View Community Programs',
    secondaryLabel: 'Partner on Outreach',
    pathD: 'M 820 444 L 776 444 L 714 372',
    nodeOuter: { cx: 820, cy: 444 },
    nodeInner: { cx: 714, cy: 372 },
  },
];

/**
 * Clean, consistent white vector icons matching the 6 medallions from the NVA Ecosystem reference.
 */
function StakeholderGlyph({ domain }: { domain: StakeholderDomainKey }) {
  switch (domain) {
    case 'patients':
      return (
        <svg viewBox="0 0 64 64" fill="currentColor" className="w-8 h-8 sm:w-9 sm:h-9" aria-hidden="true">
          <circle cx="32" cy="21" r="8.5" />
          <path d="M17.5 48c0-7.8 6.5-13.5 14.5-13.5S46.5 40.2 46.5 48v2h-29v-2z" />
          <circle cx="15" cy="26" r="5.5" opacity="0.88" />
          <path d="M5.5 47.5c0-5.4 4.1-9.5 9.5-9.5 1.8 0 3.4.5 4.8 1.3-2.5 2.4-4 5.6-4.3 9.2v1.5h-10v-2.5z" opacity="0.88" />
          <circle cx="49" cy="26" r="5.5" opacity="0.88" />
          <path d="M58.5 47.5c0-5.4-4.1-9.5-9.5-9.5-1.8 0-3.4.5-4.8 1.3 2.5 2.4 4 5.6 4.3 9.2v1.5h10v-2.5z" opacity="0.88" />
        </svg>
      );
    case 'providers':
      return (
        <svg viewBox="0 0 64 64" fill="currentColor" className="w-8 h-8 sm:w-9 sm:h-9" aria-hidden="true">
          <circle cx="32" cy="18" r="8.5" />
          <path d="M14 49c0-9 7.8-15.5 18-15.5S50 40 50 49v2H14v-2z" />
          <path
            d="M23.5 34.5v7.5a8.5 8.5 0 0 0 17 0v-7.5"
            fill="none"
            stroke="#06452B"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <circle cx="40.5" cy="40.5" r="2.6" fill="#86EFAC" />
          <path d="M29 31.5l3 5 3-5" fill="none" stroke="#06452B" strokeWidth="2.5" strokeLinejoin="round" />
        </svg>
      );
    case 'organisations':
      return (
        <svg viewBox="0 0 64 64" fill="currentColor" className="w-8 h-8 sm:w-9 sm:h-9" aria-hidden="true">
          <path d="M21 15h22v36H21V15zm-9 13h9v23h-9V28zm31 0h9v23h-9V28z" />
          <rect x="29.5" y="19" width="5" height="12" rx="1" fill="#06452B" />
          <rect x="26" y="22.5" width="12" height="5" rx="1" fill="#06452B" />
          <rect x="27" y="40" width="10" height="11" rx="1" fill="#06452B" />
          <rect x="14.5" y="32" width="4" height="4" rx="0.6" fill="#06452B" />
          <rect x="14.5" y="39" width="4" height="4" rx="0.6" fill="#06452B" />
          <rect x="45.5" y="32" width="4" height="4" rx="0.6" fill="#06452B" />
          <rect x="45.5" y="39" width="4" height="4" rx="0.6" fill="#06452B" />
          <rect x="9" y="50" width="46" height="3.5" rx="1.75" />
        </svg>
      );
    case 'partners':
      return (
        <svg
          viewBox="0 0 64 64"
          fill="none"
          stroke="currentColor"
          strokeWidth="3.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="w-8 h-8 sm:w-9 sm:h-9"
          aria-hidden="true"
        >
          <path d="M8 26l10-8 10 8" />
          <path d="M56 26l-10-8-10 8" />
          <path d="M18 27l10 10c2 2 5 2 7 0l11-11" />
          <path d="M14 34l14 13c2.5 2 6.5 2 9 0l13-13" />
          <path d="M24 38l-5 5" />
          <path d="M30 43l-4 4" />
          <path d="M38 43l4 4" />
          <path d="M25 22h14l-5 6a4 4 0 0 1-5.5 0" />
        </svg>
      );
    case 'researchers':
      return (
        <svg viewBox="0 0 64 64" fill="currentColor" className="w-8 h-8 sm:w-9 sm:h-9" aria-hidden="true">
          <path d="M34.5 11.5l6.5 6.5-15.5 15.5-6.5-6.5L34.5 11.5z" />
          <path d="M38 8l8 8-3.2 3.2-8-8L38 8z" />
          <path
            d="M36 22a14 14 0 0 1 1 25"
            fill="none"
            stroke="currentColor"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <rect x="16" y="39" width="16" height="4" rx="2" />
          <rect x="15" y="48" width="34" height="5" rx="2.5" />
          <circle cx="38" cy="24" r="3.5" fill="#86EFAC" />
        </svg>
      );
    case 'communities':
      return (
        <svg viewBox="0 0 64 64" fill="currentColor" className="w-8 h-8 sm:w-9 sm:h-9" aria-hidden="true">
          <circle cx="32" cy="18" r="8" />
          <path d="M21 50V39a11 11 0 0 1 22 0v11H21z" />
          <circle cx="15" cy="24" r="6" opacity="0.88" />
          <path d="M8 50v-9c0-4.8 3.6-8.6 8.3-9 0 .4 0 .8 0 1.2V50H8z" opacity="0.88" />
          <circle cx="49" cy="24" r="6" opacity="0.88" />
          <path d="M56 50v-9c0-4.8-3.6-8.6-8.3-9 0 .4 0 .8 0 1.2V50H56z" opacity="0.88" />
        </svg>
      );
  }
}

export interface InteractiveNvaEcosystemProps {
  selectedDomain?: StakeholderDomainKey | null;
  onSelectDomain?: (key: StakeholderDomainKey | null) => void;
  onNavigate?: (
    page: 'care' | 'services' | 'technology' | 'licensing' | 'communities' | 'contact' | 'ecosystem',
    topic?: string,
  ) => void;
  onSignIn?: () => void;
  onOpen3dHospital?: () => void;
  liveMetrics?: EcosystemLiveMetrics;
  showStoryBridge?: boolean;
  className?: string;
}

export const InteractiveNvaEcosystem: React.FC<InteractiveNvaEcosystemProps> = ({
  selectedDomain,
  onSelectDomain,
  onNavigate,
  onSignIn,
  onOpen3dHospital,
  liveMetrics,
  showStoryBridge = false,
  className = '',
}) => {
  const sectionRef = useRef<HTMLDivElement | null>(null);
  const [internalSelected, setInternalSelected] = useState<StakeholderDomainKey | null>(
    selectedDomain ?? null,
  );
  const [hoveredKey, setHoveredKey] = useState<StakeholderDomainKey | null>(null);
  const [revealProgress, setRevealProgress] = useState<number>(1);
  const [replayNonce, setReplayNonce] = useState<number>(0);

  const [reducedMotion, setReducedMotion] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const handler = (e: MediaQueryListEvent) => setReducedMotion(e.matches);
    mq.addEventListener?.('change', handler);
    return () => mq.removeEventListener?.('change', handler);
  }, []);

  // Scroll-triggered progressive reveal of hub → pathways → 6 stakeholder domains
  useEffect(() => {
    if (reducedMotion) {
      setRevealProgress(1);
      return;
    }

    let raf = 0;
    const computeScrollReveal = () => {
      raf = 0;
      const el = sectionRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight || 800;
      // Start revealing as section enters lower 88% of viewport; complete cleanly by mid-screen
      const start = vh * 0.92;
      const end = vh * 0.24;
      const raw = (start - rect.top) / Math.max(start - end, 220);
      const clamped = Math.max(0.18, Math.min(1, raw));
      setRevealProgress((prev) => Math.max(prev, clamped));
    };

    const onScroll = () => {
      if (!raf) raf = window.requestAnimationFrame(computeScrollReveal);
    };

    // Initial check
    setRevealProgress(0.18);
    computeScrollReveal();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (raf) window.cancelAnimationFrame(raf);
    };
  }, [reducedMotion, replayNonce]);

  const activeSelected = selectedDomain !== undefined ? selectedDomain : internalSelected;
  const activeFocus: StakeholderDomainKey | null = hoveredKey ?? activeSelected;

  const setDomain = (key: StakeholderDomainKey | null) => {
    if (selectedDomain === undefined) setInternalSelected(key);
    onSelectDomain?.(key);
  };

  const handleReplay = () => {
    if (reducedMotion) return;
    setDomain(null);
    setRevealProgress(0.12);
    setReplayNonce((n) => n + 1);
    const startTime = performance.now();
    const duration = 1250;
    const step = (now: number) => {
      const p = Math.min(1, (now - startTime) / duration);
      // easeOutCubic
      const eased = 1 - Math.pow(1 - p, 3);
      setRevealProgress(Math.max(0.12, eased));
      if (p < 1) window.requestAnimationFrame(step);
    };
    window.requestAnimationFrame(step);
  };

  const leftDomains = useMemo(() => DOMAIN_SPECS.filter((d) => d.side === 'left'), []);
  const rightDomains = useMemo(() => DOMAIN_SPECS.filter((d) => d.side === 'right'), []);
  const selectedSpec = useMemo(
    () => DOMAIN_SPECS.find((d) => d.key === activeSelected) ?? null,
    [activeSelected],
  );

  const getMetricText = (key: StakeholderDomainKey): string | null => {
    if (!liveMetrics) return null;
    switch (key) {
      case 'patients':
        return liveMetrics.activeClinics ? `${liveMetrics.activeClinics} Active Clinics` : null;
      case 'providers':
        return 'EHR · LIMS · Pharmacy';
      case 'organisations':
        return liveMetrics.licensingTiers ? `${liveMetrics.licensingTiers} Licensing Tiers` : 'Hospital & Clinic Ops';
      case 'partners':
        return typeof liveMetrics.verifiedPartners === 'number' && liveMetrics.verifiedPartners > 0
          ? `${liveMetrics.verifiedPartners} Verified Partners`
          : 'Supply & Tech Network';
      case 'researchers':
        return typeof liveMetrics.activeStudies === 'number' && liveMetrics.activeStudies > 0
          ? `${liveMetrics.activeStudies} Active Studies`
          : 'Innovation & Pilots';
      case 'communities':
        return typeof liveMetrics.communityPrograms === 'number' && liveMetrics.communityPrograms > 0
          ? `${liveMetrics.communityPrograms} Health Programs`
          : 'Outreach & Screening';
    }
  };

  const handlePrimaryAction = (key: StakeholderDomainKey) => {
    switch (key) {
      case 'patients':
        onNavigate?.('care');
        break;
      case 'providers':
        onNavigate?.('services');
        break;
      case 'organisations':
        if (onOpen3dHospital) onOpen3dHospital();
        else onNavigate?.('technology');
        break;
      case 'partners':
        onNavigate?.('contact', 'Partners & Suppliers Collaboration');
        break;
      case 'researchers':
        onNavigate?.('contact', 'Research & Innovation Partnership');
        break;
      case 'communities':
        onNavigate?.('communities');
        break;
    }
  };

  const handleSecondaryAction = (key: StakeholderDomainKey) => {
    switch (key) {
      case 'patients':
      case 'providers':
      case 'partners':
      case 'researchers':
        onSignIn?.();
        break;
      case 'organisations':
        onNavigate?.('licensing');
        break;
      case 'communities':
        onNavigate?.('contact', 'Community Health Outreach');
        break;
    }
  };

  // Derive smooth stage reveal fractions from revealProgress (0..1)
  const pathProgress = Math.max(0, Math.min(1, (revealProgress - 0.14) / 0.56));
  const cardProgress = Math.max(0, Math.min(1, (revealProgress - 0.24) / 0.6));
  const closingProgress = Math.max(0, Math.min(1, (revealProgress - 0.55) / 0.45));

  const renderStakeholderCard = (spec: StakeholderDomainSpec, compact = false) => {
    const isHighlighted = activeFocus === spec.key;
    const isSelected = activeSelected === spec.key;
    const isDimmed = activeFocus !== null && !isHighlighted;
    const metric = getMetricText(spec.key);

    return (
      <button
        key={spec.key}
        type="button"
        onMouseEnter={() => setHoveredKey(spec.key)}
        onMouseLeave={() => setHoveredKey(null)}
        onFocus={() => setHoveredKey(spec.key)}
        onBlur={() => setHoveredKey(null)}
        onClick={() => setDomain(isSelected ? null : spec.key)}
        aria-pressed={isSelected}
        className={`group relative w-full text-left flex items-center gap-3.5 sm:gap-4 rounded-[28px] border-2 px-3 py-3 sm:px-3.5 sm:py-3.5 backdrop-blur-md transition-all duration-300 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#398653] ${
          isHighlighted
            ? 'border-[#128A54] dark:border-[#6EE7A8] bg-white dark:bg-[#0E281D] shadow-[0_14px_34px_rgba(18,63,48,0.18)] dark:shadow-[0_14px_34px_rgba(52,211,153,0.18)] -translate-y-0.5 scale-[1.015]'
            : isDimmed
              ? 'border-[#398653]/25 dark:border-[#26463A]/60 bg-white/70 dark:bg-[#0A1812]/70 opacity-75'
              : 'border-[#398653]/55 dark:border-[#34D399]/35 bg-white/88 dark:bg-[#0B1D16]/88 hover:border-[#0E7C4B] dark:hover:border-[#6EE7A8] shadow-[0_6px_22px_rgba(18,63,48,0.08)]'
        } ${compact ? 'min-h-[92px]' : 'min-h-[112px] lg:min-h-[118px]'}`}
        style={{
          opacity: reducedMotion ? 1 : Math.min(1, cardProgress * 1.15 - spec.row * 0.12),
          transform: reducedMotion
            ? undefined
            : `translateY(${Math.max(0, (1 - Math.min(1, cardProgress * 1.2 - spec.row * 0.1)) * 14)}px)`,
        }}
      >
        {/* Subtle inner specular edge */}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 rounded-[26px] bg-gradient-to-br from-[#DCE9E1]/40 via-transparent to-[#398653]/8 dark:from-[#6EE7A8]/10 dark:to-transparent"
        />

        {/* Circular deep-green icon medallion */}
        <div
          className={`relative z-10 flex h-16 w-16 sm:h-[72px] sm:w-[72px] shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#0E7C4B] via-[#064C2F] to-[#032B1A] text-white shadow-[0_8px_18px_rgba(6,76,47,0.34)] ring-2 transition-transform duration-300 ${
            isHighlighted
              ? 'ring-[#6EE7A8] scale-105'
              : 'ring-[#A7E3C2]/55 dark:ring-[#34D399]/30 group-hover:scale-105'
          }`}
        >
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-1 rounded-full border border-white/15"
          />
          <StakeholderGlyph domain={spec.key} />
        </div>

        {/* Stakeholder copy */}
        <div className="relative z-10 min-w-0 flex-1 pr-2">
          <div className="font-display text-base sm:text-lg font-bold text-[#0E3F2B] dark:text-[#ECFDF5] leading-tight">
            {spec.title}
          </div>
          <p className="mt-1 text-xs sm:text-[13px] font-medium text-[#2A4C3C] dark:text-[#C0DCD0] leading-snug">
            {spec.tagline}
          </p>
          {metric && (
            <div className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-mono font-semibold text-[#1B7A4C] dark:text-[#6EE7A8]">
              <span>{metric}</span>
              <ArrowRight className="w-3 h-3 transition-transform group-hover:translate-x-0.5" />
            </div>
          )}
        </div>
      </button>
    );
  };

  return (
    <div
      ref={sectionRef}
      className={`relative overflow-hidden rounded-[28px] border border-[#398653]/30 dark:border-[#34D399]/25 bg-gradient-to-b from-[#F5FAF7] via-[#FFFFFF] to-[#E6F4EC] dark:from-[#07150F] dark:via-[#081A13] dark:to-[#0A2319] shadow-[0_20px_60px_rgba(18,63,48,0.12)] dark:shadow-[0_20px_60px_rgba(0,0,0,0.5)] ${className}`}
    >
      {/* Subtle atmospheric background grid & emerald glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_50%_48%,rgba(57,134,83,0.14),transparent_56%)] dark:bg-[radial-gradient(circle_at_50%_48%,rgba(52,211,153,0.14),transparent_54%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-[0.045] dark:opacity-[0.06] bg-[linear-gradient(to_right,#123F30_1px,transparent_1px),linear-gradient(to_bottom,#123F30_1px,transparent_1px)] bg-[size:48px_48px]"
      />

      <div className="relative z-10 px-4 sm:px-6 lg:px-10 pt-8 sm:pt-10 pb-20 sm:pb-24 space-y-6 sm:space-y-8">
        {/* Optional storytelling bridge connecting 3D Hospital Construction → Digital Transformation → Connected Ecosystem */}
        {showStoryBridge && (
          <div className="mx-auto max-w-4xl rounded-2xl border border-[#398653]/25 dark:border-[#6EE7A8]/20 bg-white/80 dark:bg-[#0B1D16]/80 backdrop-blur-sm px-4 py-3">
            <div className="flex flex-wrap items-center justify-center gap-x-3 gap-y-2 text-[11px] sm:text-xs font-medium text-[#2A4C3C] dark:text-[#C5E0D4]">
              <button
                type="button"
                onClick={onOpen3dHospital}
                className="inline-flex items-center gap-1.5 font-semibold text-[#0E3F2B] dark:text-[#6EE7A8] hover:underline cursor-pointer"
              >
                <Building2 className="w-3.5 h-3.5" />
                <span>01. Physical Healthcare Centre</span>
              </button>
              <ArrowRight className="w-3.5 h-3.5 text-[#398653]/70 hidden sm:inline" />
              <span>02. Digital Transformation</span>
              <ArrowRight className="w-3.5 h-3.5 text-[#398653]/70 hidden sm:inline" />
              <span className="font-semibold text-[#128A54] dark:text-[#ECFDF5]">
                03. Connected NVA Hub
              </span>
              <ArrowRight className="w-3.5 h-3.5 text-[#398653]/70 hidden sm:inline" />
              <span>04. Broader Healthcare Impact</span>
            </div>
          </div>
        )}

        {/* Section Main Heading & Subheading matching reference infographic */}
        <div className="text-center space-y-3">
          <div className="flex items-center justify-center gap-3 sm:gap-5 max-w-4xl mx-auto">
            <div className="hidden sm:block h-[2px] flex-1 bg-gradient-to-r from-transparent via-[#1B6A45]/60 to-[#0B4F32] dark:via-[#6EE7A8]/40 dark:to-[#6EE7A8]" />
            <div className="relative rounded-full bg-gradient-to-b from-[#137C4D] via-[#084B30] to-[#042A1B] px-6 sm:px-10 py-2.5 sm:py-3 shadow-[0_8px_28px_rgba(6,76,47,0.34)] border border-[#86EFAC]/40">
              <h2 className="font-display text-xl sm:text-3xl lg:text-[2.1rem] font-extrabold tracking-wide text-white uppercase">
                The NVA Ecosystem
              </h2>
            </div>
            <div className="hidden sm:block h-[2px] flex-1 bg-gradient-to-l from-transparent via-[#1B6A45]/60 to-[#0B4F32] dark:via-[#6EE7A8]/40 dark:to-[#6EE7A8]" />
          </div>

          <p className="font-display text-base sm:text-xl lg:text-2xl font-bold italic text-[#0B462E] dark:text-[#D5F5E3]">
            One Platform. Multiple Connected Solutions.
          </p>

          <div className="flex items-center justify-center gap-3 pt-1">
            <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[#396250] dark:text-[#9FC6B4]">
              <Sparkles className="w-3.5 h-3.5 text-[#1B7A4C] dark:text-[#6EE7A8]" />
              Hover or select any stakeholder domain to illuminate its connection
            </span>
            {!reducedMotion && (
              <button
                type="button"
                onClick={handleReplay}
                className="hidden sm:inline-flex items-center gap-1 text-[11px] font-semibold text-[#123F30] dark:text-[#6EE7A8] hover:underline cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                Replay Flow
              </button>
            )}
          </div>
        </div>

        {/* ─── DESKTOP (lg+): Symmetrical Radial 3D Composition + 6 Animated SVG Pathways ─── */}
        <div className="relative hidden lg:block max-w-[1180px] mx-auto">
          {/* SVG Animated Pathways Layer connecting 3 left + 3 right panels to Central 3D Hub */}
          <svg
            viewBox="0 0 1200 540"
            className="pointer-events-none absolute inset-0 w-full h-full z-0"
            preserveAspectRatio="xMidYMid meet"
            aria-hidden="true"
          >
            <defs>
              <filter id="nvaEcoGlow" x="-40%" y="-40%" width="180%" height="180%">
                <feGaussianBlur stdDeviation="3.5" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            {DOMAIN_SPECS.map((spec, idx) => {
              const isHighlighted = activeFocus === spec.key;
              const isDimmed = activeFocus !== null && !isHighlighted;
              const strokeColor = isHighlighted ? '#34D399' : '#0E6B42';
              const pathOpacity = isDimmed ? 0.22 : isHighlighted ? 1 : 0.78;
              const dashOffset = reducedMotion ? 0 : (1 - pathProgress) * 260;

              return (
                <g key={spec.key}>
                  {/* Soft glow under active path */}
                  {isHighlighted && (
                    <path
                      d={spec.pathD}
                      fill="none"
                      stroke="#6EE7A8"
                      strokeWidth="9"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      opacity="0.32"
                      filter="url(#nvaEcoGlow)"
                    />
                  )}

                  {/* Main bent pathway matching reference infographic */}
                  <path
                    id={`nva-eco-path-${spec.key}`}
                    d={spec.pathD}
                    fill="none"
                    stroke={strokeColor}
                    strokeWidth={isHighlighted ? 5.5 : 4}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeDasharray={reducedMotion ? undefined : '260'}
                    strokeDashoffset={dashOffset}
                    opacity={pathOpacity}
                    style={{ transition: 'stroke 240ms ease, opacity 240ms ease, stroke-width 240ms ease' }}
                  />

                  {/* Glowing terminal dots at outer panel & inner central hub */}
                  <circle
                    cx={spec.nodeOuter.cx}
                    cy={spec.nodeOuter.cy}
                    r={isHighlighted ? 9 : 7}
                    fill={isHighlighted ? '#34D399' : '#0E6B42'}
                    stroke="#FFFFFF"
                    strokeWidth="2"
                    opacity={pathOpacity}
                  />
                  <circle
                    cx={spec.nodeInner.cx}
                    cy={spec.nodeInner.cy}
                    r={isHighlighted ? 8.5 : 6.5}
                    fill={isHighlighted ? '#6EE7A8' : '#0E6B42'}
                    stroke="#D1FAE5"
                    strokeWidth="1.8"
                    opacity={pathOpacity}
                  />

                  {/* Continuous flowing digital signal particle bead */}
                  {!reducedMotion && pathProgress > 0.75 && (
                    <circle
                      r={isHighlighted ? 5.5 : 3.8}
                      fill={isHighlighted ? '#ECFDF5' : '#86EFAC'}
                      filter="url(#nvaEcoGlow)"
                      opacity={isDimmed ? 0.15 : 0.95}
                    >
                      <animateMotion
                        dur={`${isHighlighted ? 1.8 : 3.1 + (idx % 3) * 0.4}s`}
                        repeatCount="indefinite"
                        begin={`${idx * 0.35}s`}
                        path={spec.pathD}
                      />
                    </circle>
                  )}
                </g>
              );
            })}
          </svg>

          {/* 3-Column Balanced Grid aligned cleanly to the SVG coordinates */}
          <div className="relative z-10 grid grid-cols-[1fr_340px_1fr] items-center gap-8 min-h-[540px] py-4">
            {/* Left 3 Stakeholder Domains */}
            <div className="flex flex-col justify-between gap-10 pr-2">
              {leftDomains.map((spec) => renderStakeholderCard(spec))}
            </div>

            {/* Central Circular 3D NVA Hub */}
            <div className="flex flex-col items-center justify-center">
              <CentralEcosystemHub3D
                activeDomainId={activeFocus}
                revealProgress={revealProgress}
                onHubClick={() => setDomain(null)}
                className="w-[310px]"
              />
            </div>

            {/* Right 3 Stakeholder Domains */}
            <div className="flex flex-col justify-between gap-10 pl-2">
              {rightDomains.map((spec) => renderStakeholderCard(spec))}
            </div>
          </div>
        </div>

        {/* ─── TABLET & MOBILE (< lg): Hub on Top + Connected Grid / Vertical Timeline ─── */}
        <div className="lg:hidden space-y-6">
          <div className="flex flex-col items-center">
            <CentralEcosystemHub3D
              activeDomainId={activeFocus}
              revealProgress={revealProgress}
              onHubClick={() => setDomain(null)}
              className="w-56 sm:w-64"
            />
            <div
              aria-hidden="true"
              className="h-7 w-1 rounded-full bg-gradient-to-b from-[#34D399] to-[#0E6B42]"
            />
          </div>

          <div className="relative pl-5 md:pl-0">
            {/* Vertical glowing connector spine on mobile (< md) */}
            <div
              aria-hidden="true"
              className="md:hidden absolute left-[7px] top-2 bottom-2 w-[3px] rounded-full bg-gradient-to-b from-[#34D399] via-[#0E6B42] to-[#34D399]/60"
            />

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {DOMAIN_SPECS.map((spec) => {
                const isActive = activeFocus === spec.key;
                return (
                  <div key={spec.key} className="relative">
                    {/* Node dot linking card to mobile spine */}
                    <span
                      aria-hidden="true"
                      className={`md:hidden absolute -left-[19px] top-1/2 -translate-y-1/2 h-3 w-3 rounded-full border-2 border-white dark:border-[#081A13] transition-colors ${
                        isActive ? 'bg-[#34D399]' : 'bg-[#0E6B42]'
                      }`}
                    />
                    {renderStakeholderCard(spec, true)}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* ─── EXPANDED INTERACTIVE STAKEHOLDER DETAIL PANEL ─── */}
        <AnimatePresence mode="wait">
          {selectedSpec && (
            <motion.div
              key={selectedSpec.key}
              initial={{ opacity: 0, y: 14 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: 8 }}
              transition={{ duration: 0.24, ease: 'easeOut' }}
              className="mx-auto max-w-4xl rounded-2xl border-2 border-[#0E7C4B]/45 dark:border-[#6EE7A8]/45 bg-white/95 dark:bg-[#0B2018]/95 backdrop-blur-md p-5 sm:p-7 shadow-[0_18px_45px_rgba(18,63,48,0.16)]"
              role="region"
              aria-label={`${selectedSpec.title} details`}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-[#0E7C4B] to-[#042B1B] text-white shadow-md">
                    <StakeholderGlyph domain={selectedSpec.key} />
                  </div>
                  <div className="min-w-0">
                    <h3 className="font-display text-lg sm:text-xl font-bold text-[#0E3F2B] dark:text-[#ECFDF5]">
                      {selectedSpec.title}
                    </h3>
                    <p className="text-xs sm:text-sm font-medium text-[#1B7A4C] dark:text-[#6EE7A8]">
                      {selectedSpec.tagline}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setDomain(null)}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#C7D0CC] dark:border-[#26463A] px-2.5 py-1.5 text-xs font-medium text-[#24332C] dark:text-[#ECFDF5] hover:bg-[#DCE9E1] dark:hover:bg-[#143326] transition-colors cursor-pointer shrink-0"
                  aria-label="Close stakeholder details and return to ecosystem overview"
                >
                  <X className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Overview</span>
                </button>
              </div>

              <p className="mt-4 text-sm leading-relaxed text-[#2D4D3F] dark:text-[#CBE2D6]">
                {selectedSpec.expandedDescription}
              </p>

              <div className="mt-4 rounded-xl bg-[#F1F8F4] dark:bg-[#071711] border border-[#398653]/20 dark:border-[#6EE7A8]/20 p-4 space-y-2.5">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-[#1B7A4C] dark:text-[#6EE7A8]">
                  {selectedSpec.capabilityNote}
                </div>
                <ul className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                  {selectedSpec.capabilities.map((cap) => (
                    <li
                      key={cap}
                      className="flex items-start gap-2 text-xs leading-relaxed text-[#1E3B2F] dark:text-[#E2F6EC]"
                    >
                      <CheckCircle2 className="w-4 h-4 mt-0.5 text-[#1B7A4C] dark:text-[#6EE7A8] shrink-0" />
                      <span>{cap}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="mt-5 flex flex-wrap items-center gap-2.5">
                {onNavigate && (
                  <button
                    type="button"
                    onClick={() => handlePrimaryAction(selectedSpec.key)}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#123F30] hover:bg-[#1B5743] dark:bg-[#6EE7A8] dark:hover:bg-[#52D993] px-4 py-2.5 text-xs sm:text-sm font-semibold text-white dark:text-[#060D0A] transition-colors cursor-pointer"
                  >
                    <span>{selectedSpec.primaryLabel}</span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                )}
                {selectedSpec.secondaryLabel && (onSignIn || onNavigate) && (
                  <button
                    type="button"
                    onClick={() => handleSecondaryAction(selectedSpec.key)}
                    className="inline-flex items-center gap-2 rounded-xl border border-[#123F30]/25 dark:border-[#6EE7A8]/35 bg-white dark:bg-[#0D221A] hover:border-[#398653] dark:hover:border-[#6EE7A8] px-4 py-2.5 text-xs sm:text-sm font-semibold text-[#123F30] dark:text-[#ECFDF5] transition-colors cursor-pointer"
                  >
                    <span>{selectedSpec.secondaryLabel}</span>
                  </button>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Closing Message Banner matching reference infographic */}
        <div
          className="pt-2 transition-all duration-500"
          style={{
            opacity: reducedMotion ? 1 : Math.max(0.45, closingProgress),
            transform: reducedMotion ? undefined : `translateY(${(1 - closingProgress) * 10}px)`,
          }}
        >
          <div className="flex items-center justify-center gap-3 sm:gap-5 max-w-4xl mx-auto">
            <div className="hidden sm:block h-[2px] flex-1 bg-gradient-to-r from-transparent via-[#1B6A45]/50 to-[#0B4F32] dark:via-[#6EE7A8]/35 dark:to-[#6EE7A8]/80" />
            <div className="rounded-full bg-[#D1ECDD]/90 dark:bg-[#113627] border border-[#398653]/30 dark:border-[#6EE7A8]/30 px-6 sm:px-10 py-2.5 sm:py-3 shadow-sm">
              <p className="font-display text-sm sm:text-lg lg:text-xl font-bold italic text-[#0B3E29] dark:text-[#ECFDF5] text-center">
                Connecting Healthcare. Transforming Lives.
              </p>
            </div>
            <div className="hidden sm:block h-[2px] flex-1 bg-gradient-to-l from-transparent via-[#1B6A45]/50 to-[#0B4F32] dark:via-[#6EE7A8]/35 dark:to-[#6EE7A8]/80" />
          </div>
        </div>
      </div>

      {/* Organic Flowing Emerald Bottom Waves echoing the reference artwork */}
      <svg
        viewBox="0 0 1440 120"
        preserveAspectRatio="none"
        className="pointer-events-none block w-full h-14 sm:h-20 lg:h-24 -mt-12 sm:-mt-16"
        aria-hidden="true"
      >
        <path
          d="M0,64 C240,12 460,108 740,58 C1020,8 1240,78 1440,34 L1440,120 L0,120 Z"
          fill="#68B684"
          opacity="0.45"
        />
        <path
          d="M0,48 C280,106 540,18 880,68 C1140,106 1320,42 1440,62 L1440,120 L0,120 Z"
          fill="#1B7A4C"
          opacity="0.72"
        />
        <path
          d="M0,84 C260,40 520,118 840,76 C1120,38 1300,98 1440,66 L1440,120 L0,120 Z"
          fill="#074B30"
        />
      </svg>
    </div>
  );
};
