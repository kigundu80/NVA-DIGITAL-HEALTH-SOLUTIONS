export type UserRole =
  | 'nva_super_admin'
  | 'hospital_admin'
  | 'hospital_manager'
  | 'doctor'
  | 'nurse'
  | 'receptionist'
  | 'pharmacist'
  | 'lab_technician'
  | 'radiologist'
  | 'accountant'
  | 'cashier'
  | 'insurance_officer'
  | 'patient'
  | 'healthcare_staff'
  | 'partner_supplier'
  | 'researcher'
  | 'community_coordinator';

export type ModuleKey =
  | 'dashboard'
  | 'super_admin'
  | 'nva_website'
  | 'patients'
  | 'appointments'
  | 'admissions'
  | 'ehr'
  | 'pharmacy'
  | 'laboratory'
  | 'radiology'
  | 'billing'
  | 'insurance'
  | 'telemedicine'
  | 'reports'
  | 'notifications'
  | 'staff'
  | 'settings'
  | 'website'
  | 'subscription'
  | 'support'
  | 'patient_portal'
  | 'partners_portal'
  | 'research_portal'
  | 'communities_portal';

export interface RoleDefinition {
  id: UserRole;
  label: string;
  category: 'Platform' | 'Administration' | 'Clinical' | 'Diagnostics & Pharmacy' | 'Finance' | 'Patient' | 'Ecosystem';
  description: string;
  modules: ModuleKey[];
  permissions: string[];
}

export const ROLE_DEFINITIONS: Record<UserRole, RoleDefinition> = {
  nva_super_admin: {
    id: 'nva_super_admin',
    label: 'NVA Super Administrator',
    category: 'Platform',
    description: 'Manages commercial subscriptions, facility onboarding, platform metrics, and audited support.',
    modules: [
      'super_admin',
      'nva_website',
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
      'website',
      'subscription',
      'support',
      'partners_portal',
      'research_portal',
      'communities_portal',
    ],
    permissions: ['*'],
  },
  hospital_admin: {
    id: 'hospital_admin',
    label: 'Hospital Administrator',
    category: 'Administration',
    description: 'Full facility control across operations, staff permissions, departments, finance, and settings.',
    modules: [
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
      'website',
      'subscription',
      'support',
      'partners_portal',
      'research_portal',
      'communities_portal',
    ],
    permissions: ['facility:*'],
  },
  hospital_manager: {
    id: 'hospital_manager',
    label: 'Hospital Manager',
    category: 'Administration',
    description: 'Oversees hospital operations, bed utilization, clinical queues, and management reports.',
    modules: [
      'dashboard',
      'patients',
      'appointments',
      'admissions',
      'pharmacy',
      'laboratory',
      'billing',
      'reports',
      'notifications',
      'staff',
      'support',
    ],
    permissions: ['patients:read', 'appointments:manage', 'admissions:manage', 'reports:read', 'staff:read'],
  },
  doctor: {
    id: 'doctor',
    label: 'Doctor',
    category: 'Clinical',
    description: 'Conducts clinical encounters, records diagnoses, signs EHR notes, and orders labs/prescriptions.',
    modules: [
      'dashboard',
      'patients',
      'appointments',
      'admissions',
      'ehr',
      'laboratory',
      'radiology',
      'telemedicine',
      'notifications',
      'reports',
      'research_portal',
    ],
    permissions: ['patients:read', 'ehr:write', 'ehr:sign', 'lab:order', 'rx:prescribe', 'imaging:order'],
  },
  nurse: {
    id: 'nurse',
    label: 'Nurse',
    category: 'Clinical',
    description: 'Captures patient triage vitals, manages ward admissions/transfers, and reviews clinical plans.',
    modules: ['dashboard', 'patients', 'appointments', 'admissions', 'ehr', 'laboratory', 'notifications', 'communities_portal'],
    permissions: ['patients:read', 'vitals:write', 'admissions:manage', 'ehr:read'],
  },
  receptionist: {
    id: 'receptionist',
    label: 'Receptionist',
    category: 'Clinical',
    description: 'Registers patients with duplicate screening, books appointments, and manages front-desk check-in.',
    modules: ['dashboard', 'patients', 'appointments', 'admissions', 'billing', 'notifications'],
    permissions: ['patients:write', 'appointments:manage', 'billing:read'],
  },
  pharmacist: {
    id: 'pharmacist',
    label: 'Pharmacist',
    category: 'Diagnostics & Pharmacy',
    description: 'Manages medicine inventory, batch expiry safety, procurement, and prescription dispensing.',
    modules: ['dashboard', 'pharmacy', 'patients', 'reports', 'notifications', 'partners_portal'],
    permissions: ['pharmacy:manage', 'rx:dispense', 'patients:read'],
  },
  lab_technician: {
    id: 'lab_technician',
    label: 'Laboratory Technician',
    category: 'Diagnostics & Pharmacy',
    description: 'Tracks specimen barcodes, processes lab orders, enters results, and verifies reports.',
    modules: ['dashboard', 'laboratory', 'patients', 'reports', 'notifications'],
    permissions: ['lab:process', 'lab:verify', 'patients:read'],
  },
  radiologist: {
    id: 'radiologist',
    label: 'Radiologist',
    category: 'Diagnostics & Pharmacy',
    description: 'Manages diagnostic imaging worklists, PACS references, and verified radiology reporting.',
    modules: ['dashboard', 'radiology', 'patients', 'ehr', 'notifications'],
    permissions: ['imaging:report', 'patients:read', 'ehr:read'],
  },
  accountant: {
    id: 'accountant',
    label: 'Accountant',
    category: 'Finance',
    description: 'Manages service pricing, financial reconciliation, revenue analytics, and CSV/PDF reporting.',
    modules: ['dashboard', 'billing', 'insurance', 'reports', 'notifications', 'subscription'],
    permissions: ['billing:manage', 'reports:export', 'insurance:read'],
  },
  cashier: {
    id: 'cashier',
    label: 'Cashier',
    category: 'Finance',
    description: 'Creates itemized patient invoices, collects payments, and issues official receipts.',
    modules: ['dashboard', 'billing', 'patients', 'notifications'],
    permissions: ['billing:collect', 'patients:read'],
  },
  insurance_officer: {
    id: 'insurance_officer',
    label: 'Insurance Officer',
    category: 'Finance',
    description: 'Administers insurer agreements, patient member policies, eligibility checks, and claims.',
    modules: ['dashboard', 'insurance', 'billing', 'patients', 'reports', 'notifications'],
    permissions: ['insurance:manage', 'billing:read', 'patients:read'],
  },
  patient: {
    id: 'patient',
    label: 'Patient',
    category: 'Patient',
    description: 'Self-service access to personal appointments, released lab results, prescriptions, and bills.',
    modules: ['patient_portal', 'notifications'],
    permissions: ['portal:self'],
  },
  healthcare_staff: {
    id: 'healthcare_staff',
    label: 'Healthcare Staff',
    category: 'Clinical',
    description: 'Configurable facility support staff with access to assigned operational workflows.',
    modules: ['dashboard', 'patients', 'appointments', 'notifications'],
    permissions: ['patients:read', 'appointments:read'],
  },
  partner_supplier: {
    id: 'partner_supplier',
    label: 'Partner & Supplier',
    category: 'Ecosystem',
    description: 'Collaborates on pharmaceutical & reagent supply catalogues, purchase order dispatch, and SLAs.',
    modules: ['partners_portal', 'notifications', 'support'],
    permissions: ['partners:manage', 'shipments:update'],
  },
  researcher: {
    id: 'researcher',
    label: 'Researcher & Innovator',
    category: 'Ecosystem',
    description: 'Designs approved clinical studies, exports anonymized datasets, and pilots digital health innovations.',
    modules: ['research_portal', 'reports', 'notifications', 'support'],
    permissions: ['research:manage', 'datasets:export'],
  },
  community_coordinator: {
    id: 'community_coordinator',
    label: 'Community Health Coordinator',
    category: 'Ecosystem',
    description: 'Coordinates community health drives, field outreach camps, and CHW triage referrals into clinics.',
    modules: ['communities_portal', 'appointments', 'notifications', 'support'],
    permissions: ['communities:manage', 'referrals:create'],
  },
};

export const ALL_ROLES: RoleDefinition[] = Object.values(ROLE_DEFINITIONS);

export function getRoleLabel(role: string): string {
  return ROLE_DEFINITIONS[role as UserRole]?.label ?? role;
}

export interface CustomPermissions {
  grantModules?: ModuleKey[];
  revokeModules?: ModuleKey[];
}

export function canAccessModule(
  role: UserRole,
  moduleKey: ModuleKey,
  enabledModules?: string[],
  customPermissions?: CustomPermissions | null,
): boolean {
  const def = ROLE_DEFINITIONS[role];
  if (!def) return false;
  if ((moduleKey === 'super_admin' || moduleKey === 'nva_website') && role !== 'nva_super_admin') return false;
  if (role !== 'nva_super_admin' && customPermissions?.revokeModules?.includes(moduleKey)) {
    return false;
  }
  const allowedByRole =
    def.modules.includes(moduleKey) ||
    (role !== 'nva_super_admin' && Boolean(customPermissions?.grantModules?.includes(moduleKey)));
  if (!allowedByRole) return false;
  if (role === 'nva_super_admin' || role === 'patient') return true;
  if (!enabledModules || enabledModules.length === 0) return true;
  // Core operational & ecosystem modules always available if role allows; subscription gates optional modules
  const alwaysAllowed: ModuleKey[] = [
    'dashboard',
    'notifications',
    'settings',
    'website',
    'subscription',
    'support',
    'staff',
    'partners_portal',
    'research_portal',
    'communities_portal',
  ];
  if (alwaysAllowed.includes(moduleKey)) return true;
  return enabledModules.includes(moduleKey);
}

export function formatUgx(amount: number, currency = 'UGX'): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `${currency} ${safe.toLocaleString('en-UG')}`;
}
