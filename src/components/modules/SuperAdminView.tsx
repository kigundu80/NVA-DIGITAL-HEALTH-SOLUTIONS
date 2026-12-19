import React, { useEffect, useState } from 'react';
import {
  Activity,
  Building2,
  CheckCircle2,
  CreditCard,
  Download,
  Globe,
  Layers,
  LifeBuoy,
  Pencil,
  PieChart as PieChartIcon,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Users,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { apiRequest, downloadProjectDossierPdf } from '../../lib/api.ts';
import { formatUgx } from '../../lib/roles.ts';
import {
  Banner,
  Button,
  CenterDonutChart,
  DataTableShell,
  DetailKeyValue,
  EmptyState,
  Field,
  MetricTile,
  Modal,
  PageHeader,
  ProgressBar,
  QuickActionsPanel,
  SearchFilterBar,
  SectionHeader,
  SegmentedTabs,
  StatusText,
  Surface,
  TablePagination,
  inputClass,
  usePagination,
} from '../ui/Primitives.tsx';

const SA_DONUT_COLORS = ['#398653', '#D97706', '#DC2626', '#123F30'];

export function SuperAdminView({
  onRefreshSession,
  onManageNvaWebsite,
}: {
  onRefreshSession: () => void;
  onManageNvaWebsite?: () => void;
}) {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [showOnboard, setShowOnboard] = useState(false);
  const [editingPkg, setEditingPkg] = useState<any>(null);
  const [renewTarget, setRenewTarget] = useState<any>(null);
  const [renewForm, setRenewForm] = useState({ packageId: '2', billingCycle: 'annual' });
  const [facSearch, setFacSearch] = useState('');
  const [facStatusFilter, setFacStatusFilter] = useState<'all' | 'active' | 'pending' | 'suspended'>('all');
  const [selectedFacId, setSelectedFacId] = useState<number | null>(null);
  const [editFacTarget, setEditFacTarget] = useState<any>(null);
  const [editFacForm, setEditFacForm] = useState({
    facilityName: '',
    facilityType: 'Hospital',
    email: '',
    phone: '',
    address: '',
    currency: 'UGX',
    organisationName: '',
    registrationNumber: '',
  });

  const [diagResult, setDiagResult] = useState<any>(null);
  const [diagRunning, setDiagRunning] = useState(false);
  const [downloadingPdf, setDownloadingPdf] = useState(false);

  const [onboardingMode, setOnboardingMode] = useState<'new_org' | 'add_branch'>('new_org');
  const [form, setForm] = useState({
    existingOrganisationId: '',
    organisationName: '',
    registrationNumber: '',
    facilityName: '',
    facilityCode: '',
    facilityType: 'Hospital',
    email: '',
    phone: '',
    address: '',
    currency: 'UGX',
    packageId: 2,
    billingCycle: 'monthly',
  });

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiRequest('/api/super-admin/overview');
      setData(res);
    } catch (err: any) {
      setError(err.message || 'Unable to load Super Admin overview.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const runDiagnostics = async () => {
    setDiagRunning(true);
    setError(null);
    try {
      const res = await apiRequest('/api/super-admin/diagnostics/verify', { method: 'POST', body: {} });
      setDiagResult(res);
      setNotice(
        res.allPassed
          ? 'PostgreSQL RLS, cross-tenant isolation, and security checks verified.'
          : 'One or more security verification checks need review.',
      );
      await load();
    } catch (err: any) {
      setError(err.message || 'Unable to run security diagnostics.');
    } finally {
      setDiagRunning(false);
    }
  };

  const handleDownloadDossier = async () => {
    setDownloadingPdf(true);
    setError(null);
    try {
      await downloadProjectDossierPdf();
      setNotice('Downloaded NVA Digital Health Solutions Project Dossier (PDF).');
    } catch (err: any) {
      setError(err.message || 'Unable to download project details PDF.');
    } finally {
      setDownloadingPdf(false);
    }
  };

  const handleOnboard = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      const payload: any = {
        facilityName: form.facilityName,
        facilityCode: form.facilityCode,
        facilityType: form.facilityType,
        email: form.email,
        phone: form.phone,
        address: form.address,
        currency: form.currency,
        packageId: form.packageId,
        billingCycle: form.billingCycle,
      };
      if (onboardingMode === 'add_branch') {
        payload.existingOrganisationId = Number(form.existingOrganisationId);
      } else {
        payload.organisationName = form.organisationName;
        payload.registrationNumber = form.registrationNumber;
      }

      await apiRequest('/api/super-admin/facilities', { method: 'POST', body: payload });
      setNotice(`Onboarded ${form.facilityName} (${form.facilityCode}) successfully.`);
      setShowOnboard(false);
      setOnboardingMode('new_org');
      setForm({
        existingOrganisationId: '',
        organisationName: '',
        registrationNumber: '',
        facilityName: '',
        facilityCode: '',
        facilityType: 'Hospital',
        email: '',
        phone: '',
        address: '',
        currency: 'UGX',
        packageId: 2,
        billingCycle: 'monthly',
      });
      await load();
      onRefreshSession();
    } catch (err: any) {
      setError(err.message || 'Onboarding failed.');
    }
  };

  const toggleFacilityStatus = async (fac: any) => {
    const next = fac.status === 'active' ? 'suspended' : 'active';
    try {
      await apiRequest(`/api/super-admin/facilities/${fac.id}/status`, {
        method: 'PATCH',
        body: { status: next },
      });
      setNotice(`Updated ${fac.name} status to ${next}.`);
      await load();
    } catch (err: any) {
      setError(err.message || 'Failed to update status.');
    }
  };

  const savePackage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingPkg) return;
    try {
      await apiRequest(`/api/super-admin/packages/${editingPkg.id}`, {
        method: 'PATCH',
        body: {
          monthlyPriceUgx: Number(editingPkg.monthlyPriceUgx),
          annualPriceUgx: Number(editingPkg.annualPriceUgx),
          maxUsers: Number(editingPkg.maxUsers),
          maxFacilities: Number(editingPkg.maxFacilities),
        },
      });
      setNotice(`Updated commercial pricing and limits for ${editingPkg.name}.`);
      setEditingPkg(null);
      await load();
    } catch (err: any) {
      setError(err.message || 'Unable to update package.');
    }
  };

  const grantTimedSupport = async (ticketId: number) => {
    try {
      await apiRequest(`/api/super-admin/support/${ticketId}/grant-access`, {
        method: 'POST',
        body: { hours: 2 },
      });
      setNotice('Granted 2-hour audited technical support window.');
      await load();
    } catch (err: any) {
      setError(err.message || 'Unable to grant support access.');
    }
  };

  const resolveSupportTicket = async (ticketId: number) => {
    try {
      await apiRequest(`/api/super-admin/support/${ticketId}/status`, {
        method: 'PATCH',
        body: { status: 'resolved' },
      });
      setNotice('Support ticket marked as resolved.');
      await load();
    } catch (err: any) {
      setError(err.message || 'Unable to update support ticket.');
    }
  };

  const openRenewModal = (fac: any) => {
    setRenewTarget(fac);
    setRenewForm({
      packageId: String(fac.subscriptionPackageId ?? fac.subscription_package_id ?? data?.packages?.[0]?.id ?? 1),
      billingCycle: 'annual',
    });
  };

  const submitRenewal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!renewTarget) return;
    setError(null);
    try {
      await apiRequest(`/api/super-admin/facilities/${renewTarget.id}/renew`, {
        method: 'POST',
        body: {
          packageId: Number(renewForm.packageId),
          billingCycle: renewForm.billingCycle,
        },
      });
      setNotice(`Subscription renewed and activated for ${renewTarget.name}.`);
      setRenewTarget(null);
      await load();
      onRefreshSession();
    } catch (err: any) {
      setError(err.message || 'Unable to renew subscription.');
    }
  };

  const openEditFacModal = (fac: any) => {
    const org = (data?.organisations ?? []).find(
      (o: any) => o.id === (fac.organisationId ?? fac.organisation_id),
    );
    setEditFacTarget(fac);
    setEditFacForm({
      facilityName: fac.name || '',
      facilityType: fac.facilityType || fac.facility_type || 'Hospital',
      email: fac.email || '',
      phone: fac.phone || '',
      address: fac.address || '',
      currency: fac.currency || 'UGX',
      organisationName: org?.name || '',
      registrationNumber: org?.registrationNumber ?? org?.registration_number ?? '',
    });
  };

  const saveFacilityDetails = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editFacTarget) return;
    setError(null);
    try {
      await apiRequest(`/api/super-admin/facilities/${editFacTarget.id}`, {
        method: 'PATCH',
        body: editFacForm,
      });
      setNotice(`Updated facility and organisation details for ${editFacForm.facilityName}.`);
      setEditFacTarget(null);
      await load();
      onRefreshSession();
    } catch (err: any) {
      setError(err.message || 'Unable to update facility details.');
    }
  };

  const allFacilities = data?.facilities ?? [];
  const filteredFacilities = allFacilities.filter((fac: any) => {
    if (facStatusFilter !== 'all' && fac.status !== facStatusFilter) return false;
    if (!facSearch.trim()) return true;
    const q = facSearch.trim().toLowerCase();
    return (
      String(fac.name || '').toLowerCase().includes(q) ||
      String(fac.facilityCode || fac.facility_code || '').toLowerCase().includes(q) ||
      String(fac.email || '').toLowerCase().includes(q) ||
      String(fac.facilityType || fac.facility_type || '').toLowerCase().includes(q)
    );
  });

  const facilitiesPager = usePagination(filteredFacilities, 8);
  const subscriptionsPager = usePagination(data?.subscriptions ?? [], 8);
  const auditPager = usePagination(data?.auditLogs ?? [], 8);

  if (loading && !data) {
    return <div className="h-64 bg-white dark:bg-[#0C1713] border border-[#C7D0CC] dark:border-[#26463A] rounded-xl animate-pulse" />;
  }

  const kpis = data?.kpis ?? {};
  const pkgById = new Map<number, any>((data?.packages ?? []).map((p: any) => [Number(p.id), p]));
  const facById = new Map<number, any>((data?.facilities ?? []).map((f: any) => [Number(f.id), f]));

  const pendingFacilitiesCount = allFacilities.filter((f: any) => f.status === 'pending').length;
  const activeFacilitiesCount = allFacilities.filter((f: any) => f.status === 'active').length;
  const suspendedFacilitiesCount = allFacilities.filter((f: any) => f.status === 'suspended').length;

  const statusMix = [
    { name: 'Active', value: activeFacilitiesCount },
    { name: 'Pending', value: pendingFacilitiesCount },
    { name: 'Suspended', value: suspendedFacilitiesCount },
  ].filter((x) => x.value > 0);

  const facilityChartData = allFacilities.slice(0, 7).map((fac: any) => {
    const u = data?.tenantUsage?.[fac.id] ?? { patients: 0, users: 0, invoices: 0 };
    return {
      name: String(fac.facilityCode || fac.name || 'Facility').slice(0, 12),
      patients: Number(u.patients || 0),
      staff: Number(u.users || 0),
      invoices: Number(u.invoices || 0),
    };
  });

  return (
    <div className="space-y-6">
      {notice && <Banner type="success" message={notice} onDismiss={() => setNotice(null)} />}
      {error && <Banner type="error" message={error} onDismiss={() => setError(null)} />}

      <PageHeader
        icon={ShieldCheck}
        title="NVA Platform Administrator Console"
        subtitle="Multi-tenant healthcare facility licensing, subscriptions, renewals, security checks, and audited support"
        actions={
          <div className="flex flex-wrap items-center gap-2">
            {onManageNvaWebsite && (
              <Button size="sm" variant="outline" onClick={onManageNvaWebsite}>
                <Globe className="h-3.5 w-3.5 text-[#398653] dark:text-[#6EE7A8]" />
                Manage NVA Website
              </Button>
            )}
            <Button size="sm" variant="outline" onClick={handleDownloadDossier} disabled={downloadingPdf}>
              <Download className="h-3.5 w-3.5 text-[#398653] dark:text-[#6EE7A8]" />
              {downloadingPdf ? 'Generating PDF...' : 'Project Details (PDF)'}
            </Button>
            <Button size="sm" variant="outline" onClick={runDiagnostics} disabled={diagRunning}>
              <ShieldCheck className="h-3.5 w-3.5" />
              {diagRunning ? 'Verifying...' : 'Security & RLS Check'}
            </Button>
            <Button size="sm" onClick={() => setShowOnboard(true)}>
              <Plus className="h-3.5 w-3.5" />
              Onboard Facility
            </Button>
          </div>
        }
      />

      {/* Live Security & Tenant Isolation Verification Results */}
      {diagResult && (
        <Surface className="p-5 bg-[#DCE9E1]/35 dark:bg-[#143326]/35 border-[#398653]/40">
          <SectionHeader
            tone="leaf"
            icon={ShieldCheck}
            title="Live PostgreSQL Multi-Tenancy & Security Verification"
            subtitle={`Verified at ${new Date(diagResult.verifiedAt).toLocaleString()}`}
          />
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {(diagResult.checks ?? []).map((c: any) => (
              <div key={c.id} className="p-3.5 rounded-xl bg-white dark:bg-[#0C1713] border border-[#C7D0CC] dark:border-[#26463A] flex items-start gap-3 text-xs">
                {c.passed ? (
                  <CheckCircle2 className="h-4 w-4 text-[#398653] dark:text-[#6EE7A8] shrink-0 mt-0.5" />
                ) : (
                  <ShieldAlert className="h-4 w-4 text-[#DC2626] dark:text-[#FCA5A5] shrink-0 mt-0.5" />
                )}
                <div>
                  <div className="font-semibold text-[#123F30] dark:text-[#ECFDF5]">{c.label}</div>
                  <div className="text-[#55665E] dark:text-[#B4C8BE] mt-0.5">{c.detail}</div>
                </div>
              </div>
            ))}
          </div>
        </Surface>
      )}

      {/* 6-Tile Platform KPI Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <MetricTile
          icon={Building2}
          label="Total Facilities"
          value={kpis.totalFacilities ?? 0}
          meta={`${activeFacilitiesCount} active`}
          variant="forest"
        />
        <MetricTile
          icon={Users}
          label="Platform Staff"
          value={kpis.totalUsers ?? 0}
          meta="Across all tenants"
          variant="leaf"
        />
        <MetricTile
          icon={Layers}
          label="Organisations"
          value={(data?.organisations ?? []).length}
          meta="Multi-branch groups"
          variant="sage"
        />
        <MetricTile
          icon={CheckCircle2}
          label="Active Licenses"
          value={kpis.activeSubscriptions ?? 0}
          meta={`${kpis.renewalsDueCount ?? 0} due in 30d`}
          variant="info"
        />
        <MetricTile
          icon={CreditCard}
          label="License Value"
          value={formatUgx(kpis.subscriptionRevenueUgx ?? 0)}
          meta={`${kpis.expiredSubscriptions ?? 0} expired`}
          variant="surface"
        />
        <MetricTile
          icon={LifeBuoy}
          label="Open Support"
          value={kpis.openSupportRequests ?? 0}
          meta={`${pendingFacilitiesCount} pending facility`}
          variant={(kpis.openSupportRequests ?? 0) > 0 || pendingFacilitiesCount > 0 ? 'warning' : 'surface'}
        />
      </div>

      {/* Platform Usage Analytics + Status Mix + Quick Actions */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <Surface className="p-5 xl:col-span-2">
          <SectionHeader
            tone="forest"
            icon={Activity}
            title="Tenant Facility Activity Overview"
            subtitle="Live patient records, staff seats, and billed invoices per tenant facility"
          />
          <div className="h-64">
            {facilityChartData.length > 0 ? (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={facilityChartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--nva-silver)" />
                  <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'var(--nva-muted)' }} />
                  <YAxis tick={{ fontSize: 11, fill: 'var(--nva-muted)' }} />
                  <Tooltip contentStyle={{ backgroundColor: 'var(--nva-surface)', borderColor: 'var(--nva-silver)', color: 'var(--nva-charcoal)', borderRadius: '10px', fontSize: '12px' }} />
                  <Bar dataKey="patients" name="Patients" fill="var(--nva-chart-primary)" radius={[5, 5, 0, 0]} />
                  <Bar dataKey="invoices" name="Invoices" fill="#398653" radius={[5, 5, 0, 0]} />
                  <Bar dataKey="staff" name="Staff" fill="#0F766E" radius={[5, 5, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <EmptyState title="No tenant activity data" description="Onboard facilities to view comparative tenant metrics." />
            )}
          </div>
        </Surface>

        <div className="space-y-6">
          <Surface className="p-5">
            <SectionHeader
              tone="forest"
              icon={PieChartIcon}
              title="Facility Status Mix"
              subtitle={`${allFacilities.length} registered tenant(s)`}
            />
            {statusMix.length > 0 ? (
              <CenterDonutChart
                data={statusMix}
                centerValue={allFacilities.length}
                centerLabel="Facilities"
                colors={SA_DONUT_COLORS}
              />
            ) : (
              <EmptyState title="No facilities yet" description="Onboard your first healthcare facility." />
            )}
          </Surface>

          <QuickActionsPanel
            title="Platform Quick Actions"
            headerTone="leaf"
            actions={[
              { label: 'Onboard Facility', description: 'New tenant / branch', icon: Plus, tone: 'primary', onClick: () => setShowOnboard(true) },
              { label: 'Run RLS Check', description: 'Verify isolation', icon: ShieldCheck, onClick: runDiagnostics },
              { label: 'Project PDF', description: 'Full architecture', icon: Download, onClick: handleDownloadDossier },
              ...(onManageNvaWebsite
                ? [{ label: 'NVA Website', description: 'Public CMS editor', icon: Globe, onClick: onManageNvaWebsite }]
                : []),
            ]}
          />
        </div>
      </div>

      {/* Enterprise Organisations & Multi-Branch Network */}
      <Surface className="p-5">
        <SectionHeader
          tone="forest"
          icon={Layers}
          title="Enterprise Organisations & Multi-Branch Network"
          subtitle="Parent healthcare groups managing one or multiple isolated facility branches under NVA"
        />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {(data?.organisations ?? []).map((org: any) => {
            const branches = allFacilities.filter(
              (f: any) => (f.organisationId ?? f.organisation_id) === org.id,
            );
            return (
              <div key={org.id} className="p-4 rounded-xl border border-[#C7D0CC] dark:border-[#26463A] bg-[#F3F7F4]/60 dark:bg-[#0E1E18]/60 text-xs">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-display text-sm font-bold text-[#123F30] dark:text-[#ECFDF5]">{org.name}</div>
                    <div className="font-mono text-[11px] text-[#55665E] dark:text-[#B4C8BE] mt-0.5">
                      MOH Reg: {org.registrationNumber ?? org.registration_number ?? 'Pending'} · {branches.length}{' '}
                      {branches.length === 1 ? 'branch' : 'branches'}
                    </div>
                  </div>
                  <StatusText status={org.status || 'active'} />
                </div>
                {branches.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {branches.map((b: any) => (
                      <span
                        key={b.id}
                        className="px-2.5 py-1 rounded-lg border border-[#C7D0CC] dark:border-[#26463A] bg-white dark:bg-[#0C1713] font-mono text-[11px] text-[#24332C] dark:text-[#F2FBF6]"
                      >
                        {b.name} ({b.facilityCode}) · {b.status}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </Surface>

      {/* Registered Healthcare Facilities (Master-Detail Workspace) */}
      {(() => {
        const selectedFac =
          filteredFacilities.find((f: any) => f.id === selectedFacId) ?? filteredFacilities[0] ?? null;
        const selectedPkg = selectedFac
          ? pkgById.get(Number(selectedFac.subscriptionPackageId ?? selectedFac.subscription_package_id))
          : null;
        const selectedOrg = selectedFac
          ? (data?.organisations ?? []).find(
              (o: any) => o.id === (selectedFac.organisationId ?? selectedFac.organisation_id),
            )
          : null;
        const selectedUsage = selectedFac
          ? data?.tenantUsage?.[selectedFac.id] ?? { patients: 0, users: 0, invoices: 0 }
          : { patients: 0, users: 0, invoices: 0 };
        const selectedEndsAt = selectedFac ? selectedFac.subscriptionEndsAt ?? selectedFac.subscription_ends_at : null;

        return (
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
            <Surface className="p-5 space-y-4 xl:col-span-8">
              <SectionHeader
                tone="forest"
                icon={Building2}
                title="Tenant Healthcare Facilities"
                subtitle="Independent hospitals, clinics, and medical centres running on NVA — click a row to inspect"
                action={
                  <Button
                    size="xs"
                    variant="ghost"
                    className="text-white/90 hover:text-white hover:bg-white/15"
                    onClick={() => setShowOnboard(true)}
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Onboard Facility
                  </Button>
                }
              />

              <SegmentedTabs
                value={facStatusFilter}
                onChange={(v) => setFacStatusFilter(v as 'all' | 'active' | 'pending' | 'suspended')}
                options={[
                  { value: 'all', label: 'All Facilities', count: allFacilities.length },
                  { value: 'active', label: 'Active', count: activeFacilitiesCount },
                  { value: 'pending', label: 'Pending Approval', count: pendingFacilitiesCount },
                  { value: 'suspended', label: 'Suspended', count: suspendedFacilitiesCount },
                ]}
              />

              <SearchFilterBar
                search={facSearch}
                onSearchChange={setFacSearch}
                placeholder="Search facility name, code, email, or type..."
                onReset={facSearch || facStatusFilter !== 'all' ? () => { setFacSearch(''); setFacStatusFilter('all'); } : undefined}
              />

              <DataTableShell
                isEmpty={filteredFacilities.length === 0}
                empty={
                  <EmptyState
                    icon={Building2}
                    title="No matching facilities"
                    description="Adjust your search query or status filter to inspect other healthcare tenants."
                  />
                }
              >
                <table className="nva-table w-full text-left border-collapse text-xs">
                  <thead>
                    <tr>
                      <th>Facility Name</th>
                      <th>Code · Type</th>
                      <th>Package &amp; Expiry</th>
                      <th>Seat Utilization</th>
                      <th>Status</th>
                      <th className="text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {facilitiesPager.pagedItems.map((fac: any) => {
                      const pkg = pkgById.get(Number(fac.subscriptionPackageId ?? fac.subscription_package_id));
                      const endsAt = fac.subscriptionEndsAt ?? fac.subscription_ends_at;
                      const usage = data?.tenantUsage?.[fac.id] ?? { patients: 0, users: 0, invoices: 0 };
                      const maxSeats = Number(pkg?.maxUsers || 25);
                      const isSelected = selectedFac?.id === fac.id;
                      return (
                        <tr
                          key={fac.id}
                          data-selected={isSelected ? 'true' : undefined}
                          onClick={() => setSelectedFacId(fac.id)}
                          className="cursor-pointer"
                        >
                          <td className="font-semibold text-[#123F30] dark:text-[#ECFDF5]">
                            <div>{fac.name}</div>
                            <div className="text-[11px] font-normal text-[#55665E] dark:text-[#B4C8BE]">{fac.email}</div>
                          </td>
                          <td className="font-mono text-[#55665E] dark:text-[#B4C8BE]">
                            {fac.facilityCode ?? fac.facility_code} · {fac.facilityType ?? fac.facility_type}
                          </td>
                          <td>
                            <div className="font-medium text-[#123F30] dark:text-[#ECFDF5]">{pkg?.name ?? 'Standard Plan'}</div>
                            <div className="font-mono text-[11px] text-[#55665E] dark:text-[#B4C8BE]">
                              {endsAt ? `Ends ${new Date(endsAt).toLocaleDateString()}` : 'No expiry set'}
                            </div>
                          </td>
                          <td className="min-w-[130px]">
                            <ProgressBar
                              label={`${usage.users}/${maxSeats} staff · ${usage.patients} pts`}
                              value={usage.users}
                              max={maxSeats}
                              showPercent={false}
                            />
                          </td>
                          <td>
                            <StatusText status={fac.status} />
                          </td>
                          <td className="text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                            <div className="inline-flex items-center gap-1.5 justify-end">
                              <Button variant="outline" size="xs" onClick={() => openEditFacModal(fac)}>
                                <Pencil className="h-3 w-3" />
                                Edit
                              </Button>
                              <Button variant="outline" size="xs" onClick={() => openRenewModal(fac)}>
                                Renew
                              </Button>
                              <Button
                                variant={fac.status === 'active' ? 'outline' : fac.status === 'pending' ? 'primary' : 'secondary'}
                                size="xs"
                                onClick={() => toggleFacilityStatus(fac)}
                              >
                                {fac.status === 'active'
                                  ? 'Suspend'
                                  : fac.status === 'pending'
                                    ? 'Approve'
                                    : 'Activate'}
                              </Button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </DataTableShell>
              <TablePagination
                page={facilitiesPager.page}
                totalPages={facilitiesPager.totalPages}
                totalItems={facilitiesPager.totalItems}
                startIndex={facilitiesPager.startIndex}
                endIndex={facilitiesPager.endIndex}
                onPageChange={facilitiesPager.setPage}
              />
            </Surface>

            <Surface className="p-5 xl:col-span-4 xl:sticky xl:top-4">
              <SectionHeader
                tone="forest"
                icon={Building2}
                title="Facility Details"
                subtitle={selectedFac ? `${selectedFac.facilityCode ?? selectedFac.facility_code} · ${selectedFac.facilityType ?? selectedFac.facility_type}` : 'Select a facility'}
              />
              {selectedFac ? (
                <div className="space-y-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="font-display text-base font-bold text-[#123F30] dark:text-[#ECFDF5] truncate">{selectedFac.name}</div>
                      <div className="text-xs text-[#55665E] dark:text-[#B4C8BE] truncate">{selectedOrg?.name || 'Independent Facility'}</div>
                    </div>
                    <StatusText status={selectedFac.status} />
                  </div>

                  <DetailKeyValue
                    items={[
                      { label: 'Official Email', value: selectedFac.email || '—' },
                      { label: 'Contact Phone', value: selectedFac.phone || '—', mono: true },
                      { label: 'Address', value: selectedFac.address || '—' },
                      { label: 'Currency', value: selectedFac.currency || 'UGX', mono: true },
                      { label: 'License Tier', value: selectedPkg?.name ?? 'Standard Plan' },
                      {
                        label: 'Term Expiry',
                        value: selectedEndsAt ? new Date(selectedEndsAt).toLocaleDateString() : 'No expiry set',
                        mono: true,
                      },
                      { label: 'Patients / Invoices', value: `${selectedUsage.patients} pts · ${selectedUsage.invoices} inv`, mono: true },
                    ]}
                  />

                  <ProgressBar
                    label={`Staff Seats (${selectedUsage.users}/${Number(selectedPkg?.maxUsers || 25)})`}
                    value={selectedUsage.users}
                    max={Number(selectedPkg?.maxUsers || 25)}
                  />

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                    <Button size="sm" variant="outline" onClick={() => openEditFacModal(selectedFac)}>
                      <Pencil className="h-3.5 w-3.5" />
                      Edit Facility
                    </Button>
                    <Button size="sm" variant="secondary" onClick={() => openRenewModal(selectedFac)}>
                      Renew / Upgrade
                    </Button>
                  </div>
                  <Button
                    size="sm"
                    variant={selectedFac.status === 'active' ? 'outline' : 'primary'}
                    className="w-full"
                    onClick={() => toggleFacilityStatus(selectedFac)}
                  >
                    {selectedFac.status === 'active'
                      ? 'Suspend Tenant Access'
                      : selectedFac.status === 'pending'
                        ? 'Approve & Provision Facility'
                        : 'Reactivate Facility'}
                  </Button>
                </div>
              ) : (
                <EmptyState
                  icon={Building2}
                  title="No facility selected"
                  description="Click any facility row to inspect licensing, seats, and contact metadata."
                />
              )}
            </Surface>
          </div>
        );
      })()}

      {/* Configurable Commercial Subscription Packages */}
      <Surface className="p-5">
        <SectionHeader
          tone="forest"
          icon={CreditCard}
          title="Configurable Subscription Packages"
          subtitle="Adjust commercial pricing, user limits, and branch entitlements without hardcoded values"
        />
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {(data?.packages ?? []).map((pkg: any) => (
            <div key={pkg.id} className="p-4 rounded-xl border border-[#C7D0CC] dark:border-[#26463A] bg-[#F3F7F4]/60 dark:bg-[#0E1E18]/60 flex flex-col justify-between hover:border-[#398653] dark:hover:border-[#6EE7A8] transition-colors">
              <div>
                <div className="font-display text-sm font-bold text-[#123F30] dark:text-[#ECFDF5]">{pkg.name}</div>
                <p className="text-xs text-[#55665E] dark:text-[#B4C8BE] mt-1">{pkg.description}</p>
                <div className="mt-3 space-y-1 text-xs font-mono tabular-nums text-[#24332C] dark:text-[#F2FBF6]">
                  <div>Monthly: {formatUgx(pkg.monthlyPriceUgx)}</div>
                  <div>Annual: {formatUgx(pkg.annualPriceUgx)}</div>
                  <div>Limits: {pkg.maxUsers} users · {pkg.maxFacilities} branch(es)</div>
                </div>
              </div>
              <Button variant="outline" size="sm" className="mt-4" onClick={() => setEditingPkg({ ...pkg })}>
                Configure Package
              </Button>
            </div>
          ))}
        </div>
      </Surface>

      {/* Subscription History & Commercial Billing Ledger */}
      <Surface className="p-5 space-y-4">
        <SectionHeader
          tone="forest"
          icon={Layers}
          title="Subscription History & Commercial Billing Ledger"
          subtitle="Track active, pending, and renewed tenant licensing terms across NVA"
        />
        <DataTableShell
          isEmpty={(data?.subscriptions ?? []).length === 0}
          empty={
            <EmptyState
              title="No subscription records"
              description="Onboard or renew a healthcare facility to populate the subscription ledger."
            />
          }
        >
          <table className="nva-table w-full text-left border-collapse text-xs">
            <thead>
              <tr>
                <th>Facility</th>
                <th>Package</th>
                <th>Billing Cycle</th>
                <th className="text-right">Amount</th>
                <th>Status</th>
                <th className="text-right">Term Ends</th>
              </tr>
            </thead>
            <tbody>
              {subscriptionsPager.pagedItems.map((sub: any) => {
                const fac = facById.get(Number(sub.facilityId ?? sub.facility_id));
                const pkg = pkgById.get(Number(sub.packageId ?? sub.package_id));
                const endsAt = sub.endsAt ?? sub.ends_at;
                return (
                  <tr key={sub.id}>
                    <td className="font-medium text-[#24332C] dark:text-[#F2FBF6]">
                      {fac?.name ?? `Facility #${sub.facilityId ?? sub.facility_id}`}
                      {fac?.facilityCode && (
                        <span className="ml-1.5 font-mono text-[11px] text-[#55665E] dark:text-[#B4C8BE]">({fac.facilityCode})</span>
                      )}
                    </td>
                    <td className="text-[#123F30] dark:text-[#ECFDF5] font-medium">{pkg?.name ?? `Plan #${sub.packageId ?? sub.package_id}`}</td>
                    <td className="capitalize text-[#55665E] dark:text-[#B4C8BE]">{sub.billingCycle ?? sub.billing_cycle}</td>
                    <td className="text-right font-mono tabular-nums text-[#24332C] dark:text-[#F2FBF6]">
                      {formatUgx(sub.amountUgx ?? sub.amount_ugx ?? 0)}
                    </td>
                    <td>
                      <StatusText status={sub.status || 'active'} />
                    </td>
                    <td className="text-right font-mono text-[11px] text-[#55665E] dark:text-[#B4C8BE]">
                      {endsAt ? new Date(endsAt).toLocaleDateString() : '—'}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </DataTableShell>
        <TablePagination
          page={subscriptionsPager.page}
          totalPages={subscriptionsPager.totalPages}
          totalItems={subscriptionsPager.totalItems}
          startIndex={subscriptionsPager.startIndex}
          endIndex={subscriptionsPager.endIndex}
          onPageChange={subscriptionsPager.setPage}
        />
      </Surface>

      {/* Audited Support Requests & Recent Platform Audit Log */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Surface className="p-5">
          <SectionHeader
            tone="forest"
            icon={LifeBuoy}
            title="Customer Support & Timed Access Requests"
            subtitle="Controlled, audited technical support windows (no unrestricted patient access)"
          />
          <div className="space-y-3">
            {(data?.supportRequests ?? []).length > 0 ? (
              (data?.supportRequests ?? []).map((reqItem: any) => {
                const expiresAt = reqItem.accessExpiresAt ?? reqItem.access_expires_at;
                return (
                  <div key={reqItem.id} className="p-3.5 rounded-xl border border-[#C7D0CC] dark:border-[#26463A] bg-[#F3F7F4]/40 dark:bg-[#0E1E18]/40 flex items-start justify-between gap-3 text-xs">
                    <div>
                      <div className="font-semibold text-[#123F30] dark:text-[#ECFDF5]">{reqItem.subject}</div>
                      <div className="text-[#55665E] dark:text-[#B4C8BE] mt-0.5">{reqItem.description}</div>
                      <div className="mt-1 text-[11px] font-mono text-[#55665E] dark:text-[#B4C8BE]">
                        Priority: {reqItem.priority} · <StatusText status={reqItem.status} />
                        {reqItem.status === 'access_granted' && expiresAt && (
                          <span> · Expires {new Date(expiresAt).toLocaleString()}</span>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-wrap gap-2 shrink-0">
                      {reqItem.status === 'open' && (
                        <Button size="sm" variant="secondary" onClick={() => grantTimedSupport(reqItem.id)}>
                          <ShieldCheck className="h-3.5 w-3.5" />
                          Grant 2h Support
                        </Button>
                      )}
                      {(reqItem.status === 'open' || reqItem.status === 'access_granted') && (
                        <Button size="sm" variant="outline" onClick={() => resolveSupportTicket(reqItem.id)}>
                          Mark Resolved
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })
            ) : (
              <EmptyState icon={LifeBuoy} title="No support requests" description="Active tenant support tickets appear here." />
            )}
          </div>
        </Surface>

        <Surface className="p-5 space-y-4">
          <SectionHeader
            tone="forest"
            icon={ShieldCheck}
            title="Platform Security & Audit Trail"
            subtitle="Recent administrative, clinical, and financial events"
          />
          <DataTableShell isEmpty={(data?.auditLogs ?? []).length === 0}>
            <table className="nva-table w-full text-left border-collapse text-xs">
              <thead>
                <tr>
                  <th>Action</th>
                  <th>Actor</th>
                  <th>Details</th>
                </tr>
              </thead>
              <tbody>
                {auditPager.pagedItems.map((log: any) => (
                  <tr key={log.id}>
                    <td className="font-mono text-[11px] text-[#123F30] dark:text-[#ECFDF5] whitespace-nowrap">
                      {log.action}
                    </td>
                    <td className="text-[#55665E] dark:text-[#B4C8BE]">{log.actorEmail}</td>
                    <td className="text-[#24332C] dark:text-[#F2FBF6]">{log.details}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </DataTableShell>
          <TablePagination
            page={auditPager.page}
            totalPages={auditPager.totalPages}
            totalItems={auditPager.totalItems}
            startIndex={auditPager.startIndex}
            endIndex={auditPager.endIndex}
            onPageChange={auditPager.setPage}
          />
        </Surface>
      </div>

      {/* Onboarding Modal */}
      <Modal
        open={showOnboard}
        title="Onboard Healthcare Facility or Branch"
        subtitle="Create a new healthcare group or attach an isolated branch facility to an existing enterprise"
        onClose={() => setShowOnboard(false)}
      >
        <form onSubmit={handleOnboard} className="space-y-4">
          <div className="inline-flex items-center gap-1 p-1 bg-[#DCE9E1] dark:bg-[#143326] rounded-lg border border-[#C7D0CC] dark:border-[#26463A]">
            <button
              type="button"
              onClick={() => setOnboardingMode('new_org')}
              className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                onboardingMode === 'new_org' ? 'bg-white dark:bg-[#0C1713] text-[#123F30] dark:text-[#ECFDF5] shadow-xs' : 'text-[#24332C] dark:text-[#F2FBF6]'
              }`}
            >
              New Organisation
            </button>
            <button
              type="button"
              onClick={() =>
                setOnboardingMode('add_branch')
              }
              className={`px-3 py-1.5 text-xs font-medium rounded-md cursor-pointer ${
                onboardingMode === 'add_branch' ? 'bg-white dark:bg-[#0C1713] text-[#123F30] dark:text-[#ECFDF5] shadow-xs' : 'text-[#24332C] dark:text-[#F2FBF6]'
              }`}
            >
              Add Branch to Existing Organisation
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {onboardingMode === 'add_branch' ? (
              <div className="sm:col-span-2">
                <Field label="Parent Healthcare Organisation" required>
                  <select
                    required
                    className={inputClass}
                    value={form.existingOrganisationId}
                    onChange={(e) => setForm({ ...form, existingOrganisationId: e.target.value })}
                  >
                    <option value="">Select existing organisation...</option>
                    {(data?.organisations ?? []).map((org: any) => (
                      <option key={org.id} value={org.id}>
                        {org.name} ({org.registrationNumber ?? org.registration_number ?? 'Registered'})
                      </option>
                    ))}
                  </select>
                </Field>
              </div>
            ) : (
              <>
                <Field label="Organisation Name" required>
                  <input
                    required
                    className={inputClass}
                    value={form.organisationName}
                    onChange={(e) => setForm({ ...form, organisationName: e.target.value })}
                    placeholder="e.g. St. Jude Healthcare Network"
                  />
                </Field>
                <Field label="MOH Registration Number">
                  <input
                    className={inputClass}
                    value={form.registrationNumber}
                    onChange={(e) => setForm({ ...form, registrationNumber: e.target.value })}
                    placeholder="UG-MOH-2026-..."
                  />
                </Field>
              </>
            )}
            <Field label="Facility Name" required>
              <input
                required
                className={inputClass}
                value={form.facilityName}
                onChange={(e) => setForm({ ...form, facilityName: e.target.value })}
                placeholder="e.g. Jinja Regional Medical Centre"
              />
            </Field>
            <Field label="Unique Facility Code" required>
              <input
                required
                className={inputClass}
                value={form.facilityCode}
                onChange={(e) => setForm({ ...form, facilityCode: e.target.value.toUpperCase() })}
                placeholder="NVA-JMC-03"
              />
            </Field>
            <Field label="Facility Type">
              <select
                className={inputClass}
                value={form.facilityType}
                onChange={(e) => setForm({ ...form, facilityType: e.target.value })}
              >
                <option value="Hospital">Hospital</option>
                <option value="Medical Centre">Medical Centre</option>
                <option value="Clinic">Clinic</option>
              </select>
            </Field>
            <Field label="Currency">
              <select
                className={inputClass}
                value={form.currency}
                onChange={(e) => setForm({ ...form, currency: e.target.value })}
              >
                <option value="UGX">UGX (Ugandan Shilling)</option>
                <option value="KES">KES (Kenyan Shilling)</option>
                <option value="USD">USD (US Dollar)</option>
              </select>
            </Field>
            <Field label="Official Email" required>
              <input
                required
                type="email"
                className={inputClass}
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
              />
            </Field>
            <Field label="Phone" required>
              <input
                required
                className={inputClass}
                value={form.phone}
                onChange={(e) => setForm({ ...form, phone: e.target.value })}
                placeholder="+256 7..."
              />
            </Field>
            <Field label="Subscription Package" required>
              <select
                className={inputClass}
                value={form.packageId}
                onChange={(e) => setForm({ ...form, packageId: Number(e.target.value) })}
              >
                {(data?.packages ?? []).map((p: any) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({formatUgx(p.monthlyPriceUgx)}/mo)
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Billing Cycle">
              <select
                className={inputClass}
                value={form.billingCycle}
                onChange={(e) => setForm({ ...form, billingCycle: e.target.value })}
              >
                <option value="monthly">Monthly</option>
                <option value="annual">Annual</option>
              </select>
            </Field>
          </div>
          <Field label="Physical Address" required>
            <input
              required
              className={inputClass}
              value={form.address}
              onChange={(e) => setForm({ ...form, address: e.target.value })}
            />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setShowOnboard(false)}>
              Cancel
            </Button>
            <Button type="submit">Create Tenant Facility</Button>
          </div>
        </form>
      </Modal>

      {/* Edit Package Modal */}
      <Modal
        open={!!editingPkg}
        title={`Configure ${editingPkg?.name ?? ''}`}
        onClose={() => setEditingPkg(null)}
        maxWidth="max-w-md"
      >
        {editingPkg && (
          <form onSubmit={savePackage} className="space-y-4">
            <Field label="Monthly Price (UGX)" required>
              <input
                type="number"
                required
                className={inputClass}
                value={editingPkg.monthlyPriceUgx}
                onChange={(e) => setEditingPkg({ ...editingPkg, monthlyPriceUgx: e.target.value })}
              />
            </Field>
            <Field label="Annual Price (UGX)" required>
              <input
                type="number"
                required
                className={inputClass}
                value={editingPkg.annualPriceUgx}
                onChange={(e) => setEditingPkg({ ...editingPkg, annualPriceUgx: e.target.value })}
              />
            </Field>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Field label="Max Users" required>
                <input
                  type="number"
                  required
                  className={inputClass}
                  value={editingPkg.maxUsers}
                  onChange={(e) => setEditingPkg({ ...editingPkg, maxUsers: e.target.value })}
                />
              </Field>
              <Field label="Max Facilities" required>
                <input
                  type="number"
                  required
                  className={inputClass}
                  value={editingPkg.maxFacilities}
                  onChange={(e) => setEditingPkg({ ...editingPkg, maxFacilities: e.target.value })}
                />
              </Field>
            </div>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setEditingPkg(null)}>
                Cancel
              </Button>
              <Button type="submit">Save Pricing</Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Renew / Upgrade Subscription Modal */}
      <Modal
        open={!!renewTarget}
        title={`Renew or Change Plan · ${renewTarget?.name ?? ''}`}
        subtitle="Extend commercial license expiry or upgrade facility tier"
        onClose={() => setRenewTarget(null)}
        maxWidth="max-w-md"
      >
        {renewTarget && (
          <form onSubmit={submitRenewal} className="space-y-4">
            <Field label="Subscription Package" required>
              <select
                required
                className={inputClass}
                value={renewForm.packageId}
                onChange={(e) => setRenewForm({ ...renewForm, packageId: e.target.value })}
              >
                {(data?.packages ?? []).map((p: any) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({formatUgx(renewForm.billingCycle === 'annual' ? p.annualPriceUgx : p.monthlyPriceUgx)})
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Billing Cycle" required>
              <select
                className={inputClass}
                value={renewForm.billingCycle}
                onChange={(e) => setRenewForm({ ...renewForm, billingCycle: e.target.value })}
              >
                <option value="monthly">Monthly (+30 days)</option>
                <option value="annual">Annual (+365 days)</option>
              </select>
            </Field>
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" onClick={() => setRenewTarget(null)}>
                Cancel
              </Button>
              <Button type="submit">Activate Renewal</Button>
            </div>
          </form>
        )}
      </Modal>

      {/* Edit Facility & Organisation Modal */}
      <Modal
        open={!!editFacTarget}
        title={`Edit Facility · ${editFacTarget?.name ?? ''}`}
        subtitle="Update tenant facility metadata and parent organisation details"
        onClose={() => setEditFacTarget(null)}
      >
        {editFacTarget && (
          <form onSubmit={saveFacilityDetails} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Field label="Parent Organisation Name" required>
                <input
                  required
                  className={inputClass}
                  value={editFacForm.organisationName}
                  onChange={(e) => setEditFacForm({ ...editFacForm, organisationName: e.target.value })}
                />
              </Field>
              <Field label="MOH Registration Number">
                <input
                  className={inputClass}
                  value={editFacForm.registrationNumber}
                  onChange={(e) => setEditFacForm({ ...editFacForm, registrationNumber: e.target.value })}
                  placeholder="UG-MOH-..."
                />
              </Field>
              <Field label="Facility Name" required>
                <input
                  required
                  className={inputClass}
                  value={editFacForm.facilityName}
                  onChange={(e) => setEditFacForm({ ...editFacForm, facilityName: e.target.value })}
                />
              </Field>
              <Field label="Facility Type" required>
                <select
                  className={inputClass}
                  value={editFacForm.facilityType}
                  onChange={(e) => setEditFacForm({ ...editFacForm, facilityType: e.target.value })}
                >
                  <option value="Hospital">Hospital</option>
                  <option value="Medical Centre">Medical Centre</option>
                  <option value="Clinic">Clinic</option>
                </select>
              </Field>
              <Field label="Official Email" required>
                <input
                  type="email"
                  required
                  className={inputClass}
                  value={editFacForm.email}
                  onChange={(e) => setEditFacForm({ ...editFacForm, email: e.target.value })}
                />
              </Field>
              <Field label="Phone" required>
                <input
                  required
                  className={inputClass}
                  value={editFacForm.phone}
                  onChange={(e) => setEditFacForm({ ...editFacForm, phone: e.target.value })}
                />
              </Field>
              <Field label="Currency" required>
                <select
                  className={inputClass}
                  value={editFacForm.currency}
                  onChange={(e) => setEditFacForm({ ...editFacForm, currency: e.target.value })}
                >
                  <option value="UGX">UGX (Ugandan Shilling)</option>
                  <option value="KES">KES (Kenyan Shilling)</option>
                  <option value="USD">USD (US Dollar)</option>
                </select>
              </Field>
              <Field label="Physical Address" required>
                <input
                  required
                  className={inputClass}
                  value={editFacForm.address}
                  onChange={(e) => setEditFacForm({ ...editFacForm, address: e.target.value })}
                />
              </Field>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <Button type="button" variant="outline" onClick={() => setEditFacTarget(null)}>
                Cancel
              </Button>
              <Button type="submit">Save Changes</Button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}
