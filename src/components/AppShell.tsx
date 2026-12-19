import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Activity,
  BedDouble,
  Bell,
  Building2,
  Calendar,
  ChevronDown,
  ChevronRight,
  CreditCard,
  FileBarChart2,
  FileText,
  FlaskConical,
  Globe,
  Handshake,
  Headphones,
  HeartHandshake,
  HeartPulse,
  HelpCircle,
  LayoutDashboard,
  LayoutTemplate,
  LogOut,
  Menu,
  Microscope,
  Moon,
  PanelLeftClose,
  PanelLeftOpen,
  Pill,
  Scan,
  Search,
  Settings,
  Shield,
  ShieldCheck,
  Sun,
  UserCheck,
  Users,
  Video,
  X,
} from 'lucide-react';
import { canAccessModule, getRoleLabel, type CustomPermissions, type ModuleKey, type UserRole } from '../lib/roles.ts';
import { useTheme } from '../lib/theme.ts';
import { NVA_LOGO_URL } from './ui/Primitives.tsx';
import { cn } from '../lib/utils.ts';

export interface SessionUser {
  id: number;
  uid: string;
  email: string;
  fullName: string;
  actualRole: UserRole;
  effectiveRole: UserRole;
  actualFacilityId: number | null;
  effectiveFacilityId: number | null;
  facilityName: string;
  facilityCode: string;
  currency: string;
  enabledModules: string[];
  customPermissions?: CustomPermissions | null;
  mfaEnabled?: boolean;
  isSuperAdmin: boolean;
  canPreviewRoles: boolean;
  isPreviewActive: boolean;
}

export interface NavItem {
  key: ModuleKey;
  label: string;
  shortLabel: string;
  group: 'platform' | 'overview' | 'clinical' | 'diagnostics' | 'finance' | 'ecosystem' | 'admin';
  keywords?: string;
  icon: React.ComponentType<{ className?: string }>;
}

const NAV_GROUPS: { id: NavItem['group']; label: string }[] = [
  { id: 'platform', label: 'Platform Control' },
  { id: 'overview', label: 'Overview & Portal' },
  { id: 'clinical', label: 'Clinical & Care' },
  { id: 'diagnostics', label: 'Pharmacy & Diagnostics' },
  { id: 'finance', label: 'Finance & Analytics' },
  { id: 'ecosystem', label: 'Ecosystem Portals' },
  { id: 'admin', label: 'Administration' },
];

const NAV_ITEMS: NavItem[] = [
  { key: 'super_admin', label: 'NVA Platform Admin', shortLabel: 'Platform', group: 'platform', keywords: 'tenants packages platform billing', icon: Shield },
  { key: 'nva_website', label: 'NVA Public Website', shortLabel: 'Public Site', group: 'platform', keywords: 'cms marketing brand portal', icon: LayoutTemplate },
  { key: 'dashboard', label: 'Dashboard', shortLabel: 'Dashboard', group: 'overview', keywords: 'home summary overview kpi', icon: LayoutDashboard },
  { key: 'patient_portal', label: 'Patient Portal', shortLabel: 'My Health', group: 'overview', keywords: 'self service bills labs', icon: UserCheck },
  { key: 'patients', label: 'Patient Management', shortLabel: 'Patients', group: 'clinical', keywords: 'registry demographics mrn', icon: Users },
  { key: 'appointments', label: 'Appointments', shortLabel: 'Visits', group: 'clinical', keywords: 'bookings schedule queue', icon: Calendar },
  { key: 'admissions', label: 'Admissions & Beds', shortLabel: 'Wards', group: 'clinical', keywords: 'wards inpatient discharge handover', icon: BedDouble },
  { key: 'ehr', label: 'Electronic Health Records', shortLabel: 'EHR Chart', group: 'clinical', keywords: 'soap vitals diagnosis encounters', icon: Activity },
  { key: 'telemedicine', label: 'Telemedicine', shortLabel: 'Telemed', group: 'clinical', keywords: 'video remote consult', icon: Video },
  { key: 'pharmacy', label: 'Pharmacy', shortLabel: 'Pharmacy', group: 'diagnostics', keywords: 'dispense stock inventory batch expiry', icon: Pill },
  { key: 'laboratory', label: 'Laboratory', shortLabel: 'Lab (LIMS)', group: 'diagnostics', keywords: 'lims specimen test qc results', icon: FlaskConical },
  { key: 'radiology', label: 'Radiology', shortLabel: 'Imaging', group: 'diagnostics', keywords: 'imaging xray scan pacs', icon: Scan },
  { key: 'billing', label: 'Billing & Payments', shortLabel: 'Finance', group: 'finance', keywords: 'invoices cashier momo closeout refunds', icon: CreditCard },
  { key: 'insurance', label: 'Health Insurance', shortLabel: 'Insurance', group: 'finance', keywords: 'claims eligibility coverage', icon: ShieldCheck },
  { key: 'reports', label: 'Reports & Analytics', shortLabel: 'Reports', group: 'finance', keywords: 'revenue aged ar statistics csv', icon: FileBarChart2 },
  { key: 'partners_portal', label: 'Partners & Suppliers', shortLabel: 'Partners', group: 'ecosystem', keywords: 'suppliers catalog shipments sla contracts', icon: Handshake },
  { key: 'research_portal', label: 'Researchers & Innovators', shortLabel: 'Research', group: 'ecosystem', keywords: 'studies irb datasets innovation pilots', icon: Microscope },
  { key: 'communities_portal', label: 'Communities Portal', shortLabel: 'Communities', group: 'ecosystem', keywords: 'outreach camps chw referrals public health', icon: HeartHandshake },
  { key: 'staff', label: 'Staff Management', shortLabel: 'Staff', group: 'admin', keywords: 'team roles permissions users', icon: FileText },
  { key: 'website', label: 'Public Website Studio', shortLabel: 'Microsite', group: 'admin', keywords: 'microsite bookings cms', icon: Globe },
  { key: 'settings', label: 'Facility Settings', shortLabel: 'Settings', group: 'admin', keywords: 'preferences hours configuration', icon: Settings },
  { key: 'subscription', label: 'Subscription & Billing', shortLabel: 'Plan', group: 'admin', keywords: 'plan tier modules renewal', icon: Building2 },
  { key: 'notifications', label: 'Notifications', shortLabel: 'Alerts', group: 'admin', keywords: 'alerts messages inbox', icon: Bell },
  { key: 'support', label: 'Help & Support', shortLabel: 'Support', group: 'admin', keywords: 'tickets audit logs project pdf', icon: HelpCircle },
];

const TOP_BAR_PRIORITY: ModuleKey[] = [
  'dashboard',
  'super_admin',
  'patient_portal',
  'partners_portal',
  'research_portal',
  'communities_portal',
  'patients',
  'appointments',
  'ehr',
  'pharmacy',
  'laboratory',
  'billing',
  'reports',
  'settings',
  'support',
];

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'NV';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

export function AppShell({
  user,
  facilities,
  roles,
  activeModule,
  onSelectModule,
  onChangePreviewRole,
  onChangePreviewFacility,
  onSignOut,
  unreadNotificationsCount,
  children,
}: {
  user: SessionUser;
  facilities: { id: number; name: string; facilityCode: string }[];
  roles: { id: UserRole; label: string }[];
  activeModule: ModuleKey;
  onSelectModule: (key: ModuleKey) => void;
  onChangePreviewRole: (role: UserRole) => void;
  onChangePreviewFacility: (facilityId: number) => void;
  onSignOut: () => void;
  unreadNotificationsCount: number;
  children: React.ReactNode;
}) {
  const { isDark, toggleTheme } = useTheme();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [collapsedGroups, setCollapsedGroups] = useState<Record<string, boolean>>({});
  const [quickQuery, setQuickQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);

  const profileMenuRef = useRef<HTMLDivElement>(null);
  const searchWrapperRef = useRef<HTMLDivElement>(null);

  const visibleNav = useMemo(
    () =>
      NAV_ITEMS.filter((item) =>
        canAccessModule(user.effectiveRole, item.key, user.enabledModules, user.customPermissions),
      ),
    [user.effectiveRole, user.enabledModules, user.customPermissions],
  );

  const activeItem = visibleNav.find((n) => n.key === activeModule);

  const topQuickTabs = useMemo(() => {
    const visibleByKey = new Map(visibleNav.map((item) => [item.key, item]));
    const picked: NavItem[] = [];
    for (const key of TOP_BAR_PRIORITY) {
      const found = visibleByKey.get(key);
      if (found) picked.push(found);
      if (picked.length >= 6) break;
    }
    if (picked.length < 6) {
      for (const item of visibleNav) {
        if (!picked.some((p) => p.key === item.key)) {
          picked.push(item);
        }
        if (picked.length >= 6) break;
      }
    }
    // Guarantee the active module is visible in top strip if needed
    if (activeItem && !picked.some((p) => p.key === activeItem.key)) {
      if (picked.length >= 6) {
        picked[picked.length - 1] = activeItem;
      } else {
        picked.push(activeItem);
      }
    }
    return picked;
  }, [visibleNav, activeItem]);

  useEffect(() => {
    if (activeItem) {
      setCollapsedGroups((prev) =>
        prev[activeItem.group] ? { ...prev, [activeItem.group]: false } : prev,
      );
    }
  }, [activeItem?.group]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target as Node)) {
        setProfileMenuOpen(false);
      }
      if (searchWrapperRef.current && !searchWrapperRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const searchMatches = useMemo(() => {
    const q = quickQuery.trim().toLowerCase();
    if (!q) return visibleNav;
    return visibleNav.filter(
      (item) =>
        item.label.toLowerCase().includes(q) ||
        item.key.toLowerCase().includes(q) ||
        (item.keywords && item.keywords.includes(q)),
    );
  }, [quickQuery, visibleNav]);

  const formattedDate = useMemo(
    () =>
      new Date().toLocaleDateString('en-GB', {
        weekday: 'short',
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      }),
    [],
  );

  const canOpenSettings = visibleNav.some((i) => i.key === 'settings');
  const canOpenSupport = visibleNav.some((i) => i.key === 'support');
  const canOpenNotifications = visibleNav.some((i) => i.key === 'notifications');

  const handleSelectNav = (key: ModuleKey) => {
    onSelectModule(key);
    setMobileOpen(false);
    setSearchOpen(false);
    setQuickQuery('');
    setProfileMenuOpen(false);
  };

  const toggleGroup = (groupId: string) => {
    setCollapsedGroups((prev) => ({ ...prev, [groupId]: !prev[groupId] }));
  };

  const renderSidebar = (isMobileDrawer: boolean) => {
    const isCompact = !isMobileDrawer && sidebarCollapsed;
    return (
      <div className="flex flex-col h-full bg-[#123F30] dark:bg-[#08130F] text-white select-none border-r border-[#0D2E23] dark:border-[#1E3A2F]">
        {/* Facility Context Header + Sidebar Collapse Control */}
        <div
          className={cn(
            'py-3 border-b border-white/15 flex items-center justify-between gap-2 bg-black/15',
            isCompact ? 'px-2.5 justify-center' : 'px-3.5',
          )}
        >
          {!isCompact && (
            <div className="min-w-0">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-[#DCE9E1]/70">
                Active Facility
              </div>
              <div className="text-xs font-bold text-white truncate mt-0.5">{user.facilityName}</div>
              <div className="text-[10px] font-mono tabular-nums text-[#DCE9E1]/80">
                {user.facilityCode} · {user.currency}
              </div>
            </div>
          )}
          {isCompact && (
            <button
              type="button"
              onClick={() => setSidebarCollapsed(false)}
              className="p-2 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              title="Expand sidebar"
              aria-label="Expand sidebar"
            >
              <PanelLeftOpen className="h-4 w-4" />
            </button>
          )}
          {!isCompact && !isMobileDrawer && (
            <button
              type="button"
              onClick={() => setSidebarCollapsed(true)}
              className="p-1.5 rounded-lg text-white/75 hover:bg-white/10 hover:text-white cursor-pointer shrink-0"
              title="Collapse sidebar"
              aria-label="Collapse sidebar"
            >
              <PanelLeftClose className="h-4 w-4" />
            </button>
          )}
          {isMobileDrawer && (
            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="p-1.5 rounded-lg text-white/80 hover:bg-white/10"
              aria-label="Close navigation"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Grouped Navigation */}
        <nav className="flex-1 overflow-y-auto px-2 py-2.5 space-y-2.5" aria-label="Main navigation">
          {NAV_GROUPS.map((group) => {
            const items = visibleNav.filter((i) => i.group === group.id);
            if (items.length === 0) return null;
            const isGroupCollapsed = Boolean(collapsedGroups[group.id]);

            if (isCompact) {
              return (
                <div key={group.id} className="space-y-1 border-b border-white/10 pb-2 last:border-b-0">
                  {items.map((item) => {
                    const Icon = item.icon;
                    const isActive = activeModule === item.key;
                    return (
                      <button
                        key={item.key}
                        type="button"
                        title={item.label}
                        onClick={() => handleSelectNav(item.key)}
                        className={cn(
                          'relative w-full flex items-center justify-center p-2.5 rounded-lg transition-colors cursor-pointer',
                          isActive
                            ? 'bg-[#398653] text-white shadow-xs'
                            : 'text-[#DCE9E1]/85 hover:bg-white/10 hover:text-white',
                        )}
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        {item.key === 'notifications' && unreadNotificationsCount > 0 && (
                          <span className="absolute top-1.5 right-1.5 h-2 w-2 rounded-full bg-[#DCE9E1]" />
                        )}
                      </button>
                    );
                  })}
                </div>
              );
            }

            return (
              <div key={group.id} className="space-y-0.5">
                <button
                  type="button"
                  onClick={() => toggleGroup(group.id)}
                  className="w-full flex items-center justify-between px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#DCE9E1]/65 hover:text-white cursor-pointer"
                >
                  <span>{group.label}</span>
                  {isGroupCollapsed ? (
                    <ChevronRight className="h-3 w-3 opacity-70" />
                  ) : (
                    <ChevronDown className="h-3 w-3 opacity-70" />
                  )}
                </button>

                {!isGroupCollapsed && (
                  <div className="space-y-0.5">
                    {items.map((item) => {
                      const Icon = item.icon;
                      const isActive = activeModule === item.key;
                      return (
                        <button
                          key={item.key}
                          type="button"
                          onClick={() => handleSelectNav(item.key)}
                          className={cn(
                            'w-full flex items-center justify-between gap-2 px-3 py-2 rounded-lg text-xs font-medium transition-all text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DCE9E1]',
                            isActive
                              ? 'bg-[#398653] text-white font-semibold shadow-xs'
                              : 'text-[#DCE9E1]/90 hover:bg-white/10 hover:text-white',
                          )}
                        >
                          <span className="flex items-center gap-2.5 min-w-0">
                            <Icon className="h-4 w-4 shrink-0" />
                            <span className="truncate">{item.label}</span>
                          </span>
                          {item.key === 'notifications' && unreadNotificationsCount > 0 && (
                            <span
                              className={cn(
                                'font-mono tabular-nums text-[10px] px-1.5 py-0.5 rounded-md font-semibold',
                                isActive ? 'bg-white/20 text-white' : 'bg-[#398653] text-white',
                              )}
                            >
                              {unreadNotificationsCount}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </nav>

        {/* Bottom Support Card & Sign Out */}
        <div className={cn('border-t border-white/15 bg-black/20 space-y-2', isCompact ? 'p-2' : 'p-3')}>
          {!isCompact && canOpenSupport && (
            <button
              type="button"
              onClick={() => handleSelectNav('support')}
              className={cn(
                'w-full flex items-center gap-2.5 p-2.5 rounded-xl border text-left transition-colors cursor-pointer',
                activeModule === 'support'
                  ? 'bg-[#398653]/30 border-[#398653] text-white'
                  : 'bg-white/5 border-white/15 text-[#DCE9E1] hover:bg-white/10',
              )}
            >
              <span className="h-8 w-8 rounded-lg bg-[#398653]/30 border border-[#398653]/50 text-[#DCE9E1] flex items-center justify-center shrink-0">
                <Headphones className="h-4 w-4" />
              </span>
              <span className="min-w-0">
                <span className="block text-xs font-semibold text-white truncate">
                  NVA Support Desk
                </span>
                <span className="block text-[10px] text-[#DCE9E1]/75 truncate">
                  Tickets, Audit & Project PDF
                </span>
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={onSignOut}
            title="Sign Out"
            aria-label="Sign Out"
            className="w-full flex items-center justify-center gap-2 px-3 py-1.5 rounded-lg text-xs font-medium bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
          >
            <LogOut className="h-3.5 w-3.5 shrink-0" />
            {!isCompact && <span>Sign Out</span>}
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen overflow-x-clip bg-[#F3F7F4] dark:bg-[#060D0A] text-[#24332C] dark:text-[#F2FBF6] flex flex-col transition-colors duration-150">
      {/* FULL-WIDTH REFERENCE TOP HEADER BAR */}
      <header className="sticky top-0 z-40 no-print bg-[#123F30] dark:bg-[#091812] text-white shadow-sm dark:border-b dark:border-[#1E3A2F]">
        <div className="flex items-stretch h-[60px] sm:h-[66px]">
          {/* Left Brand Wing with Angled Transition */}
          <div className="relative bg-white dark:bg-[#0D1A15] text-[#123F30] dark:text-[#ECFDF5] flex items-center gap-2 sm:gap-3 pl-2.5 pr-3 sm:pl-5 sm:pr-8 shrink-0 transition-colors">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-1.5 rounded-lg border border-[#C7D0CC] dark:border-[#26463A] text-[#123F30] dark:text-[#ECFDF5] hover:bg-[#F3F7F4] dark:hover:bg-[#143326] cursor-pointer"
              aria-label="Open menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="dark:bg-white dark:px-1.5 dark:py-0.5 dark:rounded-lg shrink-0">
              <img
                src={NVA_LOGO_URL}
                alt="NVA Digital Health Solutions"
                referrerPolicy="no-referrer"
                className="h-8 sm:h-10 w-auto object-contain"
              />
            </div>
            <div className="hidden xl:block pl-3 border-l border-[#C7D0CC] dark:border-[#26463A] leading-tight">
              <div className="font-display text-xs font-bold text-[#123F30] dark:text-[#F2FBF6]">Better Care.</div>
              <div className="text-[11px] font-medium italic text-[#398653] dark:text-[#6EE7A8]">
                Healthier Tomorrow.
              </div>
            </div>
            {/* Diagonal / Curved Wing Divider into Header */}
            <svg
              aria-hidden="true"
              viewBox="0 0 36 66"
              preserveAspectRatio="none"
              className="hidden sm:block absolute -right-[27px] top-0 h-full w-7 pointer-events-none"
            >
              <path
                d="M0,0 L8,0 C20,0 24,66 36,66 L0,66 Z"
                className="fill-white dark:fill-[#0D1A15] transition-colors"
              />
            </svg>
          </div>

          {/* Right Dark Forest Emerald Navigation & Controls */}
          <div className="flex-1 flex items-center justify-between gap-1.5 sm:gap-2 px-2 sm:px-6 lg:pl-9 min-w-0">
            {/* Top Primary Icon-over-Label Quick Nav Tabs */}
            <nav
              className="hidden md:flex items-center gap-1 lg:gap-1.5 overflow-x-auto py-1 min-w-0 max-w-full"
              aria-label="Primary quick navigation"
            >
              {topQuickTabs.map((item) => {
                const Icon = item.icon;
                const isActive = item.key === activeModule;
                return (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => handleSelectNav(item.key)}
                    className={cn(
                      'relative flex flex-col items-center justify-center px-2.5 lg:px-3 py-1.5 rounded-lg min-w-[64px] lg:min-w-[74px] transition-all cursor-pointer shrink-0',
                      isActive
                        ? 'bg-[#398653] text-white shadow-xs'
                        : 'text-[#DCE9E1]/85 hover:bg-white/10 hover:text-white',
                    )}
                  >
                    <Icon className="h-4 w-4 mb-0.5 shrink-0" />
                    <span className="text-[11px] font-medium leading-tight whitespace-nowrap">
                      {item.shortLabel}
                    </span>
                    {isActive && (
                      <span className="absolute bottom-0 left-2 right-2 h-0.5 rounded-full bg-[#DCE9E1]" />
                    )}
                  </button>
                );
              })}
            </nav>

            {/* Mobile Active Title */}
            <div className="hidden xs:block md:hidden min-w-0 flex-1 pr-1">
              <div className="text-xs font-bold text-white truncate">
                {activeItem?.label ?? 'Dashboard'}
              </div>
              <div className="text-[10px] text-[#DCE9E1]/80 truncate">{user.facilityName}</div>
            </div>

            {/* Right Controls: Quick Jump Search, Date, Alerts Bell, Profile Dropdown */}
            <div className="flex items-center gap-1 sm:gap-2 shrink-0 ml-auto">
              {/* Quick Module Jump Popover */}
              <div ref={searchWrapperRef} className="relative">
                <button
                  type="button"
                  onClick={() => setSearchOpen((v) => !v)}
                  className="inline-flex items-center gap-1.5 p-2 sm:px-2.5 sm:py-1.5 rounded-lg bg-white/10 hover:bg-white/20 border border-white/15 text-xs text-white cursor-pointer"
                  aria-label="Jump to module"
                >
                  <Search className="h-3.5 w-3.5" />
                  <span className="hidden xl:inline text-white/85">Jump to module...</span>
                </button>
                {searchOpen && (
                  <div className="nva-fade-in fixed sm:absolute right-3 sm:right-0 top-[64px] sm:top-auto sm:mt-2 w-[min(18rem,calc(100vw-1.5rem))] bg-white dark:bg-[#0C1713] text-[#24332C] dark:text-[#F2FBF6] border border-[#C7D0CC] dark:border-[#26463A] rounded-xl shadow-xl p-2 z-50">
                    <div className="relative mb-1.5">
                      <Search className="h-3.5 w-3.5 text-[#55665E] dark:text-[#B4C8BE] absolute left-2.5 top-1/2 -translate-y-1/2" />
                      <input
                        autoFocus
                        type="text"
                        value={quickQuery}
                        onChange={(e) => setQuickQuery(e.target.value)}
                        placeholder="Search authorized modules..."
                        className="w-full rounded-lg border border-[#C7D0CC] dark:border-[#26463A] bg-[#F3F7F4] dark:bg-[#101F1A] pl-8 pr-2.5 py-1.5 text-xs text-[#24332C] dark:text-[#F2FBF6] placeholder:text-[#55665E] dark:placeholder:text-[#96B0A4] focus:bg-white dark:focus:bg-[#09130F] focus:outline-none focus:ring-2 focus:ring-[#398653]"
                      />
                    </div>
                    <div className="max-h-64 overflow-y-auto divide-y divide-[#C7D0CC]/40 dark:divide-[#26463A]/60">
                      {searchMatches.length === 0 ? (
                        <div className="px-3 py-2 text-xs text-[#55665E] dark:text-[#B4C8BE]">No matching module</div>
                      ) : (
                        searchMatches.map((item) => {
                          const Icon = item.icon;
                          const isActive = item.key === activeModule;
                          return (
                            <button
                              key={item.key}
                              type="button"
                              onClick={() => handleSelectNav(item.key)}
                              className={cn(
                                'w-full flex items-center gap-2.5 px-2.5 py-2 text-xs text-left rounded-lg cursor-pointer transition-colors',
                                isActive
                                  ? 'bg-[#DCE9E1] dark:bg-[#143326] text-[#123F30] dark:text-[#6EE7A8] font-semibold'
                                  : 'text-[#24332C] dark:text-[#F2FBF6] hover:bg-[#F3F7F4] dark:hover:bg-[#12231D]',
                              )}
                            >
                              <Icon className="h-3.5 w-3.5 text-[#398653] dark:text-[#6EE7A8] shrink-0" />
                              <span className="truncate">{item.label}</span>
                            </button>
                          );
                        })
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Date Pill */}
              <div className="hidden 2xl:flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/10 border border-white/15 text-[11px] font-mono tabular-nums text-[#DCE9E1]">
                <Calendar className="h-3.5 w-3.5 text-white" />
                <span>{formattedDate}</span>
              </div>

              {/* Night Shift High-Contrast Dark Theme Toggle */}
              <button
                type="button"
                onClick={toggleTheme}
                aria-pressed={isDark}
                aria-label={isDark ? 'Switch to Day Shift light theme' : 'Switch to Night Shift high-contrast dark theme'}
                title={isDark ? 'Night Shift Dark Active — Click for Day Shift Light' : 'Enable Night Shift High-Contrast Dark Theme'}
                className={cn(
                  'inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-medium whitespace-nowrap shrink-0 transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6EE7A8]',
                  isDark
                    ? 'bg-[#1D4D3A] border-[#6EE7A8]/60 text-[#ECFDF5] hover:bg-[#246149] shadow-[0_0_0_1px_rgba(110,231,168,0.25)]'
                    : 'bg-white/10 border-white/15 text-white hover:bg-white/20',
                )}
              >
                {isDark ? (
                  <Sun className="h-3.5 w-3.5 text-[#FDE68A] shrink-0" />
                ) : (
                  <Moon className="h-3.5 w-3.5 text-[#DCE9E1] shrink-0" />
                )}
                <span className="hidden md:inline">{isDark ? 'Day Shift' : 'Night Shift'}</span>
              </button>

              {/* Notification Bell */}
              {canOpenNotifications && (
                <button
                  type="button"
                  onClick={() => handleSelectNav('notifications')}
                  className={cn(
                    'relative p-2 rounded-lg transition-colors cursor-pointer',
                    activeModule === 'notifications'
                      ? 'bg-[#398653] text-white'
                      : 'bg-white/10 hover:bg-white/20 text-white',
                  )}
                  aria-label={`Notifications (${unreadNotificationsCount} unread)`}
                >
                  <Bell className="h-4 w-4" />
                  {unreadNotificationsCount > 0 && (
                    <span className="absolute -top-1 -right-1 min-w-[17px] h-[17px] px-1 rounded-full bg-[#DC2626] text-white font-mono tabular-nums text-[10px] font-bold flex items-center justify-center border border-[#123F30]">
                      {unreadNotificationsCount}
                    </span>
                  )}
                </button>
              )}

              {/* User Profile Dropdown */}
              <div ref={profileMenuRef} className="relative pl-1 border-l border-white/15">
                <button
                  type="button"
                  onClick={() => setProfileMenuOpen((v) => !v)}
                  className="flex items-center gap-1 sm:gap-2 px-1 sm:px-1.5 py-1 rounded-lg hover:bg-white/10 transition-colors cursor-pointer"
                  aria-expanded={profileMenuOpen}
                  aria-haspopup="menu"
                >
                  <span className="h-8 w-8 rounded-full bg-[#398653] border-2 border-[#DCE9E1]/80 text-white font-display text-xs font-bold flex items-center justify-center shrink-0">
                    {getInitials(user.fullName)}
                  </span>
                  <span className="hidden sm:block text-left min-w-0 max-w-[140px]">
                    <span className="block text-xs font-semibold text-white truncate leading-tight">
                      {user.fullName}
                    </span>
                    <span className="block text-[10px] text-[#DCE9E1]/80 truncate leading-tight">
                      {getRoleLabel(user.effectiveRole)}
                    </span>
                  </span>
                  <ChevronDown className="hidden sm:block h-3.5 w-3.5 text-[#DCE9E1] shrink-0" />
                </button>

                {profileMenuOpen && (
                  <div
                    role="menu"
                    className="nva-fade-in fixed sm:absolute right-3 sm:right-0 top-[64px] sm:top-auto sm:mt-2 w-[min(16rem,calc(100vw-1.5rem))] bg-white dark:bg-[#0C1713] text-[#24332C] dark:text-[#F2FBF6] border border-[#C7D0CC] dark:border-[#26463A] rounded-xl shadow-xl py-1.5 z-50"
                  >
                    <div className="px-3.5 py-2.5 border-b border-[#C7D0CC] dark:border-[#26463A]">
                      <div className="text-xs font-bold text-[#123F30] dark:text-[#6EE7A8] truncate">
                        {user.fullName}
                      </div>
                      <div className="text-[11px] text-[#55665E] dark:text-[#B4C8BE] truncate">{user.email}</div>
                      <div className="text-[11px] font-mono text-[#398653] dark:text-[#6EE7A8] mt-1">
                        {user.facilityCode} · {getRoleLabel(user.effectiveRole)}
                      </div>
                    </div>

                    <div className="py-1">
                      <button
                        type="button"
                        onClick={toggleTheme}
                        className="w-full flex items-center justify-between px-3.5 py-2 text-xs text-[#24332C] dark:text-[#F2FBF6] hover:bg-[#F3F7F4] dark:hover:bg-[#12231D] cursor-pointer"
                      >
                        <span className="flex items-center gap-2">
                          {isDark ? (
                            <Sun className="h-3.5 w-3.5 text-[#FDE68A]" />
                          ) : (
                            <Moon className="h-3.5 w-3.5 text-[#123F30]" />
                          )}
                          <span>{isDark ? 'Switch to Day Shift Light' : 'Night Shift Dark Mode'}</span>
                        </span>
                        <span className="font-mono text-[10px] font-semibold text-[#398653] dark:text-[#6EE7A8]">
                          {isDark ? 'ON' : 'OFF'}
                        </span>
                      </button>
                      {canOpenNotifications && (
                        <button
                          type="button"
                          onClick={() => handleSelectNav('notifications')}
                          className="w-full flex items-center justify-between px-3.5 py-2 text-xs text-[#24332C] dark:text-[#F2FBF6] hover:bg-[#F3F7F4] dark:hover:bg-[#12231D] cursor-pointer"
                        >
                          <span className="flex items-center gap-2">
                            <Bell className="h-3.5 w-3.5 text-[#123F30] dark:text-[#6EE7A8]" />
                            <span>Notification Centre</span>
                          </span>
                          {unreadNotificationsCount > 0 && (
                            <span className="font-mono tabular-nums text-[11px] font-semibold text-[#398653] dark:text-[#6EE7A8]">
                              {unreadNotificationsCount}
                            </span>
                          )}
                        </button>
                      )}
                      {canOpenSettings && (
                        <button
                          type="button"
                          onClick={() => handleSelectNav('settings')}
                          className="w-full flex items-center gap-2 px-3.5 py-2 text-xs text-[#24332C] dark:text-[#F2FBF6] hover:bg-[#F3F7F4] dark:hover:bg-[#12231D] cursor-pointer"
                        >
                          <Settings className="h-3.5 w-3.5 text-[#123F30] dark:text-[#6EE7A8]" />
                          <span>Facility & Account Settings</span>
                        </button>
                      )}
                      {canOpenSupport && (
                        <button
                          type="button"
                          onClick={() => handleSelectNav('support')}
                          className="w-full flex items-center gap-2 px-3.5 py-2 text-xs text-[#24332C] dark:text-[#F2FBF6] hover:bg-[#F3F7F4] dark:hover:bg-[#12231D] cursor-pointer"
                        >
                          <HelpCircle className="h-3.5 w-3.5 text-[#123F30] dark:text-[#6EE7A8]" />
                          <span>Help, Audit & Project PDF</span>
                        </button>
                      )}
                    </div>

                    <div className="pt-1 border-t border-[#C7D0CC] dark:border-[#26463A]">
                      <button
                        type="button"
                        onClick={onSignOut}
                        className="w-full flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-[#DC2626] dark:text-[#FCA5A5] hover:bg-[#FEE2E2]/50 dark:hover:bg-[#3B1012]/60 cursor-pointer"
                      >
                        <LogOut className="h-3.5 w-3.5" />
                        <span>Sign Out</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Controlled Role & Tenant Preview Switcher (Only for NVA Super Admin / Sandbox Evaluator) */}
        {user.canPreviewRoles && (
          <div className="px-3 sm:px-6 py-1.5 bg-[#DCE9E1] dark:bg-[#10241C] text-[#123F30] dark:text-[#ECFDF5] border-t border-[#C7D0CC] dark:border-[#26463A] flex flex-wrap items-center justify-between gap-2 sm:gap-3 text-xs">
            <div className="font-semibold flex items-center gap-2 min-w-0">
              <Shield className="h-3.5 w-3.5 text-[#398653] dark:text-[#6EE7A8] shrink-0" />
              <span className="truncate sm:whitespace-normal">Platform Verification Context · Switch Role or Tenant</span>
            </div>
            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto min-w-0">
              <label className="flex items-center gap-1.5 min-w-0 flex-1 sm:flex-initial">
                <span className="text-[#55665E] dark:text-[#B4C8BE] shrink-0">Role:</span>
                <select
                  value={user.effectiveRole}
                  onChange={(e) => onChangePreviewRole(e.target.value as UserRole)}
                  className="min-w-0 max-w-full flex-1 sm:flex-initial rounded-md border border-[#C7D0CC] dark:border-[#26463A] bg-white dark:bg-[#0C1713] px-2.5 py-1 text-xs font-medium text-[#24332C] dark:text-[#F2FBF6] focus:outline-none focus:ring-2 focus:ring-[#398653]"
                >
                  {roles.map((r) => (
                    <option key={r.id} value={r.id}>
                      {r.label}
                    </option>
                  ))}
                </select>
              </label>

              {facilities.length > 0 && (
                <label className="flex items-center gap-1.5 min-w-0 flex-1 sm:flex-initial">
                  <span className="text-[#55665E] dark:text-[#B4C8BE] shrink-0">Tenant:</span>
                  <select
                    value={user.effectiveFacilityId ?? ''}
                    onChange={(e) => onChangePreviewFacility(Number(e.target.value))}
                    className="min-w-0 max-w-full flex-1 sm:flex-initial rounded-md border border-[#C7D0CC] dark:border-[#26463A] bg-white dark:bg-[#0C1713] px-2.5 py-1 text-xs font-medium text-[#24332C] dark:text-[#F2FBF6] focus:outline-none focus:ring-2 focus:ring-[#398653]"
                  >
                    {facilities.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name} ({f.facilityCode})
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </div>
          </div>
        )}
      </header>

      {/* BODY: LEFT SIDEBAR + MAIN WORKSPACE */}
      <div className="flex-1 flex min-h-0">
        {/* Desktop Sticky Sidebar */}
        <aside
          className={cn(
            'hidden lg:block shrink-0 sticky top-[66px] h-[calc(100vh-66px)] no-print transition-all duration-200',
            sidebarCollapsed ? 'w-[70px]' : 'w-[244px]',
          )}
        >
          {renderSidebar(false)}
        </aside>

        {/* Mobile Navigation Drawer */}
        {mobileOpen && (
          <div className="fixed inset-0 z-50 lg:hidden flex no-print">
            <div className="w-[min(268px,85vw)] h-full shadow-2xl">{renderSidebar(true)}</div>
            <div
              className="flex-1 bg-[#123F30]/45 backdrop-blur-[1px]"
              onClick={() => setMobileOpen(false)}
            />
          </div>
        )}

        {/* Main Workspace + Branded Bottom Footer */}
        <div className="flex-1 min-w-0 flex flex-col overflow-x-clip">
          <main className="flex-1 p-3 sm:p-5 max-w-[1440px] w-full mx-auto min-w-0">{children}</main>

          <footer className="no-print bg-[#123F30] dark:bg-[#091812] text-white px-3 sm:px-6 py-2.5 text-[11px] flex flex-wrap items-center justify-between gap-2 border-t border-[#0D2E23] dark:border-[#1E3A2F]">
            <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 min-w-0">
              <span className="font-semibold">NVA Digital Health Solutions</span>
              <span className="text-white/40 hidden sm:inline">|</span>
              <span className="text-[#DCE9E1] truncate">
                {user.facilityName} ({user.facilityCode})
              </span>
            </div>
            <div className="flex items-center gap-2 text-[#DCE9E1] italic font-medium">
              <span>Better Care. Healthier Tomorrow.</span>
              <HeartPulse className="h-4 w-4 text-[#74D99A] shrink-0" />
            </div>
          </footer>
        </div>
      </div>
    </div>
  );
}
