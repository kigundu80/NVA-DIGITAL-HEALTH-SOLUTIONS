import React, { useState } from 'react';
import {
  Activity,
  FileSignature,
  Pill,
  FlaskConical,
  Receipt,
  Globe,
  ArrowRight,
  CheckCircle2,
  ShieldCheck,
  Clock,
  Layers,
  Info,
} from 'lucide-react';

interface SoftwareShowcaseProps {
  onExploreSuite?: () => void;
  onRequestDemo?: (subject?: string) => void;
  compact?: boolean;
}

type ConceptKey = 'operations' | 'ehr' | 'pharmacy' | 'lims' | 'billing' | 'portal';

interface ConceptTab {
  key: ConceptKey;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  title: string;
  subtitle: string;
  highlights: string[];
  windowTitle: string;
}

const CONCEPT_TABS: ConceptTab[] = [
  {
    key: 'operations',
    label: 'Hospital Operations',
    shortLabel: 'Operations',
    icon: Activity,
    title: 'Hospital Operations & Administration Dashboard',
    subtitle:
      'Unified operational visibility across outpatient intake, ward readiness, clinic schedules, and departmental coordination.',
    highlights: [
      'Real-time queue awareness across triage, consultations, and diagnostics',
      'Clean ward and shift coordination designed for fast clinical handoffs',
      'Role-scoped widgets so administrators and clinicians see only what matters',
    ],
    windowTitle: 'Sample Facility · Operations Overview',
  },
  {
    key: 'ehr',
    label: 'EHR & Clinical Notes',
    shortLabel: 'EHR',
    icon: FileSignature,
    title: 'Outpatient EHR & Signed Clinical Workflow',
    subtitle:
      'Structured patient records bringing demographics, vitals, clinical notes, prescriptions, and diagnostic orders into one clear timeline.',
    highlights: [
      'Clinician sign-off flow for notes, diagnoses, and discharge instructions',
      'Direct order routing to Laboratory and Pharmacy without paper slips',
      'Chronological visit history ready for continuity of care',
    ],
    windowTitle: 'Sample Facility · Outpatient Clinical Chart',
  },
  {
    key: 'pharmacy',
    label: 'Pharmacy Safety',
    shortLabel: 'Pharmacy',
    icon: Pill,
    title: 'Pharmacy FEFO & Batch Safety Monitor',
    subtitle:
      'Structured dispensing workspace that pairs prescriber orders with batch traceability and expiry-aware stock rotation.',
    highlights: [
      'First-Expired, First-Out (FEFO) guidance to reduce medicine wastage',
      'Batch and lot awareness directly inside the dispensing workflow',
      'Linked inventory deductions synced with central store replenishment',
    ],
    windowTitle: 'Sample Facility · Dispensary Queue',
  },
  {
    key: 'lims',
    label: 'Laboratory (LIMS)',
    shortLabel: 'Lab (LIMS)',
    icon: FlaskConical,
    title: 'Laboratory Barcode & QC Verification',
    subtitle:
      'End-to-end specimen tracking from collection and bench assignment through quality review and clinician result release.',
    highlights: [
      'Specimen stage tracking from Pending Collection to Verified Release',
      'Dedicated quality control review step before results appear on charts',
      'Structured templates supporting routine and specialist diagnostics',
    ],
    windowTitle: 'Sample Facility · Diagnostic Bench',
  },
  {
    key: 'billing',
    label: 'Billing & Insurance',
    shortLabel: 'Billing',
    icon: Receipt,
    title: 'Billing, UGX Ledger & Insurance Claims',
    subtitle:
      'Transparent financial workflows connecting rendered clinical services directly to itemized UGX invoices, receipts, and claim packages.',
    highlights: [
      'Itemized UGX billing synchronized with clinical and pharmacy orders',
      'Clear separation of cashier collections, pending balances, and claims',
      'Organized claim documentation prepared for insurer review',
    ],
    windowTitle: 'Sample Facility · Revenue & Claims Ledger',
  },
  {
    key: 'portal',
    label: 'Portals & Websites',
    shortLabel: 'Portals',
    icon: Globe,
    title: 'Branded Hospital Website Studio & Patient Portal',
    subtitle:
      'Each healthcare institution can manage a modern public website, department directory, and connected appointment request gateway.',
    highlights: [
      'Custom facility branding, logo, colour tokens, and public service pages',
      'Online appointment request forms wired straight to front-desk scheduling',
      'Dedicated public view isolated cleanly from internal staff portals',
    ],
    windowTitle: 'Sample Facility · Website Studio Preview',
  },
];

const ConceptScreen: React.FC<{ activeKey: ConceptKey }> = ({ activeKey }) => {
  if (activeKey === 'operations') {
    return (
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
          {[
            { label: 'Outpatient Intake', state: 'Active Queue', tone: 'text-[#6EE7A8]' },
            { label: 'Clinical Wings', state: 'Connected', tone: 'text-[#95D5B2]' },
            { label: 'Support Units', state: 'Lab · Rx · Stores', tone: 'text-[#D8F3E5]' },
          ].map((card) => (
            <div
              key={card.label}
              className="rounded-xl bg-[#0B231A] border border-[#6EE7A8]/15 p-3"
            >
              <div className="text-[10px] uppercase tracking-wider text-[#95D5B2]/80">
                {card.label}
              </div>
              <div className={`mt-1.5 text-xs sm:text-sm font-semibold ${card.tone}`}>
                {card.state}
              </div>
            </div>
          ))}
        </div>

        <div className="rounded-xl bg-[#0B231A] border border-[#6EE7A8]/15 p-3.5">
          <div className="flex items-center justify-between mb-2">
            <span className="text-[11px] font-medium text-[#D8F3E5]">
              Illustrative Daily Workflow Flow
            </span>
            <span className="text-[10px] text-[#6EE7A8]">Concept Visualization</span>
          </div>
          <svg viewBox="0 0 420 92" className="w-full h-24 overflow-visible" aria-hidden="true">
            <defs>
              <linearGradient id="nvaShowcaseArea" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#6EE7A8" stopOpacity="0.38" />
                <stop offset="100%" stopColor="#6EE7A8" stopOpacity="0" />
              </linearGradient>
            </defs>
            <line x1="0" y1="24" x2="420" y2="24" stroke="#2D6A4F" strokeOpacity="0.3" strokeDasharray="4 4" />
            <line x1="0" y1="54" x2="420" y2="54" stroke="#2D6A4F" strokeOpacity="0.3" strokeDasharray="4 4" />
            <path
              d="M0,72 C55,66 85,32 135,38 C185,44 215,16 268,26 C320,36 365,18 420,12 L420,90 L0,90 Z"
              fill="url(#nvaShowcaseArea)"
            />
            <path
              d="M0,72 C55,66 85,32 135,38 C185,44 215,16 268,26 C320,36 365,18 420,12"
              fill="none"
              stroke="#6EE7A8"
              strokeWidth="2.5"
              strokeLinecap="round"
            />
            {[
              [135, 38],
              [268, 26],
              [420, 12],
            ].map(([cx, cy], i) => (
              <circle key={i} cx={cx} cy={cy} r="4" fill="#061510" stroke="#6EE7A8" strokeWidth="2" />
            ))}
          </svg>
        </div>

        <div className="space-y-2">
          {[
            { dept: 'Triage & Reception', role: 'Front Desk Intake', status: 'Synced' },
            { dept: 'Outpatient Consultation', role: 'Signed EHR & Orders', status: 'Open' },
            { dept: 'Diagnostics & Pharmacy', role: 'Result & FEFO Queue', status: 'Connected' },
          ].map((row) => (
            <div
              key={row.dept}
              className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#091D16] border border-[#2D6A4F]/35 text-[11px]"
            >
              <div>
                <span className="font-semibold text-[#ECFDF5]">{row.dept}</span>
                <span className="mx-2 text-[#6EE7A8]/40">·</span>
                <span className="text-[#95D5B2]/80">{row.role}</span>
              </div>
              <span className="text-[#6EE7A8] font-medium">{row.status}</span>
            </div>
          ))}
        </div>
      </div>
    );
  }

  if (activeKey === 'ehr') {
    return (
      <div className="space-y-3.5">
        <div className="flex items-center justify-between px-3.5 py-2.5 rounded-xl bg-[#0B231A] border border-[#6EE7A8]/20">
          <div>
            <div className="text-xs font-semibold text-white">Patient Profile · Sample Record</div>
            <div className="text-[10px] text-[#95D5B2]/80">Outpatient Visit · Assigned Clinician</div>
          </div>
          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#123F30] border border-[#6EE7A8]/35 text-[10px] font-medium text-[#6EE7A8]">
            <ShieldCheck className="w-3 h-3" />
            Signed Flow
          </span>
        </div>

        <div className="grid sm:grid-cols-2 gap-2.5">
          {[
            { title: 'Subjective & History', text: 'Structured chief complaint, allergy review, and prior visit context.' },
            { title: 'Vitals & Assessment', text: 'Timestamped observations with trend view and working diagnosis coding.' },
            { title: 'Diagnostic Orders', text: 'One-click requests routed directly to the Laboratory bench queue.' },
            { title: 'Prescriptions & Plan', text: 'Dose instructions linked to Pharmacy FEFO batch dispensing.' },
          ].map((block) => (
            <div
              key={block.title}
              className="rounded-xl bg-[#091D16] border border-[#2D6A4F]/40 p-3"
            >
              <div className="text-[11px] font-semibold text-[#6EE7A8]">{block.title}</div>
              <p className="mt-1 text-[11px] leading-relaxed text-[#CBE2D6]/90">{block.text}</p>
            </div>
          ))}
        </div>

        <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-[#0B231A] border border-[#6EE7A8]/15 text-[11px] text-[#D8F3E5]">
          <span className="inline-flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-[#6EE7A8]" />
            Chronological Timeline Ready
          </span>
          <span className="text-[#95D5B2]">Audit-attributed</span>
        </div>
      </div>
    );
  }

  if (activeKey === 'pharmacy') {
    return (
      <div className="space-y-3">
        <div className="text-[11px] font-medium text-[#95D5B2]">
          Batch Traceability & FEFO Rotation (Illustrative Preview)
        </div>
        {[
          { item: 'Essential Oral Therapy · Batch A', note: 'Earliest expiry · Dispense first', pct: 84, tone: 'bg-[#6EE7A8]' },
          { item: 'Antibiotic Stock · Batch B', note: 'Mid-term shelf life · Active bin', pct: 58, tone: 'bg-[#52B788]' },
          { item: 'Cold-Chain Supply · Batch C', note: 'Reserved reserve · Check temp log', pct: 32, tone: 'bg-[#FBBF24]' },
        ].map((batch) => (
          <div
            key={batch.item}
            className="rounded-xl bg-[#0B231A] border border-[#2D6A4F]/40 p-3 space-y-2"
          >
            <div className="flex items-center justify-between text-[11px]">
              <span className="font-semibold text-white">{batch.item}</span>
              <span className="text-[#95D5B2] tabular-nums">FEFO Priority</span>
            </div>
            <div className="h-2 rounded-full bg-[#061510] overflow-hidden">
              <div className={`h-full rounded-full ${batch.tone}`} style={{ width: `${batch.pct}%` }} />
            </div>
            <div className="text-[10px] text-[#CBE2D6]/80">{batch.note}</div>
          </div>
        ))}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[11px]">
          <div className="rounded-lg bg-[#091D16] border border-[#6EE7A8]/20 p-2.5 text-[#D8F3E5]">
            <strong className="block text-[#6EE7A8]">Prescriber Link</strong>
            Orders arrive directly from EHR
          </div>
          <div className="rounded-lg bg-[#091D16] border border-[#6EE7A8]/20 p-2.5 text-[#D8F3E5]">
            <strong className="block text-[#6EE7A8]">Store Sync</strong>
            Stock updates upon dispensing
          </div>
        </div>
      </div>
    );
  }

  if (activeKey === 'lims') {
    return (
      <div className="space-y-3">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
          {['Collected', 'Barcoded', 'QC Check', 'Released'].map((step, i) => (
            <div
              key={step}
              className={`rounded-lg p-2 border text-[10px] font-semibold ${
                i < 3
                  ? 'bg-[#123F30] border-[#6EE7A8]/45 text-[#ECFDF5]'
                  : 'bg-[#091D16] border-[#2D6A4F]/40 text-[#95D5B2]'
              }`}
            >
              <span className="block text-[#6EE7A8] tabular-nums mb-0.5">0{i + 1}</span>
              {step}
            </div>
          ))}
        </div>
        <div className="rounded-xl bg-[#0B231A] border border-[#2D6A4F]/40 divide-y divide-[#2D6A4F]/30">
          {[
            { test: 'Hematology Panel (Sample)', stage: 'Bench Verification', badge: 'QC Review' },
            { test: 'Chemistry Profile (Sample)', stage: 'Analyzer Complete', badge: 'Ready to Sign' },
            { test: 'Microbiology Screen (Sample)', stage: 'Specimen Intake', badge: 'Barcoded' },
          ].map((row) => (
            <div key={row.test} className="flex items-center justify-between px-3.5 py-2.5 text-[11px]">
              <div>
                <div className="font-semibold text-white">{row.test}</div>
                <div className="text-[10px] text-[#95D5B2]/80">{row.stage}</div>
              </div>
              <span className="px-2 py-0.5 rounded bg-[#061510] border border-[#6EE7A8]/30 text-[#6EE7A8] text-[10px] font-medium">
                {row.badge}
              </span>
            </div>
          ))}
        </div>
        <div className="text-[11px] text-[#CBE2D6]/85 flex items-center gap-2 px-1">
          <CheckCircle2 className="w-3.5 h-3.5 text-[#6EE7A8] shrink-0" />
          <span>Verified results publish directly to the requesting clinician’s chart.</span>
        </div>
      </div>
    );
  }

  if (activeKey === 'billing') {
    return (
      <div className="space-y-3">
        <div className="rounded-xl bg-[#0B231A] border border-[#6EE7A8]/20 p-3.5">
          <div className="flex items-center justify-between text-[11px] mb-2.5">
            <span className="font-semibold text-white">Itemized Visit Statement (UGX Format)</span>
            <span className="text-[#6EE7A8]">Concept Layout</span>
          </div>
          <div className="space-y-1.5 text-[11px]">
            {[
              ['Outpatient Consultation', 'Service Catalog Fee'],
              ['Diagnostic Panel Order', 'Synced from LIMS'],
              ['Dispensed Medications', 'Synced from Pharmacy'],
            ].map(([label, src]) => (
              <div
                key={label}
                className="flex items-center justify-between py-1.5 border-b border-[#2D6A4F]/30 last:border-0"
              >
                <span className="text-[#ECFDF5]">{label}</span>
                <span className="text-[#95D5B2] tabular-nums">{src}</span>
              </div>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[11px]">
          <div className="rounded-xl bg-[#091D16] border border-[#2D6A4F]/40 p-3">
            <div className="text-[10px] uppercase tracking-wider text-[#95D5B2]/80">Cashier Flow</div>
            <div className="mt-1 font-semibold text-white">UGX Receipting</div>
            <div className="mt-1 text-[10px] text-[#CBE2D6]/80">Reconciled per shift and user</div>
          </div>
          <div className="rounded-xl bg-[#091D16] border border-[#2D6A4F]/40 p-3">
            <div className="text-[10px] uppercase tracking-wider text-[#95D5B2]/80">Insurer Flow</div>
            <div className="mt-1 font-semibold text-white">Claim Readiness</div>
            <div className="mt-1 text-[10px] text-[#CBE2D6]/80">Attached clinical service detail</div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="rounded-xl bg-[#0B231A] border border-[#6EE7A8]/25 overflow-hidden">
        <div className="min-h-20 bg-gradient-to-br from-[#123F30] via-[#1B5E3E] to-[#0B231A] p-3.5 flex flex-col justify-between gap-2">
          <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-0.5 text-[10px] text-[#D8F3E5]">
            <span className="font-semibold">Partner Medical Centre</span>
            <span>Book Visit · Departments · Contact</span>
          </div>
          <div className="text-sm font-semibold text-white">Your Branded Public Portal</div>
        </div>
        <div className="p-3.5 grid grid-cols-1 sm:grid-cols-3 gap-2 text-[10px]">
          {['Online Booking', 'Department Info', 'Staff Gateway'].map((tile) => (
            <div
              key={tile}
              className="rounded-lg bg-[#091D16] border border-[#2D6A4F]/40 p-2 text-center text-[#D8F3E5] font-medium"
            >
              {tile}
            </div>
          ))}
        </div>
      </div>
      <div className="rounded-xl bg-[#091D16] border border-[#2D6A4F]/40 p-3 text-[11px] text-[#CBE2D6] flex items-center gap-2.5">
        <Layers className="w-4 h-4 text-[#6EE7A8] shrink-0" />
        <span>Public websites stay completely separated from internal hospital administration screens.</span>
      </div>
    </div>
  );
};

export const PublicSoftwareShowcase: React.FC<SoftwareShowcaseProps> = ({
  onExploreSuite,
  onRequestDemo,
  compact = false,
}) => {
  const [activeKey, setActiveKey] = useState<ConceptKey>('operations');
  const activeTab = CONCEPT_TABS.find((t) => t.key === activeKey) ?? CONCEPT_TABS[0];

  return (
    <div className={compact ? 'space-y-6' : 'space-y-8'}>
      {/* Interactive module tabs */}
      <div
        className="flex flex-wrap items-center gap-2"
        role="tablist"
        aria-label="Software interface concepts"
      >
        {CONCEPT_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = tab.key === activeKey;
          return (
            <button
              key={tab.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => setActiveKey(tab.key)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs sm:text-sm font-medium border transition-all duration-200 ${
                isActive
                  ? 'bg-[#123F30] text-white border-[#123F30] dark:bg-[#6EE7A8] dark:text-[#060D0A] dark:border-[#6EE7A8] shadow-sm'
                  : 'bg-white/80 dark:bg-[#0C1713]/80 backdrop-blur-xs text-[#1B3A2D] dark:text-[#CBE2D6] border-[#123F30]/15 dark:border-[#6EE7A8]/20 hover:border-[#398653] dark:hover:border-[#6EE7A8]/60'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              <span className="hidden sm:inline">{tab.label}</span>
              <span className="sm:hidden">{tab.shortLabel}</span>
            </button>
          );
        })}
      </div>

      {/* Main split showcase */}
      <div className="grid lg:grid-cols-12 gap-6 lg:gap-8 items-center">
        {/* Left copy panel */}
        <div className="lg:col-span-5 space-y-5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-[#DCE9E1]/80 dark:bg-[#122920] border border-[#398653]/25 dark:border-[#6EE7A8]/25 text-[11px] font-semibold uppercase tracking-wider text-[#123F30] dark:text-[#6EE7A8]">
            <Info className="w-3.5 h-3.5 shrink-0" />
            <span>Illustrative Interface Concept</span>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-2xl sm:text-3xl font-semibold tracking-tight text-[#123F30] dark:text-[#ECFDF5] leading-tight">
              {activeTab.title}
            </h3>
            <p className="text-sm sm:text-base leading-relaxed text-[#2D4D3F] dark:text-[#B9D2C5]">
              {activeTab.subtitle}
            </p>
          </div>

          <ul className="space-y-2.5">
            {activeTab.highlights.map((item) => (
              <li
                key={item}
                className="flex items-start gap-2.5 text-sm text-[#1E3B2F] dark:text-[#D5EAE0]"
              >
                <CheckCircle2 className="w-4 h-4 mt-0.5 text-[#398653] dark:text-[#6EE7A8] shrink-0" />
                <span>{item}</span>
              </li>
            ))}
          </ul>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            {onRequestDemo && (
              <button
                type="button"
                onClick={() => onRequestDemo(`Walkthrough: ${activeTab.label}`)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#123F30] hover:bg-[#1B5743] dark:bg-[#6EE7A8] dark:hover:bg-[#52D993] text-white dark:text-[#060D0A] text-sm font-semibold transition-colors shadow-sm"
              >
                <span>Request Guided Demo</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            )}
            {onExploreSuite && (
              <button
                type="button"
                onClick={onExploreSuite}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white/85 dark:bg-[#0C1713] border border-[#123F30]/20 dark:border-[#6EE7A8]/30 hover:border-[#398653] dark:hover:border-[#6EE7A8] text-[#123F30] dark:text-[#ECFDF5] text-sm font-semibold transition-colors"
              >
                <span>Explore Full Suite</span>
              </button>
            )}
          </div>
        </div>

        {/* Right glassmorphic subtly 3D-tilted device frame */}
        <div className="lg:col-span-7" style={{ perspective: '1400px' }}>
          <div className="group relative rounded-2xl border border-[#123F30]/15 dark:border-[#6EE7A8]/25 bg-gradient-to-br from-[#071A13] via-[#0A2219] to-[#06140F] p-3.5 sm:p-5 shadow-2xl transition-transform duration-500 motion-reduce:transform-none lg:[transform:rotateY(-4deg)_rotateX(2deg)] lg:hover:[transform:rotateY(0deg)_rotateX(0deg)]">
            {/* Soft ambient glow behind frame */}
            <div className="pointer-events-none absolute -inset-1 -z-10 rounded-3xl bg-gradient-to-r from-[#398653]/20 via-[#6EE7A8]/10 to-[#123F30]/20 blur-xl opacity-70" />

            {/* Device chrome */}
            <div className="flex items-center justify-between gap-2 pb-3 mb-3.5 border-b border-[#6EE7A8]/15">
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#398653]/70" />
                <span className="w-2.5 h-2.5 rounded-full bg-[#6EE7A8]/50" />
                <span className="w-2.5 h-2.5 rounded-full bg-[#95D5B2]/40" />
              </div>
              <div className="text-[11px] font-medium text-[#CBE2D6] truncate">
                {activeTab.windowTitle}
              </div>
              <span className="text-[10px] font-medium text-[#6EE7A8]/90 shrink-0">
                Illustrative Concept
              </span>
            </div>

            <ConceptScreen activeKey={activeKey} />

            <p className="mt-4 pt-3 border-t border-[#6EE7A8]/10 text-[10px] text-[#95D5B2]/75">
              Illustrative software interface concept presented for visual overview. Live deployments are configured to each healthcare facility’s approved clinical workflows.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
